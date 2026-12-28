/**
 * Service to generate real editable Microsoft Word (.docx) files client-side using 'docx' v9.
 * Preserves headings, paragraphs, bold, italic, underline, strikethrough, font family, font size,
 * text colors (hex & rgb), alignments, bullet/ordered lists, normalized multi-column tables,
 * embedded images (ImageRun from data:image/*), and page breaks with strict XML 1.0 sanitization.
 */
import {
  Document,
  Paragraph,
  TextRun,
  ImageRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  Packer,
  PageBreak,
} from 'docx';

interface TextFormat {
  bold?: boolean;
  italics?: boolean;
  underline?: boolean;
  strike?: boolean;
  color?: string;
  sizePt?: number;
  font?: string;
}

type InlineRunChild = TextRun | ImageRun;

const XML_INVALID_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

export function sanitizeXmlText(text: string): string {
  return (text || '').normalize('NFC').replace(XML_INVALID_RE, '');
}

function normalizeColorToHex6(rawColor: string): string | undefined {
  const c = (rawColor || '').trim().toLowerCase();
  if (!c) return undefined;

  if (c.startsWith('#')) {
    const hex = c.slice(1);
    if (/^[0-9a-f]{6}$/i.test(hex)) return hex.toUpperCase();
    if (/^[0-9a-f]{3}$/i.test(hex)) {
      return hex
        .split('')
        .map((ch) => ch + ch)
        .join('')
        .toUpperCase();
    }
    return undefined;
  }

  const rgbMatch = c.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/);
  if (rgbMatch) {
    const toHex = (n: string) =>
      Math.max(0, Math.min(255, parseInt(n, 10)))
        .toString(16)
        .padStart(2, '0')
        .toUpperCase();
    return `${toHex(rgbMatch[1])}${toHex(rgbMatch[2])}${toHex(rgbMatch[3])}`;
  }

  return undefined;
}

function parseFontSizePt(rawSize: string): number | undefined {
  const s = (rawSize || '').trim().toLowerCase();
  if (!s) return undefined;
  if (s.endsWith('pt')) {
    const val = parseFloat(s);
    return !isNaN(val) && val > 0 ? Math.round(val) : undefined;
  }
  if (s.endsWith('px')) {
    const px = parseFloat(s);
    return !isNaN(px) && px > 0 ? Math.max(8, Math.round(px * 0.75)) : undefined;
  }
  const num = parseFloat(s);
  return !isNaN(num) && num > 0 ? Math.round(num) : undefined;
}

function mapExecCommandFontSize(sizeAttr: string): number | undefined {
  switch (sizeAttr.trim()) {
    case '1':
      return 8;
    case '2':
      return 10;
    case '3':
      return 12;
    case '4':
      return 14;
    case '5':
      return 18;
    case '6':
      return 24;
    case '7':
      return 32;
    default:
      return undefined;
  }
}

function decodeBase64Bytes(b64: string): Uint8Array | null {
  try {
    const cleaned = b64.replace(/\s+/g, '');
    if (typeof atob === 'function') {
      const bin = atob(cleaned);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i);
      }
      return out;
    }
    if (typeof Buffer !== 'undefined') {
      return new Uint8Array(Buffer.from(cleaned, 'base64'));
    }
    return null;
  } catch {
    return null;
  }
}

function sniffRasterDimensions(
  bytes: Uint8Array,
  type: 'png' | 'jpg' | 'gif' | 'bmp'
): { width: number; height: number } | null {
  try {
    if (type === 'png' && bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const w = view.getUint32(16, false);
      const h = view.getUint32(20, false);
      if (w > 0 && h > 0) return { width: w, height: h };
    }
    if (type === 'jpg' && bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < bytes.length) {
        if (bytes[offset] !== 0xff) {
          offset++;
          continue;
        }
        const marker = bytes[offset + 1];
        if (
          marker === 0xc0 ||
          marker === 0xc1 ||
          marker === 0xc2 ||
          marker === 0xc3
        ) {
          const h = (bytes[offset + 5] << 8) | bytes[offset + 6];
          const w = (bytes[offset + 7] << 8) | bytes[offset + 8];
          if (w > 0 && h > 0) return { width: w, height: h };
          break;
        }
        const segLen = (bytes[offset + 2] << 8) | bytes[offset + 3];
        if (segLen < 2) break;
        offset += 2 + segLen;
      }
    }
  } catch {
    // fallback to attribute or default dimensions
  }
  return null;
}

