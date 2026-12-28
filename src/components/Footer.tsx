import React from 'react';
import { Heart, Mail, BookOpen } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { AppLink } from '../routes/RouterContext';

interface FooterProps {
  onOpenPrivacy: () => void;
  onOpenGuide: () => void;
  onOpenTerms: () => void;
  onOpenDonate?: () => void;
  onOpenFeedback?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenPrivacy,
  onOpenGuide,
  onOpenTerms,
  onOpenDonate,
  onOpenFeedback,
}) => {
  return (
    <footer className="mt-14 border-t border-blue-100/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs text-slate-600 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-5">
          {/* Left: Brand Logo & Tagline */}
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
            <AppLink
              to="home"
              className="text-left cursor-pointer hover:opacity-90 transition shrink-0"
            >
              <BrandLogo size="sm" showSubtitle={false} />
            </AppLink>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>
            <p className="text-xs sm:text-[13px] font-medium text-slate-600 dark:text-slate-300">
              Đồng hành cùng bạn trong công việc và học tập.
            </p>
          </div>

          {/* Center: Required Legal, Guide & Version Links */}
          <nav
            aria-label="Liên kết chân trang"
            className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300"
          >
            <AppLink
              to="finance-overview"
              className="hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold transition cursor-pointer"
            >
              DopiSery Finance
            </AppLink>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={onOpenGuide}
              className="hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
            >
              Hướng dẫn sử dụng
            </button>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
            >
              Chính sách quyền riêng tư
            </button>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
            <button
              type="button"
              onClick={onOpenTerms}
              className="hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
            >
              Điều khoản sử dụng
            </button>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
            <span className="text-slate-500 dark:text-slate-400 font-semibold">
              Phiên bản v3.0.0
            </span>
          </nav>

          {/* Right: Circular Utility Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenGuide}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400 flex items-center justify-center transition cursor-pointer"
              title="Hướng dẫn sử dụng"
              aria-label="Hướng dẫn sử dụng"
            >
              <BookOpen className="w-4 h-4" />
            </button>

            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400 flex items-center justify-center transition cursor-pointer"
                title="Gửi phản hồi & Góp ý (nhgb2605@gmail.com)"
                aria-label="Gửi phản hồi"
              >
                <Mail className="w-4 h-4" />
              </button>
            )}

            {onOpenDonate && (
              <button
                type="button"
                onClick={onOpenDonate}
                className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-500 flex items-center justify-center transition cursor-pointer"
                title="Ủng hộ tác giả"
                aria-label="Ủng hộ tác giả"
              >
                <Heart className="w-4 h-4 fill-rose-500" />
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
