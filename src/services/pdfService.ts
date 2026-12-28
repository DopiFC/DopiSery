/**
 * Core PDF processing service using pdfjs-dist and pdf-lib.
 * All computations take place in browser memory.
 */
import * as pdfjsLib from 'pdfjs-dist';
import {
  PDFDocument,
  rgb,
  degrees,
  StandardFonts,
} from 'pdf-lib';
import { createOcrSession, OcrSession, OcrLanguage } from './ocrService';
import { getAssetUrl } from '../utils/assetUtils';

// Configure pdf.js worker against VITE BASE_URL (/DopiSery/pdf.worker.min.mjs)
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = getAssetUrl('pdf.worker.min.mjs');
}

export interface PdfPageInspection {
  pageNumber: number;
  hasText: boolean;
  isBlank: boolean;
  hasImages: boolean;
  textLength: number;
  meaningfulChars: number;
  width: number;
  height: number;
  rotation: number;
}

export interface PdfDocumentInfo {
  numPages: number;
  fileName: string;
  fileSize: number;
  isEncrypted: boolean;
  pagesInfo: PdfPageInspection[];
}

export interface PageProcessingProgress {
  currentPage: number;
  totalPages: number;
  mode: 'reading' | 'ocr' | 'formatting';
  stage: 'loading' | 'extracting' | 'ocr' | 'building';
  message: string;
  percent: number;
  hasOcrPages?: boolean;
}

export interface ConversionPerformanceTiming {
  loadPdfMs: number;
  extractTextMs: number;
  ocrMs: number;
  buildDocMs: number;
  totalMs: number;
  ocrPagesRun: number;
  nativePagesRun: number;
  blankPagesSkipped: number;
  errorPagesCount?: number;
}

export interface PdfPageError {
  pageNumber: number;
  stage: 'extracting' | 'ocr';
  message: string;
}

export type ConversionMode = 'fast' | 'layout';

const PDF_CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE-\uFFFF]/g;

function sanitizeText(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/\uFB01/g, 'fi')
    .replace(/\uFB02/g, 'fl')
    .replace(PDF_CONTROL_CHARS_RE, '');
}

function countMeaningfulChars(text: string): number {
  const matches = text.match(/[\p{L}\p{N}]/gu);
  return matches ? matches.length : 0;
}

function validatePdfSignature(bytes: Uint8Array): void {
  if (!bytes || bytes.length < 8) {
    throw new Error('Tệp quá nhỏ hoặc rỗng, không phải tài liệu PDF hợp lệ.');
  }
  const headLen = Math.min(1024, bytes.length);
  let headerStr = '';
  for (let i = 0; i < headLen; i++) {
    headerStr += String.fromCharCode(bytes[i]);
  }
  if (!headerStr.includes('%PDF-')) {
    throw new Error('Tệp không đúng định dạng PDF hợp lệ (không tìm thấy chữ ký %PDF-).');
  }
}

async function withTimeoutAndAbort<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string,
  signal?: AbortSignal,
  onCancel?: () => void
): Promise<T> {
  if (signal?.aborted) {
    onCancel?.();
    throw new Error('Tác vụ chuyển đổi đã được hủy.');
  }

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let onAbortHandler: (() => void) | null = null;

  const racePromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      onCancel?.();
      reject(new Error(timeoutMessage));
    }, timeoutMs);

    if (signal) {
      onAbortHandler = () => {
        onCancel?.();
        reject(new Error('Tác vụ chuyển đổi đã được hủy.'));
      };
      signal.addEventListener('abort', onAbortHandler, { once: true });
    }
  });

  try {
    return await Promise.race([promise, racePromise]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (signal && onAbortHandler) {
      signal.removeEventListener('abort', onAbortHandler);
    }
  }
}

async function pageHasPaintedImages(
  page: pdfjsLib.PDFPageProxy,
  signal?: AbortSignal
): Promise<boolean> {
  try {
    const opList = await withTimeoutAndAbort(
      page.getOperatorList(),
      15000,
      'Quá thời gian phân tích lớp hình ảnh trên trang PDF.',
      signal
    );
    const ops = pdfjsLib.OPS;
    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      if (
        fn === ops.paintImageXObject ||
        fn === ops.paintInlineImageXObject ||
        fn === ops.paintImageMaskXObject ||
        fn === ops.paintImageXObjectRepeat
      ) {
        return true;
      }
    }
  } catch (err) {
    if (signal?.aborted) throw err;
    // Fallback conservatively if operator list unavailable
  }
  return false;
}

/**
 * Safely extracts raster images from a native-text PDF page (browser only).
 * Skips tiny artifacts (<48px) and releases canvas memory immediately.
 * Non-fatal: returns empty array if image decoding is unsupported in current runtime.
 */
async function extractEmbeddedPageImages(
  page: pdfjsLib.PDFPageProxy,
  pageNum: number,
  signal?: AbortSignal,
  maxImages = 4
): Promise<string[]> {
  if (typeof document === 'undefined' || signal?.aborted) {
    return [];
  }

  const dataUrls: string[] = [];
  const seenNames = new Set<string>();

  try {
    const opList = await withTimeoutAndAbort(
      page.getOperatorList(),
      12000,
      'Quá thời gian đọc danh sách hình ảnh trên trang.',
      signal
    );
    const ops = pdfjsLib.OPS;
    const imageNames: string[] = [];

    for (let i = 0; i < opList.fnArray.length; i++) {
      if (opList.fnArray[i] === ops.paintImageXObject) {
        const arg = opList.argsArray[i]?.[0];
        if (typeof arg === 'string' && !seenNames.has(arg)) {
          seenNames.add(arg);
          imageNames.push(arg);
          if (imageNames.length >= maxImages) break;
        }
      }
    }

    for (const imgName of imageNames) {
      if (signal?.aborted) break;

      const imgObj = await new Promise<unknown>((resolve) => {
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve(null);
          }
        }, 1200);

        try {
          if (page.objs.has(imgName)) {
            settled = true;
            clearTimeout(timer);
            resolve(page.objs.get(imgName));
          } else {
            page.objs.get(imgName, (obj: unknown) => {
              if (!settled) {
                settled = true;
                clearTimeout(timer);
                resolve(obj);
              }
            });
          }
        } catch {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(null);
          }
        }
      });

      if (!imgObj || typeof imgObj !== 'object') continue;
      const raw = imgObj as {
        width?: number;
        height?: number;
        data?: Uint8ClampedArray | Uint8Array;
        bitmap?: ImageBitmap;
        kind?: number;
      };

      const w = raw.width || raw.bitmap?.width || 0;
      const h = raw.height || raw.bitmap?.height || 0;
      // Skip tiny bullets/spacers or malformed dimensions
      if (w < 48 || h < 48 || w > 6000 || h > 6000) continue;

      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const outW = Math.max(1, Math.round(w * scale));
      const outH = Math.max(1, Math.round(h * scale));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) {
        canvas.width = 0;
        canvas.height = 0;
        continue;
      }

      try {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, outW, outH);

        if (raw.bitmap) {
          ctx.drawImage(raw.bitmap, 0, 0, outW, outH);
        } else if (raw.data && raw.data.length > 0) {
          const srcCanvas = document.createElement('canvas');
          srcCanvas.width = w;
          srcCanvas.height = h;
          const srcCtx = srcCanvas.getContext('2d');
          if (!srcCtx) continue;
          try {
            const rgba = new Uint8ClampedArray(w * h * 4);
            const pixelCount = w * h;
            if (raw.data.length === pixelCount * 4) {
              rgba.set(raw.data);
            } else if (raw.data.length === pixelCount * 3) {
              for (let p = 0, q = 0; p < raw.data.length; p += 3, q += 4) {
                rgba[q] = raw.data[p];
                rgba[q + 1] = raw.data[p + 1];
                rgba[q + 2] = raw.data[p + 2];
                rgba[q + 3] = 255;
              }
            } else if (raw.data.length === pixelCount) {
              for (let p = 0, q = 0; p < raw.data.length; p++, q += 4) {
                const v = raw.data[p];
                rgba[q] = v;
                rgba[q + 1] = v;
                rgba[q + 2] = v;
                rgba[q + 3] = 255;
              }
            } else {
              continue;
            }
            const imgData = new ImageData(rgba, w, h);
            srcCtx.putImageData(imgData, 0, 0);
            ctx.drawImage(srcCanvas, 0, 0, outW, outH);
          } finally {
            srcCanvas.width = 0;
            srcCanvas.height = 0;
          }
        } else {
          continue;
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        if (dataUrl.startsWith('data:image/jpeg;base64,')) {
          dataUrls.push(
            `<figure style="margin:12px 0;text-align:center;"><img src="${dataUrl}" alt="Hình ảnh trang ${pageNum}" style="max-width:100%;height:auto;border-radius:4px;" /></figure>`
          );
        }
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }
  } catch {
    // Non-fatal: keep text output intact even if embedded image extraction fails
  }

  return dataUrls;
}

