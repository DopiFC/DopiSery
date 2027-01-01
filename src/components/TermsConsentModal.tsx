import React, { useEffect, useState } from 'react';
import {
  Scale,
  ShieldCheck,
  CheckSquare,
  FileText,
  Landmark,
  Library,
  AlertCircle,
  Clock,
  Check,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export const TERMS_CONSENT_STORAGE_KEY = 'dopisery_terms_consent_v1';
export const TERMS_CONSENT_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ

interface StoredConsent {
  acceptedAt: number;
  version: string;
}

export function getConsentRemainingMs(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const raw = window.localStorage.getItem(TERMS_CONSENT_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as Partial<StoredConsent>;
    if (typeof parsed.acceptedAt !== 'number' || !Number.isFinite(parsed.acceptedAt)) {
      return 0;
    }
    const elapsed = Date.now() - parsed.acceptedAt;
    if (elapsed < 0 || elapsed >= TERMS_CONSENT_TTL_MS) {
      return 0;
    }
    return TERMS_CONSENT_TTL_MS - elapsed;
  } catch {
    return 0;
  }
}

export function hasValidTermsConsent(): boolean {
  return getConsentRemainingMs() > 0;
}

function saveTermsConsent(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const payload: StoredConsent = {
      acceptedAt: Date.now(),
      version: '3.2',
    };
    window.localStorage.setItem(TERMS_CONSENT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors in strict private browsing modes
  }
}

type ConsentViewTab = 'summary' | 'terms' | 'privacy';

export const TermsConsentModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(() => !hasValidTermsConsent());
  const [checked, setChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<ConsentViewTab>('summary');

  // Re-check 24-hour expiry via timer and when user returns to tab
  useEffect(() => {
    const checkExpiry = () => {
      if (!hasValidTermsConsent()) {
        setChecked(false);
        setIsOpen(true);
      }
    };

    const remaining = getConsentRemainingMs();
    let timerId: number | undefined;
    if (remaining > 0) {
      // Cap single setTimeout safely and re-verify on expiration
      timerId = window.setTimeout(checkExpiry, Math.min(remaining + 250, 2_147_483_000));
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkExpiry();
      }
    };

    window.addEventListener('focus', checkExpiry);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (timerId !== undefined) window.clearTimeout(timerId);
      window.removeEventListener('focus', checkExpiry);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isOpen]);

  // Lock background page scroll while consent gate is active
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleAgree = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setChecked(isChecked);
    if (isChecked) {
      saveTermsConsent();
      // Brief visual feedback so the user sees the checkmark before closing
      window.setTimeout(() => {
        setIsOpen(false);
      }, 220);
    }
  };

  return (
    <div
      id="dopisery-terms-consent-gate"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-consent-title"
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md animate-fade-in"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-800 dark:text-slate-100">
        {/* Top Accent Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#006B68]" />

        {/* Modal Header */}
        <div className="shrink-0 px-5 sm:px-7 pt-5 pb-4 border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFF] dark:bg-slate-900/95 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5">
              <BrandLogo size="sm" showSubtitle={false} />
              <h2
                id="terms-consent-title"
                className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white tracking-tight"
              >
                Xác nhận Điều khoản sử dụng & Quyền riêng tư
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                Vui lòng đọc và tích chọn đồng ý trước khi bắt đầu sử dụng các công cụ trên DopiSery.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 text-[#2563EB] dark:text-blue-300 text-[10px] sm:text-[11px] font-bold shrink-0">
              <Clock className="w-3 h-3" />
              <span>Hiệu lực 24h</span>
            </span>
          </div>

          {/* Inline Tabs so visitors can read full Terms / Privacy before agreeing */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('summary')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'summary'
                  ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Nội dung chính
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('terms')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'terms'
                  ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              10 Điều khoản
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('privacy')}
              className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'privacy'
                  ? 'bg-white dark:bg-slate-900 text-[#006B68] dark:text-emerald-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Quyền riêng tư
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-4 space-y-3.5 text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
          {activeTab === 'summary' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[#0B132B] dark:text-white">
                    <FileText className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                    <span>Công cụ xử lý tài liệu</span>
                  </div>
                  <p className="text-xs">
                    Người dùng tự chịu trách nhiệm bản quyền và tính hợp pháp của tệp xử lý; luôn kiểm tra lại kết quả chuyển đổi PDF/Word và sao lưu tệp gốc, mật khẩu AES-256.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/60 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[#0B132B] dark:text-white">
                    <Landmark className="w-4 h-4 text-[#006B68] dark:text-emerald-400 shrink-0" />
                    <span>DopiSery Finance</span>
                  </div>
                  <p className="text-xs">
                    Kết quả khoản vay và lợi nhuận đầu tư chỉ mang tính mô phỏng tham khảo theo thông số bạn nhập — không phải báo giá ngân hàng hay tư vấn tài chính/thuế chuyên nghiệp.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[#0B132B] dark:text-white">
                    <Library className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Kho tài liệu công cụ</span>
                  </div>
                  <p className="text-xs">
                    Tài liệu chia sẻ miễn phí dùng cho mục đích học tập, công việc hợp pháp; không sử dụng để vi phạm bản quyền hoặc kinh doanh trái phép.
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/70 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-[#0B132B] dark:text-white">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>Quyền riêng tư & Dữ liệu</span>
                  </div>
                  <p className="text-xs">
                    Ưu tiên xử lý trực tiếp trên trình duyệt; không gửi tệp lên backend riêng. Một số tùy chọn và kịch bản do bạn chủ động lưu nằm tại <code>localStorage</code> thiết bị.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/60 text-amber-950 dark:text-amber-200 flex items-start gap-2 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Bằng việc tích vào ô xác nhận bên dưới, bạn đồng ý tuân thủ toàn bộ <strong>10 Điều khoản sử dụng</strong> và <strong>Chính sách quyền riêng tư</strong> của DopiSery theo pháp luật Việt Nam. Thông báo này sẽ tự ẩn và xuất hiện lại sau <strong>24 giờ</strong>.
                </span>
              </div>
            </>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-2.5 text-xs leading-relaxed">
              <p className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5">
                <Scale className="w-4 h-4 text-[#2563EB]" />
                Tóm lược 10 Điều khoản sử dụng DopiSery (xem toàn văn tại /DopiSery/terms):
              </p>
              <ol className="space-y-2 list-decimal pl-5">
                <li><strong>Phạm vi áp dụng:</strong> Áp dụng cho toàn bộ người dùng truy cập công cụ văn phòng, DopiSery Finance và Kho tài liệu công cụ.</li>
                <li><strong>Trách nhiệm người dùng:</strong> Sử dụng đúng mục đích, không vi phạm pháp luật, không tải tệp chứa mã độc, không tấn công/khai thác lỗ hổng hệ thống hay xâm phạm quyền bên thứ ba.</li>
                <li><strong>Công cụ tài liệu:</strong> Người dùng tự chịu trách nhiệm pháp lý với tệp đưa vào; nhận biết giới hạn chuyển đổi PDF/Word/OCR và tự kiểm tra trước khi dùng chính thức; tự lưu giữ mật khẩu AES-256.</li>
                <li><strong>Công cụ tài chính:</strong> Số liệu chỉ phục vụ mô phỏng cá nhân theo giả định đầu vào, không phải cam kết ngân hàng, cam kết sinh lời hay tư vấn chuyên nghiệp.</li>
                <li><strong>Sở hữu trí tuệ:</strong> Thương hiệu, giao diện, mã nguồn thuộc quyền của DopiSery; tài liệu người dùng xử lý thuộc toàn quyền sở hữu của người dùng.</li>
                <li><strong>Kho tài liệu công cụ:</strong> Chia sẻ miễn phí phục vụ học tập và công việc; cấm vi phạm bản quyền; DopiSery có quyền gỡ tài liệu không phù hợp.</li>
                <li><strong>Quyền riêng tư:</strong> Minh bạch xử lý cục bộ trên trình duyệt, lưu trữ <code>localStorage</code>/cache và hạ tầng tĩnh GitHub Pages/Google Fonts theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15.</li>
                <li><strong>Giới hạn trách nhiệm:</strong> Loại trừ tổn thất do lỗi đầu vào, gián đoạn mạng hoặc không kiểm tra lại kết quả; bảo lưu trách nhiệm bắt buộc theo pháp luật Việt Nam (Luật 19/2023/QH15).</li>
                <li><strong>Thay đổi dịch vụ:</strong> DopiSery có thể cập nhật tính năng, giao diện, điều khoản và thông báo công khai trên website khi có thay đổi quan trọng.</li>
                <li><strong>Liên hệ & tranh chấp:</strong> Tiếp nhận phản ánh minh bạch; ưu tiên thương lượng, hòa giải và giải quyết theo pháp luật Việt Nam.</li>
              </ol>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-2.5 text-xs leading-relaxed">
              <p className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Tóm lược Chính sách quyền riêng tư (Luật 91/2025/QH15):
              </p>
              <ul className="space-y-2 list-disc pl-5">
                <li><strong>Xử lý trong RAM trình duyệt:</strong> Tệp PDF, Word, Excel, ảnh, OCR và mật khẩu PDF AES-256 chạy cục bộ trên thiết bị, không tải lên máy chủ backend riêng của DopiSery.</li>
                <li><strong>Lưu cục bộ (localStorage & Cache):</strong> Chỉ lưu trạng thái đồng ý điều khoản 24h (<code>dopisery_terms_consent_v1</code>), kịch bản Finance bạn tự bấm Lưu, mức hiệu ứng hoa xuân và bộ nhớ đệm mô hình ngôn ngữ OCR (không chứa tài liệu cá nhân).</li>
                <li><strong>Hạ tầng bên thứ ba:</strong> GitHub Pages và Google Fonts có thể ghi nhận dữ liệu kết nối kỹ thuật tiêu chuẩn (IP, trình duyệt, thời gian truy cập) khi tải trang.</li>
                <li><strong>Quyền của bạn:</strong> Bạn có thể xóa toàn bộ dữ liệu cục bộ bất kỳ lúc nào qua cài đặt trình duyệt và nên tự bảo vệ thiết bị khi xử lý tài liệu quan trọng.</li>
              </ul>
            </div>
          )}
        </div>

        {/* Sticky Consent Checkbox Action Bar */}
        <div className="shrink-0 px-5 sm:px-7 py-4 border-t border-slate-200/90 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95">
          <label
            htmlFor="dopisery-agree-terms-checkbox"
            className={`flex items-start gap-3.5 p-3.5 rounded-2xl border-2 transition-all cursor-pointer select-none ${
              checked
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-900 dark:text-emerald-200'
                : 'bg-white dark:bg-slate-800/80 border-blue-300 dark:border-blue-700/80 hover:border-[#2563EB] dark:hover:border-blue-500 text-[#0B132B] dark:text-white shadow-xs'
            }`}
          >
            <span className="relative flex items-center justify-center mt-0.5 shrink-0">
              <input
                id="dopisery-agree-terms-checkbox"
                type="checkbox"
                checked={checked}
                onChange={handleToggleAgree}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition ${
                  checked
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-400 dark:border-slate-500 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500'
                }`}
              >
                {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
            </span>

            <span className="flex-1 text-xs sm:text-sm font-bold leading-snug">
              <span className="flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0 hidden sm:inline" />
                <span>
                  Tôi đã đọc và đồng ý với Điều khoản sử dụng & Chính sách quyền riêng tư của DopiSery
                </span>
              </span>
              <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400 mt-1">
                Tích vào ô này để tắt thông báo và bắt đầu sử dụng website (hệ thống sẽ hiển thị lại sau 24 giờ).
              </span>
            </span>
          </label>
        </div>
      </div>
    </div>
  );
};
