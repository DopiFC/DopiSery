import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Table as TableIcon,
  Download,
  Copy,
  Check,
  Undo2,
  Redo2,
  Search,
  Replace,
  SplitSquareVertical,
  Type,
  Palette,
  FileDown,
  ArrowLeft,
  Save,
  BookOpen,
  Clock,
} from 'lucide-react';
import { exportHtmlToDocxBlob } from '../services/docxExportService';
import { downloadBlob, getBaseFileName } from '../utils/fileUtils';
import { ConversionPerformanceTiming } from '../services/pdfService';

interface DocumentEditorProps {
  initialHtml: string;
  sourceFileName: string;
  timing?: ConversionPerformanceTiming;
  onBack: () => void;
  onExported?: () => void;
}

const FONT_FAMILIES = [
  { label: 'Calibri (Chuẩn Word)', value: 'Calibri' },
  { label: 'Times New Roman', value: 'Times New Roman' },
  { label: 'Arial', value: 'Arial' },
  { label: 'Inter', value: 'Inter' },
  { label: 'Georgia', value: 'Georgia' },
  { label: 'Courier New', value: 'Courier New' },
];

const FONT_SIZES = [
  { label: '10 pt', execSize: '2', pt: '10pt' },
  { label: '11 pt', execSize: '2', pt: '11pt' },
  { label: '12 pt', execSize: '3', pt: '12pt' },
  { label: '14 pt', execSize: '4', pt: '14pt' },
  { label: '16 pt', execSize: '4', pt: '16pt' },
  { label: '18 pt', execSize: '5', pt: '18pt' },
  { label: '24 pt', execSize: '6', pt: '24pt' },
];

interface OutlineItem {
  index: number;
  text: string;
  tag: string;
}