interface OpenedPdf {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  cleanup: () => Promise<void>;
}

async function openPdfDocument(
  bytes: Uint8Array,
  signal?: AbortSignal,
  timeoutMs = 45000,
  copyBuffer = false
): Promise<OpenedPdf> {
  validatePdfSignature(bytes);

  if (signal?.aborted) {
    throw new Error('Tác vụ đã được hủy.');
  }

  const data = copyBuffer ? new Uint8Array(bytes) : bytes;
  const loadingTask = pdfjsLib.getDocument({
    data,
    cMapUrl: getAssetUrl('cmaps/'),
    cMapPacked: true,
    standardFontDataUrl: getAssetUrl('standard_fonts/'),
    useSystemFonts: true,
    verbosity: 0,
  });

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let aborted = false;

  const onAbort = () => {
    aborted = true;
    try {
      void loadingTask.destroy();
    } catch {
      // ignore
    }
  };
  signal?.addEventListener('abort', onAbort, { once: true });

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      try {
        void loadingTask.destroy();
      } catch {
        // ignore
      }
      reject(
        new Error(
          'Hết thời gian nạp PDF: Tệp PDF quá lớn hoặc cấu trúc bên trong bị lỗi không phản hồi.'
        )
      );
    }, timeoutMs);
  });

  try {
    const pdfDoc = await Promise.race([loadingTask.promise, timeoutPromise]);
    if (aborted || signal?.aborted) {
      await pdfDoc.destroy();
      throw new Error('Tác vụ đã được hủy.');
    }

    return {
      pdfDoc,
      cleanup: async () => {
        try {
          await pdfDoc.destroy();
        } catch {
          // ignore cleanup errors
        }
      },
    };
  } catch (err: unknown) {
    try {
      void loadingTask.destroy();
    } catch {
      // ignore
    }
    if (aborted || signal?.aborted) {
      throw new Error('Tác vụ đã được hủy.');
    }
    throw err;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onAbort);
  }
}

/**
 * Loads a PDF file and inspects metadata, rotation, images, and text presence per page.
 * Distinguishes native text pages, scanned image pages, and blank pages accurately.
 */
export async function inspectPdfFile(file: File): Promise<PdfDocumentInfo> {
  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  let opened: OpenedPdf | null = null;
  try {
    opened = await openPdfDocument(bytes, undefined, 30000);
    const { pdfDoc } = opened;
    const numPages = pdfDoc.numPages;
    const pagesInfo: PdfPageInspection[] = [];

    for (let i = 1; i <= numPages; i++) {
      const page = await pdfDoc.getPage(i);
      try {
        const textContent = await page.getTextContent();
        const combinedText = textContent.items
          .map((item: unknown) => (item as { str?: string }).str || '')
          .join(' ')
          .trim();

        const meaningfulChars = countMeaningfulChars(combinedText);
        const textLength = combinedText.length;
        const hasImages = await pageHasPaintedImages(page);
        const viewport = page.getViewport({ scale: 1 });

        // Classify page:
        // - If meaningfulChars >= 25 (or >= 10 when no image overlay exists), treat as native text.
        // - If meaningfulChars === 0 and no images, it's blank.
        // - Otherwise (image page with 0 or minimal header/watermark text), mark hasText: false for OCR.
        const isBlank = meaningfulChars === 0 && !hasImages;
        const hasText =
          meaningfulChars >= 25 || (meaningfulChars >= 8 && !hasImages);

        pagesInfo.push({
          pageNumber: i,
          hasText,
          isBlank,
          hasImages,
          textLength,
          meaningfulChars,
          width: Math.round(viewport.width),
          height: Math.round(viewport.height),
          rotation: page.rotate || 0,
        });
      } finally {
        page.cleanup();
      }
    }

    return {
      numPages,
      fileName: file.name,
      fileSize: file.size,
      isEncrypted: false,
      pagesInfo,
    };
  } catch (err: unknown) {
    const errObj = err as { name?: string; message?: string };
    const name = errObj?.name || '';
    const msg = errObj?.message || String(err);

    if (
      name === 'PasswordException' ||
      msg.toLowerCase().includes('password')
    ) {
      return {
        numPages: 0,
        fileName: file.name,
        fileSize: file.size,
        isEncrypted: true,
        pagesInfo: [],
      };
    }

    if (name === 'InvalidPDFException' || msg.includes('Invalid PDF')) {
      throw new Error('Tệp PDF bị hỏng hoặc không đúng cấu trúc chuẩn PDF.');
    }

    throw new Error(msg.startsWith('Không thể') || msg.startsWith('Tệp') ? msg : `Không thể đọc tài liệu PDF: ${msg}`);
  } finally {
    if (opened) {
      await opened.cleanup();
    }
  }
}

/**
 * Renders a specific page to an HTML Canvas (used for OCR and page thumbnails).
 * Applies white background and cleans up page resources.
 */
export async function renderPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1.8
): Promise<HTMLCanvasElement> {
  const page = await pdfDoc.getPage(pageNumber);
  try {
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d', { alpha: false });

    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ Canvas 2D context.');
    }

    // Solid white background improves OCR accuracy
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
    }).promise;

    return canvas;
  } finally {
    page.cleanup();
  }
}

export interface ConvertPdfOptions {
  ocrLanguage?: OcrLanguage;
  forceOcr?: boolean;
  mode?: ConversionMode;
  includeImages?: boolean;
  preInspectedPages?: PdfPageInspection[];
  signal?: AbortSignal;
  onProgress?: (progress: PageProcessingProgress) => void;
}

