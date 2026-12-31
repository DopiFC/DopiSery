import React from 'react';
import {
  Heart,
  Mail,
  BookOpen,
  Scale,
  Library,
  Landmark,
  ShieldCheck,
  Clock,
  FileText,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { AppLink } from '../routes/RouterContext';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenDonate?: () => void;
  onOpenFeedback?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenPrivacy,
  onOpenDonate,
  onOpenFeedback,
}) => {
  return (
    <footer className="mt-14 border-t border-blue-100/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs text-slate-600 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-7 border-b border-slate-200/80 dark:border-slate-800">
          {/* Column 1: Giới thiệu DopiSery */}
          <div className="lg:col-span-4 space-y-3">
            <AppLink
              to="home"
              className="inline-flex text-left cursor-pointer hover:opacity-90 transition"
            >
              <BrandLogo size="sm" showSubtitle={true} />
            </AppLink>
            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
              <strong>DopiSery</strong> là bộ công cụ văn phòng và mô phỏng tài chính cá nhân trực tuyến, ưu tiên xử lý trực tiếp trên trình duyệt — đồng hành cùng bạn trong công việc và học tập.
            </p>
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60">
                Phiên bản v3.1.0
              </span>
              <span>•</span>
              <span>Miễn phí, không cần tài khoản</span>
            </div>
          </div>

          {/* Column 2: Nền tảng & Kho tài liệu */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B132B] dark:text-white">
              Khu vực chức năng
            </h3>
            <ul className="space-y-2 text-xs sm:text-[13px]">
              <li>
                <AppLink
                  to="home"
                  className="inline-flex items-center gap-2 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Công cụ văn phòng (14 công cụ)</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  to="finance-overview"
                  className="inline-flex items-center gap-2 font-semibold text-[#006B68] dark:text-emerald-400 hover:underline transition cursor-pointer"
                >
                  <Landmark className="w-3.5 h-3.5" />
                  <span>DopiSery Finance</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  to="library"
                  className="inline-flex items-center gap-2 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
                >
                  <Library className="w-3.5 h-3.5 text-blue-500" />
                  <span>Kho tài liệu công cụ</span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                    <Clock className="w-2.5 h-2.5" />
                    Soon
                  </span>
                </AppLink>
              </li>
            </ul>
          </div>

          {/* Column 3: Hướng dẫn & Điều khoản */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B132B] dark:text-white">
              Hướng dẫn & Pháp lý
            </h3>
            <ul className="space-y-2 text-xs sm:text-[13px]">
              <li>
                <AppLink
                  to="guide"
                  className="inline-flex items-center gap-2 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                  <span>Hướng dẫn sử dụng</span>
                </AppLink>
              </li>
              <li>
                <AppLink
                  to="terms"
                  className="inline-flex items-center gap-2 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
                >
                  <Scale className="w-3.5 h-3.5 text-slate-400" />
                  <span>Điều khoản sử dụng</span>
                </AppLink>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="inline-flex items-center gap-2 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer text-left"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Chính sách quyền riêng tư</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Thông tin liên hệ */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0B132B] dark:text-white">
              Thông tin liên hệ
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Tiếp nhận báo lỗi kỹ thuật, góp ý cải thiện công cụ hoặc đề xuất biểu mẫu cho Kho tài liệu. Thông tin pháp lý đơn vị quản lý được cập nhật tại{' '}
              <AppLink
                to="terms"
                className="text-[#2563EB] dark:text-blue-400 hover:underline font-medium"
              >
                Điều 10 – Điều khoản sử dụng
              </AppLink>
              .
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {onOpenFeedback && (
                <button
                  type="button"
                  onClick={onOpenFeedback}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-blue-300 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Gửi phản hồi</span>
                </button>
              )}

              {onOpenDonate && (
                <button
                  type="button"
                  onClick={onOpenDonate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-900/60 text-xs font-semibold transition cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 fill-rose-500" />
                  <span>Ủng hộ</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Legal Bar */}
        <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <p className="text-center sm:text-left">
            © 2026 DopiSery – Smart Document Tools. Đồng hành cùng bạn trong công việc và học tập.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <AppLink to="library" className="hover:text-[#2563EB] dark:hover:text-blue-400 transition">
              Kho tài liệu
            </AppLink>
            <span aria-hidden="true">•</span>
            <AppLink to="guide" className="hover:text-[#2563EB] dark:hover:text-blue-400 transition">
              Hướng dẫn
            </AppLink>
            <span aria-hidden="true">•</span>
            <AppLink to="terms" className="hover:text-[#2563EB] dark:hover:text-blue-400 transition">
              Điều khoản
            </AppLink>
          </div>
        </div>
      </div>
    </footer>
  );
};
