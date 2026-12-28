/**
 * Client-side Word (.docx) to searchable vector PDF converter.
 *
 * Architecture:
 * - Reads OOXML packages directly in browser memory via JSZip (zero server upload).
 * - Parses word/document.xml, word/styles.xml, word/numbering.xml, headers/footers,
 *   relationships, and embedded PNG/JPEG media with a deterministic zero-dep XML parser.
 * - Renders searchable vector text (never silent rasterization) via pdf-lib + @pdf-lib/fontkit
 *   using bundled full-Unicode Vietnamese Liberation Sans / Serif / Mono TTF fonts.
 * - Detects legacy binary .doc (OLE2 signature D0 CF 11 E0) and reports an honest error
 *   instead of performing fake conversion.
 */

import JSZip from 'jszip';
import { PDFDocument, PDFFont, PDFImage, PDFPage, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { getAssetUrl } from '../utils/assetUtils';

// ============================================================================
// Public Types
// ============================================================================

export type WordToPdfStage =
  | 'reading'
  | 'parsing'
  | 'loading_fonts'
  | 'rendering'
  | 'saving';

export interface WordToPdfProgress {
  stage: WordToPdfStage;
  message: string;
  percent: number;
  currentBlock?: number;
  totalBlocks?: number;
}

export interface DocxInspectionResult {
  fileName: string;
  fileSize: number;
  paragraphCount: number;
  headingCount: number;
  tableCount: number;
  imageCount: number;
  hasHeader: boolean;
  hasFooter: boolean;
  pageWidthPt: number;
  pageHeightPt: number;
  isLandscape: boolean;
  estimatedPages: number;
  previewHtml: string;
  warnings: string[];
}

export interface WordToPdfConvertOptions {
  signal?: AbortSignal;
  onProgress?: (progress: WordToPdfProgress) => void;
}

export interface WordToPdfResult {
  pdfBytes: Uint8Array;
  pageCount: number;
  paragraphCount: number;
  tableCount: number;
  imageCount: number;
  warnings: string[];
  elapsedMs: number;
}

// ============================================================================
// Lightweight Deterministic XML Parser (works identically in Browser & Node)
// ============================================================================

interface XmlNode {
  tag: string; // e.g. "w:p"
  localName: string; // e.g. "p"
  attrs: Record<string, string>;
  children: Array<XmlNode | string>;
}

function decodeXmlEntities(raw: string): string {
  if (!raw.includes('&')) return raw;
  return raw.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|amp|lt|gt|quot|apos);/g, (_, ent: string) => {
    switch (ent) {
      case 'amp':
        return '&';
      case 'lt':
        return '<';
      case 'gt':
        return '>';
      case 'quot':
        return '"';
      case 'apos':
        return "'";
      default:
        if (ent.startsWith('#x')) {
          const cp = parseInt(ent.slice(2), 16);
          return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
        }
        if (ent.startsWith('#')) {
          const cp = parseInt(ent.slice(1), 10);
          return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
        }
        return `&${ent};`;
    }
  });
}

function parseXml(xml: string): XmlNode | null {
  const stack: XmlNode[] = [];
  let root: XmlNode | null = null;
  let i = 0;
  const len = xml.length;

  while (i < len) {
    const lt = xml.indexOf('<', i);
    if (lt === -1) {
      const text = xml.slice(i);
      if (text && stack.length > 0) {
        stack[stack.length - 1].children.push(decodeXmlEntities(text));
      }
      break;
    }

    if (lt > i && stack.length > 0) {
      const text = xml.slice(i, lt);
      if (text) {
        stack[stack.length - 1].children.push(decodeXmlEntities(text));
      }
    }

    // Comment <!-- ... -->
    if (xml.startsWith('<!--', lt)) {
      const end = xml.indexOf('-->', lt + 4);
      i = end === -1 ? len : end + 3;
      continue;
    }

    // CDATA <![CDATA[ ... ]]>
    if (xml.startsWith('<![CDATA[', lt)) {
      const end = xml.indexOf(']]>', lt + 9);
      const content = end === -1 ? xml.slice(lt + 9) : xml.slice(lt + 9, end);
      if (stack.length > 0) {
        stack[stack.length - 1].children.push(content);
      }
      i = end === -1 ? len : end + 3;
      continue;
    }

    // Processing instruction <? ... ?> or DOCTYPE <! ... >
    if (xml[lt + 1] === '?' || xml[lt + 1] === '!') {
      const end = xml.indexOf('>', lt + 2);
      i = end === -1 ? len : end + 1;
      continue;
    }

    // Closing tag </tag>
    if (xml[lt + 1] === '/') {
      const end = xml.indexOf('>', lt + 2);
      if (end === -1) break;
      const closeTag = xml.slice(lt + 2, end).trim();
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s].tag === closeTag) {
          stack.length = s;
          break;
        }
      }
      i = end + 1;
      continue;
    }

    // Opening or self-closing tag
    let pos = lt + 1;
    let inQuote: string | null = null;
    while (pos < len) {
      const ch = xml[pos];
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
      } else {
        if (ch === '"' || ch === "'") inQuote = ch;
        else if (ch === '>') break;
      }
      pos++;
    }
    if (pos >= len) break;

    let tagContent = xml.slice(lt + 1, pos).trim();
    const selfClosing = tagContent.endsWith('/');
    if (selfClosing) {
      tagContent = tagContent.slice(0, -1).trim();
    }

    // Extract tag name
    let nameEnd = 0;
    while (nameEnd < tagContent.length && !/\s/.test(tagContent[nameEnd])) {
      nameEnd++;
    }
    const tag = tagContent.slice(0, nameEnd);
    const colonIdx = tag.indexOf(':');
    const localName = colonIdx >= 0 ? tag.slice(colonIdx + 1) : tag;

    // Extract attributes
    const attrs: Record<string, string> = {};
    const attrStr = tagContent.slice(nameEnd);
    const attrRe = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let m: RegExpExecArray | null;
    while ((m = attrRe.exec(attrStr)) !== null) {
      const attrName = m[1];
      const attrVal = decodeXmlEntities(m[2] ?? m[3] ?? '');
      attrs[attrName] = attrVal;
      const cIdx = attrName.indexOf(':');
      if (cIdx >= 0) {
        const localAttr = attrName.slice(cIdx + 1);
        if (!(localAttr in attrs)) {
          attrs[localAttr] = attrVal;
        }
      }
    }

    const node: XmlNode = { tag, localName, attrs, children: [] };
    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node);
    } else if (!root) {
      root = node;
    }

    if (!selfClosing) {
      stack.push(node);
    }
    i = pos + 1;
  }

  return root;
}

function getChildElements(node: XmlNode | null | undefined, localName?: string): XmlNode[] {
  if (!node) return [];
  const res: XmlNode[] = [];
  for (const ch of node.children) {
    if (typeof ch !== 'string' && (!localName || ch.localName === localName)) {
      res.push(ch);
    }
  }
  return res;
}

function findFirstChild(node: XmlNode | null | undefined, localName: string): XmlNode | null {
  if (!node) return null;
  for (const ch of node.children) {
    if (typeof ch !== 'string' && ch.localName === localName) {
      return ch;
    }
  }
  return null;
}

function findAllDescendants(node: XmlNode | null | undefined, localName: string): XmlNode[] {
  const out: XmlNode[] = [];
  if (!node) return out;
  const walk = (n: XmlNode) => {
    for (const ch of n.children) {
      if (typeof ch !== 'string') {
        if (ch.localName === localName) out.push(ch);
        walk(ch);
      }
    }
  };
  walk(node);
  return out;
}

function getNodeText(node: XmlNode | null | undefined): string {
  if (!node) return '';
  let out = '';
  for (const ch of node.children) {
    if (typeof ch === 'string') out += ch;
    else out += getNodeText(ch);
  }
  return out;
}

// ============================================================================
// OOXML Intermediate Document Model
// ============================================================================

type FontCategory = 'sans' | 'serif' | 'mono';
type TextAlign = 'left' | 'center' | 'right' | 'justify';

interface RunStyle {
  fontCategory: FontCategory;
  fontSizePt: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  colorHex: string; // 6-char hex without '#'
}

interface ParagraphStyle {
  align: TextAlign;
  spaceBeforePt: number;
  spaceAfterPt: number;
  lineSpacingMult: number;
  indentLeftPt: number;
  indentFirstLinePt: number;
  headingLevel: number; // 0 = normal, 1..6 = H1..H6
  pageBreakBefore: boolean;
  defaultRun: Partial<RunStyle>;
}

interface ParsedRun {
  text: string;
  style: RunStyle;
  isLineBreak?: boolean;
  isPageBreak?: boolean;
  image?: ParsedImage;
}

interface ParsedImage {
  rId: string;
  targetPath: string;
  mimeType: string;
  bytes: Uint8Array;
  widthPt: number;
  heightPt: number;
}

interface ParsedParagraph {
  kind: 'paragraph';
  style: ParagraphStyle;
  runs: ParsedRun[];
  listMarker?: string;
  listLevel?: number;
  pageBreakOnly?: boolean;
}

interface ParsedTableCell {
  paragraphs: ParsedParagraph[];
  colSpan: number;
  shadingHex?: string;
  widthPt?: number;
}

interface ParsedTableRow {
  cells: ParsedTableCell[];
  isHeader: boolean;
}

interface ParsedTable {
  kind: 'table';
  colWidthsPt: number[];
  rows: ParsedTableRow[];
  hasBorders: boolean;
}

type ParsedBlock = ParsedParagraph | ParsedTable;

interface PageSetup {
  widthPt: number;
  heightPt: number;
  marginTopPt: number;
  marginBottomPt: number;
  marginLeftPt: number;
  marginRightPt: number;
  headerDistancePt: number;
  footerDistancePt: number;
  isLandscape: boolean;
}

