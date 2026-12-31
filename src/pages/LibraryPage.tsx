import React from 'react';
import {
  Library,
  Clock,
  Home,
  ChevronRight,
  ArrowLeft,
  FileText,
  FileSpreadsheet,
  FileCheck2,
  Sparkles,
  BookOpen,
  Landmark,
  Wrench,
  MessageSquarePlus,
  Info,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { AppLink } from '../routes/RouterContext';

interface LibraryPageProps {
  onOpenFeedback?: () => void;
}

const PLANNED_RESOURCE_PILLARS = [
  {
    icon: FileText,
    title: 'Biểu mẫu Word & PDF văn phòng',
    description:
      'Định hướng tổng hợp các mẫu đơn từ, hợp đồng tham khảo, biên bản, báo cáo và mẫu tài liệu trình bày chuẩn để phục vụ công việc hành chính – văn phòng.',
    accentBg: 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-800/60',
  },
  {
    icon: FileSpreadsheet,
    title: 'Tệp Excel mẫu & Bảng tính quản lý',
    description:
      'Định hướng chia sẻ các mẫu bảng tính Excel phục vụ theo dõi công việc, chấm công, quản lý chi tiêu cá nhân và lập kế hoạch tài chính gọn nhẹ.',
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60',
  },
  {
    icon: FileCheck2,
    title: 'Tài liệu học tập & Sổ tay tra cứu',
    description:
      'Định hướng biên soạn tài liệu tham khảo ngắn gọn, cẩm nang sử dụng công cụ văn phòng và tài nguyên hỗ trợ học tập, nghiên cứu miễn phí.',
    accentBg: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/60',
  },
  {
    icon: Wrench,
    title: 'Tài nguyên & Tiện ích cộng đồng',
    description:
      'Định hướng chọn lọc và cập nhật các tài nguyên văn phòng hữu ích đã được quản trị viên kiểm duyệt bản quyền và tính an toàn trước khi công bố.',
    accentBg: 'bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 border-violet-200/80 dark:border-violet-800/60',
  },
];

export const LibraryPage: React.FC<LibraryPageProps> = ({ onOpenFeedback }) => {
  return (
    <div className="max-w-5xl mx-auto space-y-8 sm:space-y-10 animate-fade-in">
      {/* Top Breadcrumb & Back to Home */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-blue-100/80 dark:border-slate-800">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400"
        >
          <AppLink
            to="home"
            className="inline-flex items-center gap-1 font-medium text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </AppLink>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-[#0B132B] dark:text-white">
            Kho tài liệu công cụ
          </span>
        </nav>

        <AppLink
          to="home"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-700 hover:text-[#2563EB] dark:hover:text-blue-400 transition shadow-2xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Về trang chủ</span>
        </AppLink>
      </div>

      {/* Main Coming Soon Hero Banner */}
      <section className="relative overflow-hidden rounded-[28px] bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-800 shadow-[0_18px_50px_-20px_rgba(37,99,235,0.18)] p-6 sm:p-10 lg:p-12">
        {/* Subtle decorative background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-br from-blue-200/45 via-indigo-200/35 to-transparent dark:from-blue-900/25 dark:via-indigo-900/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-gradient-to-tr from-sky-100/60 via-blue-100/30 to-transparent dark:from-indigo-950/30 blur-3xl"
        />

        <div className="relative z-10 max-w-3xl mx-auto text-center space-y-6">
          {/* Document Library Icon */}
          <div className="flex justify-center">
            <div className="relative inline-flex items-center justify-center w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#4F46E5] text-white shadow-xl shadow-blue-600/25 ring-8 ring-blue-50 dark:ring-blue-950/50">
              <Library className="w-10 h-10 sm:w-12 sm:h-12" strokeWidth={1.9} />
              <span
                aria-hidden="true"
                className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-md border-2 border-white dark:border-slate-900"
              >
                <Sparkles className="w-4 h-4" />
              </span>
            </div>
          </div>

          {/* Prominent Coming Soon Badge + Category Label */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-300/90 dark:border-amber-700/80 text-amber-800 dark:text-amber-300 text-xs font-extrabold uppercase tracking-widest shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
              </span>
              <span>COMING SOON</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 text-[#2563EB] dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
              KHO TÀI LIỆU CÔNG CỤ – DOPISERY LIBRARY
            </span>
          </div>

          {/* Headline */}
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight leading-tight">
              Kho tài liệu công cụ đang được phát triển.
            </h1>
            <p className="text-sm sm:text-base lg:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Nơi tổng hợp và chia sẻ miễn phí các tài liệu, biểu mẫu, công cụ văn phòng và tài nguyên hữu ích, giúp bạn học tập và làm việc hiệu quả hơn.
            </p>
          </div>

          {/* Clear Status Notice (Honest: No upload/download yet) */}
          <div className="max-w-2xl mx-auto rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 text-left flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p className="font-bold text-[#0B132B] dark:text-white">
                Thông báo trạng thái triển khai
              </p>
              <p>
                Chuyên mục <strong>DopiSery Library</strong> hiện đang trong giai đoạn hoàn thiện quy trình kiểm duyệt và chuẩn bị nội dung nên <strong>chưa mở tính năng đăng tải hay tải xuống tệp tin</strong>. Tính năng sẽ được cập nhật chính thức trên website trong thời gian tới và hoàn toàn miễn phí cho cộng đồng.
              </p>
            </div>
          </div>

          {/* Real Helpful CTAs while waiting */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <AppLink
              to="home"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-semibold text-sm shadow-lg shadow-blue-600/20 transition cursor-pointer"
            >
              <span>Sử dụng công cụ văn phòng</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>

            <AppLink
              to="finance-overview"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold text-sm transition cursor-pointer"
            >
              <Landmark className="w-4 h-4" />
              <span>Mở DopiSery Finance</span>
            </AppLink>

            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-[#0B132B] dark:text-slate-100 font-semibold text-sm transition cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
                <span>Đề xuất tài liệu mong muốn</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Library Vision & Planned Scope (Clearly marked as planned goals — NO fake files or download buttons) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
              Mục tiêu xây dựng thư viện
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B132B] dark:text-white tracking-tight mt-0.5">
              Những nhóm tài nguyên dự kiến khi ra mắt
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Chỉ là định hướng phát triển — chưa mở tải xuống</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PLANNED_RESOURCE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${pillar.accentBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    Đang chuẩn bị
                  </span>
                </div>
                <h3 className="text-base font-bold text-[#0B132B] dark:text-white">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Governance & Related Links Strip */}
      <section className="rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-slate-50 dark:from-slate-900 dark:via-blue-950/30 dark:to-slate-900 border border-blue-200/70 dark:border-slate-800 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-blue-200/80 dark:border-slate-700 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#0B132B] dark:text-white">
              Nguyên tắc chia sẻ miễn phí & tôn trọng bản quyền
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Khi chính thức đi vào hoạt động, mọi tài liệu tại Kho tài liệu công cụ đều do quản trị viên kiểm duyệt và tuân thủ quy định quyền sở hữu trí tuệ tại Điều 6 trong Điều khoản sử dụng.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <AppLink
            to="guide"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-slate-100 hover:border-blue-300 dark:hover:border-blue-600 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Hướng dẫn sử dụng</span>
          </AppLink>
          <AppLink
            to="terms"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-slate-100 hover:border-blue-300 dark:hover:border-blue-600 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
          >
            <span>Điều khoản sử dụng</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </AppLink>
        </div>
      </section>
    </div>
  );
};
