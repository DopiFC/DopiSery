import React, { useEffect } from 'react';
import {
  BookOpen,
  X,
  UploadCloud,
  Sliders,
  Download,
  FileText,
  Lock,
  Layers,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { ToolId } from '../types';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool: (id: ToolId) => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({
  isOpen,
  onClose,
  onSelectTool,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLaunch = (id: ToolId) => {
    onClose();
    onSelectTool(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs animate-fade-in">
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 text-slate-800 dark:text-slate-100"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          aria-label="Đóng hướng dẫn"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5 mb-6 pr-8">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h2
              id="guide-modal-title"
              className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white"
            >
              Hướng dẫn sử dụng DopiSery
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Quy trình 3 bước đơn giản để xử lý tài liệu nhanh và an toàn
            </p>
          </div>
        </div>

        <div className="space-y-6 text-sm text-slate-600 dark:text-slate-300">
          {/* 3-Step Workflow */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                <UploadCloud className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-[#0F172A] dark:text-white text-sm">
                1. Chọn công cụ & Tệp
              </h3>
              <p className="text-xs leading-relaxed">
                Chọn tính năng từ trang chủ hoặc nút <strong>Menu tính năng</strong>, sau đó kéo thả tệp từ máy tính hoặc điện thoại.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                <Sliders className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-[#0F172A] dark:text-white text-sm">
                2. Tùy chỉnh & Chỉnh sửa
              </h3>
              <p className="text-xs leading-relaxed">
                Cấu hình tùy chọn (chế độ chuyển đổi, mật khẩu AES-256, thứ tự trang, vị trí đánh số...) trực tiếp trên trình duyệt.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                <Download className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-[#0F172A] dark:text-white text-sm">
                3. Xuất & Tải kết quả
              </h3>
              <p className="text-xs leading-relaxed">
                Nhấn xử lý và tải về tệp hoàn chỉnh (.DOCX, .PDF, .XLSX, .TXT hoặc ảnh QR). Không giới hạn lượt dùng.
              </p>
            </div>
          </div>

          {/* Core Tool Tips */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Hướng dẫn nhanh các tính năng trọng tâm
            </h3>

            <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-white">
                  <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Chuyển PDF sang Word & Chỉnh sửa trực tiếp</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleLaunch('pdf-to-word')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Dùng ngay <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs leading-relaxed">
                Hệ thống tự phân biệt trang văn bản số và trang ảnh scan. Với file scan, chọn ngôn ngữ OCR (mặc định <strong>Tiếng Việt + Tiếng Anh</strong>). Sau khi chuyển xong, bạn có thể chỉnh sửa ngay trên trình soạn thảo Word và nhấn <strong>Tải xuống Word (.docx)</strong>.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-white">
                  <Lock className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  <span>Bảo vệ PDF bằng mật khẩu (AES-256)</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleLaunch('protect-pdf')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Dùng ngay <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs leading-relaxed">
                Nhập mật khẩu mở tệp và mở phần <strong>Tùy chọn quyền nâng cao</strong> nếu muốn chặn in ấn hoặc sao chép văn bản. Hãy lưu lại mật khẩu cẩn thận vì DopiSery không lưu trữ mật khẩu của bạn.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 font-bold text-[#0F172A] dark:text-white">
                  <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Gộp, Tách, Sắp xếp, Nén & Đóng dấu PDF</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleLaunch('merge-pdf')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Mở Gộp PDF <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs leading-relaxed">
                Bạn có thể gộp nhiều file PDF, nhập khoảng trang cần tách (ví dụ <code>1-3, 5</code>), xoay/xóa từng trang qua hình thu nhỏ, chèn Watermark tiếng Việt có dấu hoặc nén nhẹ dung lượng tệp.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/50 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <span>
              <strong>Lưu ý bảo mật:</strong> Mọi thao tác xử lý tài liệu được thực thi trực tiếp trong bộ nhớ trình duyệt trên thiết bị của bạn.
            </span>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition shadow-sm cursor-pointer"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
};