export interface ConvertPdfResult {
  html: string;
  totalPages: number;
  processedPages: number;
  ocrPagesCount: number;
  nativePagesCount: number;
  blankPagesCount: number;
  extractedImagesCount: number;
  pageErrors: PdfPageError[];
  timing: ConversionPerformanceTiming;
}

interface PositionedTextRun {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
}

interface LineSegment {
  text: string;
  x: number;
  endX: number;
  fontSize: number;
  isBold: boolean;
  isItalic: boolean;
}

interface VisualLine {
  y: number;
  fontSize: number;
  segments: LineSegment[];
}

function buildVisualLines(
  runs: PositionedTextRun[]
): VisualLine[] {
  if (runs.length === 0) return [];

  // Sort top-to-bottom (increasing visualY), then left-to-right
  const sorted = [...runs].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: Array<{ y: number; fontSize: number; items: PositionedTextRun[] }> = [];

  for (const item of sorted) {
    const tol = Math.max(3, item.fontSize * 0.35);
    let line = lines.find((l) => Math.abs(l.y - item.y) <= tol);
    if (!line) {
      line = { y: item.y, fontSize: item.fontSize, items: [] };
      lines.push(line);
    } else {
      // Running average Y keeps baseline stable across multi-size runs
      line.fontSize = Math.max(line.fontSize, item.fontSize);
    }
    line.items.push(item);
  }

  lines.sort((a, b) => a.y - b.y);

  return lines
    .map((line) => {
      line.items.sort((a, b) => a.x - b.x);
      const segments: LineSegment[] = [];
      let currentSeg: {
        items: PositionedTextRun[];
        startX: number;
        endX: number;
        maxFont: number;
        boldChars: number;
        italicChars: number;
        totalChars: number;
      } | null = null;

      for (const item of line.items) {
        const cleanStr = sanitizeText(item.str);
        if (!cleanStr) continue;

        const itemEndX = item.x + item.width;

        if (!currentSeg) {
          currentSeg = {
            items: [item],
            startX: item.x,
            endX: itemEndX,
            maxFont: item.fontSize,
            boldChars: item.isBold ? cleanStr.trim().length : 0,
            italicChars: item.isItalic ? cleanStr.trim().length : 0,
            totalChars: cleanStr.trim().length,
          };
          continue;
        }

        const gap = item.x - currentSeg.endX;
        const columnSplitThreshold = Math.max(18, currentSeg.maxFont * 1.55);

        if (gap > columnSplitThreshold) {
          segments.push(finalizeSegment(currentSeg));
          currentSeg = {
            items: [item],
            startX: item.x,
            endX: itemEndX,
            maxFont: item.fontSize,
            boldChars: item.isBold ? cleanStr.trim().length : 0,
            italicChars: item.isItalic ? cleanStr.trim().length : 0,
            totalChars: cleanStr.trim().length,
          };
        } else {
          currentSeg.items.push(item);
          currentSeg.endX = Math.max(currentSeg.endX, itemEndX);
          currentSeg.maxFont = Math.max(currentSeg.maxFont, item.fontSize);
          const len = cleanStr.trim().length;
          currentSeg.totalChars += len;
          if (item.isBold) currentSeg.boldChars += len;
          if (item.isItalic) currentSeg.italicChars += len;
        }
      }

      if (currentSeg) {
        segments.push(finalizeSegment(currentSeg));
      }

      return {
        y: line.y,
        fontSize: line.fontSize,
        segments: segments.filter((s) => s.text.length > 0),
      };
    })
    .filter((l) => l.segments.length > 0);
}

function finalizeSegment(seg: {
  items: PositionedTextRun[];
  startX: number;
  endX: number;
  maxFont: number;
  boldChars: number;
  italicChars: number;
  totalChars: number;
}): LineSegment {
  let combined = '';
  let prev: PositionedTextRun | null = null;

  for (const item of seg.items) {
    const part = sanitizeText(item.str);
    if (!part) continue;

    if (prev) {
      const gap = item.x - (prev.x + prev.width);
      const spaceThreshold = Math.max(1.3, prev.fontSize * 0.2);
      const needsSpace =
        gap > spaceThreshold &&
        !/\s$/.test(combined) &&
        !/^\s/.test(part);

      combined += (needsSpace ? ' ' : '') + part;
    } else {
      combined = part;
    }
    prev = item;
  }

  const trimmed = combined.replace(/\s+/g, ' ').trim();
  return {
    text: trimmed,
    x: seg.startX,
    endX: seg.endX,
    fontSize: seg.maxFont,
    isBold: seg.totalChars > 0 && seg.boldChars / seg.totalChars >= 0.7,
    isItalic: seg.totalChars > 0 && seg.italicChars / seg.totalChars >= 0.7,
  };
}

function formatRunsToHtmlBlocks(
  runs: PositionedTextRun[],
  pageWidth: number,
  mode: ConversionMode
): string {
  const lines = buildVisualLines(runs);
  if (lines.length === 0) return '';

  const allFontSizes = lines
    .map((l) => l.fontSize)
    .filter((s) => s > 0)
    .sort((a, b) => a - b);
  // Use 45th-percentile median so large H1 titles do not inflate body paragraph thresholds
  const avgFontSize =
    allFontSizes.length > 0
      ? allFontSizes[Math.floor(allFontSizes.length * 0.45)]
      : 12;

  // Detect 2-column prose layout (both staggered-Y and same-Y two-column pages)
  const midX = pageWidth * 0.5;
  const threePlusColLines = lines.filter((l) => l.segments.length >= 3);

  const leftOnlyLines = lines.filter(
    (l) => l.segments.length === 1 && l.segments[0].endX < midX + 8
  );
  const rightOnlyLines = lines.filter(
    (l) => l.segments.length === 1 && l.segments[0].x > midX - 8
  );
  const twoColAlignedProseLines = lines.filter((l) => {
    if (l.segments.length !== 2) return false;
    const [leftSeg, rightSeg] = l.segments;
    const gutterGap = rightSeg.x - leftSeg.endX;
    const straddlesCenter =
      leftSeg.endX < midX + 24 &&
      rightSeg.x > midX - 24 &&
      gutterGap >= Math.max(20, pageWidth * 0.035);
    if (!straddlesCenter) return false;
    // Distinguish prose columns (multi-word/longer lines) from short key-value table cells
    const leftWords = leftSeg.text.split(/\s+/).length;
    const rightWords = rightSeg.text.split(/\s+/).length;
    return (
      (leftSeg.text.length >= 16 && rightSeg.text.length >= 16) ||
      (leftWords >= 3 && rightWords >= 3)
    );
  });

  const spanningLines = lines.filter((l) =>
    l.segments.some((s) => s.x < midX - 18 && s.endX > midX + 18)
  );

  const staggeredColEvidence =
    leftOnlyLines.length >= 3 && rightOnlyLines.length >= 3;
  const alignedColEvidence =
    twoColAlignedProseLines.length >= 3 && threePlusColLines.length === 0;

  const isTwoColumnProse =
    (staggeredColEvidence || alignedColEvidence) &&
    threePlusColLines.length <= 1 &&
    spanningLines.length <= Math.max(3, lines.length * 0.35);

  if (isTwoColumnProse) {
    const colLines = [
      ...leftOnlyLines,
      ...rightOnlyLines,
      ...twoColAlignedProseLines,
    ];
    const columnYs = colLines.map((l) => l.y);
    const colTopY = Math.min(...columnYs) - 3;
    const colBottomY = Math.max(...columnYs) + 3;

    // Estimate actual gutter midpoint from observed column boundaries
    const leftEdges = [
      ...leftOnlyLines.map((l) => l.segments[0].endX),
      ...twoColAlignedProseLines.map((l) => l.segments[0].endX),
    ];
    const rightEdges = [
      ...rightOnlyLines.map((l) => l.segments[0].x),
      ...twoColAlignedProseLines.map((l) => l.segments[1].x),
    ];
    const maxLeftEnd = leftEdges.length > 0 ? Math.max(...leftEdges) : midX - 10;
    const minRightStart = rightEdges.length > 0 ? Math.min(...rightEdges) : midX + 10;
    const splitX =
      minRightStart > maxLeftEnd ? (maxLeftEnd + minRightStart) / 2 : midX;

    const topRuns = runs.filter((r) => r.y < colTopY);
    const bottomRuns = runs.filter((r) => r.y > colBottomY);
    const middleRuns = runs.filter((r) => r.y >= colTopY && r.y <= colBottomY);
    const leftColRuns = middleRuns.filter((r) => r.x + r.width / 2 < splitX);
    const rightColRuns = middleRuns.filter((r) => r.x + r.width / 2 >= splitX);

    const chunks = [
      renderSingleFlowLines(buildVisualLines(topRuns), avgFontSize, mode),
      renderSingleFlowLines(buildVisualLines(leftColRuns), avgFontSize, mode),
      renderSingleFlowLines(buildVisualLines(rightColRuns), avgFontSize, mode),
      renderSingleFlowLines(buildVisualLines(bottomRuns), avgFontSize, mode),
    ].filter(Boolean);

    return chunks.join('\n');
  }

  return renderSingleFlowLines(lines, avgFontSize, mode);
}