function parseImageElementToRun(
  imgEl: HTMLElement,
  maxWidthPx = 540,
  maxHeightPx = 680
): ImageRun | null {
  const src = (imgEl.getAttribute('src') || '').trim();
  const dataMatch = /^data:image\/(png|jpeg|jpg|gif|bmp);base64,(.+)$/i.exec(src);
  if (!dataMatch) return null;

  const rawType = dataMatch[1].toLowerCase();
  const imgType: 'png' | 'jpg' | 'gif' | 'bmp' =
    rawType === 'jpeg' || rawType === 'jpg'
      ? 'jpg'
      : rawType === 'gif'
      ? 'gif'
      : rawType === 'bmp'
      ? 'bmp'
      : 'png';

  const bytes = decodeBase64Bytes(dataMatch[2]);
  if (!bytes || bytes.length < 16) return null;

  const attrW =
    parseFloat(imgEl.getAttribute('data-width') || imgEl.getAttribute('width') || '') || 0;
  const attrH =
    parseFloat(imgEl.getAttribute('data-height') || imgEl.getAttribute('height') || '') || 0;
  const sniffed = sniffRasterDimensions(bytes, imgType);

  let width = attrW > 0 ? attrW : sniffed?.width || 420;
  let height = attrH > 0 ? attrH : sniffed?.height || 260;

  if (width > maxWidthPx) {
    const ratio = maxWidthPx / width;
    width = maxWidthPx;
    height = height * ratio;
  }
  if (height > maxHeightPx) {
    const ratio = maxHeightPx / height;
    height = maxHeightPx;
    width = width * ratio;
  }

  return new ImageRun({
    type: imgType,
    data: bytes,
    transformation: {
      width: Math.max(24, Math.round(width)),
      height: Math.max(24, Math.round(height)),
    },
  });
}