export const DocumentEditor: React.FC<DocumentEditorProps> = ({
  initialHtml,
  sourceFileName,
  timing,
  onBack,
  onExported,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [showOutline, setShowOutline] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [showSearchReplace, setShowSearchReplace] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [searchStatus, setSearchStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [fontFamily, setFontFamily] = useState('Calibri');
  const [fontSizePt, setFontSizePt] = useState('12pt');
  const [textColor, setTextColor] = useState('#0f172a');

  const draftStorageKey = useMemo(
    () => `dopisery_draft_${sourceFileName}`,
    [sourceFileName]
  );

  // Load initial content
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = initialHtml;
      refreshMetricsAndOutline(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHtml]);

  const refreshMetricsAndOutline = (markDirty = true) => {
    if (!editorRef.current) return;
    const text = editorRef.current.innerText || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    setWordCount(words);
    setCharCount(text.length);

    // Extract headings and page breaks for quick outline sidebar
    const nodes = editorRef.current.querySelectorAll('h1, h2, h3, .page-break');
    const items: OutlineItem[] = [];
    nodes.forEach((node, idx) => {
      const t = (node.textContent || '').trim();
      if (t) {
        items.push({
          index: idx,
          text: t.slice(0, 60),
          tag: node.classList.contains('page-break') ? 'PAGE' : node.tagName.toUpperCase(),
        });
      }
    });
    setOutline(items);

    if (markDirty) {
      setHasUnsavedChanges(true);
    }
  };

  const executeCommand = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
    }
    refreshMetricsAndOutline(true);
  };

  const handleHeading = (tag: 'h1' | 'h2' | 'h3' | 'p') => {
    executeCommand('formatBlock', tag);
  };

  const handleFontFamilyChange = (newFont: string) => {
    setFontFamily(newFont);
    executeCommand('fontName', newFont);
  };

  const handleFontSizeChange = (ptValue: string) => {
    setFontSizePt(ptValue);
    const matched = FONT_SIZES.find((s) => s.pt === ptValue);
    if (matched) {
      executeCommand('fontSize', matched.execSize);
    }
  };

  const handleColorChange = (hex: string) => {
    setTextColor(hex);
    executeCommand('foreColor', hex);
  };

  const handleSaveLocalDraft = () => {
    if (!editorRef.current) return;
    try {
      sessionStorage.setItem(draftStorageKey, editorRef.current.innerHTML);
      const timeStr = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setLastSavedAt(timeStr);
      setHasUnsavedChanges(false);
    } catch {
      // If sessionStorage quota exceeded on huge doc, still acknowledge in-memory sync
      setLastSavedAt(new Date().toLocaleTimeString('vi-VN'));
      setHasUnsavedChanges(false);
    }
  };

  const handleScrollToOutlineItem = (idx: number) => {
    if (!editorRef.current) return;
    const nodes = editorRef.current.querySelectorAll('h1, h2, h3, .page-break');
    const target = nodes[idx];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleInsertTable = () => {
    const tableHtml = `
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; border: 1px solid #cbd5e1;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th style="border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left;">Tiêu đề 1</th>
            <th style="border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left;">Tiêu đề 2</th>
            <th style="border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left;">Tiêu đề 3</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="border: 1px solid #cbd5e1; padding: 8px 12px;">Dữ liệu 1</td>
            <td style="border: 1px solid #cbd5e1; padding: 8px 12px;">Dữ liệu 2</td>
            <td style="border: 1px solid #cbd5e1; padding: 8px 12px;">Dữ liệu 3</td>
          </tr>
          <tr>
            <td style="border: 1px solid #cbd5e1; padding: 8px 12px;">Dữ liệu 4</td>
            <td style="border: 1px solid #cbd5e1; padding: 8px 12px;">Dữ liệu 5</td>
            <td style="border: 1px solid #cbd5e1; padding: 8px 12px;">Dữ liệu 6</td>
          </tr>
        </tbody>
      </table>
      <p></p>
    `;
    executeCommand('insertHTML', tableHtml);
  };

  const handleInsertPageBreak = () => {
    const pageBreakHtml = `
      <div class="page-break" style="margin: 24px 0; border-top: 2px dashed #94a3b8; text-align: center; color: #64748b; font-size: 12px; padding-top: 4px; user-select: none;">
        — Ngắt trang tài liệu —
      </div>
      <p></p>
    `;
    executeCommand('insertHTML', pageBreakHtml);
  };

  const handleFindReplace = (replaceAll = false) => {
    if (!editorRef.current || !searchQuery) return;
    setSearchStatus(null);
    const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const testRegex = new RegExp(escaped, 'i');

    if (!testRegex.test(editorRef.current.innerText)) {
      setSearchStatus(`Không tìm thấy từ "${searchQuery}" trong văn bản.`);
      return;
    }

    // Replace safely in text nodes only so HTML tags/attributes are never corrupted
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    let current = walker.nextNode();
    while (current) {
      textNodes.push(current as Text);
      current = walker.nextNode();
    }

    let replacements = 0;
    const nodeRegex = new RegExp(escaped, replaceAll ? 'gi' : 'i');

    for (const textNode of textNodes) {
      const content = textNode.textContent || '';
      if (nodeRegex.test(content)) {
        if (replaceAll) {
          const matches = content.match(new RegExp(escaped, 'gi'));
          replacements += matches ? matches.length : 1;
          textNode.textContent = content.replace(new RegExp(escaped, 'gi'), replaceQuery);
        } else {
          textNode.textContent = content.replace(new RegExp(escaped, 'i'), replaceQuery);
          replacements = 1;
          break;
        }
      }
    }

    refreshMetricsAndOutline(true);
    setSearchStatus(
      replaceAll
        ? `Đã thay thế ${replacements} vị trí trùng khớp.`
        : 'Đã thay thế vị trí đầu tiên tìm thấy.'
    );
  };

  const handleDownloadDocx = async () => {
    if (!editorRef.current) return;
    setIsExporting(true);
    setExportError(null);

    try {
      const html = editorRef.current.innerHTML;
      const baseName = getBaseFileName(sourceFileName) || 'Tai_lieu';
      const outName = `${baseName}_DopiSery.docx`;

      const blob = await exportHtmlToDocxBlob(html, baseName, fontFamily);
      if (!blob || blob.size === 0) {
        throw new Error('File DOCX tạo ra bị rỗng.');
      }
      downloadBlob(blob, outName);
      setHasUnsavedChanges(false);
      setLastSavedAt(new Date().toLocaleTimeString('vi-VN'));
      onExported?.();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setExportError('Lỗi xuất tệp Word (.docx): ' + msg);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadTxt = () => {
    if (!editorRef.current) return;
    const text = editorRef.current.innerText || '';
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const baseName = getBaseFileName(sourceFileName) || 'Tai_lieu';
    downloadBlob(blob, `${baseName}_van_ban.txt`);
  };

  const handleCopyText = async () => {
    if (!editorRef.current) return;
    try {
      await navigator.clipboard.writeText(editorRef.current.innerText || '');
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      setSearchStatus('Không thể sao chép tự động. Vui lòng chọn văn bản và nhấn Ctrl+C.');
    }
  };

  return (
    <div className="flex flex-col min-h-[75vh] space-y-3 animate-fade-in">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-[#0B132B] dark:text-white truncate max-w-[200px] sm:max-w-md">
                {sourceFileName}
              </h2>
              {hasUnsavedChanges ? (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
                  Chưa xuất / lưu
                </span>
              ) : (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                  {lastSavedAt ? `Đã lưu ${lastSavedAt}` : 'Đã đồng bộ'}
                </span>
              )}
              {timing && (
                <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0">
                  <Clock className="w-3 h-3" />
                  {(timing.totalMs / 1000).toFixed(2)}s ({timing.nativePagesRun} trang chữ • {timing.ocrPagesRun} trang OCR)
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Trình soạn thảo trực tiếp • {wordCount} từ • {charCount} ký tự
            </p>
          </div>
        </div>

        {/* Export & Save Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSaveLocalDraft}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
            title="Lưu bản nháp chỉnh sửa trong phiên trình duyệt"
          >
            <Save className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Lưu nội dung</span>
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition cursor-pointer"
            title="Sao chép toàn bộ văn bản"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isCopied ? 'Đã sao chép' : 'Sao chép'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition cursor-pointer"
            title="Tải văn bản thô (.txt)"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tải TXT</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadDocx}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Đang tạo DOCX...' : 'Tải xuống Word (.docx)'}</span>
          </button>
        </div>
      </div>

      {exportError && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {exportError}
        </div>
      )}

      {/* Rich Formatting Ribbon Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2.5 flex flex-wrap items-center gap-1 sm:gap-1.5 text-slate-700 dark:text-slate-200 text-xs shadow-xs">
        {/* Undo / Redo */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5">
          <button
            type="button"
            onClick={() => executeCommand('undo')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Hoàn tác (Ctrl+Z)"
            aria-label="Hoàn tác"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('redo')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Làm lại (Ctrl+Y)"
            aria-label="Làm lại"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Font Family & Size */}
        <div className="flex items-center gap-1 border-r border-slate-200 dark:border-slate-700 pr-1.5">
          <div className="flex items-center gap-1">
            <Type className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            <select
              value={fontFamily}
              onChange={(e) => handleFontFamilyChange(e.target.value)}
              aria-label="Chọn font chữ"
              className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium outline-none cursor-pointer"
            >
              {FONT_FAMILIES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <select
            value={fontSizePt}
            onChange={(e) => handleFontSizeChange(e.target.value)}
            aria-label="Chọn cỡ chữ"
            className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium outline-none cursor-pointer"
          >
            {FONT_SIZES.map((s) => (
              <option key={s.pt} value={s.pt}>
                {s.label}
              </option>
            ))}
          </select>

          <label
            className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="Đổi màu chữ"
          >
            <Palette className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="color"
              value={textColor}
              onChange={(e) => handleColorChange(e.target.value)}
              aria-label="Chọn màu chữ"
              className="w-4 h-4 rounded border-0 p-0 bg-transparent cursor-pointer"
            />
          </label>
        </div>

        {/* Headings */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5">
          <button
            type="button"
            onClick={() => handleHeading('h1')}
            className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold transition cursor-pointer"
            title="Tiêu đề 1"
          >
            H1
          </button>
          <button
            type="button"
            onClick={() => handleHeading('h2')}
            className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-semibold transition cursor-pointer"
            title="Tiêu đề 2"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => handleHeading('h3')}
            className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-medium transition cursor-pointer"
            title="Tiêu đề 3"
          >
            H3
          </button>
          <button
            type="button"
            onClick={() => handleHeading('p')}
            className="px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Đoạn văn bình thường"
          >
            Đoạn văn
          </button>
        </div>

        {/* Text styling */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5">
          <button
            type="button"
            onClick={() => executeCommand('bold')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold transition cursor-pointer"
            title="In đậm (Ctrl+B)"
            aria-label="In đậm"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('italic')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg italic transition cursor-pointer"
            title="In nghiêng (Ctrl+I)"
            aria-label="In nghiêng"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('underline')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg underline transition cursor-pointer"
            title="Gạch chân (Ctrl+U)"
            aria-label="Gạch chân"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('strikeThrough')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Gạch giữa chữ"
            aria-label="Gạch giữa chữ"
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5">
          <button
            type="button"
            onClick={() => executeCommand('justifyLeft')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Căn lề trái"
            aria-label="Căn trái"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('justifyCenter')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Căn giữa"
            aria-label="Căn giữa"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('justifyRight')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Căn lề phải"
            aria-label="Căn phải"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('justifyFull')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Căn đều hai bên"
            aria-label="Căn đều"
          >
            <AlignJustify className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Lists */}
        <div className="flex items-center gap-0.5 border-r border-slate-200 dark:border-slate-700 pr-1.5">
          <button
            type="button"
            onClick={() => executeCommand('insertUnorderedList')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Danh sách dấu đầu dòng"
            aria-label="Danh sách dấu đầu dòng"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => executeCommand('insertOrderedList')}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Danh sách đánh số"
            aria-label="Danh sách đánh số"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Insert Table, Page break, Search, Outline toggle */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleInsertTable}
            className="flex items-center gap-1 px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Chèn bảng biểu"
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Bảng</span>
          </button>
          <button
            type="button"
            onClick={handleInsertPageBreak}
            className="flex items-center gap-1 px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Chèn ngắt trang"
          >
            <SplitSquareVertical className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Ngắt trang</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSearchReplace(!showSearchReplace)}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg transition cursor-pointer ${
              showSearchReplace
                ? 'bg-[#2563EB] text-white'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Tìm kiếm & Thay thế"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tìm kiếm</span>
          </button>
          {outline.length > 0 && (
            <button
              type="button"
              onClick={() => setShowOutline(!showOutline)}
              className={`hidden lg:flex items-center gap-1 px-2 py-1 rounded-lg transition cursor-pointer ${
                showOutline
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Hiện / Ẩn mục lục tài liệu"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Mục lục</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Replace Floating Bar */}
      {showSearchReplace && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 shadow-md space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 flex-1 min-w-[140px]">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Từ khóa cần tìm..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent border-none outline-none w-full text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5 flex-1 min-w-[140px]">
              <Replace className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Thay thế bằng..."
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                className="bg-transparent border-none outline-none w-full text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>

            <button
              type="button"
              onClick={() => handleFindReplace(false)}
              className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium rounded-xl transition cursor-pointer"
            >
              Thay thế
            </button>
            <button
              type="button"
              onClick={() => handleFindReplace(true)}
              className="px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium rounded-xl transition cursor-pointer"
            >
              Thay tất cả
            </button>
          </div>
          {searchStatus && (
            <p className="text-[11px] font-medium text-blue-700 dark:text-blue-300 px-1">
              {searchStatus}
            </p>
          )}
        </div>
      )}

      {/* Workspace Area: Optional Outline Sidebar + Main Word Canvas */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {showOutline && outline.length > 0 && (
          <aside className="hidden lg:block lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 space-y-2.5 sticky top-20 max-h-[70vh] overflow-y-auto">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Cấu trúc & Trang ({outline.length})
            </h3>
            <ul className="space-y-1 text-xs">
              {outline.map((item) => (
                <li key={item.index}>
                  <button
                    type="button"
                    onClick={() => handleScrollToOutlineItem(item.index)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-slate-800 transition truncate cursor-pointer ${
                      item.tag === 'PAGE'
                        ? 'text-slate-400 dark:text-slate-500 italic text-[11px]'
                        : item.tag === 'H1'
                        ? 'font-bold text-[#0B132B] dark:text-white'
                        : 'font-medium text-slate-600 dark:text-slate-300 pl-4'
                    }`}
                    title={item.text}
                  >
                    {item.text}
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}

        {/* Word Paper Canvas */}
        <div
          className={`${
            showOutline && outline.length > 0 ? 'lg:col-span-9' : 'lg:col-span-12'
          } bg-slate-200/60 dark:bg-slate-950/80 p-3 sm:p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex justify-center`}
        >
          <div
            ref={editorRef}
            contentEditable
            onInput={() => refreshMetricsAndOutline(true)}
            spellCheck={false}
            className="w-full max-w-4xl min-h-[680px] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 p-6 sm:p-12 shadow-xl rounded-xl outline-none focus:ring-2 focus:ring-blue-500/30 leading-relaxed text-sm sm:text-base border border-slate-200/80 dark:border-slate-800 transition-shadow [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:mb-3 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3"
            style={{
              fontFamily: `${fontFamily}, Inter, sans-serif`,
              fontSize: fontSizePt,
            }}
          />
        </div>
      </div>
    </div>
  );
};