function wrapInlineStyle(text: string, isBold: boolean, isItalic: boolean): string {
  const escaped = escapeHtml(text);
  if (isBold && isItalic) return `<strong><em>${escaped}</em></strong>`;
  if (isBold) return `<strong>${escaped}</strong>`;
  if (isItalic) return `<em>${escaped}</em>`;
  return escaped;
}

function renderSingleFlowLines(
  lines: VisualLine[],
  avgFontSize: number,
  mode: ConversionMode
): string {
  if (lines.length === 0) return '';

  const minLeftMargin = Math.min(...lines.map((l) => l.segments[0].x));
  const maxRightEdge = Math.max(
    ...lines.map((l) => l.segments[l.segments.length - 1].endX)
  );
  const flowWidth = Math.max(120, maxRightEdge - minLeftMargin);

  const blocks: string[] = [];
  let currentParagraph = '';
  let currentParaBold = false;
  let currentParaItalic = false;
  let lastLineY: number | null = null;
  let lastLineEndX = 0;
  let lastLineIndented = false;
  let bulletItems: string[] = [];
  let orderedItems: string[] = [];
  let tableRows: LineSegment[][] = [];

  const flushParagraph = () => {
    if (currentParagraph.trim()) {
      const content = wrapInlineStyle(
        currentParagraph.trim(),
        currentParaBold,
        currentParaItalic
      );
      blocks.push(`<p>${content}</p>`);
    }
    currentParagraph = '';
    currentParaBold = false;
    currentParaItalic = false;
  };

  const flushBullets = () => {
    if (bulletItems.length > 0) {
      blocks.push(
        `<ul>\n${bulletItems.map((item) => `  <li>${item}</li>`).join('\n')}\n</ul>`
      );
      bulletItems = [];
    }
  };

  const flushOrdered = () => {
    if (orderedItems.length > 0) {
      blocks.push(
        `<ol>\n${orderedItems.map((item) => `  <li>${item}</li>`).join('\n')}\n</ol>`
      );
      orderedItems = [];
    }
  };

  const flushTable = () => {
    if (tableRows.length > 0) {
      // Cluster X-start anchors across all rows so cells with missing columns align accurately
      const anchors: number[] = [];
      const allSegsSorted = tableRows
        .flat()
        .slice()
        .sort((a, b) => a.x - b.x);
      for (const seg of allSegsSorted) {
        const existingIdx = anchors.findIndex((ax) => Math.abs(ax - seg.x) <= 28);
        if (existingIdx === -1) {
          anchors.push(seg.x);
        }
      }
      anchors.sort((a, b) => a - b);

      const numCols = Math.max(anchors.length, ...tableRows.map((r) => r.length));
      const trHtml = tableRows
        .map((row, rowIdx) => {
          const grid: Array<{ text: string; isBold: boolean }> = Array.from(
            { length: numCols },
            () => ({ text: '', isBold: false })
          );

          for (const seg of row) {
            let bestCol = 0;
            let bestDist = Infinity;
            for (let c = 0; c < anchors.length; c++) {
              const d = Math.abs(anchors[c] - seg.x);
              if (d < bestDist) {
                bestDist = d;
                bestCol = c;
              }
            }
            if (grid[bestCol].text) {
              grid[bestCol].text += ' ' + seg.text;
              grid[bestCol].isBold = grid[bestCol].isBold && seg.isBold;
            } else {
              grid[bestCol] = { text: seg.text, isBold: seg.isBold };
            }
          }

          const cells = grid.map((cell) => {
            const cellText = cell.text ? escapeHtml(cell.text) : '';
            const tag = rowIdx === 0 && tableRows.length > 1 && cell.isBold ? 'th' : 'td';
            return `<${tag} style="border:1px solid #cbd5e1;padding:6px 10px;">${cellText}</${tag}>`;
          });
          return `<tr>${cells.join('')}</tr>`;
        })
        .join('\n');
      blocks.push(
        `<table style="width:100%;border-collapse:collapse;margin:10px 0;">\n${trHtml}\n</table>`
      );
      tableRows = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dy = lastLineY !== null ? line.y - lastLineY : 0;
    lastLineY = line.y;

    const lineStartX = line.segments[0].x;
    const lineEndX = line.segments[line.segments.length - 1].endX;
    const lineIsIndented = lineStartX > minLeftMargin + 16;

    const nextLine = i + 1 < lines.length ? lines[i + 1] : null;
    const isConnectedPrev = tableRows.length > 0 && dy <= avgFontSize * 3.2;
    const isConnectedNext =
      nextLine !== null &&
      nextLine.segments.length >= 3 &&
      nextLine.y - line.y <= avgFontSize * 3.2;

    // Detect table rows:
    // - >= 3 aligned column segments on any mode
    // - Mode 2 ('layout'): >= 2 segments separated by real column gap
    // - Adjacent/continuation row with >= 2 segments inside a 3+ col table (e.g. row with one blank cell)
    const isTableCandidate =
      line.segments.length >= 3 ||
      (mode === 'layout' && line.segments.length >= 2) ||
      (line.segments.length >= 2 && (isConnectedPrev || isConnectedNext));

    if (isTableCandidate) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      tableRows.push(line.segments);
      lastLineEndX = lineEndX;
      lastLineIndented = lineIsIndented;
      continue;
    }

    flushTable();

    // Merge line segments with space
    const lineText = line.segments.map((s) => s.text).join(' ').trim();
    if (!lineText) continue;

    const maxFont = Math.max(...line.segments.map((s) => s.fontSize));
    const lineIsBold = line.segments.every((s) => s.isBold);
    const lineIsItalic = line.segments.every((s) => s.isItalic);

    const isBullet = /^[•▪◦‣–-]\s+|^\*\s+/.test(lineText);
    const orderedMatch = lineText.match(/^(\d+[.)]|[a-zA-Z][.)])\s+(.+)$/);

    const isHeading =
      !isBullet &&
      !orderedMatch &&
      (maxFont > avgFontSize * 1.25 ||
        (lineText.length < 75 &&
          !lineText.endsWith('.') &&
          !lineText.endsWith(',') &&
          (maxFont >= avgFontSize * 1.12 ||
            (lineIsBold && lineText.length < 60 && dy > avgFontSize * 1.25))));

    if (isHeading) {
      flushParagraph();
      flushBullets();
      flushOrdered();
      const level = maxFont > avgFontSize * 1.55 ? 1 : 2;
      blocks.push(`<h${level}>${escapeHtml(lineText)}</h${level}>`);
    } else if (isBullet) {
      flushParagraph();
      flushOrdered();
      const cleaned = lineText.replace(/^[•▪◦‣–\-*]\s+/, '').trim();
      bulletItems.push(wrapInlineStyle(cleaned, lineIsBold, lineIsItalic));
    } else if (orderedMatch) {
      flushParagraph();
      flushBullets();
      orderedItems.push(wrapInlineStyle(orderedMatch[2].trim(), lineIsBold, lineIsItalic));
    } else {
      flushBullets();
      flushOrdered();

      const largeVerticalGap = dy > Math.max(avgFontSize * 1.65, line.fontSize * 1.55);
      const prevEndsSentence = /[.!?:…]$/.test(currentParagraph) && currentParagraph.length > 40;
      const prevWasShortIndentedLine =
        lastLineIndented &&
        lineIsIndented &&
        maxRightEdge - lastLineEndX > flowWidth * 0.28 &&
        !/[,;-]$/.test(currentParagraph);

      if (currentParagraph && (largeVerticalGap || prevEndsSentence || prevWasShortIndentedLine)) {
        flushParagraph();
      }

      if (!currentParagraph) {
        currentParagraph = lineText;
        currentParaBold = lineIsBold;
        currentParaItalic = lineIsItalic;
      } else {
        // Handle hyphenated word breaks at line end cleanly
        if (currentParagraph.endsWith('-') && !currentParagraph.endsWith(' -')) {
          currentParagraph = currentParagraph.slice(0, -1) + lineText;
        } else {
          currentParagraph += ' ' + lineText;
        }
        currentParaBold = currentParaBold && lineIsBold;
        currentParaItalic = currentParaItalic && lineIsItalic;
      }
    }
    lastLineEndX = lineEndX;
    lastLineIndented = lineIsIndented;
  }

  flushParagraph();
  flushBullets();
  flushOrdered();
  flushTable();

  return blocks.join('\n');
}