interface HeaderFooterContent {
  lines: string[];
  align: TextAlign;
}

interface ParsedDocxModel {
  pageSetup: PageSetup;
  blocks: ParsedBlock[];
  header?: HeaderFooterContent;
  footer?: HeaderFooterContent;
  paragraphCount: number;
  headingCount: number;
  tableCount: number;
  imageCount: number;
  warnings: string[];
}

// ============================================================================
// Format Validation & Utilities
// ============================================================================

function checkAbort(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new Error('Tác vụ chuyển đổi Word sang PDF đã được hủy.');
  }
}

export function validateDocxBytes(bytes: Uint8Array, fileName = ''): void {
  if (!bytes || bytes.length < 4) {
    throw new Error('Tệp rỗng hoặc bị lỗi, không thể đọc nội dung Word.');
  }

  // Detect legacy binary Microsoft Word .doc (OLE2 Compound File: D0 CF 11 E0 A1 B1 1A E1)
  if (
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  ) {
    throw new Error(
      'Tệp này thuộc định dạng Word cũ (.doc nhị phân OLE2). Trình duyệt hiện chỉ hỗ trợ chuyển đổi trực tiếp tệp Word chuẩn hiện đại (.docx). Vui lòng mở tệp bằng Microsoft Word / LibreOffice và chọn "Lưu dưới dạng (.docx)" trước khi chuyển đổi.'
    );
  }

  // Detect RTF mistakenly named .docx
  if (
    bytes[0] === 0x7b &&
    bytes[1] === 0x5c &&
    bytes[2] === 0x72 &&
    bytes[3] === 0x74
  ) {
    throw new Error(
      'Tệp có định dạng RTF (Rich Text Format), không phải tệp .docx chuẩn. Vui lòng lưu lại dưới dạng .docx.'
    );
  }

  // DOCX must be a ZIP archive starting with PK\x03\x04
  if (!(bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05))) {
    const extHint = fileName.toLowerCase().endsWith('.doc')
      ? ' Định dạng .doc cũ chưa được hỗ trợ trực tiếp.'
      : '';
    throw new Error(
      `Tệp không đúng định dạng Word (.docx) hợp lệ (không phải gói tài liệu OOXML).${extHint}`
    );
  }
}

function mapFontCategory(fontName?: string): FontCategory {
  if (!fontName) return 'sans';
  const f = fontName.toLowerCase();
  if (
    f.includes('courier') ||
    f.includes('consolas') ||
    f.includes('mono') ||
    f.includes('menlo') ||
    f.includes('fira code') ||
    f.includes('jetbrains')
  ) {
    return 'mono';
  }
  if (
    f.includes('times') ||
    f.includes('georgia') ||
    f.includes('garamond') ||
    f.includes('cambria') ||
    f.includes('palatino') ||
    f.includes('serif')
  ) {
    return 'serif';
  }
  return 'sans';
}

function parseHexColor(raw?: string): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replace('#', '').trim().toUpperCase();
  if (clean === 'AUTO' || clean === 'NONE') return undefined;
  if (/^[0-9A-F]{6}$/.test(clean)) return clean;
  return undefined;
}

