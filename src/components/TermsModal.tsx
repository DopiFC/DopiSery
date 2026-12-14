import React, { useEffect } from 'react';
import { FileCheck2, X, ShieldAlert, Scale, CheckCircle2 } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs animate-fade-in">
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 text-slate-800 dark:text-slate-100"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-modal-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          aria-label="Đóng điều khoản"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3.5 mb-6 pr-8">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Scale className="w-6 h-6" />
          </div>
          <div>
            <h2
              id="terms-modal-title"
              className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white"
            >
              Điều khoản sử dụng
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Quy định sử dụng bộ công cụ văn phòng DopiSery
            </p>
          </div>
        </div>

        <div className="space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-1.5 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              1. Phạm vi cung cấp dịch vụ
            </h3>
            <p>
              DopiSery cung cấp miễn phí các công cụ xử lý PDF, chuyển đổi văn bản, bảng tính Excel và tiện ích văn phòng trực tiếp trên trình duyệt web mà không yêu cầu tạo tài khoản.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-1.5 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              2. Quyền sở hữu & Trách nhiệm nội dung
            </h3>
            <p>
              Bạn giữ toàn quyền sở hữu đối với mọi tài liệu bạn xử lý trên DopiSery. Người dùng tự chịu trách nhiệm về tính hợp pháp, bản quyền và nội dung của các tệp tin được sử dụng.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-1.5 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              3. Lưu ý về mật khẩu & Sao lưu dữ liệu
            </h3>
            <p>
              Do các tệp tin và mật khẩu mã hóa AES-256 được xử lý trực tiếp trên thiết bị của bạn và không lưu trữ trên máy chủ, DopiSery không thể khôi phục mật khẩu nếu bạn quên. Hãy luôn giữ bản sao lưu tài liệu gốc trước khi thực hiện thao tác quan trọng.
            </p>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#0F172A] dark:text-white mb-1.5">
              4. Giới hạn kỹ thuật của trình duyệt
            </h3>
            <p>
              Hiệu năng xử lý các tệp có dung lượng lớn hoặc tài liệu scan OCR phụ thuộc vào cấu hình RAM/CPU của thiết bị bạn đang sử dụng. Chúng tôi khuyến nghị xử lý từng tệp trong giới hạn dung lượng được hiển thị trên từng công cụ.
            </p>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">Phiên bản v2.4.0</span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition shadow-sm cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