/**
 * Extracts and converts PDF pages into editable HTML for the Word editor.
 * - Validates PDF header immediately.
 * - Cleans up PDF.js page/document/canvas memory per page.
 * - Classifies native text vs scanned vs blank pages accurately.
 * - Supports rotated/landscape pages, multi-column layouts, lists, and tables.
 * - Reuses one local Tesseract OCR WebAssembly worker with live progress & abort.
 */
export async function convertPdfToEditableHtml(
  file: File,
  options: ConvertPdfOptions = {}
): Promise<ConvertPdfResult> {
  const tStart = performance.now();
  let loadPdfMs = 0;
  let extractTextMs = 0;
  let ocrMs = 0;
  let buildDocMs = 0;

  const tLoadStart = performance.now();
  options.onProgress?.({
    currentPage: 0,
    totalPages: 0,
    mode: 'reading',
    stage: 'loading',
    message: 'Đang kiểm tra và nạp tài liệu PDF vào bộ nhớ...',
    percent: 5,
  });

  const arrayBuffer = await file.arrayBuffer();
  if (options.signal?.aborted) {
    throw new Error('Tác vụ chuyển đổi đã được hủy.');
  }

  let opened: OpenedPdf;
  try {
    opened = await openPdfDocument(new Uint8Array(arrayBuffer), options.signal, 60000);
  } catch (err: unknown) {
    const errObj = err as { name?: string; message?: string };
    const name = errObj?.name || '';
    const msg = errObj?.message || String(err);

    if (name === 'PasswordException' || msg.toLowerCase().includes('password')) {
      throw new Error(
        'Tệp PDF này đã được khóa bằng mật khẩu. Vui lòng mở khóa mật khẩu trước khi chuyển sang Word.'
      );
    }
    throw err;
  }

  const { pdfDoc } = opened;
  const totalPages = pdfDoc.numPages;
  loadPdfMs = Math.round(performance.now() - tLoadStart);

  let ocrPagesCount = 0;
  let nativePagesCount = 0;
  let blankPagesCount = 0;
  let processedPages = 0;
  let extractedImagesCount = 0;
  let ocrSession: OcrSession | null = null;
  let ocrInitError: string | null = null;
  const pageHtmlChunks: string[] = [];
  const pageErrors: PdfPageError[] = [];
  const mode = options.mode || 'fast';
  const includeImages = options.includeImages !== false;
  const preInspectedMap = new Map<number, PdfPageInspection>();
  if (options.preInspectedPages) {
    for (const info of options.preInspectedPages) {
      preInspectedMap.set(info.pageNumber, info);
    }
  }

  try {
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      if (options.signal?.aborted) {
        throw new Error('Tác vụ chuyển đổi đã được hủy theo yêu cầu của bạn.');
      }

      let page: pdfjsLib.PDFPageProxy | null = null;
      let pageHtml = '';
      let activeStage: 'extracting' | 'ocr' = 'extracting';

      try {
        page = await withTimeoutAndAbort(
          pdfDoc.getPage(pageNum),
          20000,
          `Quá thời gian nạp trang ${pageNum}/${totalPages}.`,
          options.signal
        );

        const viewport = page.getViewport({ scale: 1 });
        const textContent = await withTimeoutAndAbort(
          page.getTextContent(),
          25000,
          `Quá thời gian đọc nội dung văn bản trang ${pageNum}/${totalPages}.`,
          options.signal
        );

        const rawItems = textContent.items as Array<{
          str?: string;
          transform?: number[];
          width?: number;
          height?: number;
          fontName?: string;
        }>;
        const styles = (textContent as unknown as {
          styles?: Record<string, { fontFamily?: string }>;
        }).styles || {};

        const rawText = rawItems.map((it) => it.str || '').join(' ').trim();
        const meaningfulChars = countMeaningfulChars(rawText);
        const preInfo = preInspectedMap.get(pageNum);
        const hasImages = options.forceOcr
          ? true
          : preInfo
          ? preInfo.hasImages
          : await pageHasPaintedImages(page, options.signal);

        const isBlank = !options.forceOcr && meaningfulChars === 0 && !hasImages;
        const hasNativeText =
          !options.forceOcr &&
          (meaningfulChars >= 25 || (meaningfulChars >= 8 && !hasImages));

        if (isBlank) {
          blankPagesCount++;
          processedPages++;
          options.onProgress?.({
            currentPage: pageNum,
            totalPages,
            mode: 'reading',
            stage: 'extracting',
            message: `Trang ${pageNum}/${totalPages} trống — bỏ qua...`,
            percent: Math.round((pageNum / totalPages) * 90),
            hasOcrPages: ocrPagesCount > 0,
          });
          pageHtml = '<p><em>(Trang trống)</em></p>';
        } else if (hasNativeText) {
          // --- FAST PATH: Native Text Extraction with Coordinate Transform ---
          activeStage = 'extracting';
          nativePagesCount++;
          const tExtractStart = performance.now();

          options.onProgress?.({
            currentPage: pageNum,
            totalPages,
            mode: 'reading',
            stage: 'extracting',
            message: `Đang trích xuất văn bản số trang ${pageNum}/${totalPages}...`,
            percent: Math.round(((pageNum - 0.3) / totalPages) * 90),
            hasOcrPages: ocrPagesCount > 0,
          });

          // Measure whether rotated page text runs upright or sideways in the rotated viewport
          let effectiveViewport = viewport;
          if (page.rotate % 360 !== 0) {
            let uprightCount = 0;
            let sidewaysCount = 0;
            for (const item of rawItems) {
              if (!item.str || !item.str.trim() || !item.transform || item.transform.length < 6) continue;
              const testTx = pdfjsLib.Util.transform(viewport.transform, item.transform);
              if (Math.abs(testTx[1]) > Math.abs(testTx[0]) * 1.2) {
                sidewaysCount++;
              } else {
                uprightCount++;
              }
            }
            if (sidewaysCount > uprightCount) {
              effectiveViewport = page.getViewport({ scale: 1, rotation: 0 });
            }
          }

          const runs: PositionedTextRun[] = [];
          for (const item of rawItems) {
            if (!item.str || !item.transform || item.transform.length < 6) continue;
            // Skip PDF.js synthetic whitespace runs (e.g. " " with huge width spanning table columns)
            if (item.str.trim().length === 0) continue;

            const tx = pdfjsLib.Util.transform(effectiveViewport.transform, item.transform);
            const fontSize = Math.max(
              4,
              Math.hypot(tx[0], tx[1]) || Math.hypot(tx[2], tx[3]) || 12
            );
            const fontName = item.fontName || '';
            const fontFamily = styles[fontName]?.fontFamily || '';
            const fontMeta = `${fontName} ${fontFamily}`.toLowerCase();

            runs.push({
              str: item.str,
              x: tx[4],
              y: tx[5],
              width: Math.max(0, item.width || 0),
              fontSize,
              isBold: /bold|black|heavy|semibold|demi|700|800|900/.test(fontMeta),
              isItalic: /italic|oblique|slant/.test(fontMeta),
            });
          }

          let extractedHtml =
            formatRunsToHtmlBlocks(runs, effectiveViewport.width, mode) ||
            '<p><em>(Không tìm thấy nội dung chữ trên trang này)</em></p>';

          // Preserve embedded raster images on mixed native-text pages when running in browser
          if (includeImages && hasImages) {
            const imgBlocks = await extractEmbeddedPageImages(page, pageNum, options.signal, 4);
            if (imgBlocks.length > 0) {
              extractedImagesCount += imgBlocks.length;
              extractedHtml += '\n' + imgBlocks.join('\n');
            }
          }

          pageHtml = extractedHtml;
          processedPages++;
          extractTextMs += Math.round(performance.now() - tExtractStart);
        } else {
          // --- SCANNED PAGE PATH: Local OCR with Reused Worker Session ---
          activeStage = 'ocr';
          ocrPagesCount++;
          const tOcrStart = performance.now();

          options.onProgress?.({
            currentPage: pageNum,
            totalPages,
            mode: 'ocr',
            stage: 'ocr',
            message: `Trang ${pageNum}/${totalPages} là ảnh quét — Đang chuẩn bị OCR...`,
            percent: Math.round(((pageNum - 0.7) / totalPages) * 90),
            hasOcrPages: true,
          });

          if (ocrInitError) {
            throw new Error(ocrInitError);
          }

          if (!ocrSession) {
            try {
              ocrSession = await createOcrSession(
                options.ocrLanguage || 'vie+eng',
                (status) => {
                  options.onProgress?.({
                    currentPage: pageNum,
                    totalPages,
                    mode: 'ocr',
                    stage: 'ocr',
                    message: `Trang ${pageNum}/${totalPages}: ${status}`,
                    percent: Math.round(((pageNum - 0.8) / totalPages) * 90),
                    hasOcrPages: true,
                  });
                },
                options.signal
              );
            } catch (initErr) {
              if (options.signal?.aborted) throw initErr;
              ocrInitError =
                initErr instanceof Error ? initErr.message : String(initErr);
              throw initErr;
            }
          }

          if (options.signal?.aborted) {
            throw new Error('Tác vụ chuyển đổi đã được hủy.');
          }

          // Adaptive OCR scale: targets ~2100px crisp text while capping memory at 2600px
          const maxDim = Math.max(viewport.width, viewport.height, 1);
          const adaptiveScale = Math.min(2.6, Math.max(1.5, 2100 / maxDim));
          const cappedScale = Math.min(adaptiveScale, 2600 / maxDim);

          const ocrViewport = page.getViewport({ scale: cappedScale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.floor(ocrViewport.width));
          canvas.height = Math.max(1, Math.floor(ocrViewport.height));
          const ctx = canvas.getContext('2d', { alpha: false });

          if (!ctx) {
            throw new Error('Trình duyệt không đủ bộ nhớ để tạo Canvas nhận dạng OCR.');
          }

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          try {
            const renderTask = page.render({
              canvasContext: ctx,
              viewport: ocrViewport,
            });
            await withTimeoutAndAbort(
              renderTask.promise,
              35000,
              `Quá thời gian dựng ảnh trang ${pageNum}/${totalPages} để chạy OCR.`,
              options.signal,
              () => {
                try {
                  renderTask.cancel();
                } catch {
                  // ignore
                }
              }
            );

            const ocrText = await ocrSession.recognize(
              canvas,
              (p) => {
                options.onProgress?.({
                  currentPage: pageNum,
                  totalPages,
                  mode: 'ocr',
                  stage: 'ocr',
                  message: `Trang ${pageNum}/${totalPages} (OCR): ${p.status}`,
                  percent: Math.round(((pageNum - 1 + p.progress) / totalPages) * 90),
                  hasOcrPages: true,
                });
              },
              options.signal
            );

            const ocrLines = ocrText
              .split('\n')
              .map((l) => sanitizeText(l).trim())
              .filter((l) => l.length > 0);

            const ocrParagraphs = ocrLines.map((line) => {
              if (
                line.length < 55 &&
                (line.toUpperCase() === line || line.endsWith(':'))
              ) {
                return `<h2>${escapeHtml(line)}</h2>`;
              }
              return `<p>${escapeHtml(line)}</p>`;
            });

            pageHtml =
              ocrParagraphs.join('\n') ||
              '<p><em>(Trang quét không có nội dung chữ rõ ràng)</em></p>';
            processedPages++;
          } finally {
            // Release canvas RAM immediately after OCR finishes or fails
            canvas.width = 0;
            canvas.height = 0;
          }

          ocrMs += Math.round(performance.now() - tOcrStart);
        }
      } catch (pageErr: unknown) {
        const errMsg = pageErr instanceof Error ? pageErr.message : String(pageErr);
        if (options.signal?.aborted || errMsg.includes('đã được hủy')) {
          throw new Error('Tác vụ chuyển đổi đã được hủy theo yêu cầu của bạn.');
        }

        pageErrors.push({
          pageNumber: pageNum,
          stage: activeStage,
          message: errMsg,
        });
        pageHtml = `<p style="color:#b91c1c;"><em>[Không thể chuyển đổi trang ${pageNum}: ${escapeHtml(errMsg)}]</em></p>`;
      } finally {
        try {
          page?.cleanup();
        } catch {
          // ignore cleanup errors
        }
      }

      pageHtmlChunks.push(pageHtml);

      if (pageNum < totalPages) {
        pageHtmlChunks.push(
          `<div class="page-break" style="margin: 24px 0; border-top: 2px dashed #94a3b8; text-align: center; color: #64748b; font-size: 12px; padding-top: 4px; user-select: none;">— Ngắt trang ${pageNum + 1} —</div>`
        );
      }

      // Yield briefly to UI thread on large multi-page PDFs
      if (pageNum % 5 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }
  } finally {
    if (ocrSession) {
      await ocrSession.terminate();
      ocrSession = null;
    }
    await opened.cleanup();
  }

  // If every single page failed, surface the error directly instead of returning an error-only document
  if (totalPages > 0 && processedPages === 0 && pageErrors.length > 0) {
    const first = pageErrors[0];
    throw new Error(
      `Không thể xử lý tài liệu PDF (lỗi từ trang ${first.pageNumber}: ${first.message}).`
    );
  }

  const tBuildStart = performance.now();
  options.onProgress?.({
    currentPage: totalPages,
    totalPages,
    mode: 'formatting',
    stage: 'building',
    message: 'Đang hoàn tất cấu trúc văn bản Word...',
    percent: 96,
    hasOcrPages: ocrPagesCount > 0,
  });

  const fullHtml =
    pageHtmlChunks.join('\n').trim() ||
    '<p><em>(Tài liệu không chứa nội dung văn bản)</em></p>';

  buildDocMs = Math.round(performance.now() - tBuildStart);
  const totalMs = Math.round(performance.now() - tStart);

  options.onProgress?.({
    currentPage: totalPages,
    totalPages,
    mode: 'formatting',
    stage: 'building',
    message: `Hoàn tất chuyển đổi trong ${(totalMs / 1000).toFixed(2)}s!`,
    percent: 100,
    hasOcrPages: ocrPagesCount > 0,
  });

  return {
    html: fullHtml,
    totalPages,
    processedPages,
    ocrPagesCount,
    nativePagesCount,
    blankPagesCount,
    extractedImagesCount,
    pageErrors,
    timing: {
      loadPdfMs,
      extractTextMs,
      ocrMs,
      buildDocMs,
      totalMs,
      ocrPagesRun: ocrPagesCount,
      nativePagesRun: nativePagesCount,
      blankPagesSkipped: blankPagesCount,
      errorPagesCount: pageErrors.length,
    },
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Merge multiple PDF files into one.
 */
export async function mergePdfFiles(
  files: File[],
  onProgress?: (progress: number) => void
): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const arrayBuffer = await file.arrayBuffer();
    const pdfToMerge = await PDFDocument.load(arrayBuffer);
    const copiedPages = await mergedPdf.copyPages(pdfToMerge, pdfToMerge.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));

    onProgress?.(Math.round(((i + 1) / files.length) * 100));
  }

  return await mergedPdf.save();
}