function parseInlineNodes(
  node: Node,
  currentFormat: TextFormat = {},
  maxImgWidthPx = 540
): InlineRunChild[] {
  const runs: InlineRunChild[] = [];

  for (let i = 0; i < node.childNodes.length; i++) {
    const child = node.childNodes[i];

    if (child.nodeType === Node.TEXT_NODE) {
      const text = sanitizeXmlText(child.textContent || '');
      if (text.length > 0) {
        runs.push(
          new TextRun({
            text,
            bold: currentFormat.bold,
            italics: currentFormat.italics,
            underline: currentFormat.underline ? {} : undefined,
            strike: currentFormat.strike,
            color: currentFormat.color,
            size: (currentFormat.sizePt || 12) * 2,
            font: currentFormat.font,
          })
        );
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as HTMLElement;
      const tagName = el.tagName.toLowerCase();

      if (tagName === 'img') {
        const imgRun = parseImageElementToRun(el, maxImgWidthPx);
        if (imgRun) runs.push(imgRun);
        continue;
      }

      const newFormat: TextFormat = { ...currentFormat };

      if (tagName === 'strong' || tagName === 'b') newFormat.bold = true;
      if (tagName === 'em' || tagName === 'i') newFormat.italics = true;
      if (tagName === 'u') newFormat.underline = true;
      if (tagName === 's' || tagName === 'strike' || tagName === 'del') newFormat.strike = true;

      if (tagName === 'font') {
        const face = el.getAttribute('face');
        const color = el.getAttribute('color');
        const sizeAttr = el.getAttribute('size');
        if (face) newFormat.font = face.split(',')[0].replace(/['"]/g, '').trim();
        if (color) newFormat.color = normalizeColorToHex6(color) || newFormat.color;
        if (sizeAttr) newFormat.sizePt = mapExecCommandFontSize(sizeAttr) || newFormat.sizePt;
      }

      if (el.style?.fontWeight === 'bold' || parseInt(el.style?.fontWeight || '0', 10) >= 600) {
        newFormat.bold = true;
      }
      if (el.style?.fontStyle === 'italic') {
        newFormat.italics = true;
      }
      if (el.style?.textDecoration && el.style.textDecoration.includes('underline')) {
        newFormat.underline = true;
      }
      if (el.style?.color) {
        const parsedHex = normalizeColorToHex6(el.style.color);
        if (parsedHex) newFormat.color = parsedHex;
      }
      if (el.style?.fontSize) {
        const pt = parseFontSizePt(el.style.fontSize);
        if (pt) newFormat.sizePt = pt;
      }
      if (el.style?.fontFamily) {
        newFormat.font = el.style.fontFamily.split(',')[0].replace(/['"]/g, '').trim();
      }

      if (tagName === 'br') {
        runs.push(new TextRun({ text: '', break: 1 }));
      } else {
        runs.push(...parseInlineNodes(el, newFormat, maxImgWidthPx));
      }
    }
  }

  return runs;
}

function getAlignment(el: HTMLElement): (typeof AlignmentType)[keyof typeof AlignmentType] {
  const alignStyle = el.style?.textAlign || el.getAttribute('align') || '';
  if (alignStyle === 'center' || el.classList?.contains('text-center')) {
    return AlignmentType.CENTER;
  }
  if (alignStyle === 'right' || el.classList?.contains('text-right')) {
    return AlignmentType.RIGHT;
  }
  if (alignStyle === 'justify' || el.classList?.contains('text-justify')) {
    return AlignmentType.JUSTIFIED;
  }
  return AlignmentType.LEFT;
}

const BLOCK_TAG_NAMES = new Set([
  'p',
  'div',
  'figure',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'table',
  'ul',
  'ol',
  'hr',
  'blockquote',
]);

function hasBlockChildElements(el: HTMLElement): boolean {
  for (let i = 0; i < el.children.length; i++) {
    if (BLOCK_TAG_NAMES.has(el.children[i].tagName.toLowerCase())) {
      return true;
    }
  }
  return false;
}

function appendElementToDocChildren(
  el: HTMLElement,
  docChildren: (Paragraph | Table)[],
  defaultFormat: TextFormat
): void {
  const tagName = el.tagName.toLowerCase();

  if (el.classList?.contains('page-break') || tagName === 'hr') {
    docChildren.push(
      new Paragraph({
        children: [new PageBreak()],
      })
    );
    return;
  }

  if (tagName === 'img') {
    const imgRun = parseImageElementToRun(el, 540);
    if (imgRun) {
      docChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [imgRun],
          spacing: { before: 120, after: 120 },
        })
      );
    }
    return;
  }

  if (tagName === 'figure') {
    const runs = parseInlineNodes(el, defaultFormat, 540);
    if (runs.length > 0) {
      docChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: runs,
          spacing: { before: 120, after: 120 },
        })
      );
    }
    return;
  }

  if (tagName === 'h1') {
    const runs = parseInlineNodes(el, { ...defaultFormat, bold: true, sizePt: 18 });
    if (runs.length > 0) {
      docChildren.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: getAlignment(el),
          children: runs,
          spacing: { before: 240, after: 120 },
        })
      );
    }
    return;
  }

  if (tagName === 'h2') {
    const runs = parseInlineNodes(el, { ...defaultFormat, bold: true, sizePt: 15 });
    if (runs.length > 0) {
      docChildren.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          alignment: getAlignment(el),
          children: runs,
          spacing: { before: 200, after: 100 },
        })
      );
    }
    return;
  }

  if (tagName === 'h3' || tagName === 'h4' || tagName === 'h5' || tagName === 'h6') {
    const runs = parseInlineNodes(el, { ...defaultFormat, bold: true, sizePt: 13 });
    if (runs.length > 0) {
      docChildren.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          alignment: getAlignment(el),
          children: runs,
          spacing: { before: 160, after: 80 },
        })
      );
    }
    return;
  }

  if (tagName === 'table') {
    const trElements = Array.from(el.querySelectorAll('tr'));
    const rawRowCells = trElements
      .map((tr) =>
        Array.from(tr.children).filter((c) => {
          const t = c.tagName.toLowerCase();
          return t === 'td' || t === 'th';
        }) as HTMLElement[]
      )
      .filter((cells) => cells.length > 0);

    const maxCols = rawRowCells.reduce((m, r) => Math.max(m, r.length), 0);
    if (maxCols === 0) return;

    const colWidthPct = 100 / maxCols;
    const maxCellImgW = Math.max(80, Math.floor(500 / maxCols));

    const rows: TableRow[] = rawRowCells.map((tdElements) => {
      const cells: TableCell[] = [];
      for (let c = 0; c < maxCols; c++) {
        const td = tdElements[c];
        const isHeader = td ? td.tagName.toLowerCase() === 'th' : false;
        const tdRuns = td
          ? parseInlineNodes(td, { ...defaultFormat, bold: isHeader || defaultFormat.bold }, maxCellImgW)
          : [];

        cells.push(
          new TableCell({
            children: [
              new Paragraph({
                alignment: td ? getAlignment(td) : AlignmentType.LEFT,
                children: tdRuns.length > 0 ? tdRuns : [new TextRun({ text: '' })],
              }),
            ],
            width: { size: colWidthPct, type: WidthType.PERCENTAGE },
            shading: isHeader ? { fill: 'F3F4F6' } : undefined,
            margins: {
              top: 100,
              bottom: 100,
              left: 140,
              right: 140,
            },
          })
        );
      }
      return new TableRow({ children: cells });
    });

    if (rows.length > 0) {
      docChildren.push(
        new Table({
          rows,
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
            bottom: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
            left: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
            right: { style: BorderStyle.SINGLE, size: 1, color: 'D1D5DB' },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
            insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'E5E7EB' },
          },
        })
      );
      docChildren.push(new Paragraph({ spacing: { after: 120 } }));
    }
    return;
  }

  if (tagName === 'ul') {
    const lis = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
    lis.forEach((li) => {
      const runs = parseInlineNodes(li, defaultFormat);
      if (runs.length > 0) {
        docChildren.push(
          new Paragraph({
            bullet: { level: 0 },
            children: runs,
            spacing: { after: 80 },
          })
        );
      }
    });
    return;
  }

  if (tagName === 'ol') {
    let num = 1;
    const lis = Array.from(el.children).filter((c) => c.tagName.toLowerCase() === 'li');
    lis.forEach((li) => {
      const runs = parseInlineNodes(li, defaultFormat);
      if (runs.length > 0) {
        docChildren.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${num++}. `, bold: true, font: defaultFormat.font }),
              ...runs,
            ],
            spacing: { after: 80 },
          })
        );
      }
    });
    return;
  }

  if (tagName === 'div' && hasBlockChildElements(el)) {
    processContainerNodes(el, docChildren, defaultFormat);
    return;
  }

  const runs = parseInlineNodes(el, defaultFormat);
  if (runs.length > 0) {
    docChildren.push(
      new Paragraph({
        alignment: getAlignment(el),
        children: runs,
        spacing: { after: 120, line: 276 },
      })
    );
  }
}

function processContainerNodes(
  container: Node,
  docChildren: (Paragraph | Table)[],
  defaultFormat: TextFormat
): void {
  for (let i = 0; i < container.childNodes.length; i++) {
    const node = container.childNodes[i];

    if (node.nodeType === Node.TEXT_NODE) {
      const text = sanitizeXmlText(node.textContent || '').trim();
      if (text) {
        docChildren.push(
          new Paragraph({
            children: [
              new TextRun({
                text,
                size: (defaultFormat.sizePt || 12) * 2,
                font: defaultFormat.font,
              }),
            ],
            spacing: { after: 120 },
          })
        );
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      appendElementToDocChildren(node as HTMLElement, docChildren, defaultFormat);
    }
  }
}

export function buildWordDocumentFromContainer(
  container: Element,
  docTitle = 'Tài liệu DopiSery',
  defaultFontFamily = 'Calibri'
): Document {
  const docChildren: (Paragraph | Table)[] = [];
  processContainerNodes(container, docChildren, {
    font: defaultFontFamily,
    sizePt: 12,
  });

  if (docChildren.length === 0) {
    docChildren.push(
      new Paragraph({
        children: [new TextRun({ text: 'Tài liệu trống', size: 24, font: defaultFontFamily })],
      })
    );
  }

  return new Document({
    title: sanitizeXmlText(docTitle),
    creator: 'DopiSery Smart Document Tools',
    description: 'Chuyển đổi an toàn trên trình duyệt bởi DopiSery',
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440,
            },
          },
        },
        children: docChildren,
      },
    ],
  });
}

/**
 * Converts an HTML string from the editor into a valid Microsoft Word (.docx) Blob.
 */
export async function exportHtmlToDocxBlob(
  htmlContent: string,
  docTitle = 'Tài liệu DopiSery',
  defaultFontFamily = 'Calibri'
): Promise<Blob> {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${htmlContent}</div>`, 'text/html');
  const container = doc.body.firstElementChild || doc.body;
  const wordDoc = buildWordDocumentFromContainer(container, docTitle, defaultFontFamily);
  return await Packer.toBlob(wordDoc);
}
