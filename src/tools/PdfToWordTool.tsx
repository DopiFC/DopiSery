import React, { useState, useRef } from 'react';
import {
  FileText,
  Languages,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Zap,
  LayoutTemplate,
  FileCheck,
  RotateCcw,
  Trash2,
  UploadCloud,
  Download,
  Edit3,
  Cpu,
} from 'lucide-react';
import { FileUploadZone } from '../components/FileUploadZone';
import { DocumentEditor } from '../components/DocumentEditor';
import { PdfConversionProgress } from '../components/PdfConversionProgress';
import {
  inspectPdfFile,
  convertPdfToEditableHtml,
  PageProcessingProgress,
  PdfDocumentInfo,
  PdfPageError,
  ConversionPerformanceTiming,
  ConversionMode,
} from '../services/pdfService';
import { OcrLanguage } from '../services/ocrService';
import { formatBytes } from '../utils/fileUtils';

interface PdfToWordToolProps {
  hideHeader?: boolean;
}

export const PdfToWordTool: React.FC<PdfToWordToolProps> = ({ hideHeader = false }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docInfo, setDocInfo] = useState<PdfDocumentInfo | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [conversionMode, setConversionMode] = useState<ConversionMode>('fast');
  const [ocrLanguage, setOcrLanguage] = useState<OcrLanguage>('vie+eng');
  const [forceOcr, setForceOcr] = useState(false);
  const [progress, setProgress] = useState<PageProcessingProgress | null>(null);
  const [convertedHtml, setConvertedHtml] = useState<string | null>(null);
  const [hasExportedDocx, setHasExportedDocx] = useState(false);
  const [timing, setTiming] = useState<ConversionPerformanceTiming | null>(null);
  const [processedPages, setProcessedPages] = useState<number>(0);
  const [extractedImagesCount, setExtractedImagesCount] = useState<number>(0);
  const [pageErrors, setPageErrors] = useState<PdfPageError[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFileSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    setSelectedFile(file);
    setDocInfo(null);
    setErrorMessage(null);
    setConvertedHtml(null);
    setHasExportedDocx(false);
    setTiming(null);
    setProcessedPages(0);
    setExtractedImagesCount(0);
    setPageErrors([]);
    setForceOcr(false);
    setIsInspecting(true);

    try {
      const info = await inspectPdfFile(file);
      if (info.isEncrypted) {
        setErrorMessage(
          'Tệp PDF này đã được khóa bằng mật khẩu bảo vệ. Vui lòng mở khóa mật khẩu trước khi chuyển đổi sang Word.'
        );
        setDocInfo(null);
      } else {
        setDocInfo(info);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(msg);
      setDocInfo(null);
    } finally {
      setIsInspecting(false);
    }
  };

  const handleStartConversion = async () => {
    if (!selectedFile) return;
    setIsConverting(true);
    setErrorMessage(null);
    setHasExportedDocx(false);
    setPageErrors([]);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await convertPdfToEditableHtml(selectedFile, {
        mode: conversionMode,
        ocrLanguage,
        forceOcr,
        preInspectedPages: docInfo?.pagesInfo,
        includeImages: true,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
      });

      setConvertedHtml(result.html);
      setTiming(result.timing);
      setProcessedPages(result.processedPages);
      setExtractedImagesCount(result.extractedImagesCount);
      setPageErrors(result.pageErrors);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (controller.signal.aborted || msg.includes('hủy')) {
        setErrorMessage('Bạn đã hủy tác vụ chuyển đổi. Bạn có thể bấm thử lại bất cứ lúc nào.');
      } else {
        setErrorMessage(`Lỗi chuyển đổi: ${msg}`);
      }
    } finally {
      setIsConverting(false);
      setProgress(null);
      abortControllerRef.current = null;
    }
  };

  const handleCancelConversion = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsConverting(false);
    setProgress(null);
  };

  const handleReset = () => {
    handleCancelConversion();
    setSelectedFile(null);
    setDocInfo(null);
    setConvertedHtml(null);
    setHasExportedDocx(false);
    setTiming(null);
    setProcessedPages(0);
    setExtractedImagesCount(0);
    setPageErrors([]);
    setProgress(null);
    setErrorMessage(null);
    setForceOcr(false);
    setConversionMode('fast');
  };

  // Determine real 5-step workflow status
  const currentStep = (() => {
    if (hasExportedDocx) return 5;
    if (convertedHtml !== null) return 4;
    if (isConverting) return 3;
    if (isInspecting || (selectedFile && docInfo)) return 2;
    return 1;
  })();

  const steps = [
    { id: 1, label: 'Tải PDF lên', icon: UploadCloud },
    { id: 2, label: 'Phân tích', icon: Cpu },
    { id: 3, label: 'Chuyển đổi', icon: FileText },
    { id: 4, label: 'Chỉnh sửa Word', icon: Edit3 },
    { id: 5, label: 'Tải DOCX', icon: Download },
  ];

  const scannedPagesCount = docInfo
    ? docInfo.pagesInfo.filter((p) => !p.hasText && !p.isBlank).length
    : 0;
  const blankPagesCount = docInfo
    ? docInfo.pagesInfo.filter((p) => p.isBlank).length
    : 0;
  const nativePagesCount = docInfo
    ? docInfo.pagesInfo.filter((p) => p.hasText).length
    : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      {/* Optional Title Header when rendered standalone */}
      {!hideHeader && (
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 text-xs font-semibold border border-blue-200 dark:border-blue-800">
            <Zap className="w-3.5 h-3.5" />
            Trích xuất văn bản số & OCR Tiếng Việt trực tiếp trên trình duyệt
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
            Chuyển đổi PDF sang Word
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Chuyển PDF thành tài liệu Word có thể chỉnh sửa trực tiếp. Hỗ trợ PDF chứa văn bản và PDF được quét bằng OCR.
          </p>
        </div>
      )}

      {/* Real 5-Step Process Stepper */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 sm:p-4 shadow-2xs">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {steps.map((step) => {
            const Icon = step.icon;
            const isCompleted =
              step.id < currentStep ||
              (step.id === 2 && Boolean(docInfo) && !isInspecting) ||
              (step.id === 5 && hasExportedDocx);
            const isActive = step.id === currentStep && !isCompleted;

            return (
              <div
                key={step.id}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs transition ${
                  isCompleted
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
                    : isActive
                    ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-700 text-[#2563EB] dark:text-blue-300 font-bold'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 text-slate-400 dark:text-slate-500'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-[11px] font-bold ${
                    isCompleted
                      ? 'bg-emerald-500 text-white'
                      : isActive
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.id}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 font-semibold leading-tight">
                    <Icon className="w-3 h-3 shrink-0 hidden md:inline" />
                    <span className="whitespace-normal">{step.label}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step 4 & 5: Word Editor Screen */}
      {convertedHtml !== null && selectedFile ? (
        <div className="space-y-4">
          {/* Performance Metrics Bar */}
          {timing && (
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-[#0B132B] dark:text-white">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>
                  Đã xử lý {processedPages}/{docInfo?.numPages ?? processedPages} trang trong {(timing.totalMs / 1000).toFixed(2)}s
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Nạp PDF: <strong>{timing.loadPdfMs}ms</strong></span>
                <span>Trích xuất chữ ({timing.nativePagesRun} trang): <strong>{timing.extractTextMs}ms</strong></span>
                {timing.ocrPagesRun > 0 && (
                  <span>OCR ({timing.ocrPagesRun} trang): <strong>{(timing.ocrMs / 1000).toFixed(2)}s</strong></span>
                )}
                {extractedImagesCount > 0 && (
                  <span>Ảnh nhúng: <strong>{extractedImagesCount}</strong></span>
                )}
                <span>Tạo HTML: <strong>{timing.buildDocMs}ms</strong></span>
              </div>
            </div>
          )}

          {/* Partial Page Errors Warning */}
          {pageErrors.length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Phát hiện {pageErrors.length} trang gặp lỗi trong quá trình chuyển đổi:</span>
                </div>
                <button
                  type="button"
                  onClick={handleStartConversion}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Chạy lại</span>
                </button>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {pageErrors.map((pe) => (
                  <li key={`${pe.pageNumber}-${pe.stage}`}>
                    <strong>Trang {pe.pageNumber}</strong> ({pe.stage === 'ocr' ? 'OCR' : 'Trích xuất'}): {pe.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <DocumentEditor
            initialHtml={convertedHtml}
            sourceFileName={selectedFile.name}
            timing={timing || undefined}
            onBack={() => {
              setConvertedHtml(null);
              setHasExportedDocx(false);
            }}
            onExported={() => setHasExportedDocx(true)}
          />
        </div>
      ) : (
        /* Step 1-3: Focused Upload, Analysis & Conversion Card */
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-8 shadow-lg shadow-blue-950/5 dark:shadow-none space-y-6">
          {!selectedFile ? (
            <FileUploadZone
              accept=".pdf,application/pdf"
              multiple={false}
              title="Kéo thả tệp PDF vào đây"
              subtitle="Hoặc bấm nút Chọn tệp PDF bên dưới • Hỗ trợ tệp .PDF tối đa 100MB"
              icon="pdf"
              onFilesSelected={handleFileSelected}
              errorMessage={errorMessage}
            />
          ) : (
            <div className="space-y-6">
              {/* File Info Bar */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-3 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-[#0B132B] dark:text-white text-sm sm:text-base truncate max-w-xs sm:max-w-md">
                      {selectedFile.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {formatBytes(selectedFile.size)} •{' '}
                      {isInspecting
                        ? 'Đang đọc & phân tích cấu trúc PDF...'
                        : docInfo
                        ? `${docInfo.numPages} trang`
                        : 'Không đọc được cấu trúc tệp'}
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
                    <span>Xóa / Đổi tệp</span>
                  </button>
                )}
              </div>

              {/* Analysis Result Banner */}
              {docInfo && (
                <div className="p-4 rounded-2xl border border-blue-100 dark:border-slate-800 bg-blue-50/40 dark:bg-slate-800/30 space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-[#2563EB]" />
                    Phân tích phân loại trang tự động:
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Trang văn bản thật:</p>
                        <p className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5">
                          {nativePagesCount} / {docInfo.numPages} trang
                        </p>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                        Trích xuất nhanh
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Trang ảnh / scan:</p>
                        <p
                          className={`font-bold text-sm mt-0.5 ${
                            scannedPagesCount > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {scannedPagesCount} / {docInfo.numPages} trang
                        </p>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                        {scannedPagesCount > 0 ? 'Chạy OCR' : 'Không cần OCR'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
                      <div>
                        <p className="text-slate-500 dark:text-slate-400">Trang trống:</p>
                        <p className="font-bold text-slate-700 dark:text-slate-300 text-sm mt-0.5">
                          {blankPagesCount} / {docInfo.numPages} trang
                        </p>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400">
                        Tự bỏ qua
                      </span>
                    </div>
                  </div>

                  {scannedPagesCount > 0 ? (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                      <span>
                        Chỉ {scannedPagesCount} trang ảnh quét sẽ được nhận dạng bằng OCR (dữ liệu từ điển tiếng Việt/Anh cục bộ). Các trang văn bản còn lại được trích xuất trực tiếp ngay lập tức.
                      </span>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                      <span>
                        Phát hiện tài liệu văn bản số. Quá trình chuyển đổi sẽ trích xuất chữ trực tiếp và bỏ qua OCR để đạt tốc độ cao nhất.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Mode Selection */}
              {docInfo && (
                <>
                  <div className="space-y-3 pt-1">
                    <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <LayoutTemplate className="w-4 h-4 text-[#2563EB]" />
                      Chế độ chuyển đổi
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => !isConverting && setConversionMode('fast')}
                        className={`text-left p-3.5 rounded-2xl border cursor-pointer transition-all ${
                          conversionMode === 'fast'
                            ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200 shadow-2xs'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs sm:text-sm flex items-center gap-1.5">
                            <Zap className="w-4 h-4 text-amber-500" />
                            Chế độ 1 – Chuyển nhanh
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            Mặc định
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          Ưu tiên trích xuất văn bản gốc, tự nhận diện tiêu đề, danh sách và đa cột. Chỉ OCR trang scan khi cần.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => !isConverting && setConversionMode('layout')}
                        className={`text-left p-3.5 rounded-2xl border cursor-pointer transition-all ${
                          conversionMode === 'layout'
                            ? 'border-[#2563EB] bg-blue-50/70 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200 shadow-2xs'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs sm:text-sm flex items-center gap-1.5">
                            <LayoutTemplate className="w-4 h-4 text-sky-500" />
                            Chế độ 2 – Ưu tiên bảng biểu & bố cục
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          Nhận diện sâu hơn bảng biểu nhiều cột và gom hàng bảng vào cấu trúc Table chuẩn chỉnh sửa được trong Word.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* OCR Options */}
                  <div className="space-y-3 pt-1">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                          <Languages className="w-4 h-4 text-[#2563EB]" />
                          Ngôn ngữ nhận dạng OCR
                        </label>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Tự động nạp bộ ngôn ngữ cục bộ khi gặp trang scan hoặc ảnh chụp
                        </p>
                      </div>
                      <select
                        value={ocrLanguage}
                        onChange={(e) => setOcrLanguage(e.target.value as OcrLanguage)}
                        disabled={isConverting}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500/30 outline-none"
                      >
                        <option value="vie+eng">Tiếng Việt + Tiếng Anh (Mặc định)</option>
                        <option value="vie">Chỉ Tiếng Việt</option>
                        <option value="eng">Chỉ Tiếng Anh</option>
                      </select>
                    </div>

                    <label className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={forceOcr}
                        onChange={(e) => setForceOcr(e.target.checked)}
                        disabled={isConverting}
                        className="w-4 h-4 text-[#2563EB] rounded border-slate-300 focus:ring-blue-500"
                      />
                      <span>
                        Bắt buộc chạy OCR cho toàn bộ trang (chỉ dùng nếu PDF bị lỗi mã hóa font không sao chép được chữ)
                      </span>
                    </label>
                  </div>
                </>
              )}

              {/* Error Banner + Retry Button */}
              {errorMessage && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                    <AlertTriangle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
                    <div>
                      <p className="font-bold">Không thể hoàn tất thao tác</p>
                      <p className="mt-0.5 leading-relaxed">{errorMessage}</p>
                    </div>
                  </div>
                  {docInfo && !isConverting && (
                    <button
                      type="button"
                      onClick={handleStartConversion}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Thử lại</span>
                    </button>
                  )}
                </div>
              )}

              {/* Live Multi-Stage Progress */}
              {isConverting && progress && (
                <PdfConversionProgress
                  progress={progress}
                  conversionMode={conversionMode}
                  forceOcr={forceOcr}
                  hasScannedPages={scannedPagesCount > 0}
                  fileName={selectedFile?.name}
                  onCancel={handleCancelConversion}
                />
              )}

              {/* Start Conversion CTA */}
              {!isConverting && docInfo && (
                <button
                  type="button"
                  onClick={handleStartConversion}
                  disabled={isInspecting}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-bold text-sm sm:text-base shadow-lg shadow-blue-600/25 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>Bắt đầu chuyển đổi sang Word & Mở trình soạn thảo</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Privacy & Technical Note Callout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-400">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5 text-sm">
            <Zap className="w-4 h-4 text-amber-500" />
            Phân loại thông minh
          </div>
          <p className="leading-relaxed">
            Phân biệt từng trang văn bản số và trang scan để chỉ chạy OCR trên các trang ảnh cần thiết, giúp tiết kiệm thời gian xử lý.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5 text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Lưu ý bố cục phức tạp
          </div>
          <p className="leading-relaxed">
            Hệ thống ưu tiên giữ nội dung chữ có thể chỉnh sửa, tiêu đề, danh sách và bảng cơ bản; các bố cục đồ họa phức tạp có thể cần căn chỉnh thêm trong Word.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5">
          <div className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5 text-sm">
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            Xử lý trực tiếp trên trình duyệt
          </div>
          <p className="leading-relaxed">
            Toàn bộ quá trình đọc PDF, OCR và tạo tệp .DOCX diễn ra trong bộ nhớ thiết bị của bạn, không tải tài liệu lên máy chủ bên ngoài.
          </p>
        </div>
      </div>
    </div>
  );
};