/**
 * Split a PDF file by parsed page ranges (e.g. "1-3, 5, 8-10").
 */
export async function splitPdfFile(
  file: File,
  rangeStr: string,
  onProgress?: (msg: string) => void
): Promise<Uint8Array> {
  const arrayBuffer = await file.arrayBuffer();
  const sourcePdf = await PDFDocument.load(arrayBuffer);
  const totalPages = sourcePdf.getPageCount();

  const targetIndices = parsePageRanges(rangeStr, totalPages);
  if (targetIndices.length === 0) {
    throw new Error('Không có trang nào hợp lệ trong khoảng trang đã chọn.');
  }

  onProgress?.(`Đang trích xuất ${targetIndices.length} trang...`);

  const newPdf = await PDFDocument.create();
  const copiedPages = await newPdf.copyPages(sourcePdf, targetIndices);
  copiedPages.forEach((page) => newPdf.addPage(page));

  return await newPdf.save();
}

/**
 * Helper to parse range string like "1-3, 5, 8-10" into 0-indexed page indices.
 */
export function parsePageRanges(rangeStr: string, maxPages: number): number[] {
  const indicesSet = new Set<number>();
  const parts = rangeStr.split(/[,;\s]+/).map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [startStr, endStr] = part.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (!isNaN(start) && !isNaN(end)) {
        const from = Math.max(1, Math.min(start, end));
        const to = Math.min(maxPages, Math.max(start, end));
        for (let p = from; p <= to; p++) {
          indicesSet.add(p - 1);
        }
      }
    } else {
      const pageNum = parseInt(part, 10);
      if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= maxPages) {
        indicesSet.add(pageNum - 1);
      }
    }
  }

  return Array.from(indicesSet).sort((a, b) => a - b);
}

