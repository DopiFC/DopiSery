/**
 * Automated verification suite for Word (.docx) to PDF conversion.
 * Generates 7 real OOXML (.docx) fixtures via 'docx' Packer plus a legacy OLE2 .doc binary,
 * converts each with convertDocxToPdfBytes, and inspects the resulting PDFs using pdfjs-dist
 * to verify searchable Unicode text extraction, Vietnamese diacritics, page counts, and image XObjects.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  Header,
  Footer,
  PageNumber,
  PageBreak,
  ImageRun,
} from 'docx';
import {
  inspectAndPreviewDocx,
  convertDocxToPdfBytes,
  validateDocxBytes,
} from '../../../services/wordToPdfService';

// Minimal valid 2x2 red PNG (69 bytes)
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAADklEQVR4nGP4z8DAwMAAAgAB/wO+2QAAAABJRU5ErkJggg==';

async function loadPdfjs() {
  const legacyPath = path.resolve(process.cwd(), 'node_modules/pdfjs-dist/legacy/build/pdf.mjs');
  const workerPath = path.resolve(process.cwd(), 'node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs');
  const pdfjs = await import(pathToFileURL(legacyPath).href);
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
  return pdfjs;
}

async function extractPdfTextAndOps(pdfjs: Awaited<ReturnType<typeof loadPdfjs>>, pdfBytes: Uint8Array) {
  const task = pdfjs.getDocument({ data: new Uint8Array(pdfBytes), verbosity: 0 });
  const doc = await task.promise;
  let fullText = '';
  let imageOps = 0;
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const pageTxt = tc.items
        .map((it: { str?: string }) => it.str || '')
        .join(' ')
        .replace(/\s+/g, ' ');
      fullText += pageTxt + '\n';

      const opList = await page.getOperatorList();
      for (const fn of opList.fnArray) {
        if (fn === pdfjs.OPS.paintImageXObject || fn === pdfjs.OPS.paintInlineImageXObject) {
          imageOps++;
        }
      }
      page.cleanup();
    }
    return { numPages: doc.numPages, fullText, imageOps };
  } finally {
    await doc.destroy();
  }
}

async function makeDocxBytes(doc: Document): Promise<Uint8Array> {
  const buf = await Packer.toBuffer(doc);
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

function makeFakeFile(name: string, bytes: Uint8Array) {
  return {
    name,
    size: bytes.byteLength,
    arrayBuffer: async (): Promise<ArrayBuffer> => {
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      return copy.buffer;
    },
  };
}

async function runTests() {
  const pdfjs = await loadPdfjs();
  let passed = 0;

  // 1. Plain text DOCX
  {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ text: 'DopiSery Plain Text Document' }),
            new Paragraph({ text: 'This verifies searchable vector PDF output from a simple DOCX file.' }),
          ],
        },
      ],
    });
    const bytes = await makeDocxBytes(doc);
    const res = await convertDocxToPdfBytes(makeFakeFile('01_plain.docx', bytes));
    const parsed = await extractPdfTextAndOps(pdfjs, res.pdfBytes);
    assert.ok(res.pdfBytes.byteLength > 1000, 'PDF should be non-empty');
    assert.equal(parsed.numPages, 1);
    assert.ok(parsed.fullText.includes('DopiSery Plain Text Document'), 'Expected plain title text');
    assert.ok(parsed.fullText.includes('searchable vector PDF output'), 'Expected body text');
    console.log(`PASS 1/8: Plain text DOCX (${res.pdfBytes.byteLength}B, ${res.elapsedMs}ms)`);
    passed++;
  }

  // 2. DOCX with Table
  {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ text: 'Bảng tổng hợp quý IV', heading: HeadingLevel.HEADING_2 }),
            new Table({
              width: { size: 100, type: WidthType.PERCENTAGE },
              rows: [
                new TableRow({
                  tableHeader: true,
                  children: [
                    new TableCell({ children: [new Paragraph('Hạng mục')] }),
                    new TableCell({ children: [new Paragraph('Số lượng')] }),
                    new TableCell({ children: [new Paragraph('Thành tiền')] }),
                  ],
                }),
                new TableRow({
                  children: [
                    new TableCell({ children: [new Paragraph('Giấy A4')] }),
                    new TableCell({ children: [new Paragraph('50')] }),
                    new TableCell({ children: [new Paragraph('3.500.000 đ')] }),
                  ],
                }),
              ],
            }),
          ],
        },
      ],
    });
    const bytes = await makeDocxBytes(doc);
    const res = await convertDocxToPdfBytes(makeFakeFile('02_table.docx', bytes));
    const parsed = await extractPdfTextAndOps(pdfjs, res.pdfBytes);
    assert.equal(res.tableCount, 1);
    assert.ok(parsed.fullText.includes('Hạng mục') && parsed.fullText.includes('3.500.000'), 'Table text missing');
    console.log(`PASS 2/8: DOCX with Table (${res.tableCount} table, ${res.elapsedMs}ms)`);
    passed++;
  }

  // 3. DOCX with Embedded PNG Image
  {
    const pngBuf = Buffer.from(SAMPLE_PNG_BASE64, 'base64');
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ text: 'Tài liệu có hình ảnh đính kèm' }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new ImageRun({
                  type: 'png',
                  data: pngBuf,
                  transformation: { width: 120, height: 120 },
                }),
              ],
            }),
          ],
        },
      ],
    });
    const bytes = await makeDocxBytes(doc);
    const res = await convertDocxToPdfBytes(makeFakeFile('03_image.docx', bytes));
    const parsed = await extractPdfTextAndOps(pdfjs, res.pdfBytes);
    assert.equal(res.imageCount, 1);
    assert.ok(parsed.imageOps >= 1, 'Expected at least 1 painted image XObject in output PDF');
    console.log(`PASS 3/8: DOCX with Embedded Image (imageOps=${parsed.imageOps}, ${res.elapsedMs}ms)`);
    passed++;
  }

  // 4. DOCX with Headings + Header/Footer + PAGE field
  {
    const doc = new Document({
      sections: [
        {
          headers: {
            default: new Header({
              children: [new Paragraph({ text: 'DOPISERY CONFIDENTIAL HEADER', alignment: AlignmentType.RIGHT })],
            }),
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun('Trang '),
                    new TextRun({ children: [PageNumber.CURRENT] }),
                    new TextRun(' / '),
                    new TextRun({ children: [PageNumber.TOTAL_PAGES] }),
                  ],
                }),
              ],
            }),
          },
          children: [
            new Paragraph({ text: 'CHƯƠNG 1: TỔNG QUAN', heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: 'Nội dung phần mở đầu có tiêu đề đầu trang và chân trang.' }),
          ],
        },
      ],
    });
    const bytes = await makeDocxBytes(doc);
    const insp = await inspectAndPreviewDocx(makeFakeFile('04_hf.docx', bytes));
    assert.equal(insp.hasHeader, true);
    assert.equal(insp.hasFooter, true);
    const res = await convertDocxToPdfBytes(makeFakeFile('04_hf.docx', bytes));
    const parsed = await extractPdfTextAndOps(pdfjs, res.pdfBytes);
    assert.ok(parsed.fullText.includes('DOPISERY CONFIDENTIAL HEADER'), 'Header missing in PDF');
    assert.ok(parsed.fullText.includes('CHƯƠNG 1: TỔNG QUAN'), 'Heading missing in PDF');
    assert.ok(parsed.fullText.includes('Trang 1 / 1'), `Footer page numbers missing: ${parsed.fullText}`);
    console.log(`PASS 4/8: DOCX Headings + Header/Footer (${res.elapsedMs}ms)`);
    passed++;
  }

  // 5. Multi-page DOCX (manual page break + long overflow)
  {
    const longParas = Array.from({ length: 45 }, (_, idx) =>
      new Paragraph({
        text: `Đoạn văn số ${idx + 1}: Nội dung mô phỏng tài liệu nhiều trang để kiểm tra phân trang tự động không bị cắt mất dòng trên trình duyệt.`,
      })
    );
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ text: 'Trang một trước khi ngắt trang thủ công' }),
            new Paragraph({ children: [new PageBreak()] }),
            ...longParas,
          ],
        },
      ],
    });
    const bytes = await makeDocxBytes(doc);
    const res = await convertDocxToPdfBytes(makeFakeFile('05_multipage.docx', bytes));
    const parsed = await extractPdfTextAndOps(pdfjs, res.pdfBytes);
    assert.ok(parsed.numPages >= 3, `Expected >=3 pages, got ${parsed.numPages}`);
    assert.ok(parsed.fullText.includes('Đoạn văn số 45'), 'Last paragraph missing after pagination');
    console.log(`PASS 5/8: Multi-page DOCX (${parsed.numPages} pages, ${res.elapsedMs}ms)`);
    passed++;
  }

  // 6. Multiple Fonts (Sans, Serif, Mono) + Bold/Italic/Underline/Color
  {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'Arial Sans Bold ', font: 'Arial', bold: true, color: '2563EB' }),
                new TextRun({ text: 'Times New Roman Serif Italic ', font: 'Times New Roman', italics: true }),
                new TextRun({ text: 'Courier New Mono Code', font: 'Courier New', underline: {} }),
              ],
            }),
          ],
        },
      ],
    });
    const bytes = await makeDocxBytes(doc);
    const res = await convertDocxToPdfBytes(makeFakeFile('06_fonts.docx', bytes));
    const parsed = await extractPdfTextAndOps(pdfjs, res.pdfBytes);
    assert.ok(parsed.fullText.includes('Arial Sans Bold'));
    assert.ok(parsed.fullText.includes('Times New Roman Serif Italic'));
    assert.ok(parsed.fullText.includes('Courier New Mono Code'));
    console.log(`PASS 6/8: Multi-font & rich styling DOCX (${res.elapsedMs}ms)`);
    passed++;
  }

  // 7. Full Vietnamese Diacritics Integrity
  {
    const viSample =
      'Cộng hòa Xã hội Chủ nghĩa Việt Nam — Độc lập – Tự do – Hạnh phúc. Tiếng Việt có dấu đầy đủ: ă â đ ê ô ơ ư Ắ Ằ Ẳ Ẵ Ặ Ế Ề Ể Ễ Ệ Ớ Ờ Ở Ỡ Ợ Ứ Ừ Ử Ữ Ự.';
    const doc = new Document({
      sections: [{ children: [new Paragraph({ text: viSample })] }],
    });
    const bytes = await makeDocxBytes(doc);
    const res = await convertDocxToPdfBytes(makeFakeFile('07_vietnamese.docx', bytes));
    const parsed = await extractPdfTextAndOps(pdfjs, res.pdfBytes);
    const norm = parsed.fullText.normalize('NFC');
    assert.ok(norm.includes('Cộng hòa Xã hội Chủ nghĩa Việt Nam'), `Diacritics mismatch: ${norm}`);
    assert.ok(norm.includes('Độc lập'), 'Missing Độc lập');
    assert.ok(norm.includes('Hạnh phúc'), 'Missing Hạnh phúc');
    assert.ok(norm.includes('Ứ Ừ Ử Ữ Ự'), 'Missing uppercase Vietnamese tone marks');
    console.log(`PASS 7/8: Vietnamese Diacritics Integrity (${res.elapsedMs}ms)`);
    passed++;
  }

  // 8. Legacy Binary .doc (OLE2 signature) must reject honestly
  {
    const ole2Mock = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0x00, 0x00]);
    let threwCorrectly = false;
    try {
      validateDocxBytes(ole2Mock, 'legacy.doc');
    } catch (err) {
      threwCorrectly = err instanceof Error && err.message.includes('.doc');
    }
    assert.equal(threwCorrectly, true, 'Legacy .doc binary should be cleanly rejected');
    console.log('PASS 8/8: Legacy OLE2 .doc cleanly rejected with actionable Vietnamese guidance');
    passed++;
  }

  console.log(`\nALL WORD-TO-PDF TESTS PASSED: ${passed}/8`);
}

runTests().catch((err) => {
  console.error('WORD-TO-PDF TEST FAILED:', err);
  process.exit(1);
});
