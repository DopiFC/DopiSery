/**
 * Client-side Financial Report Export Service (PDF, Excel .xlsx, CSV).
 * Uses pdf-lib + @pdf-lib/fontkit + bundled Unicode LiberationSans TTF for full Vietnamese PDF reports,
 * and SheetJS (xlsx) for multi-sheet Excel & UTF-8 BOM CSV exports.
 */
import { PDFDocument, PDFFont, PDFPage, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import * as XLSX from 'xlsx';
import { getAssetUrl } from '../../utils/assetUtils';
import { downloadBlob, downloadUint8Array } from '../../utils/fileUtils';

export const MANDATORY_FINANCE_DISCLAIMER =
  'Đây là kết quả mô phỏng dựa trên thông tin do người dùng nhập, không phải cam kết lợi nhuận, báo giá chính thức, phê duyệt tín dụng hoặc khuyến nghị đầu tư.';

export interface ReportKeyValue {
  label: string;
  value: string;
}

export interface ReportTableSection {
  title: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}

export interface FinanceReportPayload {
  reportTitle: string;
  subtitle: string;
  generatedAtLabel?: string;
  inputSummary: ReportKeyValue[];
  kpiSummary: ReportKeyValue[];
  assumptions: string[];
  tables: ReportTableSection[];
  fileBaseName: string;
}

let cachedFontBytes: { regular: Uint8Array; bold: Uint8Array } | null = null;

async function loadUnicodeReportFonts(): Promise<{ regular: Uint8Array; bold: Uint8Array }> {
  if (cachedFontBytes) return cachedFontBytes;

  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const [regResp, boldResp] = await Promise.all([
      fetch(getAssetUrl('fonts/unicode/LiberationSans-Regular.ttf')),
      fetch(getAssetUrl('fonts/unicode/LiberationSans-Bold.ttf')),
    ]);
    if (!regResp.ok || !boldResp.ok) {
      throw new Error('Không thể tải bộ phông chữ tiếng Việt Unicode để tạo báo cáo PDF.');
    }
    const [regBuf, boldBuf] = await Promise.all([regResp.arrayBuffer(), boldResp.arrayBuffer()]);
    cachedFontBytes = {
      regular: new Uint8Array(regBuf),
      bold: new Uint8Array(boldBuf),
    };
    return cachedFontBytes;
  }

  // Node / unit-test environment fallback
  const fs = await import('fs');
  const path = await import('path');
  const baseDir = path.resolve(process.cwd(), 'public/fonts/unicode');
  cachedFontBytes = {
    regular: new Uint8Array(fs.readFileSync(path.join(baseDir, 'LiberationSans-Regular.ttf'))),
    bold: new Uint8Array(fs.readFileSync(path.join(baseDir, 'LiberationSans-Bold.ttf'))),
  };
  return cachedFontBytes;
}