/**
 * Organize PDF: reorder, rotate individual pages, delete pages.
 */
export async function organizePdfPages(
  file: File,
  pagesConfig: Array<{ originalIndex: number; rotationDelta: number; isDeleted: boolean }>
): Promise<Uint8Array> {
  const arrayBuffer = await file.arrayBuffer();
  const sourcePdf = await PDFDocument.load(arrayBuffer);
  const newPdf = await PDFDocument.create();

  const activePages = pagesConfig.filter((p) => !p.isDeleted);
  if (activePages.length === 0) {
    throw new Error('Bạn không thể xóa toàn bộ các trang.');
  }

  const indicesToCopy = activePages.map((p) => p.originalIndex);
  const copiedPages = await newPdf.copyPages(sourcePdf, indicesToCopy);

  activePages.forEach((config, idx) => {
    const page = copiedPages[idx];
    const currentRotation = page.getRotation().angle;
    const newAngle = (currentRotation + config.rotationDelta) % 360;
    page.setRotation(degrees(newAngle));
    newPdf.addPage(page);
  });

  return await newPdf.save();
}

export interface WatermarkOptions {
  text: string;
  opacity: number;
  fontSize: number;
  colorHex: string;
  angle: number;
  allPages: boolean;
  selectedPages?: number[];
}

