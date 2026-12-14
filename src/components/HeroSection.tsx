import React from 'react';
import {
  Zap,
  ArrowRight,
  Play,
  ShieldCheck,
  Rocket,
  ThumbsUp,
  UploadCloud,
} from 'lucide-react';

interface HeroSectionProps {
  onExploreTools: () => void;
  onOpenGuide: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreTools,
  onOpenGuide,
}) => {
  return (
    <section className="relative pt-4 sm:pt-7 lg:pt-10 pb-2 overflow-hidden sm:overflow-visible">
      {/* Subtle luminous sky-blue & lavender ambient wave behind Hero */}
      <div
        className="pointer-events-none absolute -top-12 -right-24 w-[420px] sm:w-[560px] h-[380px] rounded-full bg-gradient-to-br from-blue-200/45 via-indigo-100/40 to-sky-100/20 dark:from-blue-900/20 dark:via-indigo-900/15 dark:to-transparent blur-3xl -z-10"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Column: Label, Headline, Description, Pill CTAs */}
        <div className="lg:col-span-6 space-y-5 sm:space-y-6 text-center lg:text-left order-1">
          {/* Small Label Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/90 border border-blue-200/80 dark:border-blue-800/70 text-[#0B132B] dark:text-blue-200 text-xs sm:text-[13px] font-semibold shadow-xs">
            <Zap className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400 fill-[#2563EB] dark:fill-blue-400 shrink-0" />
            <span>Bộ công cụ văn phòng trực tuyến</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-3xl min-[400px]:text-4xl sm:text-5xl xl:text-[52px] font-extrabold text-[#0B132B] dark:text-white tracking-tight leading-[1.15]">
            Xử lý tài liệu dễ dàng{' '}
            <span className="block sm:inline">
              cùng{' '}
              <span className="bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#6366F1] dark:from-blue-400 dark:via-indigo-400 dark:to-violet-400 bg-clip-text text-transparent">
                DopiSery
              </span>
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-[15px] sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl mx-auto lg:mx-0 leading-relaxed">
            Chuyển đổi PDF, chỉnh sửa Word, bảo vệ tài liệu và sử dụng nhiều công cụ văn phòng hữu ích ngay trên trình duyệt. Nhanh chóng –{' '}
            <span className="font-semibold text-[#2563EB] dark:text-blue-400">
              An toàn – Hoàn toàn miễn phí!
            </span>
          </p>

          {/* Two Pill CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreTools}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-semibold text-sm sm:text-[15px] shadow-lg shadow-blue-600/25 hover:shadow-xl hover:shadow-blue-600/30 active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <UploadCloud className="w-4 h-4 shrink-0" />
              <span>Khám phá công cụ ngay</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-white dark:bg-slate-900 hover:bg-blue-50/70 dark:hover:bg-slate-800 text-[#0B132B] dark:text-slate-100 font-semibold text-sm sm:text-[15px] border border-slate-200/90 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 shadow-xs active:scale-[0.98] transition-all duration-200 cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-[#0B132B] dark:bg-blue-500 text-white flex items-center justify-center shrink-0">
                <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
              </span>
              <span>Xem hướng dẫn</span>
            </button>
          </div>
        </div>

        {/* Right Column: Reference Visual Illustration (PDF -> Word + Shield/Lock + 3 Floating Pills) */}
        <div className="lg:col-span-6 order-2">
          <div className="relative mx-auto max-w-[540px] px-1 sm:px-4 py-4 sm:py-6">
            {/* Soft Blue/Lavender Halo Disk */}
            <div
              className="relative rounded-[28px] bg-gradient-to-br from-blue-100/75 via-indigo-50/80 to-white/90 dark:from-slate-900/90 dark:via-blue-950/35 dark:to-slate-900/95 border border-blue-200/60 dark:border-slate-800 shadow-[0_20px_50px_-15px_rgba(37,99,235,0.16)] p-4 sm:p-7"
            >
              {/* Subtle Sparkles */}
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-4 h-4 text-blue-400/70 absolute top-5 left-6 pointer-events-none"
                aria-hidden="true"
              >
                <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
              </svg>
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-3.5 h-3.5 text-indigo-400/70 absolute bottom-6 left-10 pointer-events-none"
                aria-hidden="true"
              >
                <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
              </svg>

              <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-3">
                {/* Main PDF -> Word + Shield Composition */}
                <div className="relative flex items-center justify-center py-4 px-2 flex-1 min-w-0">
                  {/* Curved Conversion Orbital Arrow SVG */}
                  <svg
                    viewBox="0 0 280 180"
                    fill="none"
                    className="w-[230px] sm:w-[270px] h-auto pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="orbitGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.65" />
                        <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.9" />
                        <stop offset="100%" stopColor="#6366F1" stopOpacity="0.7" />
                      </linearGradient>
                    </defs>
                    {/* Orbital Arc Top */}
                    <path
                      d="M 88 45 C 125 18, 165 20, 194 42"
                      stroke="url(#orbitGrad)"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 186 30 L 198 44 L 181 49"
                      stroke="#3B82F6"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Orbital Arc Bottom */}
                    <path
                      d="M 38 112 C 42 152, 225 155, 244 108"
                      stroke="url(#orbitGrad)"
                      strokeWidth="7"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                  </svg>

                  {/* Left Tilted PDF Document Card */}
                  <div className="absolute left-1 sm:left-3 top-2 -rotate-6 w-[102px] sm:w-[116px] rounded-2xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-lg shadow-blue-950/10 p-2.5 sm:p-3">
                    <div className="inline-flex items-center px-2 py-0.5 rounded-md bg-gradient-to-r from-rose-500 to-red-500 text-white text-[10px] font-extrabold tracking-wide shadow-xs mb-2">
                      PDF
                    </div>
                    <div className="h-14 sm:h-16 rounded-xl bg-rose-50/70 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/50 flex items-center justify-center">
                      {/* Crisp Red PDF Vector Emblem */}
                      <svg viewBox="0 0 32 32" fill="none" className="w-8 h-8 text-rose-500" aria-hidden="true">
                        <path
                          d="M15.2 6.5C16.8 6.5 16.5 11.5 14.5 16C12.5 20.5 9 24.5 7.5 23.5C6 22.5 9.5 19.5 15 18.2C20.5 16.9 25 17.5 24.5 19.5C24 21.5 19.5 19.5 16.5 15C13.5 10.5 13.6 6.5 15.2 6.5Z"
                          stroke="currentColor"
                          strokeWidth="2.1"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                  </div>

                  {/* Right Tilted Word Document Card */}
                  <div className="absolute right-1 sm:right-3 top-3 rotate-6 w-[106px] sm:w-[120px] rounded-2xl bg-white dark:bg-slate-800 border border-blue-200/80 dark:border-slate-700 shadow-lg shadow-blue-950/10 p-2.5 sm:p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center shadow-xs shrink-0">
                        W
                      </div>
                      <span className="text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/70 px-1.5 py-0.5 rounded">
                        DOCX
                      </span>
                    </div>
                    <div className="space-y-1.5 py-1">
                      <div className="h-2 w-full rounded-full bg-blue-500/80" />
                      <div className="h-1.5 w-5/6 rounded-full bg-blue-300/80 dark:bg-blue-700" />
                      <div className="h-1.5 w-full rounded-full bg-blue-200/90 dark:bg-blue-800" />
                      <div className="h-1.5 w-3/4 rounded-full bg-blue-200/90 dark:bg-blue-800" />
                    </div>
                  </div>

                  {/* Foreground Security Shield & Lock */}
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center justify-center">
                    <div className="relative w-16 h-[72px] sm:w-[74px] sm:h-[82px] drop-shadow-[0_10px_18px_rgba(37,99,235,0.32)]">
                      <svg viewBox="0 0 64 72" fill="none" className="w-full h-full" aria-hidden="true">
                        <defs>
                          <linearGradient id="shieldBody" x1="8" y1="4" x2="56" y2="66" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#60A5FA" />
                            <stop offset="55%" stopColor="#2563EB" />
                            <stop offset="100%" stopColor="#4F46E5" />
                          </linearGradient>
                        </defs>
                        <path
                          d="M32 3L57 12.5V32.5C57 48.2 46.2 61.8 32 68.5C17.8 61.8 7 48.2 7 32.5V12.5L32 3Z"
                          fill="url(#shieldBody)"
                          stroke="#EFF6FF"
                          strokeWidth="2.5"
                        />
                        {/* White Padlock Inside Shield */}
                        <rect x="22" y="31" width="20" height="16" rx="4" fill="#FFFFFF" />
                        <path
                          d="M26 31V26.5C26 23.1863 28.6863 20.5 32 20.5C35.3137 20.5 38 23.1863 38 26.5V31"
                          stroke="#FFFFFF"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        <circle cx="32" cy="39" r="2.2" fill="#2563EB" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Right Edge Floating Pills (matching reference image: Nhanh chóng, Bảo mật, Dễ sử dụng) */}
                <div className="flex sm:flex-col flex-wrap justify-center gap-2 sm:gap-2.5 shrink-0">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 shadow-sm text-xs font-semibold text-[#0B132B] dark:text-slate-100">
                    <span className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Rocket className="w-3.5 h-3.5" />
                    </span>
                    <span className="whitespace-nowrap">Nhanh chóng</span>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-emerald-100 dark:border-slate-700 shadow-sm text-xs font-semibold text-[#0B132B] dark:text-slate-100">
                    <span className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </span>
                    <span className="whitespace-nowrap">Bảo mật</span>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 border border-blue-100 dark:border-slate-700 shadow-sm text-xs font-semibold text-[#0B132B] dark:text-slate-100">
                    <span className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <ThumbsUp className="w-3.5 h-3.5" />
                    </span>
                    <span className="whitespace-nowrap">Dễ sử dụng</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