function wrapTextToLines(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const clean = String(text ?? '')
    .normalize('NFC')
    .replace(/[\r\t]/g, ' ')
    .trim();
  if (!clean) return [''];

  const paragraphs = clean.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

/**
 * Generates a vector searchable Vietnamese PDF report as Uint8Array.
 */
export async function buildFinanceReportPdfBytes(
  payload: FinanceReportPayload
): Promise<Uint8Array> {
  const fontData = await loadUnicodeReportFonts();
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  pdfDoc.setTitle(payload.reportTitle);
  pdfDoc.setAuthor('DopiSery Finance');
  pdfDoc.setSubject(payload.subtitle);

  const fontRegular = await pdfDoc.embedFont(fontData.regular, { subset: true });
  const fontBold = await pdfDoc.embedFont(fontData.bold, { subset: true });

  const PAGE_W = 595.28; // A4 Portrait
  const PAGE_H = 841.89;
  const MARGIN_X = 40;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const TOP_Y = PAGE_H - 46;
  const BOTTOM_LIMIT = 56;

  let page: PDFPage = pdfDoc.addPage([PAGE_W, PAGE_H]);
  let cursorY = TOP_Y;

  const addNewPage = () => {
    page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    cursorY = TOP_Y;
  };

  const ensureSpace = (neededHeight: number) => {
    if (cursorY - neededHeight < BOTTOM_LIMIT) {
      addNewPage();
    }
  };

  // Header Banner
  page.drawRectangle({
    x: MARGIN_X,
    y: cursorY - 56,
    width: CONTENT_W,
    height: 58,
    color: rgb(0.05, 0.11, 0.24),
  });
  page.drawText('DOPISERY FINANCE • BÁO CÁO MÔ PHỎNG TÀI CHÍNH', {
    x: MARGIN_X + 14,
    y: cursorY - 18,
    size: 8.5,
    font: fontBold,
    color: rgb(0.45, 0.78, 0.98),
  });
  page.drawText(payload.reportTitle.normalize('NFC'), {
    x: MARGIN_X + 14,
    y: cursorY - 35,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  const genTime = payload.generatedAtLabel || new Date().toLocaleString('vi-VN');
  page.drawText(`${payload.subtitle} • Xuất lúc: ${genTime}`.normalize('NFC'), {
    x: MARGIN_X + 14,
    y: cursorY - 49,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.82, 0.88, 0.96),
  });
  cursorY -= 72;

  const drawKeyValueGrid = (sectionTitle: string, items: ReportKeyValue[], accentRgb: [number, number, number]) => {
    if (items.length === 0) return;
    ensureSpace(44);
    page.drawText(sectionTitle.normalize('NFC'), {
      x: MARGIN_X,
      y: cursorY,
      size: 11,
      font: fontBold,
      color: rgb(accentRgb[0], accentRgb[1], accentRgb[2]),
    });
    cursorY -= 14;

    const colWidth = (CONTENT_W - 12) / 2;
    for (let i = 0; i < items.length; i += 2) {
      const left = items[i];
      const right = items[i + 1];
      ensureSpace(32);

      const drawCell = (item: ReportKeyValue, xOffset: number) => {
        page.drawRectangle({
          x: xOffset,
          y: cursorY - 26,
          width: colWidth,
          height: 26,
          color: rgb(0.965, 0.975, 0.99),
          borderColor: rgb(0.86, 0.89, 0.94),
          borderWidth: 0.6,
        });
        const labelLines = wrapTextToLines(item.label, fontRegular, 7.8, colWidth - 12);
        const valLines = wrapTextToLines(item.value, fontBold, 9.2, colWidth - 12);
        page.drawText(labelLines[0] || '', {
          x: xOffset + 6,
          y: cursorY - 10,
          size: 7.8,
          font: fontRegular,
          color: rgb(0.36, 0.42, 0.52),
        });
        page.drawText(valLines[0] || '', {
          x: xOffset + 6,
          y: cursorY - 21,
          size: 9.2,
          font: fontBold,
          color: rgb(0.06, 0.1, 0.2),
        });
      };

      drawCell(left, MARGIN_X);
      if (right) {
        drawCell(right, MARGIN_X + colWidth + 12);
      }
      cursorY -= 31;
    }
    cursorY -= 8;
  };

  drawKeyValueGrid('1. KẾT QUẢ TỔNG QUAN', payload.kpiSummary, [0.06, 0.38, 0.26]);
  drawKeyValueGrid('2. THÔNG SỐ & GIẢ ĐỊNH ĐẦU VÀO', payload.inputSummary, [0.11, 0.28, 0.68]);

  // Assumptions list
  if (payload.assumptions.length > 0) {
    ensureSpace(36);
    page.drawText('3. GHI CHÚ NGHIỆP VỤ & GIẢ ĐỊNH MÔ PHỎNG', {
      x: MARGIN_X,
      y: cursorY,
      size: 10.5,
      font: fontBold,
      color: rgb(0.11, 0.28, 0.68),
    });
    cursorY -= 14;

    for (const note of payload.assumptions) {
      const lines = wrapTextToLines(`• ${note}`, fontRegular, 8.5, CONTENT_W - 8);
      ensureSpace(lines.length * 12 + 4);
      for (const ln of lines) {
        page.drawText(ln, {
          x: MARGIN_X + 4,
          y: cursorY,
          size: 8.5,
          font: fontRegular,
          color: rgb(0.2, 0.25, 0.34),
        });
        cursorY -= 11.5;
      }
      cursorY -= 2;
    }
    cursorY -= 8;
  }

  // Tables
  for (const tbl of payload.tables) {
    if (tbl.headers.length === 0 || tbl.rows.length === 0) continue;
    ensureSpace(46);
    page.drawText(tbl.title.normalize('NFC'), {
      x: MARGIN_X,
      y: cursorY,
      size: 10.5,
      font: fontBold,
      color: rgb(0.06, 0.1, 0.2),
    });
    cursorY -= 14;

    const colCount = tbl.headers.length;
    const colW = CONTENT_W / colCount;

    const drawTableHeader = () => {
      page.drawRectangle({
        x: MARGIN_X,
        y: cursorY - 18,
        width: CONTENT_W,
        height: 18,
        color: rgb(0.11, 0.22, 0.44),
      });
      for (let c = 0; c < colCount; c++) {
        const hdrLines = wrapTextToLines(tbl.headers[c], fontBold, 7.5, colW - 6);
        page.drawText(hdrLines[0] || '', {
          x: MARGIN_X + c * colW + 4,
          y: cursorY - 12,
          size: 7.5,
          font: fontBold,
          color: rgb(1, 1, 1),
        });
      }
      cursorY -= 18;
    };

    drawTableHeader();

    // Limit max rows in PDF if ultra-long (> 360 periods) while keeping full rows in Excel/CSV
    const maxPdfRows = Math.min(tbl.rows.length, 360);
    for (let r = 0; r < maxPdfRows; r++) {
      if (cursorY - 16 < BOTTOM_LIMIT) {
        addNewPage();
        drawTableHeader();
      }
      const row = tbl.rows[r];
      if (r % 2 === 1) {
        page.drawRectangle({
          x: MARGIN_X,
          y: cursorY - 15,
          width: CONTENT_W,
          height: 15,
          color: rgb(0.96, 0.97, 0.99),
        });
      }
      for (let c = 0; c < colCount; c++) {
        const rawCell = row[c] !== undefined && row[c] !== null ? String(row[c]) : '';
        const cellLines = wrapTextToLines(rawCell, fontRegular, 7.3, colW - 6);
        page.drawText(cellLines[0] || '', {
          x: MARGIN_X + c * colW + 4,
          y: cursorY - 10.5,
          size: 7.3,
          font: fontRegular,
          color: rgb(0.14, 0.18, 0.26),
        });
      }
      cursorY -= 15;
    }
    cursorY -= 12;
  }

  // Mandatory Legal Disclaimer Box
  const disclaimerLines = wrapTextToLines(
    `LƯU Ý PHÁP LÝ QUAN TRỌNG: ${MANDATORY_FINANCE_DISCLAIMER}`,
    fontBold,
    8.2,
    CONTENT_W - 20
  );
  const boxHeight = disclaimerLines.length * 12 + 16;
  ensureSpace(boxHeight + 10);

  page.drawRectangle({
    x: MARGIN_X,
    y: cursorY - boxHeight,
    width: CONTENT_W,
    height: boxHeight,
    color: rgb(1, 0.97, 0.91),
    borderColor: rgb(0.92, 0.68, 0.25),
    borderWidth: 0.8,
  });

  let discY = cursorY - 13;
  for (const line of disclaimerLines) {
    page.drawText(line, {
      x: MARGIN_X + 10,
      y: discY,
      size: 8.2,
      font: fontBold,
      color: rgb(0.55, 0.28, 0.04),
    });
    discY -= 11.5;
  }

  // Stamp page numbers on all pages
  const allPages = pdfDoc.getPages();
  allPages.forEach((p, idx) => {
    p.drawText(
      `DopiSery Finance • Trang ${idx + 1}/${allPages.length} • Lưu hành tham khảo cá nhân`,
      {
        x: MARGIN_X,
        y: 22,
        size: 7.5,
        font: fontRegular,
        color: rgb(0.45, 0.5, 0.58),
      }
    );
  });

  return await pdfDoc.save();
}

export async function exportFinanceReportToPdf(payload: FinanceReportPayload): Promise<void> {
  const bytes = await buildFinanceReportPdfBytes(payload);
  downloadUint8Array(bytes, `${payload.fileBaseName}.pdf`, 'application/pdf');
}

export function exportFinanceReportToExcel(payload: FinanceReportPayload): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary & Assumptions + Disclaimer
  const summaryRows: Array<Array<string | number>> = [
    [payload.reportTitle],
    [payload.subtitle],
    ['Thời điểm xuất báo cáo', payload.generatedAtLabel || new Date().toLocaleString('vi-VN')],
    [],
    ['KẾT QUẢ TỔNG QUAN', 'GIÁ TRỊ'],
    ...payload.kpiSummary.map((k) => [k.label, k.value]),
    [],
    ['THÔNG SỐ ĐẦU VÀO', 'GIÁ TRỊ'],
    ...payload.inputSummary.map((k) => [k.label, k.value]),
    [],
    ['GIẢ ĐỊNH & GHI CHÚ NGHIỆP VỤ'],
    ...payload.assumptions.map((a) => [a]),
    [],
    ['CẢNH BÁO / TUYÊN BỐ MIỄN TRỪ', MANDATORY_FINANCE_DISCLAIMER],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 38 }, { wch: 52 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Tong_Quan');

  // Additional Sheets for each detailed table
  payload.tables.forEach((tbl, idx) => {
    const sheetRows: Array<Array<string | number>> = [
      [tbl.title],
      [MANDATORY_FINANCE_DISCLAIMER],
      [],
      tbl.headers,
      ...tbl.rows,
    ];
    const ws = XLSX.utils.aoa_to_sheet(sheetRows);
    ws['!cols'] = tbl.headers.map(() => ({ wch: 18 }));
    const cleanSheetName =
      tbl.title
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/gi, 'd')
        .replace(/[^a-zA-Z0-9_ ]/g, '')
        .trim()
        .slice(0, 26) || `Bang_${idx + 1}`;
    XLSX.utils.book_append_sheet(wb, ws, `${idx + 1}_${cleanSheetName}`.slice(0, 31));
  });

  const outArray = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([outArray], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  downloadBlob(blob, `${payload.fileBaseName}.xlsx`);
}

export function exportFinanceReportToCsv(payload: FinanceReportPayload): void {
  const escapeCsv = (val: string | number): string => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines: string[] = [];
  lines.push([payload.reportTitle].map(escapeCsv).join(','));
  lines.push([payload.subtitle].map(escapeCsv).join(','));
  lines.push(['Cảnh báo', MANDATORY_FINANCE_DISCLAIMER].map(escapeCsv).join(','));
  lines.push('');

  lines.push(['CHỈ SỐ TỔNG QUAN', 'GIÁ TRỊ'].map(escapeCsv).join(','));
  for (const item of payload.kpiSummary) {
    lines.push([item.label, item.value].map(escapeCsv).join(','));
  }
  lines.push('');

  for (const tbl of payload.tables) {
    lines.push([tbl.title].map(escapeCsv).join(','));
    lines.push(tbl.headers.map(escapeCsv).join(','));
    for (const row of tbl.rows) {
      lines.push(row.map(escapeCsv).join(','));
    }
    lines.push('');
  }

  // Prepend UTF-8 BOM (\uFEFF) so Microsoft Excel opens Vietnamese diacritics properly
  const csvWithBom = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvWithBom], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `${payload.fileBaseName}.csv`);
}