export function renderWatermarkCanvasToPng(
  text: string,
  fontSize: number,
  colorHex: string
): Uint8Array {
  if (typeof document === 'undefined') return new Uint8Array();

  const canvas = document.createElement('canvas');
  const scale = 2;
  const pxSize = Math.max(16, fontSize * scale);
  const fontStr = `bold ${pxSize}px "Inter", "Be Vietnam Pro", "Segoe UI", -apple-system, sans-serif`;

  const ctx = canvas.getContext('2d');
  if (!ctx) return new Uint8Array();

  ctx.font = fontStr;
  const metrics = ctx.measureText(text || 'WATERMARK');
  const textWidth = Math.ceil(metrics.width);
  const textHeight = Math.ceil(pxSize * 1.35);

  canvas.width = Math.max(20, textWidth + 40);
  canvas.height = Math.max(20, textHeight + 20);

  const ctx2 = canvas.getContext('2d');
  if (!ctx2) return new Uint8Array();

  ctx2.clearRect(0, 0, canvas.width, canvas.height);
  ctx2.font = fontStr;
  ctx2.textAlign = 'center';
  ctx2.textBaseline = 'middle';
  ctx2.fillStyle = colorHex || '#94a3b8';
  ctx2.fillText(text || 'WATERMARK', canvas.width / 2, canvas.height / 2);

  const dataUrl = canvas.toDataURL('image/png');
  const base64 = dataUrl.split(',')[1];
  if (!base64) return new Uint8Array();

  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function addWatermarkToPdf(
  file: File,
  options: WatermarkOptions
): Promise<Uint8Array> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  if (pages.length === 0) {
    throw new Error('Tài liệu PDF không có trang nào để đóng dấu.');
  }

  const watermarkPngBytes = renderWatermarkCanvasToPng(
    options.text.trim() || 'WATERMARK',
    options.fontSize || 36,
    options.colorHex || '#94a3b8'
  );

  if (watermarkPngBytes.length === 0) {
    throw new Error('Không thể tạo hình ảnh con dấu bản quyền trên canvas.');
  }

  const watermarkImg = await pdfDoc.embedPng(watermarkPngBytes);
  const drawWidth = watermarkImg.width / 2;
  const drawHeight = watermarkImg.height / 2;

  pages.forEach((page, index) => {
    const pageNum = index + 1;
    if (!options.allPages && options.selectedPages && !options.selectedPages.includes(pageNum)) {
      return;
    }

    const { width, height } = page.getSize();
    const pageRot = (page.getRotation().angle || 0) % 360;

    const effectiveAngle = (options.angle + pageRot) % 360;
    const rad = (effectiveAngle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const offsetX = (drawWidth / 2) * cos - (drawHeight / 2) * sin;
    const offsetY = (drawWidth / 2) * sin + (drawHeight / 2) * cos;

    const x = width / 2 - offsetX;
    const y = height / 2 - offsetY;

    page.drawImage(watermarkImg, {
      x,
      y,
      width: drawWidth,
      height: drawHeight,
      opacity: Math.max(0.04, Math.min(1, options.opacity ?? 0.25)),
      rotate: degrees(effectiveAngle),
    });
  });

  return await pdfDoc.save();
}

export interface PageNumberOptions {
  position: 'bottom-center' | 'bottom-right' | 'top-right' | 'top-center';
  format: 'n' | 'n-of-total' | 'page-n' | 'page-n-of-total';
  startFrom: number;
  fontSize: number;
  margin: number;
}

export async function addPageNumbersToPdf(
  file: File,
  options: PageNumberOptions
): Promise<Uint8Array> {
  const arrayBuffer = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(arrayBuffer);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();
  const total = pages.length;

  pages.forEach((page, index) => {
    const pageNum = index + options.startFrom;
    let label = `${pageNum}`;

    if (options.format === 'n-of-total') {
      label = `${pageNum} / ${total}`;
    } else if (options.format === 'page-n') {
      label = `Trang ${pageNum}`;
    } else if (options.format === 'page-n-of-total') {
      label = `Trang ${pageNum} / ${total}`;
    }

    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(label, options.fontSize);
    let x = width / 2 - textWidth / 2;
    let y = options.margin;

    if (options.position === 'bottom-right') {
      x = width - textWidth - options.margin;
      y = options.margin;
    } else if (options.position === 'top-right') {
      x = width - textWidth - options.margin;
      y = height - options.margin - options.fontSize;
    } else if (options.position === 'top-center') {
      x = width / 2 - textWidth / 2;
      y = height - options.margin - options.fontSize;
    }

    try {
      page.drawText(label, {
        x,
        y,
        size: options.fontSize,
        font,
        color: rgb(0.3, 0.3, 0.3),
      });
    } catch {
      const safeLabel = label.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      page.drawText(safeLabel, {
        x,
        y,
        size: options.fontSize,
        font,
        color: rgb(0.3, 0.3, 0.3),
      });
    }
  });

  return await pdfDoc.save();
}

export interface ImageToPdfOptions {
  pageSize: 'A4' | 'Letter' | 'FitImage';
  orientation: 'portrait' | 'landscape' | 'auto';
  margin: number;
}

export async function imagesToPdf(
  imageFiles: File[],
  options: ImageToPdfOptions
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();

  const A4_PORTRAIT: [number, number] = [595.28, 841.89];
  const A4_LANDSCAPE: [number, number] = [841.89, 595.28];

  for (const imgFile of imageFiles) {
    const arrayBuffer = await imgFile.arrayBuffer();
    const isPng = imgFile.type === 'image/png' || imgFile.name.toLowerCase().endsWith('.png');

    let embeddedImg;
    if (isPng) {
      embeddedImg = await pdfDoc.embedPng(arrayBuffer);
    } else {
      embeddedImg = await pdfDoc.embedJpg(arrayBuffer);
    }

    const imgWidth = embeddedImg.width;
    const imgHeight = embeddedImg.height;

    let pageWidth: number;
    let pageHeight: number;

    if (options.pageSize === 'FitImage') {
      pageWidth = imgWidth + options.margin * 2;
      pageHeight = imgHeight + options.margin * 2;
    } else {
      const isImgLandscape = imgWidth > imgHeight;
      if (options.orientation === 'auto') {
        [pageWidth, pageHeight] = isImgLandscape ? A4_LANDSCAPE : A4_PORTRAIT;
      } else if (options.orientation === 'landscape') {
        [pageWidth, pageHeight] = A4_LANDSCAPE;
      } else {
        [pageWidth, pageHeight] = A4_PORTRAIT;
      }
    }

    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    const availableWidth = pageWidth - options.margin * 2;
    const availableHeight = pageHeight - options.margin * 2;
    const scale = Math.min(availableWidth / imgWidth, availableHeight / imgHeight);

    const drawWidth = imgWidth * scale;
    const drawHeight = imgHeight * scale;

    const x = options.margin + (availableWidth - drawWidth) / 2;
    const y = options.margin + (availableHeight - drawHeight) / 2;

    page.drawImage(embeddedImg, {
      x,
      y,
      width: drawWidth,
      height: drawHeight,
    });
  }

  return await pdfDoc.save();
}

/**
 * Extract raw text from a PDF file with full resource cleanup.
 */
export async function extractRawTextFromPdf(
  file: File,
  onProgress?: (progress: number) => void
): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const opened = await openPdfDocument(new Uint8Array(arrayBuffer), undefined, 45000);

  try {
    const { pdfDoc } = opened;
    const numPages = pdfDoc.numPages;
    const textChunks: string[] = [];

    for (let i = 1; i <= numPages; i++) {
      const page = await pdfDoc.getPage(i);
      try {
        const content = await page.getTextContent();
        const pageText = sanitizeText(
          content.items
            .map((it: unknown) => (it as { str?: string }).str || '')
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
        );

        textChunks.push(`--- Trang ${i} ---\n${pageText}\n`);
        onProgress?.(Math.round((i / numPages) * 100));
      } finally {
        page.cleanup();
      }
    }

    return textChunks.join('\n');
  } finally {
    await opened.cleanup();
  }
}
