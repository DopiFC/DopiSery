import React, { useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Cpu,
  HardDrive,
  Globe,
  UserCheck,
  AlertTriangle,
  X,
  CheckCircle2,
  Scale,
} from 'lucide-react';
import { AppLink } from '../routes/RouterContext';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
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
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 sm:p-8 text-slate-800 dark:text-slate-100"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-modal-title"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          title="Đóng"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-start gap-3.5 mb-6 pr-8">
          <div className="p-3 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl border border-emerald-500/20 shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <h2
              id="privacy-modal-title"
              className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight"
            >
              Chính Sách Quyền Riêng Tư & Bảo Mật
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Cập nhật ngày 01/01/2027 • Minh bạch theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15
            </p>
          </div>
        </div>

        <div className="space-y-5 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {/* Core Summary Box */}
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl space-y-1.5">
            <p className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              Nguyên tắc cốt lõi: Ưu tiên xử lý trực tiếp trên trình duyệt (Client-Side)
            </p>
            <p className="text-emerald-800/90 dark:text-emerald-300/90">
              DopiSery <strong>không vận hành máy chủ backend riêng</strong> để tải lên, lưu trữ hay đọc nội dung tệp PDF, Word, Excel, hình ảnh, mật khẩu PDF hoặc thông số tài chính của bạn. Mọi tác vụ xử lý tài liệu và tính toán đều thực thi trực tiếp trong bộ nhớ RAM thiết bị.
            </p>
          </div>

          {/* Section 1 */}
          <section className="space-y-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              1. Phạm vi dữ liệu xử lý cục bộ trong RAM trình duyệt
            </h3>
            <p>
              Toàn bộ 14 công cụ văn phòng (PDF sang Word, Word sang PDF, OCR Tesseract.js với gói ngôn ngữ Việt/Anh đóng gói cục bộ, mã hóa/nén QPDF WebAssembly, gộp/tách/xoay/watermark/đánh số trang, gộp Excel, đếm từ, tạo mã QR) và 2 công cụ <strong>DopiSery Finance</strong> xử lý trực tiếp trên CPU/RAM thiết bị của bạn. Khi bạn xóa tệp hoặc đóng tab, trình duyệt tự động thu hồi các tham chiếu dữ liệu tạm (Blob URL).
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              2. Dữ liệu lưu cục bộ trên trình duyệt (localStorage & Cache)
            </h3>
            <p>
              Để phục vụ trải nghiệm người dùng mà không cần tài khoản, trình duyệt của bạn chỉ lưu các khóa dữ liệu cục bộ sau (không đồng bộ lên máy chủ ngoài):
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>Xác nhận Điều khoản sử dụng (24 giờ):</strong> Lưu mốc thời gian bạn tích chọn đồng ý vào khóa <code>dopisery_terms_consent_v1</code>; sau đúng 24 giờ hệ thống sẽ yêu cầu xác nhận lại.
              </li>
              <li>
                <strong>Kịch bản DopiSery Finance (chỉ khi bạn bấm Lưu):</strong> Lưu thông số mô phỏng khoản vay/đầu tư trong <code>dopisery_finance_loan_scenarios_v1</code> và <code>dopisery_finance_investment_scenarios_v1</code> cho đến khi bạn tự xóa.
              </li>
              <li>
                <strong>Tùy chọn hiệu ứng giao diện:</strong> Lưu mức hiệu ứng hoa lá xuân rơi (<code>dopisery_spring_fx_level_v1</code>) theo lựa chọn của bạn.
              </li>
              <li>
                <strong>Bộ nhớ đệm mô hình OCR:</strong> Khi dùng OCR cho PDF bản scan, trình duyệt có thể lưu tệp mô hình ngôn ngữ (<code>dopisery-ocr-cache-v3</code>) để lần sau nhận diện nhanh hơn; tuyệt đối không lưu nội dung tài liệu của bạn.
              </li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              3. Mật khẩu PDF AES-256 & Trách nhiệm sao lưu
            </h3>
            <p>
              Mật khẩu bảo vệ PDF thực thi trực tiếp bằng QPDF WebAssembly trên thiết bị và không bao giờ được ghi vào cookies, <code>localStorage</code> hay gửi qua mạng. Vì vậy, DopiSery <strong>không thể khôi phục mật khẩu</strong> nếu bạn quên — hãy luôn lưu bản sao tệp gốc an toàn.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              4. Hạ tầng lưu trữ tĩnh, tài nguyên bên thứ ba & phản hồi
            </h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>GitHub Pages & Google Fonts:</strong> Website tĩnh được lưu trữ trên hạ tầng <strong>GitHub Pages</strong> và nạp phông chữ web từ <strong>Google Fonts</strong>. Khi trình duyệt tải trang web hoặc tệp trong Kho tài liệu công cụ, các hạ tầng này có thể ghi nhận dữ liệu kết nối tiêu chuẩn (địa chỉ IP, loại trình duyệt, thời điểm truy cập) theo chính sách riêng của GitHub và Google.
              </li>
              <li>
                <strong>Email góp ý & báo lỗi:</strong> Chỉ khi bạn chủ động gửi thư qua ứng dụng email (<code>mailto:</code>), nội dung góp ý và thông tin thiết bị (nếu bạn chọn giữ) mới được gửi đi để hỗ trợ xử lý lỗi.
              </li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              5. Quyền chủ thể dữ liệu & Tự bảo vệ thông tin
            </h3>
            <p>
              Phù hợp với <strong>Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15</strong> (có hiệu lực từ 01/01/2026), bạn có toàn quyền kiểm soát, xem và xóa toàn bộ dữ liệu lưu cục bộ trên trình duyệt bất kỳ lúc nào (thông qua nút xóa kịch bản hoặc mục <em>Xóa dữ liệu duyệt web / Clear Site Data</em>). Trên máy tính công cộng, hãy xóa dữ liệu cục bộ và đóng hoàn toàn trình duyệt sau khi sử dụng.
            </p>
          </section>

          {/* Honest Security Limitation Notice */}
          <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/60 text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong>Lưu ý minh bạch:</strong> Không có hệ thống hay trình duyệt nào cam kết an toàn tuyệt đối 100% trước mã độc tồn tại sẵn trên thiết bị cá nhân hoặc tiện ích mở rộng (extension) không tin cậy. Hãy giữ hệ điều hành, trình duyệt luôn cập nhật khi làm việc với tài liệu quan trọng.
            </p>
          </div>
        </div>

        <div className="mt-7 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <AppLink
            to="terms"
            onNavigate={onClose}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            <Scale className="w-4 h-4" />
            <span>Xem đầy đủ 10 Điều khoản sử dụng</span>
          </AppLink>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white text-sm font-semibold rounded-xl transition shadow-md shadow-blue-600/20 cursor-pointer"
          >
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
};