function hexToRgb(hex: string): ReturnType<typeof rgb> {
  const clean = parseHexColor(hex) || '0F172A';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function twipsToPt(val?: string, fallback = 0): number {
  if (!val) return fallback;
  const n = parseFloat(val);
  return Number.isFinite(n) ? n / 20 : fallback;
}

function parseAlign(jcVal?: string): TextAlign | undefined {
  switch ((jcVal || '').toLowerCase()) {
    case 'center':
      return 'center';
    case 'right':
    case 'end':
      return 'right';
    case 'both':
    case 'distribute':
      return 'justify';
    case 'left':
    case 'start':
      return 'left';
    default:
      return undefined;
  }
}

function sanitizePdfText(raw: string): string {
  return (raw || '')
    .normalize('NFC')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function toRoman(num: number, upper: boolean): string {
  const pairs: Array<[number, string]> = [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of pairs) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return upper ? out.toUpperCase() : out;
}

function toAlpha(num: number, upper: boolean): string {
  let n = Math.max(1, num);
  let out = '';
  while (n > 0) {
    n--;
    out = String.fromCharCode((upper ? 65 : 97) + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}

function parseBoolProp(propNode: XmlNode | null): boolean | undefined {
  if (!propNode) return undefined;
  const val = propNode.attrs['val'];
  if (val === undefined) return true;
  return val !== '0' && val.toLowerCase() !== 'false' && val.toLowerCase() !== 'none';
}

function extractRunStyleProps(rPr: XmlNode | null): Partial<RunStyle> {
  if (!rPr) return {};
  const out: Partial<RunStyle> = {};

  const rFonts = findFirstChild(rPr, 'rFonts');
  if (rFonts) {
    const fName = rFonts.attrs['ascii'] || rFonts.attrs['hAnsi'] || rFonts.attrs['cs'];
    if (fName) out.fontCategory = mapFontCategory(fName);
  }

  const sz = findFirstChild(rPr, 'sz') || findFirstChild(rPr, 'szCs');
  if (sz?.attrs['val']) {
    const halfPts = parseFloat(sz.attrs['val']);
    if (Number.isFinite(halfPts) && halfPts > 0) {
      out.fontSizePt = Math.max(6, Math.min(72, halfPts / 2));
    }
  }

  const b = parseBoolProp(findFirstChild(rPr, 'b'));
  if (b !== undefined) out.bold = b;

  const i = parseBoolProp(findFirstChild(rPr, 'i'));
  if (i !== undefined) out.italic = i;

  const uNode = findFirstChild(rPr, 'u');
  if (uNode) {
    const uVal = (uNode.attrs['val'] || 'single').toLowerCase();
    out.underline = uVal !== 'none' && uVal !== '0' && uVal !== 'false';
  }

  const strike = parseBoolProp(findFirstChild(rPr, 'strike'));
  if (strike !== undefined) out.strike = strike;

  const color = findFirstChild(rPr, 'color');
  const parsedHex = parseHexColor(color?.attrs['val']);
  if (parsedHex) out.colorHex = parsedHex;

  return out;
}

function extractParagraphStyleProps(pPr: XmlNode | null): Partial<ParagraphStyle> {
  if (!pPr) return {};
  const out: Partial<ParagraphStyle> = {};

  const jc = findFirstChild(pPr, 'jc');
  const align = parseAlign(jc?.attrs['val']);
  if (align) out.align = align;

  const spacing = findFirstChild(pPr, 'spacing');
  if (spacing) {
    if (spacing.attrs['before']) out.spaceBeforePt = twipsToPt(spacing.attrs['before']);
    if (spacing.attrs['after']) out.spaceAfterPt = twipsToPt(spacing.attrs['after']);
    if (spacing.attrs['line']) {
      const lineVal = parseFloat(spacing.attrs['line']);
      const rule = spacing.attrs['lineRule'] || 'auto';
      if (Number.isFinite(lineVal) && lineVal > 0) {
        if (rule === 'auto') {
          out.lineSpacingMult = Math.max(1.0, Math.min(2.5, lineVal / 240));
        } else {
          out.lineSpacingMult = Math.max(1.0, Math.min(2.5, lineVal / 240));
        }
      }
    }
  }

  const ind = findFirstChild(pPr, 'ind');
  if (ind) {
    const left = ind.attrs['left'] || ind.attrs['start'];
    if (left) out.indentLeftPt = Math.max(0, twipsToPt(left));
    if (ind.attrs['firstLine']) out.indentFirstLinePt = twipsToPt(ind.attrs['firstLine']);
    if (ind.attrs['hanging']) out.indentFirstLinePt = -twipsToPt(ind.attrs['hanging']);
  }

  const pageBreakBefore = parseBoolProp(findFirstChild(pPr, 'pageBreakBefore'));
  if (pageBreakBefore !== undefined) out.pageBreakBefore = pageBreakBefore;

  const rPr = findFirstChild(pPr, 'rPr');
  if (rPr) {
    out.defaultRun = extractRunStyleProps(rPr);
  }

  return out;
}

// ============================================================================
// Styles & Numbering Parsers
// ============================================================================

interface StyleDefinition {
  id: string;
  name: string;
  basedOn?: string;
  pProps: Partial<ParagraphStyle>;
  rProps: Partial<RunStyle>;
}

interface ParsedStylesMap {
  defaultRun: RunStyle;
  defaultParagraph: ParagraphStyle;
  styles: Map<string, StyleDefinition>;
}

function parseStylesXml(xmlText: string | null): ParsedStylesMap {
  const defaultRun: RunStyle = {
    fontCategory: 'sans',
    fontSizePt: 11,
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    colorHex: '1E293B',
  };
  const defaultParagraph: ParagraphStyle = {
    align: 'left',
    spaceBeforePt: 0,
    spaceAfterPt: 6,
    lineSpacingMult: 1.28,
    indentLeftPt: 0,
    indentFirstLinePt: 0,
    headingLevel: 0,
    pageBreakBefore: false,
    defaultRun: {},
  };
  const styles = new Map<string, StyleDefinition>();

  if (!xmlText) return { defaultRun, defaultParagraph, styles };
  const root = parseXml(xmlText);
  if (!root) return { defaultRun, defaultParagraph, styles };

  const docDefaults = findFirstChild(root, 'docDefaults');
  if (docDefaults) {
    const rPrDef = findFirstChild(findFirstChild(docDefaults, 'rPrDefault'), 'rPr');
    Object.assign(defaultRun, extractRunStyleProps(rPrDef));

    const pPrDef = findFirstChild(findFirstChild(docDefaults, 'pPrDefault'), 'pPr');
    Object.assign(defaultParagraph, extractParagraphStyleProps(pPrDef));
  }

  for (const styleEl of getChildElements(root, 'style')) {
    const id = styleEl.attrs['styleId'];
    if (!id) continue;
    const nameEl = findFirstChild(styleEl, 'name');
    const basedOnEl = findFirstChild(styleEl, 'basedOn');
    const pPr = findFirstChild(styleEl, 'pPr');
    const rPr = findFirstChild(styleEl, 'rPr');

    styles.set(id, {
      id,
      name: nameEl?.attrs['val'] || id,
      basedOn: basedOnEl?.attrs['val'],
      pProps: extractParagraphStyleProps(pPr),
      rProps: extractRunStyleProps(rPr),
    });
  }

  return { defaultRun, defaultParagraph, styles };
}

function resolveStyleChain(
  styleId: string | undefined,
  stylesMap: ParsedStylesMap
): { pStyle: ParagraphStyle; rStyle: RunStyle } {
  const pStyle: ParagraphStyle = { ...stylesMap.defaultParagraph, defaultRun: {} };
  const rStyle: RunStyle = { ...stylesMap.defaultRun };

  if (!styleId) return { pStyle, rStyle };

  // Build inheritance chain from root ancestor -> child
  const chain: StyleDefinition[] = [];
  const visited = new Set<string>();
  let currId: string | undefined = styleId;
  while (currId && !visited.has(currId)) {
    visited.add(currId);
    const def = stylesMap.styles.get(currId);
    if (!def) break;
    chain.unshift(def);
    currId = def.basedOn;
  }

  for (const def of chain) {
    Object.assign(pStyle, def.pProps);
    Object.assign(rStyle, def.pProps.defaultRun || {}, def.rProps);
  }

  // Detect heading levels from styleId / styleName (supports standard Word & docx library styles)
  const lastDef = chain[chain.length - 1];
  const combined = `${styleId} ${lastDef?.name || ''}`.toLowerCase();
  const hMatch = combined.match(/heading\s*([1-6])/);
  if (hMatch) {
    const level = parseInt(hMatch[1], 10);
    pStyle.headingLevel = level;
    // Apply sensible visual defaults if the style XML did not specify explicit sizes
    const hasExplicitSize = chain.some((d) => d.rProps.fontSizePt !== undefined);
    if (!hasExplicitSize) {
      const headingSizes = [11, 20, 16, 14, 12.5, 11.5, 11];
      rStyle.fontSizePt = headingSizes[level] || 12;
      rStyle.bold = true;
      pStyle.spaceBeforePt = Math.max(pStyle.spaceBeforePt, level === 1 ? 12 : 8);
      pStyle.spaceAfterPt = Math.max(pStyle.spaceAfterPt, 4);
    }
  } else if (combined.includes('title') && !combined.includes('subtitle')) {
    pStyle.headingLevel = 1;
    const hasExplicitSize = chain.some((d) => d.rProps.fontSizePt !== undefined);
    if (!hasExplicitSize) {
      rStyle.fontSizePt = 22;
      rStyle.bold = true;
      pStyle.spaceAfterPt = Math.max(pStyle.spaceAfterPt, 8);
    }
  }

  return { pStyle, rStyle };
}

interface NumberingLevelDef {
  numFmt: string;
  lvlText: string;
  start: number;
}

interface ParsedNumbering {
  numToAbstract: Map<string, string>;
  abstractLevels: Map<string, Map<number, NumberingLevelDef>>;
}

function parseNumberingXml(xmlText: string | null): ParsedNumbering {
  const numToAbstract = new Map<string, string>();
  const abstractLevels = new Map<string, Map<number, NumberingLevelDef>>();
  if (!xmlText) return { numToAbstract, abstractLevels };

  const root = parseXml(xmlText);
  if (!root) return { numToAbstract, abstractLevels };

  for (const absEl of getChildElements(root, 'abstractNum')) {
    const absId = absEl.attrs['abstractNumId'];
    if (!absId) continue;
    const lvlMap = new Map<number, NumberingLevelDef>();
    for (const lvl of getChildElements(absEl, 'lvl')) {
      const ilvl = parseInt(lvl.attrs['ilvl'] || '0', 10);
      const numFmt = findFirstChild(lvl, 'numFmt')?.attrs['val'] || 'bullet';
      const lvlText = findFirstChild(lvl, 'lvlText')?.attrs['val'] || '•';
      const start = parseInt(findFirstChild(lvl, 'start')?.attrs['val'] || '1', 10);
      lvlMap.set(ilvl, {
        numFmt,
        lvlText,
        start: Number.isFinite(start) ? start : 1,
      });
    }
    abstractLevels.set(absId, lvlMap);
  }

  for (const numEl of getChildElements(root, 'num')) {
    const numId = numEl.attrs['numId'];
    const absId = findFirstChild(numEl, 'abstractNumId')?.attrs['val'];
    if (numId && absId) {
      numToAbstract.set(numId, absId);
    }
  }

  return { numToAbstract, abstractLevels };
}

function parseRelationships(xmlText: string | null): Map<string, { target: string; type: string }> {
  const rels = new Map<string, { target: string; type: string }>();
  if (!xmlText) return rels;
  const root = parseXml(xmlText);
  if (!root) return rels;
  for (const rel of getChildElements(root, 'Relationship')) {
    const id = rel.attrs['Id'];
    const target = rel.attrs['Target'];
    const type = rel.attrs['Type'] || '';
    if (id && target) {
      rels.set(id, { target, type });
    }
  }
  return rels;
}

// ============================================================================
// Core OOXML Package Parser
// ============================================================================

async function parseDocxPackage(
  bytes: Uint8Array,
  fileName: string,
  signal?: AbortSignal
): Promise<ParsedDocxModel> {
  validateDocxBytes(bytes, fileName);
  checkAbort(signal);

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    throw new Error('Không thể giải nén tệp .docx. Tệp có thể bị hỏng hoặc không đúng chuẩn OOXML.');
  }

  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Tệp .docx thiếu phần nội dung chính (word/document.xml).');
  }

  const [docXmlStr, stylesXmlStr, numberingXmlStr, relsXmlStr] = await Promise.all([
    docXmlFile.async('string'),
    zip.file('word/styles.xml')?.async('string') ?? Promise.resolve(null),
    zip.file('word/numbering.xml')?.async('string') ?? Promise.resolve(null),
    zip.file('word/_rels/document.xml.rels')?.async('string') ?? Promise.resolve(null),
  ]);

  checkAbort(signal);

  const docRoot = parseXml(docXmlStr);
  const body = findFirstChild(docRoot, 'body');
  if (!body) {
    throw new Error('Không tìm thấy phần thân văn bản (w:body) trong tài liệu Word.');
  }

  const stylesMap = parseStylesXml(stylesXmlStr);
  const numbering = parseNumberingXml(numberingXmlStr);
  const rels = parseRelationships(relsXmlStr);
  const warnings: string[] = [];

  // Detect unsupported complex OOXML elements and warn honestly
  if (findAllDescendants(body, 'txbxContent').length > 0) {
    warnings.push('Tài liệu có chứa TextBox nổi: bố cục hộp văn bản có thể được căn giản lược.');
  }
  if (
    zip.file(/^word\/charts\//).length > 0 ||
    zip.file(/^word\/diagrams\//).length > 0
  ) {
    warnings.push('Tài liệu có chứa biểu đồ (Chart) hoặc SmartArt: trình chuyển đổi trên trình duyệt hiện không vẽ lại SmartArt/Chart động.');
  }

  // Extract section / page setup (default A4: 595.28 x 841.89 pt)
  const pageSetup: PageSetup = {
    widthPt: 595.28,
    heightPt: 841.89,
    marginTopPt: 72,
    marginBottomPt: 72,
    marginLeftPt: 72,
    marginRightPt: 72,
    headerDistancePt: 36,
    footerDistancePt: 36,
    isLandscape: false,
  };

  const sectPr = findFirstChild(body, 'sectPr') || findAllDescendants(body, 'sectPr').pop() || null;
  let headerTarget: string | null = null;
  let footerTarget: string | null = null;

  if (sectPr) {
    const pgSz = findFirstChild(sectPr, 'pgSz');
    if (pgSz) {
      const w = twipsToPt(pgSz.attrs['w'], pageSetup.widthPt);
      const h = twipsToPt(pgSz.attrs['h'], pageSetup.heightPt);
      if (w >= 144 && h >= 144) {
        pageSetup.widthPt = w;
        pageSetup.heightPt = h;
      }
      pageSetup.isLandscape = pgSz.attrs['orient'] === 'landscape' || pageSetup.widthPt > pageSetup.heightPt;
    }

    const pgMar = findFirstChild(sectPr, 'pgMar');
    if (pgMar) {
      pageSetup.marginTopPt = Math.max(24, twipsToPt(pgMar.attrs['top'], 72));
      pageSetup.marginBottomPt = Math.max(24, twipsToPt(pgMar.attrs['bottom'], 72));
      pageSetup.marginLeftPt = Math.max(24, twipsToPt(pgMar.attrs['left'], 72));
      pageSetup.marginRightPt = Math.max(24, twipsToPt(pgMar.attrs['right'], 72));
      if (pgMar.attrs['header']) {
        pageSetup.headerDistancePt = Math.max(16, twipsToPt(pgMar.attrs['header'], 36));
      }
      if (pgMar.attrs['footer']) {
        pageSetup.footerDistancePt = Math.max(16, twipsToPt(pgMar.attrs['footer'], 36));
      }
    }

    // Header & footer references (prefer default type)
    const hdrRefs = getChildElements(sectPr, 'headerReference');
    const defaultHdr = hdrRefs.find((h) => (h.attrs['type'] || 'default') === 'default') || hdrRefs[0];
    if (defaultHdr?.attrs['id']) {
      const rel = rels.get(defaultHdr.attrs['id']);
      if (rel) headerTarget = normalizeWordTarget(rel.target);
    }

    const ftrRefs = getChildElements(sectPr, 'footerReference');
    const defaultFtr = ftrRefs.find((f) => (f.attrs['type'] || 'default') === 'default') || ftrRefs[0];
    if (defaultFtr?.attrs['id']) {
      const rel = rels.get(defaultFtr.attrs['id']);
      if (rel) footerTarget = normalizeWordTarget(rel.target);
    }
  }

  // Parse Header & Footer text (supports PAGE / NUMPAGES fields)
  const parseHeaderFooterPart = async (
    targetPath: string | null
  ): Promise<HeaderFooterContent | undefined> => {
    if (!targetPath) return undefined;
    const part = zip.file(targetPath);
    if (!part) return undefined;
    const xml = await part.async('string');
    const root = parseXml(xml);
    if (!root) return undefined;

    const lines: string[] = [];
    let align: TextAlign = 'left';

    for (const pEl of getChildElements(root, 'p')) {
      const pPr = findFirstChild(pEl, 'pPr');
      const jc = parseAlign(findFirstChild(pPr, 'jc')?.attrs['val']);
      if (jc) align = jc;

      let line = '';
      let activeField: string | null = null;
      for (const ch of getChildElements(pEl)) {
        if (ch.localName === 'fldSimple') {
          const instr = (ch.attrs['instr'] || '').toUpperCase();
          if (instr.includes('NUMPAGES')) line += '{{NUMPAGES}}';
          else if (instr.includes('PAGE')) line += '{{PAGE}}';
          else line += getNodeText(ch);
        } else if (ch.localName === 'r') {
          for (const rc of getChildElements(ch)) {
            if (rc.localName === 'fldChar') {
              const fType = rc.attrs['fldCharType'];
              if (fType === 'begin') {
                activeField = '';
              } else if (fType === 'separate' && activeField !== null) {
                if (activeField.includes('NUMPAGES')) line += '{{NUMPAGES}}';
                else if (activeField.includes('PAGE')) line += '{{PAGE}}';
                activeField = 'CONSUMING';
              } else if (fType === 'end') {
                if (activeField !== null && activeField !== 'CONSUMING') {
                  if (activeField.includes('NUMPAGES')) line += '{{NUMPAGES}}';
                  else if (activeField.includes('PAGE')) line += '{{PAGE}}';
                }
                activeField = null;
              }
            } else if (rc.localName === 'instrText') {
              if (activeField !== null && activeField !== 'CONSUMING') {
                activeField += getNodeText(rc).toUpperCase();
              }
            } else if (activeField !== 'CONSUMING') {
              if (rc.localName === 't') line += getNodeText(rc);
              else if (rc.localName === 'tab') line += '   ';
            }
          }
        }
      }
      const cleaned = sanitizePdfText(line).trim();
      if (cleaned) lines.push(cleaned);
    }

    return lines.length > 0 ? { lines, align } : undefined;
  };

  const [header, footer] = await Promise.all([
    parseHeaderFooterPart(headerTarget),
    parseHeaderFooterPart(footerTarget),
  ]);

  // Pre-load image cache by rId
  const imageCache = new Map<string, ParsedImage | null>();
  const loadEmbeddedImage = async (
    rId: string,
    cxEmu?: number,
    cyEmu?: number
  ): Promise<ParsedImage | null> => {
    const cacheKey = `${rId}:${cxEmu || 0}:${cyEmu || 0}`;
    if (imageCache.has(cacheKey)) return imageCache.get(cacheKey) || null;

    const rel = rels.get(rId);
    if (!rel) {
      imageCache.set(cacheKey, null);
      return null;
    }

    const mediaPath = normalizeWordTarget(rel.target);
    const mediaFile = zip.file(mediaPath);
    if (!mediaFile) {
      imageCache.set(cacheKey, null);
      return null;
    }

    const rawBytes = await mediaFile.async('uint8array');
    const lowerPath = mediaPath.toLowerCase();
    let mimeType = 'application/octet-stream';
    if (lowerPath.endsWith('.png') || isPng(rawBytes)) mimeType = 'image/png';
    else if (lowerPath.endsWith('.jpg') || lowerPath.endsWith('.jpeg') || isJpeg(rawBytes)) {
      mimeType = 'image/jpeg';
    } else if (lowerPath.endsWith('.gif')) mimeType = 'image/gif';
    else if (lowerPath.endsWith('.webp')) mimeType = 'image/webp';
    else if (lowerPath.endsWith('.bmp')) mimeType = 'image/bmp';
    else {
      const msg = `Ảnh nhúng (${mediaPath.split('/').pop()}) có định dạng vector/đặc thù chưa hỗ trợ trực tiếp trên trình duyệt.`;
      if (!warnings.includes(msg)) warnings.push(msg);
      imageCache.set(cacheKey, null);
      return null;
    }

    const widthPt = cxEmu && cxEmu > 0 ? cxEmu / 12700 : 280;
    const heightPt = cyEmu && cyEmu > 0 ? cyEmu / 12700 : 180;

    const parsed: ParsedImage = {
      rId,
      targetPath: mediaPath,
      mimeType,
      bytes: rawBytes,
      widthPt,
      heightPt,
    };
    imageCache.set(cacheKey, parsed);
    return parsed;
  };

  // List counters keyed by `${numId}:${ilvl}`
  const listCounters = new Map<string, number>();

  let paragraphCount = 0;
  let headingCount = 0;
  let tableCount = 0;
  let imageCount = 0;

  const parseRunElement = async (
    runEl: XmlNode,
    baseStyle: RunStyle
  ): Promise<ParsedRun[]> => {
    const rPr = findFirstChild(runEl, 'rPr');
    const style: RunStyle = { ...baseStyle, ...extractRunStyleProps(rPr) };
    const runs: ParsedRun[] = [];

    for (const child of getChildElements(runEl)) {
      if (child.localName === 't') {
        const txt = sanitizePdfText(getNodeText(child));
        if (txt.length > 0) {
          runs.push({ text: txt, style });
        }
      } else if (child.localName === 'tab') {
        runs.push({ text: '    ', style });
      } else if (child.localName === 'br' || child.localName === 'cr') {
        if (child.attrs['type'] === 'page') {
          runs.push({ text: '', style, isPageBreak: true });
        } else {
          runs.push({ text: '', style, isLineBreak: true });
        }
      } else if (child.localName === 'drawing' || child.localName === 'pict') {
        const blips = findAllDescendants(child, 'blip');
        const extents = findAllDescendants(child, 'extent');
        const cx = extents[0]?.attrs['cx'] ? parseFloat(extents[0].attrs['cx']) : undefined;
        const cy = extents[0]?.attrs['cy'] ? parseFloat(extents[0].attrs['cy']) : undefined;

        for (const blip of blips) {
          const rId = blip.attrs['embed'] || blip.attrs['r:embed'] || blip.attrs['link'];
          if (rId) {
            const img = await loadEmbeddedImage(rId, cx, cy);
            if (img) {
              imageCount++;
              runs.push({ text: '', style, image: img });
            }
          }
        }
      }
    }

    return runs;
  };

  const parseParagraphElement = async (pEl: XmlNode): Promise<ParsedParagraph> => {
    const pPr = findFirstChild(pEl, 'pPr');
    const pStyleId = findFirstChild(pPr, 'pStyle')?.attrs['val'];
    const { pStyle: basePStyle, rStyle: baseRStyle } = resolveStyleChain(pStyleId, stylesMap);

    const directPProps = extractParagraphStyleProps(pPr);
    const pStyle: ParagraphStyle = {
      ...basePStyle,
      ...directPProps,
      defaultRun: { ...basePStyle.defaultRun, ...(directPProps.defaultRun || {}) },
    };
    const runBase: RunStyle = { ...baseRStyle, ...(directPProps.defaultRun || {}) };

    // Handle bullet / numbered list prefix
    let listMarker: string | undefined;
    let listLevel: number | undefined;
    const numPr = findFirstChild(pPr, 'numPr');
    if (numPr) {
      const ilvl = parseInt(findFirstChild(numPr, 'ilvl')?.attrs['val'] || '0', 10);
      const numId = findFirstChild(numPr, 'numId')?.attrs['val'];
      if (numId && numId !== '0') {
        listLevel = Number.isFinite(ilvl) ? ilvl : 0;
        const absId = numbering.numToAbstract.get(numId);
        const lvlDef = absId ? numbering.abstractLevels.get(absId)?.get(listLevel) : undefined;
        const fmt = lvlDef?.numFmt || 'bullet';

        if (fmt === 'bullet') {
          const bullets = ['•', '◦', '▪'];
          listMarker = `${bullets[listLevel % bullets.length]} `;
        } else {
          const counterKey = `${numId}:${listLevel}`;
          const nextVal = (listCounters.get(counterKey) ?? (lvlDef?.start ?? 1) - 1) + 1;
          listCounters.set(counterKey, nextVal);
          // Reset deeper levels when an outer level increments
          for (const k of Array.from(listCounters.keys())) {
            if (k.startsWith(`${numId}:`)) {
              const lvlNum = parseInt(k.split(':')[1], 10);
              if (lvlNum > listLevel) listCounters.delete(k);
            }
          }

          let formattedNum = String(nextVal);
          if (fmt === 'lowerLetter') formattedNum = toAlpha(nextVal, false);
          else if (fmt === 'upperLetter') formattedNum = toAlpha(nextVal, true);
          else if (fmt === 'lowerRoman') formattedNum = toRoman(nextVal, false);
          else if (fmt === 'upperRoman') formattedNum = toRoman(nextVal, true);

          listMarker = `${formattedNum}. `;
        }

        if (pStyle.indentLeftPt < (listLevel + 1) * 18) {
          pStyle.indentLeftPt = (listLevel + 1) * 18;
        }
      }
    }

    const runs: ParsedRun[] = [];
    for (const child of getChildElements(pEl)) {
      if (child.localName === 'r') {
        const parsed = await parseRunElement(child, runBase);
        runs.push(...parsed);
      } else if (child.localName === 'hyperlink') {
        for (const hChild of getChildElements(child, 'r')) {
          const linkBase: RunStyle = { ...runBase, colorHex: '2563EB', underline: true };
          const parsed = await parseRunElement(hChild, linkBase);
          runs.push(...parsed);
        }
      } else if (child.localName === 'ins') {
        for (const insRun of getChildElements(child, 'r')) {
          const parsed = await parseRunElement(insRun, runBase);
          runs.push(...parsed);
        }
      }
    }

    const hasTextOrImage = runs.some((r) => r.text.trim().length > 0 || Boolean(r.image));
    const hasPageBreakRun = runs.some((r) => r.isPageBreak);
    if (hasTextOrImage) {
      paragraphCount++;
      if (pStyle.headingLevel > 0) headingCount++;
    }

    return {
      kind: 'paragraph',
      style: pStyle,
      runs,
      listMarker,
      listLevel,
      pageBreakOnly: !hasTextOrImage && hasPageBreakRun,
    };
  };

  const parseTableElement = async (tblEl: XmlNode): Promise<ParsedTable> => {
    tableCount++;
    const tblGrid = findFirstChild(tblEl, 'tblGrid');
    const colWidthsPt: number[] = [];
    if (tblGrid) {
      for (const col of getChildElements(tblGrid, 'gridCol')) {
        const w = twipsToPt(col.attrs['w'], 0);
        if (w > 0) colWidthsPt.push(w);
      }
    }

    const tblPr = findFirstChild(tblEl, 'tblPr');
    const tblBorders = findFirstChild(tblPr, 'tblBorders');
    let hasBorders = true;
    if (tblBorders) {
      const top = findFirstChild(tblBorders, 'top')?.attrs['val'];
      const insideH = findFirstChild(tblBorders, 'insideH')?.attrs['val'];
      if (top === 'none' && insideH === 'none') {
        hasBorders = false;
      }
    }

    const rows: ParsedTableRow[] = [];
    for (const trEl of getChildElements(tblEl, 'tr')) {
      const trPr = findFirstChild(trEl, 'trPr');
      const isHeader = Boolean(findFirstChild(trPr, 'tblHeader'));
      const cells: ParsedTableCell[] = [];

      for (const tcEl of getChildElements(trEl, 'tc')) {
        const tcPr = findFirstChild(tcEl, 'tcPr');
        const gridSpanVal = parseInt(findFirstChild(tcPr, 'gridSpan')?.attrs['val'] || '1', 10);
        const colSpan = Number.isFinite(gridSpanVal) && gridSpanVal > 0 ? gridSpanVal : 1;
        const shdFill = parseHexColor(findFirstChild(tcPr, 'shd')?.attrs['fill']);
        const tcW = findFirstChild(tcPr, 'tcW');
        const widthPt =
          tcW?.attrs['type'] === 'dxa' && tcW.attrs['w']
            ? twipsToPt(tcW.attrs['w'])
            : undefined;

        const cellParagraphs: ParsedParagraph[] = [];
        for (const cellChild of getChildElements(tcEl)) {
          if (cellChild.localName === 'p') {
            cellParagraphs.push(await parseParagraphElement(cellChild));
          }
        }

        cells.push({
          paragraphs: cellParagraphs,
          colSpan,
          shadingHex: shdFill,
          widthPt,
        });
      }

      if (cells.length > 0) {
        rows.push({ cells, isHeader });
      }
    }

    return {
      kind: 'table',
      colWidthsPt,
      rows,
      hasBorders,
    };
  };

  const blocks: ParsedBlock[] = [];
  for (const child of getChildElements(body)) {
    checkAbort(signal);
    if (child.localName === 'p') {
      blocks.push(await parseParagraphElement(child));
    } else if (child.localName === 'tbl') {
      blocks.push(await parseTableElement(child));
    } else if (child.localName === 'sdt') {
      // Structured Document Tag (e.g. Table of Contents / cover block)
      const sdtContent = findFirstChild(child, 'sdtContent');
      for (const sub of getChildElements(sdtContent)) {
        if (sub.localName === 'p') blocks.push(await parseParagraphElement(sub));
        else if (sub.localName === 'tbl') blocks.push(await parseTableElement(sub));
      }
    }
  }

  return {
    pageSetup,
    blocks,
    header,
    footer,
    paragraphCount,
    headingCount,
    tableCount,
    imageCount,
    warnings,
  };
}

function normalizeWordTarget(target: string): string {
  const clean = target.replace(/^\/+/, '').replace(/^\.\.\//, '');
  if (clean.startsWith('word/')) return clean;
  return `word/${clean}`;
}

function isPng(bytes: Uint8Array): boolean {
  return bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
}

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

// ============================================================================
// Live HTML Preview Builder
// ============================================================================

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function renderParagraphToPreviewHtml(p: ParsedParagraph): string {
  if (p.pageBreakOnly) {
    return '<hr style="border:none;border-top:2px dashed #cbd5e1;margin:18px 0;" />';
  }
  const tag =
    p.style.headingLevel >= 1 && p.style.headingLevel <= 6
      ? `h${p.style.headingLevel}`
      : 'p';

  const alignStyle = p.style.align !== 'left' ? `text-align:${p.style.align};` : '';
  const indentStyle = p.style.indentLeftPt > 0 ? `padding-left:${Math.min(120, Math.round(p.style.indentLeftPt))}px;` : '';
  const marginStyle = `margin:${Math.round(p.style.spaceBeforePt)}px 0 ${Math.max(4, Math.round(p.style.spaceAfterPt))}px 0;`;

  let inner = p.listMarker ? `<span style="font-weight:600;margin-right:4px;">${escapeHtml(p.listMarker)}</span>` : '';
  for (const run of p.runs) {
    if (run.isPageBreak) {
      inner += '<hr style="border:none;border-top:2px dashed #cbd5e1;margin:14px 0;" />';
      continue;
    }
    if (run.isLineBreak) {
      inner += '<br/>';
      continue;
    }
    if (run.image) {
      const b64 = bytesToBase64(run.image.bytes);
      const maxW = Math.min(540, Math.round(run.image.widthPt * 1.25));
      inner += `<img src="data:${run.image.mimeType};base64,${b64}" alt="Ảnh tài liệu" style="max-width:100%;width:${maxW}px;height:auto;display:inline-block;margin:8px 0;border-radius:4px;" />`;
      continue;
    }
    const fontCss =
      run.style.fontCategory === 'serif'
        ? 'Georgia, "Times New Roman", serif'
        : run.style.fontCategory === 'mono'
        ? '"Courier New", monospace'
        : 'Inter, Arial, sans-serif';
    const styles: string[] = [
      `font-family:${fontCss}`,
      `font-size:${Math.max(10, Math.round(run.style.fontSizePt * 1.18))}px`,
      `color:#${run.style.colorHex}`,
    ];
    if (run.style.bold) styles.push('font-weight:700');
    if (run.style.italic) styles.push('font-style:italic');
    const decors: string[] = [];
    if (run.style.underline) decors.push('underline');
    if (run.style.strike) decors.push('line-through');
    if (decors.length > 0) styles.push(`text-decoration:${decors.join(' ')}`);

    inner += `<span style="${styles.join(';')}">${escapeHtml(run.text)}</span>`;
  }

  if (!inner) return '<p style="margin:4px 0;">&nbsp;</p>';
  return `<${tag} style="${alignStyle}${indentStyle}${marginStyle}line-height:${p.style.lineSpacingMult.toFixed(2)};">${inner}</${tag}>`;
}

function buildPreviewHtml(model: ParsedDocxModel): string {
  const parts: string[] = [];
  if (model.header) {
    parts.push(
      `<div style="font-size:11px;color:#64748b;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:12px;text-align:${model.header.align};">${model.header.lines
        .map((l) => escapeHtml(l.replace(/\{\{PAGE\}\}/g, '1').replace(/\{\{NUMPAGES\}\}/g, '1')))
        .join('<br/>')}</div>`
    );
  }

  for (const blk of model.blocks) {
    if (blk.kind === 'paragraph') {
      parts.push(renderParagraphToPreviewHtml(blk));
    } else {
      const borderCss = blk.hasBorders ? 'border:1px solid #cbd5e1;' : 'border:none;';
      const rowsHtml = blk.rows
        .map((row) => {
          const cellsHtml = row.cells
            .map((cell) => {
              const bg = cell.shadingHex ? `background-color:#${cell.shadingHex};` : row.isHeader ? 'background-color:#f1f5f9;' : '';
              const span = cell.colSpan > 1 ? ` colspan="${cell.colSpan}"` : '';
              const cellInner = cell.paragraphs.map(renderParagraphToPreviewHtml).join('');
              return `<td${span} style="${borderCss}${bg}padding:6px 8px;vertical-align:top;">${cellInner}</td>`;
            })
            .join('');
          return `<tr>${cellsHtml}</tr>`;
        })
        .join('');
      parts.push(`<table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;">${rowsHtml}</table>`);
    }
  }

  if (model.footer) {
    parts.push(
      `<div style="font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:6px;margin-top:16px;text-align:${model.footer.align};">${model.footer.lines
        .map((l) => escapeHtml(l.replace(/\{\{PAGE\}\}/g, '1').replace(/\{\{NUMPAGES\}\}/g, '1')))
        .join('<br/>')}</div>`
    );
  }

  return parts.join('\n') || '<p style="color:#64748b;"><em>(Tài liệu Word không chứa nội dung văn bản)</em></p>';
}

// ============================================================================
// Unicode Vietnamese Font Loader (Browser fetch + Node fs fallback)
// ============================================================================

interface FontBytesBundle {
  sansRegular: Uint8Array;
  sansBold: Uint8Array;
  sansItalic: Uint8Array;
  sansBoldItalic: Uint8Array;
  serifRegular: Uint8Array;
  serifBold: Uint8Array;
  serifItalic: Uint8Array;
  serifBoldItalic: Uint8Array;
  monoRegular: Uint8Array;
  monoBold: Uint8Array;
}

interface EmbeddedFontSet {
  sans: { regular: PDFFont; bold: PDFFont; italic: PDFFont; boldItalic: PDFFont };
  serif: { regular: PDFFont; bold: PDFFont; italic: PDFFont; boldItalic: PDFFont };
  mono: { regular: PDFFont; bold: PDFFont; italic: PDFFont; boldItalic: PDFFont };
}

let cachedFontBytesPromise: Promise<FontBytesBundle> | null = null;

async function fetchFontBytes(fileName: string): Promise<Uint8Array> {
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    const url = getAssetUrl(`fonts/unicode/${fileName}`);
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Không thể tải font Unicode ${fileName} (HTTP ${res.status}).`);
    }
    return new Uint8Array(await res.arrayBuffer());
  }

  // Node.js fallback for automated verification tests
  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  const fontPath = pathMod.resolve(process.cwd(), 'public', 'fonts', 'unicode', fileName);
  const buf = fsMod.readFileSync(fontPath);
  return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
}

async function getUnicodeFontBytes(): Promise<FontBytesBundle> {
  if (!cachedFontBytesPromise) {
    cachedFontBytesPromise = (async () => {
      const [
        sansRegular,
        sansBold,
        sansItalic,
        sansBoldItalic,
        serifRegular,
        serifBold,
        serifItalic,
        serifBoldItalic,
        monoRegular,
        monoBold,
      ] = await Promise.all([
        fetchFontBytes('LiberationSans-Regular.ttf'),
        fetchFontBytes('LiberationSans-Bold.ttf'),
        fetchFontBytes('LiberationSans-Italic.ttf'),
        fetchFontBytes('LiberationSans-BoldItalic.ttf'),
        fetchFontBytes('LiberationSerif-Regular.ttf'),
        fetchFontBytes('LiberationSerif-Bold.ttf'),
        fetchFontBytes('LiberationSerif-Italic.ttf'),
        fetchFontBytes('LiberationSerif-BoldItalic.ttf'),
        fetchFontBytes('LiberationMono-Regular.ttf'),
        fetchFontBytes('LiberationMono-Bold.ttf'),
      ]);

      return {
        sansRegular,
        sansBold,
        sansItalic,
        sansBoldItalic,
        serifRegular,
        serifBold,
        serifItalic,
        serifBoldItalic,
        monoRegular,
        monoBold,
      };
    })().catch((err) => {
      cachedFontBytesPromise = null;
      throw err;
    });
  }
  return cachedFontBytesPromise;
}

async function embedFontSet(pdfDoc: PDFDocument): Promise<EmbeddedFontSet> {
  const b = await getUnicodeFontBytes();
  const [
    sansRegular,
    sansBold,
    sansItalic,
    sansBoldItalic,
    serifRegular,
    serifBold,
    serifItalic,
    serifBoldItalic,
    monoRegular,
    monoBold,
  ] = await Promise.all([
    pdfDoc.embedFont(b.sansRegular, { subset: true }),
    pdfDoc.embedFont(b.sansBold, { subset: true }),
    pdfDoc.embedFont(b.sansItalic, { subset: true }),
    pdfDoc.embedFont(b.sansBoldItalic, { subset: true }),
    pdfDoc.embedFont(b.serifRegular, { subset: true }),
    pdfDoc.embedFont(b.serifBold, { subset: true }),
    pdfDoc.embedFont(b.serifItalic, { subset: true }),
    pdfDoc.embedFont(b.serifBoldItalic, { subset: true }),
    pdfDoc.embedFont(b.monoRegular, { subset: true }),
    pdfDoc.embedFont(b.monoBold, { subset: true }),
  ]);

  return {
    sans: { regular: sansRegular, bold: sansBold, italic: sansItalic, boldItalic: sansBoldItalic },
    serif: { regular: serifRegular, bold: serifBold, italic: serifItalic, boldItalic: serifBoldItalic },
    mono: { regular: monoRegular, bold: monoBold, italic: monoRegular, boldItalic: monoBold },
  };
}

function pickFont(fonts: EmbeddedFontSet, style: RunStyle): PDFFont {
  const family = fonts[style.fontCategory] || fonts.sans;
  if (style.bold && style.italic) return family.boldItalic;
  if (style.bold) return family.bold;
  if (style.italic) return family.italic;
  return family.regular;
}

// ============================================================================
// Vector PDF Layout & Pagination Engine
// ============================================================================

interface StyledSegment {
  text: string;
  style: RunStyle;
  font: PDFFont;
  width: number;
}

interface WrappedLine {
  segments: StyledSegment[];
  totalWidth: number;
  maxFontSize: number;
  isLastLineOfParagraph: boolean;
}

function safeMeasureWidth(font: PDFFont, text: string, size: number): number {
  try {
    return font.widthOfTextAtSize(text, size);
  } catch {
    // Strip characters outside font cmap if any rare emoji/symbol appears
    const cleaned = text.replace(/[^\u0020-\u024F\u1E00-\u1EFF\u2000-\u206F]/g, ' ');
    try {
      return font.widthOfTextAtSize(cleaned, size);
    } catch {
      return text.length * size * 0.5;
    }
  }
}

function filterEncodableText(font: PDFFont, text: string): string {
  try {
    font.encodeText(text);
    return text;
  } catch {
    let safe = '';
    for (const ch of text) {
      try {
        font.encodeText(ch);
        safe += ch;
      } catch {
        safe += ' ';
      }
    }
    return safe;
  }
}

function wrapRunsToLines(
  runs: ParsedRun[],
  fonts: EmbeddedFontSet,
  maxWidth: number,
  firstLineOffset: number,
  listMarker?: string
): Array<{ type: 'line'; line: WrappedLine } | { type: 'image'; image: ParsedImage } | { type: 'pageBreak' }> {
  const output: Array<
    { type: 'line'; line: WrappedLine } | { type: 'image'; image: ParsedImage } | { type: 'pageBreak' }
  > = [];

  let currentSegments: StyledSegment[] = [];
  let currentWidth = 0;
  let currentMaxFont = 11;
  let isFirstLine = true;

  const lineLimit = () => Math.max(40, maxWidth - (isFirstLine ? Math.max(0, firstLineOffset) : 0));

  const flushLine = (isLastOfPara: boolean) => {
    // Trim trailing spaces on wrapped lines
    while (currentSegments.length > 0 && currentSegments[currentSegments.length - 1].text === ' ') {
      const removed = currentSegments.pop()!;
      currentWidth = Math.max(0, currentWidth - removed.width);
    }
    if (currentSegments.length > 0) {
      output.push({
        type: 'line',
        line: {
          segments: currentSegments,
          totalWidth: currentWidth,
          maxFontSize: currentMaxFont,
          isLastLineOfParagraph: isLastOfPara,
        },
      });
    }
    currentSegments = [];
    currentWidth = 0;
    currentMaxFont = 11;
    isFirstLine = false;
  };

  if (listMarker) {
    const firstStyle: RunStyle = runs[0]?.style || {
      fontCategory: 'sans',
      fontSizePt: 11,
      bold: false,
      italic: false,
      underline: false,
      strike: false,
      colorHex: '1E293B',
    };
    const mFont = pickFont(fonts, { ...firstStyle, bold: false });
    const safeMarker = filterEncodableText(mFont, listMarker);
    const mw = safeMeasureWidth(mFont, safeMarker, firstStyle.fontSizePt);
    currentSegments.push({ text: safeMarker, style: firstStyle, font: mFont, width: mw });
    currentWidth += mw;
    currentMaxFont = Math.max(currentMaxFont, firstStyle.fontSizePt);
  }

  for (const run of runs) {
    if (run.isPageBreak) {
      flushLine(true);
      output.push({ type: 'pageBreak' });
      continue;
    }
    if (run.isLineBreak) {
      flushLine(true);
      continue;
    }
    if (run.image) {
      flushLine(true);
      output.push({ type: 'image', image: run.image });
      continue;
    }

    const font = pickFont(fonts, run.style);
    const safeText = filterEncodableText(font, run.text);
    const tokens = safeText.match(/\S+|\s+/g) || [];

    for (const token of tokens) {
      const isSpace = /^\s+$/.test(token);
      if (isSpace && currentSegments.length === 0) continue;

      const tokWidth = safeMeasureWidth(font, token, run.style.fontSizePt);
      const limit = lineLimit();

      if (currentWidth + tokWidth <= limit || currentSegments.length === 0) {
        if (tokWidth > limit && !isSpace) {
          // Break overlong word/URL by character
          let chunk = '';
          let chunkW = 0;
          for (const ch of token) {
            const cw = safeMeasureWidth(font, ch, run.style.fontSizePt);
            if (currentWidth + chunkW + cw > limit && (chunk.length > 0 || currentSegments.length > 0)) {
              if (chunk.length > 0) {
                currentSegments.push({ text: chunk, style: run.style, font, width: chunkW });
                currentWidth += chunkW;
                currentMaxFont = Math.max(currentMaxFont, run.style.fontSizePt);
              }
              flushLine(false);
              chunk = ch;
              chunkW = cw;
            } else {
              chunk += ch;
              chunkW += cw;
            }
          }
          if (chunk.length > 0) {
            currentSegments.push({ text: chunk, style: run.style, font, width: chunkW });
            currentWidth += chunkW;
            currentMaxFont = Math.max(currentMaxFont, run.style.fontSizePt);
          }
        } else {
          currentSegments.push({ text: token, style: run.style, font, width: tokWidth });
          currentWidth += tokWidth;
          currentMaxFont = Math.max(currentMaxFont, run.style.fontSizePt);
        }
      } else {
        flushLine(false);
        if (!isSpace) {
          currentSegments.push({ text: token, style: run.style, font, width: tokWidth });
          currentWidth += tokWidth;
          currentMaxFont = Math.max(currentMaxFont, run.style.fontSizePt);
        }
      }
    }
  }

  flushLine(true);
  return output;
}

async function convertRasterToPngBytesInBrowser(
  bytes: Uint8Array,
  mimeType: string
): Promise<Uint8Array | null> {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return null;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể giải mã hình ảnh'));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || 1;
    canvas.height = img.naturalHeight || 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    try {
      ctx.drawImage(img, 0, 0);
      const dataUrl = canvas.toDataURL('image/png');
      const b64 = dataUrl.split(',')[1];
      if (!b64) return null;
      const bin = atob(b64);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function embedParsedImage(pdfDoc: PDFDocument, img: ParsedImage): Promise<PDFImage | null> {
  try {
    if (img.mimeType === 'image/png' || isPng(img.bytes)) {
      return await pdfDoc.embedPng(img.bytes);
    }
    if (img.mimeType === 'image/jpeg' || isJpeg(img.bytes)) {
      return await pdfDoc.embedJpg(img.bytes);
    }
    const pngBytes = await convertRasterToPngBytesInBrowser(img.bytes, img.mimeType);
    if (pngBytes) {
      return await pdfDoc.embedPng(pngBytes);
    }
    return null;
  } catch {
    return null;
  }
}

function drawWrappedLineOnPage(
  page: PDFPage,
  line: WrappedLine,
  baseX: number,
  yBaseline: number,
  availWidth: number,
  align: TextAlign
): void {
  let startX = baseX;
  if (align === 'center') {
    startX = baseX + Math.max(0, (availWidth - line.totalWidth) / 2);
  } else if (align === 'right') {
    startX = baseX + Math.max(0, availWidth - line.totalWidth);
  }

  // Compute extra space per gap for justified alignment (non-final wrapped lines only)
  let extraSpacePerGap = 0;
  if (align === 'justify' && !line.isLastLineOfParagraph) {
    const spaceCount = line.segments.filter((s) => /^\s+$/.test(s.text)).length;
    const slack = availWidth - line.totalWidth;
    if (spaceCount > 0 && slack > 0 && slack < availWidth * 0.35) {
      extraSpacePerGap = slack / spaceCount;
    }
  }

  // Merge adjacent segments with identical styling when not justifying so text is contiguous in PDF viewers
  const mergedSegments: StyledSegment[] = [];
  if (extraSpacePerGap === 0) {
    for (const seg of line.segments) {
      const prev = mergedSegments[mergedSegments.length - 1];
      if (
        prev &&
        prev.font === seg.font &&
        prev.style.fontSizePt === seg.style.fontSizePt &&
        prev.style.colorHex === seg.style.colorHex &&
        prev.style.underline === seg.style.underline &&
        prev.style.strike === seg.style.strike
      ) {
        prev.text += seg.text;
        prev.width += seg.width;
      } else {
        mergedSegments.push({ ...seg });
      }
    }
  } else {
    mergedSegments.push(...line.segments);
  }

  let cursorX = startX;
  for (const seg of mergedSegments) {
    const color = hexToRgb(seg.style.colorHex);
    if (!/^\s+$/.test(seg.text)) {
      page.drawText(seg.text, {
        x: cursorX,
        y: yBaseline,
        size: seg.style.fontSizePt,
        font: seg.font,
        color,
      });

      if (seg.style.underline) {
        page.drawLine({
          start: { x: cursorX, y: yBaseline - 1.5 },
          end: { x: cursorX + seg.width, y: yBaseline - 1.5 },
          thickness: Math.max(0.6, seg.style.fontSizePt * 0.06),
          color,
        });
      }
      if (seg.style.strike) {
        const midY = yBaseline + seg.style.fontSizePt * 0.32;
        page.drawLine({
          start: { x: cursorX, y: midY },
          end: { x: cursorX + seg.width, y: midY },
          thickness: Math.max(0.6, seg.style.fontSizePt * 0.06),
          color,
        });
      }
    }
    cursorX += seg.width + (/^\s+$/.test(seg.text) ? extraSpacePerGap : 0);
  }
}

// ============================================================================
// Public APIs
// ============================================================================

export async function inspectAndPreviewDocx(
  file: File | { name: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> },
  signal?: AbortSignal
): Promise<DocxInspectionResult> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const model = await parseDocxPackage(bytes, file.name, signal);

  // Rough page estimate based on blocks & content height
  const printableH = Math.max(
    120,
    model.pageSetup.heightPt - model.pageSetup.marginTopPt - model.pageSetup.marginBottomPt
  );
  let estHeight = 0;
  for (const blk of model.blocks) {
    if (blk.kind === 'paragraph') {
      if (blk.pageBreakOnly) {
        estHeight += printableH;
      } else {
        const textLen = blk.runs.reduce((sum, r) => sum + r.text.length, 0);
        const imgH = blk.runs.reduce((sum, r) => sum + (r.image ? Math.min(300, r.image.heightPt) : 0), 0);
        estHeight += Math.max(16, Math.ceil(textLen / 75) * 16) + imgH;
      }
    } else {
      estHeight += blk.rows.length * 26 + 12;
    }
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    paragraphCount: model.paragraphCount,
    headingCount: model.headingCount,
    tableCount: model.tableCount,
    imageCount: model.imageCount,
    hasHeader: Boolean(model.header),
    hasFooter: Boolean(model.footer),
    pageWidthPt: Math.round(model.pageSetup.widthPt),
    pageHeightPt: Math.round(model.pageSetup.heightPt),
    isLandscape: model.pageSetup.isLandscape,
    estimatedPages: Math.max(1, Math.ceil(estHeight / printableH)),
    previewHtml: buildPreviewHtml(model),
    warnings: model.warnings,
  };
}

export async function convertDocxToPdfBytes(
  fileOrBytes: File | Uint8Array | { name: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> },
  options: WordToPdfConvertOptions = {}
): Promise<WordToPdfResult> {
  const tStart = performance.now();
  const { signal, onProgress } = options;

  onProgress?.({
    stage: 'reading',
    message: 'Đang đọc gói tài liệu Word (.docx)...',
    percent: 8,
  });
  checkAbort(signal);

  let bytes: Uint8Array;
  let fileName = 'document.docx';
  if (fileOrBytes instanceof Uint8Array) {
    bytes = fileOrBytes;
  } else {
    fileName = fileOrBytes.name;
    const ab = await fileOrBytes.arrayBuffer();
    bytes = new Uint8Array(ab);
  }

  onProgress?.({
    stage: 'parsing',
    message: 'Đang phân tích bố cục, bảng biểu, kiểu chữ và hình ảnh...',
    percent: 22,
  });

  const model = await parseDocxPackage(bytes, fileName, signal);
  checkAbort(signal);

  onProgress?.({
    stage: 'loading_fonts',
    message: 'Đang nạp bộ font Unicode tiếng Việt cho PDF...',
    percent: 40,
  });

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);
  pdfDoc.setTitle(fileName.replace(/\.docx$/i, ''));
  pdfDoc.setCreator('DopiSery Word to PDF (Client-Side Vector Engine)');
  pdfDoc.setProducer('DopiSery / pdf-lib');

  const fonts = await embedFontSet(pdfDoc);
  checkAbort(signal);

  const {
    widthPt,
    heightPt,
    marginTopPt,
    marginBottomPt,
    marginLeftPt,
    marginRightPt,
    headerDistancePt,
    footerDistancePt,
  } = model.pageSetup;
  const contentWidth = Math.max(120, widthPt - marginLeftPt - marginRightPt);
  const topY = heightPt - marginTopPt;
  const bottomY = marginBottomPt;

  const pages: PDFPage[] = [];
  let page = pdfDoc.addPage([widthPt, heightPt]);
  pages.push(page);
  let cursorY = topY;

  const startNewPage = () => {
    page = pdfDoc.addPage([widthPt, heightPt]);
    pages.push(page);
    cursorY = topY;
  };

  const embeddedImageCache = new Map<string, PDFImage | null>();
  const getEmbeddedPdfImage = async (img: ParsedImage): Promise<PDFImage | null> => {
    if (embeddedImageCache.has(img.targetPath)) {
      return embeddedImageCache.get(img.targetPath) || null;
    }
    const embedded = await embedParsedImage(pdfDoc, img);
    embeddedImageCache.set(img.targetPath, embedded);
    return embedded;
  };

  const renderParagraph = async (p: ParsedParagraph): Promise<void> => {
    if (p.pageBreakOnly) {
      startNewPage();
      return;
    }
    if (p.style.pageBreakBefore && cursorY < topY - 4) {
      startNewPage();
    }

    const indentLeft = Math.min(contentWidth * 0.45, Math.max(0, p.style.indentLeftPt));
    const availW = Math.max(60, contentWidth - indentLeft);
    const items = wrapRunsToLines(
      p.runs,
      fonts,
      availW,
      p.style.indentFirstLinePt,
      p.listMarker
    );

    if (items.length === 0) {
      // Empty spacer paragraph
      cursorY -= Math.max(10, p.style.spaceAfterPt + 6);
      if (cursorY < bottomY) startNewPage();
      return;
    }

    if (cursorY < topY - 1) {
      cursorY -= p.style.spaceBeforePt;
    }

    let firstLine = true;
    for (const item of items) {
      if (item.type === 'pageBreak') {
        startNewPage();
        continue;
      }

      if (item.type === 'image') {
        const pdfImg = await getEmbeddedPdfImage(item.image);
        if (!pdfImg) continue;

        const maxImgW = availW;
        const maxImgH = Math.max(120, topY - bottomY - 12);
        let drawW = item.image.widthPt || pdfImg.width;
        let drawH = item.image.heightPt || pdfImg.height;
        const ratio = Math.min(1, maxImgW / Math.max(1, drawW), maxImgH / Math.max(1, drawH));
        drawW *= ratio;
        drawH *= ratio;

        if (cursorY - drawH < bottomY && cursorY < topY - 4) {
          startNewPage();
        }

        let drawX = marginLeftPt + indentLeft;
        if (p.style.align === 'center') {
          drawX = marginLeftPt + indentLeft + Math.max(0, (availW - drawW) / 2);
        } else if (p.style.align === 'right') {
          drawX = marginLeftPt + indentLeft + Math.max(0, availW - drawW);
        }

        page.drawImage(pdfImg, {
          x: drawX,
          y: cursorY - drawH,
          width: drawW,
          height: drawH,
        });
        cursorY -= drawH + 8;
        continue;
      }

      const lineHeight = item.line.maxFontSize * p.style.lineSpacingMult;
      if (cursorY - lineHeight < bottomY) {
        startNewPage();
      }

      const extraFirst = firstLine ? Math.max(0, p.style.indentFirstLinePt) : 0;
      const lineX = marginLeftPt + indentLeft + extraFirst;
      const lineAvailW = Math.max(40, availW - extraFirst);
      const yBaseline = cursorY - item.line.maxFontSize;

      drawWrappedLineOnPage(page, item.line, lineX, yBaseline, lineAvailW, p.style.align);
      cursorY -= lineHeight;
      firstLine = false;
    }

    cursorY -= p.style.spaceAfterPt;
  };

  const renderTable = async (tbl: ParsedTable): Promise<void> => {
    if (tbl.rows.length === 0) return;

    // Determine column count across rows (respecting colSpan)
    const numCols = Math.max(
      tbl.colWidthsPt.length,
      ...tbl.rows.map((r) => r.cells.reduce((sum, c) => sum + c.colSpan, 0)),
      1
    );

    let colWidths: number[];
    if (tbl.colWidthsPt.length === numCols && tbl.colWidthsPt.every((w) => w > 0)) {
      const totalW = tbl.colWidthsPt.reduce((a, b) => a + b, 0);
      const scale = totalW > contentWidth || totalW < contentWidth * 0.5 ? contentWidth / totalW : 1;
      colWidths = tbl.colWidthsPt.map((w) => w * scale);
    } else {
      const equalW = contentWidth / numCols;
      colWidths = Array.from({ length: numCols }, () => equalW);
    }

    const cellPadX = 6;
    const cellPadY = 5;
    const borderColor = rgb(0.76, 0.8, 0.85);
    const headerRow = tbl.rows[0]?.isHeader ? tbl.rows[0] : null;

    const layoutRow = (row: ParsedTableRow) => {
      let colIdx = 0;
      let maxCellHeight = 20;
      const laidOutCells: Array<{
        x: number;
        width: number;
        shadingHex?: string;
        linesByPara: Array<{ align: TextAlign; lineSpacing: number; lines: WrappedLine[] }>;
      }> = [];

      for (const cell of row.cells) {
        let cellW = 0;
        for (let k = 0; k < cell.colSpan && colIdx + k < colWidths.length; k++) {
          cellW += colWidths[colIdx + k];
        }
        if (cellW <= 0) cellW = contentWidth / numCols;

        const cellX =
          marginLeftPt + colWidths.slice(0, colIdx).reduce((a, b) => a + b, 0);
        colIdx += cell.colSpan;

        const innerW = Math.max(20, cellW - cellPadX * 2);
        let cellH = cellPadY * 2;
        const linesByPara: Array<{ align: TextAlign; lineSpacing: number; lines: WrappedLine[] }> = [];

        for (const cp of cell.paragraphs) {
          const items = wrapRunsToLines(cp.runs, fonts, innerW, 0, cp.listMarker);
          const lines = items
            .filter((it): it is { type: 'line'; line: WrappedLine } => it.type === 'line')
            .map((it) => it.line);
          if (lines.length === 0) {
            cellH += 10;
          } else {
            for (const l of lines) {
              cellH += l.maxFontSize * cp.style.lineSpacingMult;
            }
          }
          linesByPara.push({
            align: cp.style.align,
            lineSpacing: cp.style.lineSpacingMult,
            lines,
          });
        }

        maxCellHeight = Math.max(maxCellHeight, cellH);
        laidOutCells.push({
          x: cellX,
          width: cellW,
          shadingHex: cell.shadingHex || (row.isHeader ? 'F1F5F9' : undefined),
          linesByPara,
        });
      }

      return { rowHeight: maxCellHeight, laidOutCells };
    };

    const drawLaidOutRow = (
      laidOut: ReturnType<typeof layoutRow>,
      rowTopY: number
    ) => {
      const rowBottomY = rowTopY - laidOut.rowHeight;
      for (const c of laidOut.laidOutCells) {
        if (c.shadingHex) {
          page.drawRectangle({
            x: c.x,
            y: rowBottomY,
            width: c.width,
            height: laidOut.rowHeight,
            color: hexToRgb(c.shadingHex),
          });
        }
        if (tbl.hasBorders) {
          page.drawRectangle({
            x: c.x,
            y: rowBottomY,
            width: c.width,
            height: laidOut.rowHeight,
            borderColor,
            borderWidth: 0.6,
          });
        }

        let cellY = rowTopY - cellPadY;
        const innerW = Math.max(20, c.width - cellPadX * 2);
        for (const pGroup of c.linesByPara) {
          if (pGroup.lines.length === 0) {
            cellY -= 10;
            continue;
          }
          for (const l of pGroup.lines) {
            const lh = l.maxFontSize * pGroup.lineSpacing;
            drawWrappedLineOnPage(
              page,
              l,
              c.x + cellPadX,
              cellY - l.maxFontSize,
              innerW,
              pGroup.align
            );
            cellY -= lh;
          }
        }
      }
    };

    cursorY -= 4;
    for (let rIdx = 0; rIdx < tbl.rows.length; rIdx++) {
      const row = tbl.rows[rIdx];
      const laidOut = layoutRow(row);

      if (cursorY - laidOut.rowHeight < bottomY && cursorY < topY - 4) {
        startNewPage();
        // Repeat header row on new page if marked with w:tblHeader
        if (headerRow && rIdx > 0) {
          const hdrLayout = layoutRow(headerRow);
          drawLaidOutRow(hdrLayout, cursorY);
          cursorY -= hdrLayout.rowHeight;
        }
      }

      drawLaidOutRow(laidOut, cursorY);
      cursorY -= laidOut.rowHeight;
    }
    cursorY -= 8;
  };

  // Render all document blocks with real progress updates
  const totalBlocks = Math.max(1, model.blocks.length);
  for (let idx = 0; idx < model.blocks.length; idx++) {
    checkAbort(signal);

    if (idx === 0 || idx % 8 === 0 || idx === model.blocks.length - 1) {
      const pct = 45 + Math.round(((idx + 1) / totalBlocks) * 45);
      onProgress?.({
        stage: 'rendering',
        message: `Đang kết xuất trang PDF (khối ${idx + 1}/${totalBlocks})...`,
        percent: Math.min(90, pct),
        currentBlock: idx + 1,
        totalBlocks,
      });
    }

    const blk = model.blocks[idx];
    if (blk.kind === 'paragraph') {
      await renderParagraph(blk);
    } else {
      await renderTable(blk);
    }

    if (idx % 25 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // Draw Headers & Footers across all generated pages with live PAGE / NUMPAGES substitution
  const totalPages = pages.length;
  const hfColor = rgb(0.39, 0.45, 0.55);
  const hfSize = 9;
  const hfFont = fonts.sans.regular;

  const drawHeaderFooterBlock = (
    p: PDFPage,
    hf: HeaderFooterContent,
    yStart: number,
    pageNum: number
  ) => {
    let y = yStart;
    for (const rawLine of hf.lines) {
      const resolved = filterEncodableText(
        hfFont,
        rawLine
          .replace(/\{\{PAGE\}\}/g, String(pageNum))
          .replace(/\{\{NUMPAGES\}\}/g, String(totalPages))
      );
      const w = safeMeasureWidth(hfFont, resolved, hfSize);
      let x = marginLeftPt;
      if (hf.align === 'center') x = marginLeftPt + Math.max(0, (contentWidth - w) / 2);
      else if (hf.align === 'right') x = marginLeftPt + Math.max(0, contentWidth - w);

      p.drawText(resolved, { x, y, size: hfSize, font: hfFont, color: hfColor });
      y -= hfSize * 1.3;
    }
  };

  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    const targetPage = pages[pIdx];
    const pageNum = pIdx + 1;
    if (model.header) {
      const headerY = Math.min(heightPt - 18, heightPt - headerDistancePt);
      drawHeaderFooterBlock(targetPage, model.header, headerY, pageNum);
    }
    if (model.footer) {
      const footerY = Math.max(16, footerDistancePt);
      drawHeaderFooterBlock(targetPage, model.footer, footerY, pageNum);
    }
  }

  onProgress?.({
    stage: 'saving',
    message: 'Đang đóng gói tệp PDF hoàn chỉnh...',
    percent: 95,
  });
  checkAbort(signal);

  const pdfBytes = await pdfDoc.save();
  const elapsedMs = Math.round(performance.now() - tStart);

  onProgress?.({
    stage: 'saving',
    message: `Hoàn tất chuyển đổi (${totalPages} trang) trong ${(elapsedMs / 1000).toFixed(2)}s!`,
    percent: 100,
  });

  return {
    pdfBytes,
    pageCount: totalPages,
    paragraphCount: model.paragraphCount,
    tableCount: model.tableCount,
    imageCount: model.imageCount,
    warnings: model.warnings,
    elapsedMs,
  };
}
