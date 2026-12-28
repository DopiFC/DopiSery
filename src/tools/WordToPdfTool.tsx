import React, { useState, useRef } from 'react';
import {
  FileText,
  UploadCloud,
  Eye,
  EyeOff,
  Download,
  RefreshCw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Loader2,
  XCircle,
  RotateCcw,
  ArrowRight,
  Table2,
  Image as ImageIcon,
  Heading,
  FileCheck2,
  Info,
} from 'lucide-react';
import {
  inspectAndPreviewDocx,
  convertDocxToPdfBytes,
  DocxInspectionResult,
  WordToPdfProgress,
  WordToPdfResult,
} from '../services/wordToPdfService';
import { downloadUint8Array, formatBytes, getBaseFileName } from '../utils/fileUtils';

interface WordToPdfToolProps {
  hideHeader?: boolean;
}

const STAGE_LABELS: Record<WordToPdfProgress['stage'], string> = {
  reading: 'Đọc tệp DOCX',
  parsing: 'Phân tích cấu trúc',
  loading_fonts: 'Nạp font tiếng Việt',
  rendering: 'Kết xuất PDF Vector',
  saving: 'Đóng gói tệp PDF',
};

export const WordToPdfTool: React.FC<WordToPdfToolProps> = ({ hideHeader = false }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [inspection, setInspection] = useState<DocxInspectionResult | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState<WordToPdfProgress | null>(null);
  const [result, setResult] = useState<WordToPdfResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFileSelected = async (file: File) => {
    setSelectedFile(file);
    setInspection(null);
    setResult(null);
    setErrorMessage(null);
    setProgress(null);
    setIsInspecting(true);

    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage('Tệp Word vượt quá giới hạn khuyến nghị 50MB khi xử lý trực tiếp trên trình duyệt.');
      setIsInspecting(false);
      return;
    }

    try {
      const info = await inspectAndPreviewDocx(file);
      setInspection(info);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg);
      setInspection(null);
    } finally {
      setIsInspecting(false);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
    if (e.target) e.target.value = '';
  };

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
  };

  const handleStartConvert = async () => {
    if (!selectedFile) return;
    setIsConverting(true);
    setErrorMessage(null);
    setResult(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const output = await convertDocxToPdfBytes(selectedFile, {
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });
      setResult(output);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (controller.signal.aborted || msg.includes('hủy')) {
        setErrorMessage('Bạn đã hủy quá trình chuyển đổi. Bạn có thể bấm thử lại bất cứ lúc nào.');
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setIsConverting(false);
      setProgress(null);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    abortControllerRef.current?.abort();
    setIsConverting(false);
    setProgress(null);
  };

  const handleDownloadPdf = () => {
    if (!result || !selectedFile) return;
    const outName = `${getBaseFileName(selectedFile.name)}.pdf`;
    downloadUint8Array(result.pdfBytes, outName, 'application/pdf');
  };

  const handleReset = () => {
    handleCancel();
    setSelectedFile(null);
    setInspection(null);
    setResult(null);
    setProgress(null);
    setErrorMessage(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {!hideHeader && (
        <div className="text-center space-y-2.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
            Chuyển đổi Word sang PDF
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Chuyển tài liệu Word thành PDF nhanh chóng, thuận tiện và dễ chia sẻ.
          </p>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-8 shadow-lg shadow-blue-950/5 dark:shadow-none space-y-6">
        {!selectedFile ? (
          /* Upload Box */
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={`relative rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all ${
              isDragging
                ? 'border-[#2563EB] bg-blue-50/80 dark:bg-blue-950/40 scale-[1.01]'
                : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600 bg-slate-50/50 dark:bg-slate-800/30'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword"
              onChange={onInputChange}
              className="hidden"
              aria-label="Chọn tệp Word DOCX"
            />
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white flex items-center justify-center shadow-lg shadow-blue-600/25 mb-4">
              <UploadCloud className="w-8 h-8" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0B132B] dark:text-white">
              Kéo thả tệp Word (.docx) vào đây
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
              Hỗ trợ tài liệu Word chuẩn hiện đại (.docx) tối đa 50MB. Tạo tệp PDF chứa văn bản thật (có thể tìm kiếm & sao chép chữ tiếng Việt).
            </p>
            <div className="mt-5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-bold text-sm shadow-md shadow-blue-600/25 transition cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Chọn tệp Word (.docx)</span>
              </button>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-full border border-emerald-200/80 dark:border-emerald-800/60">
              <ShieldCheck className="w-3.5 h-3.5" />
              Xử lý 100% cục bộ trên trình duyệt — không gửi tài liệu lên máy chủ
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Selected File Header */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-3 rounded-xl bg-blue-500/10 text-[#2563EB] dark:text-blue-400 border border-blue-500/20 shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-[#0B132B] dark:text-white text-sm sm:text-base truncate max-w-xs sm:max-w-md">
                    {selectedFile.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatBytes(selectedFile.size)} •{' '}
                    {isInspecting
                      ? 'Đang đọc cấu trúc tài liệu Word...'
                      : inspection
                      ? `Ước tính ~${inspection.estimatedPages} trang (${inspection.isLandscape ? 'Khổ ngang' : 'Khổ dọc'})`
                      : 'Không đọc được tệp'}
                  </p>
                </div>
              </div>

              {!isConverting && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:border-rose-200 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa / Chọn tệp khác</span>
                </button>
              )}
            </div>

            {/* Inspection Metadata Summary */}
            {inspection && !result && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-blue-500" />
                    Đoạn văn
                  </div>
                  <div className="text-base font-bold text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                    {inspection.paragraphCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Heading className="w-3.5 h-3.5 text-indigo-500" />
                    Tiêu đề
                  </div>
                  <div className="text-base font-bold text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                    {inspection.headingCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Table2 className="w-3.5 h-3.5 text-emerald-500" />
                    Bảng biểu
                  </div>
                  <div className="text-base font-bold text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                    {inspection.tableCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
                  <div className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-500" />
                    Hình ảnh
                  </div>
                  <div className="text-base font-bold text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                    {inspection.imageCount}
                  </div>
                </div>
              </div>
            )}

            {/* Honest Warnings about Unsupported Complex OOXML Elements */}
            {inspection && inspection.warnings.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs space-y-1.5">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Lưu ý về các thành phần phức tạp trong tài liệu:</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {inspection.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Live Document Preview */}
            {inspection && !result && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#2563EB]" />
                    <span>Xem trước nội dung tài liệu</span>
                    {(inspection.hasHeader || inspection.hasFooter) && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-300 border border-blue-200/70 dark:border-blue-800">
                        Có {inspection.hasHeader && inspection.hasFooter ? 'Header & Footer' : inspection.hasHeader ? 'Header' : 'Footer'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPreview((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                  >
                    {showPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPreview ? 'Ẩn xem trước' : 'Hiện xem trước'}</span>
                  </button>
                </div>

                {showPreview && (
                  <div className="p-4 sm:p-6 bg-slate-100/80 dark:bg-slate-950/60 max-h-[380px] overflow-y-auto">
                    <div
                      className="mx-auto max-w-[700px] bg-white text-slate-900 rounded-lg shadow-sm border border-slate-200 p-6 sm:p-8 text-sm leading-relaxed break-words overflow-x-auto"
                      dangerouslySetInnerHTML={{ __html: inspection.previewHtml }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Error State */}
            {errorMessage && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                  <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
                  <div>
                    <p className="font-bold">Không thể chuyển đổi tệp này</p>
                    <p className="mt-0.5 leading-relaxed">{errorMessage}</p>
                  </div>
                </div>
                {inspection && !isConverting && (
                  <button
                    type="button"
                    onClick={handleStartConvert}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Thử lại</span>
                  </button>
                )}
              </div>
            )}

            {/* Live Progress State */}
            {isConverting && progress && (
              <div className="p-5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/70 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B132B] dark:text-white min-w-0">
                    <Loader2 className="w-4 h-4 animate-spin text-[#2563EB] shrink-0" />
                    <span className="truncate">
                      {STAGE_LABELS[progress.stage]}: {progress.message}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-extrabold text-[#2563EB] dark:text-blue-400 tabular-nums">
                      {progress.percent}%
                    </span>
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Hủy</span>
                    </button>
                  </div>
                </div>
                <div className="w-full h-2.5 rounded-full bg-blue-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] rounded-full transition-all duration-200"
                    style={{ width: `${Math.min(100, Math.max(0, progress.percent))}%` }}
                  />
                </div>
              </div>
            )}

            {/* Convert Action Button */}
            {inspection && !isConverting && !result && (
              <button
                type="button"
                onClick={handleStartConvert}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-bold text-sm sm:text-base shadow-lg shadow-blue-600/25 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Chuyển đổi Word sang PDF ngay</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            )}

            {/* Success Result Card */}
            {result && (
              <div className="p-6 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-emerald-950 dark:text-emerald-200">
                        Chuyển đổi sang PDF thành công!
                      </h3>
                      <p className="text-xs sm:text-sm text-emerald-800/90 dark:text-emerald-300/90 mt-0.5">
                        Đã tạo tệp PDF văn bản thật (hỗ trợ bôi đen, tìm kiếm & dấu tiếng Việt) trong{' '}
                        <strong>{(result.elapsedMs / 1000).toFixed(2)}s</strong>.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-emerald-200/70 dark:border-emerald-800/50">
                    <div className="text-slate-500 dark:text-slate-400">Số trang PDF</div>
                    <div className="text-base font-bold text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                      {result.pageCount} trang
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-emerald-200/70 dark:border-emerald-800/50">
                    <div className="text-slate-500 dark:text-slate-400">Dung lượng PDF</div>
                    <div className="text-base font-bold text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                      {formatBytes(result.pdfBytes.byteLength)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-emerald-200/70 dark:border-emerald-800/50">
                    <div className="text-slate-500 dark:text-slate-400">Bảng & Hình ảnh</div>
                    <div className="text-base font-bold text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                      {result.tableCount} bảng • {result.imageCount} ảnh
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-emerald-200/70 dark:border-emerald-800/50">
                    <div className="text-slate-500 dark:text-slate-400">Định dạng chữ</div>
                    <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400 mt-1">
                      Vector Unicode
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="flex-1 min-w-[200px] py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-bold text-sm shadow-md shadow-blue-600/25 transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Tải xuống PDF ({formatBytes(result.pdfBytes.byteLength)})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="py-3.5 px-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Chuyển đổi file khác</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Technical & Scope Notes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-400">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5 text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Văn bản thật, tìm kiếm được
          </div>
          <p className="leading-relaxed">
            DopiSery kết xuất trực tiếp chữ Unicode (Sans, Serif, Mono) bằng pdf-lib & fontkit — không chụp ảnh màn hình trang Word nên văn bản sắc nét và sao chép được.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5 text-sm">
            <Info className="w-4 h-4 text-[#2563EB]" />
            Phạm vi hỗ trợ & giới hạn
          </div>
          <p className="leading-relaxed">
            Giữ tiêu đề, đoạn văn, danh sách, bảng, ảnh PNG/JPEG, căn lề, ngắt trang và Header/Footer. Các thành phần đồ họa Word đặc thù (SmartArt, Chart động, định dạng .doc cũ) không hỗ trợ trực tiếp trên trình duyệt.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5 text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            100% Bảo mật trên thiết bị
          </div>
          <p className="leading-relaxed">
            Mọi bước đọc .docx, xem trước và xuất .pdf chạy hoàn toàn trong RAM trình duyệt — không cần máy chủ bên thứ ba.
          </p>
        </div>
      </div>
    </div>
  );
};
