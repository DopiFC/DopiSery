import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Home,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  Search,
  X,
  UploadCloud,
  Sliders,
  Download,
  FileCheck2,
  ListChecks,
  AlertTriangle,
  Wrench,
  Landmark,
  Briefcase,
  TrendingUp,
  Library,
  Clock,
  HelpCircle,
  ExternalLink,
  ShieldCheck,
  Scale,
  CheckCircle2,
  Info,
  Sparkles,
} from 'lucide-react';
import { AppLink } from '../routes/RouterContext';
import { TOOL_CATEGORIES, TOOLS_DATA, normalizeSearchText } from '../data/tools';
import {
  OFFICE_TOOL_GUIDES,
  FINANCE_TOOL_GUIDES,
  GUIDE_FAQS,
  OfficeToolGuide,
} from '../data/guideContent';
import { ToolIcon } from '../components/ToolIcon';

interface GuidePageProps {
  onOpenPrivacy: () => void;
  onOpenFeedback?: () => void;
}

const SECTION_ANCHORS = [
  { id: 'office-convert', label: 'Chuyển đổi (4)' },
  { id: 'office-security', label: 'Bảo mật PDF (1)' },
  { id: 'office-edit', label: 'Chỉnh sửa PDF (5)' },
  { id: 'office-optimize', label: 'Tối ưu hóa (1)' },
  { id: 'office-office', label: 'Tiện ích VP (3)' },
  { id: 'guide-finance', label: 'DopiSery Finance (2)' },
  { id: 'guide-library', label: 'Kho tài liệu' },
  { id: 'guide-faq', label: 'Câu hỏi thường gặp' },
];

export const GuidePage: React.FC<GuidePageProps> = ({
  onOpenPrivacy,
  onOpenFeedback,
}) => {
  const [query, setQuery] = useState('');
  const [expandedToolIds, setExpandedToolIds] = useState<Record<string, boolean>>({
    'pdf-to-word': true,
    'word-to-pdf': true,
  });
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const normalizedQuery = useMemo(() => normalizeSearchText(query), [query]);
  const isSearching = normalizedQuery.length > 0;

  const filteredOfficeGuides = useMemo(() => {
    if (!isSearching) return OFFICE_TOOL_GUIDES;
    return OFFICE_TOOL_GUIDES.filter((g) => {
      const hay = normalizeSearchText(
        [
          g.title,
          g.summary,
          g.purpose,
          ...g.supportedFormats,
          ...g.steps,
          g.howToDownload,
          ...g.notes,
          ...g.troubleshooting.map((t) => `${t.issue} ${t.solution}`),
        ].join(' ')
      );
      return hay.includes(normalizedQuery);
    });
  }, [isSearching, normalizedQuery]);

  const filteredFinanceGuides = useMemo(() => {
    if (!isSearching) return FINANCE_TOOL_GUIDES;
    return FINANCE_TOOL_GUIDES.filter((g) => {
      const hay = normalizeSearchText(
        [
          g.title,
          g.badge,
          g.purpose,
          ...g.inputSections.map((s) => `${s.label} ${s.detail}`),
          ...g.metricsExplained.map((m) => `${m.metric} ${m.meaning}`),
          ...g.readingResults,
          ...g.assumptionsAndLimits,
        ].join(' ')
      );
      return hay.includes(normalizedQuery);
    });
  }, [isSearching, normalizedQuery]);

  const filteredFaqs = useMemo(() => {
    if (!isSearching) return GUIDE_FAQS;
    return GUIDE_FAQS.filter((faq) => {
      const hay = normalizeSearchText(`${faq.question} ${faq.answer}`);
      return hay.includes(normalizedQuery);
    });
  }, [isSearching, normalizedQuery]);

  const showLibrarySection =
    !isSearching ||
    normalizeSearchText(
      'kho tai lieu cong cu dopisery library coming soon bieu mau tai xuong'
    ).includes(normalizedQuery);

  const totalMatches =
    filteredOfficeGuides.length +
    filteredFinanceGuides.length +
    filteredFaqs.length +
    (showLibrarySection ? 1 : 0);

  const toggleTool = (toolId: string) => {
    setExpandedToolIds((prev) => ({
      ...prev,
      [toolId]: !prev[toolId],
    }));
  };

  const expandAllOffice = () => {
    const next: Record<string, boolean> = {};
    for (const g of OFFICE_TOOL_GUIDES) next[g.toolId] = true;
    setExpandedToolIds(next);
  };

  const collapseAllOffice = () => {
    setExpandedToolIds({});
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const renderToolCard = (guide: OfficeToolGuide) => {
    const meta = TOOLS_DATA.find((t) => t.id === guide.toolId);
    const isExpanded = isSearching || Boolean(expandedToolIds[guide.toolId]);

    return (
      <article
        key={guide.toolId}
        id={`guide-tool-${guide.toolId}`}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden transition-colors"
      >
        {/* Card Header */}
        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => toggleTool(guide.toolId)}
            aria-expanded={isExpanded}
            className="flex items-start sm:items-center gap-3.5 text-left flex-1 min-w-0 cursor-pointer group"
          >
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                meta?.iconBgClass || 'bg-blue-600 border-blue-500/20'
              } ${meta?.iconColorClass || 'text-white'}`}
            >
              <ToolIcon iconName={guide.iconName} className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-[#0B132B] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition">
                  {guide.title}
                </h3>
                {meta?.badge && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70">
                    {meta.badge}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {guide.summary}
              </p>
            </div>
          </button>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-14 sm:pl-0">
            <AppLink
              to={guide.toolId}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-[#2563EB] dark:text-blue-300 text-xs font-bold border border-blue-200/80 dark:border-blue-800/60 transition cursor-pointer"
            >
              <span>Mở công cụ</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </AppLink>

            <button
              type="button"
              onClick={() => toggleTool(guide.toolId)}
              aria-label={isExpanded ? `Thu gọn hướng dẫn ${guide.title}` : `Xem chi tiết hướng dẫn ${guide.title}`}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
            >
              <span>{isExpanded ? 'Thu gọn' : 'Chi tiết'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Expandable 6-Part Structured Guide Body */}
        {isExpanded && (
          <div className="px-4 sm:px-6 pb-6 pt-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 space-y-5">
            {/* 1. Công dụng & 2. Định dạng hỗ trợ */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>1. Công dụng</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {guide.purpose}
                </p>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                  <span>2. Định dạng file hỗ trợ</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {guide.supportedFormats.map((fmt) => (
                    <li key={fmt} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{fmt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 3. Các bước sử dụng */}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B132B] dark:text-white">
                <ListChecks className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400 shrink-0" />
                <span>3. Các bước sử dụng</span>
              </div>
              <ol className="space-y-2.5">
                {guide.steps.map((step, idx) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                  >
                    <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 4. Cách tải kết quả & 5. Những lưu ý khi xử lý file */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/60 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>4. Cách tải kết quả</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {guide.howToDownload}
                </p>
              </div>

              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/60 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span>5. Những lưu ý khi xử lý file</span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-disc pl-4">
                  {guide.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* 6. Các lỗi thường gặp và cách khắc phục */}
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>6. Các lỗi thường gặp và cách khắc phục</span>
              </div>
              <div className="space-y-2.5">
                {guide.troubleshooting.map((item) => (
                  <div
                    key={item.issue}
                    className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 p-3 space-y-1"
                  >
                    <p className="text-xs sm:text-sm font-bold text-[#0B132B] dark:text-white flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>{item.issue}</span>
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 pl-6 leading-relaxed">
                      <strong>Cách khắc phục:</strong> {item.solution}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </article>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 sm:space-y-10 animate-fade-in">
      {/* Top Breadcrumb & Back */}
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
            Hướng dẫn sử dụng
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

      {/* Hero Header & Live Guide Search */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-blue-200/75 dark:border-slate-800 shadow-[0_14px_40px_-18px_rgba(37,99,235,0.16)] p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 text-[#2563EB] dark:text-blue-300 text-xs font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Tài liệu hướng dẫn chính thức • 16 công cụ đang hoạt động</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
              Hướng dẫn sử dụng DopiSery
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Cẩm nang chi tiết từng bước cho toàn bộ <strong>14 công cụ văn phòng</strong> (PDF, Word, OCR, bảo mật AES-256, Excel, QR), <strong>2 bộ tính toán DopiSery Finance</strong>, trạng thái Kho tài liệu công cụ và câu hỏi thường gặp.
            </p>
          </div>

          {/* 3-Step Visual Illustration Mini Strip */}
          <div className="grid grid-cols-3 gap-2.5 lg:w-[340px] shrink-0">
            <div className="p-3 rounded-2xl bg-blue-50/80 dark:bg-blue-950/35 border border-blue-200/70 dark:border-blue-900/60 text-center space-y-1.5">
              <div className="w-9 h-9 mx-auto rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <UploadCloud className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-bold text-[#0B132B] dark:text-white leading-tight">
                1. Chọn tệp / Nhập liệu
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/35 border border-indigo-200/70 dark:border-indigo-900/60 text-center space-y-1.5">
              <div className="w-9 h-9 mx-auto rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
                <Sliders className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-bold text-[#0B132B] dark:text-white leading-tight">
                2. Xử lý trên trình duyệt
              </p>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-900/60 text-center space-y-1.5">
              <div className="w-9 h-9 mx-auto rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                <Download className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-bold text-[#0B132B] dark:text-white leading-tight">
                3. Kiểm tra & Tải về
              </p>
            </div>
          </div>
        </div>

        {/* Instant Search Input */}
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm nhanh hướng dẫn: PDF sang Word, OCR, AES-256, khoản vay, XIRR, lỗi .doc..."
            aria-label="Tìm kiếm nội dung hướng dẫn sử dụng"
            className="w-full pl-11 pr-10 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 text-sm text-[#0B132B] dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition"
          />
          {isSearching && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Jump Pills */}
        {!isSearching && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Đi nhanh tới:
            </span>
            {SECTION_ANCHORS.map((anchor) => (
              <button
                key={anchor.id}
                type="button"
                onClick={() => scrollToSection(anchor.id)}
                className="px-3 py-1.5 rounded-full bg-slate-100/90 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-slate-700 dark:text-slate-200 hover:text-[#2563EB] dark:hover:text-blue-300 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                {anchor.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Empty Search Result */}
      {isSearching && totalMatches === 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <p className="text-base font-bold text-[#0B132B] dark:text-white">
            Không tìm thấy mục hướng dẫn nào phù hợp với &ldquo;{query}&rdquo;
          </p>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Hãy thử tìm bằng từ khóa ngắn hơn như &ldquo;PDF&rdquo;, &ldquo;Word&rdquo;, &ldquo;mật khẩu&rdquo;, &ldquo;Excel&rdquo;, &ldquo;khoản vay&rdquo; hoặc &ldquo;đầu tư&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Xóa bộ lọc tìm kiếm</span>
          </button>
        </div>
      )}

      {/* ==================== PHẦN 1: CÔNG CỤ VĂN PHÒNG (14 CÔNG CỤ) ==================== */}
      {filteredOfficeGuides.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
                Phần 1 • Công cụ văn phòng
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B132B] dark:text-white tracking-tight mt-0.5">
                Hướng dẫn chi tiết 14 công cụ xử lý tài liệu & tiện ích
              </h2>
            </div>

            {!isSearching && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={expandAllOffice}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
                >
                  Mở rộng tất cả
                </button>
                <button
                  type="button"
                  onClick={collapseAllOffice}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
                >
                  Thu gọn tất cả
                </button>
              </div>
            )}
          </div>

          <div className="space-y-8">
            {TOOL_CATEGORIES.map((category) => {
              const items = filteredOfficeGuides.filter((g) => g.category === category.id);
              if (items.length === 0) return null;

              return (
                <div
                  key={category.id}
                  id={`office-${category.id}`}
                  className="scroll-mt-24 space-y-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full border ${category.badgeBgClass}`}
                      >
                        {category.label}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {items.length} công cụ
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {category.description}
                    </p>
                  </div>

                  <div className="space-y-3">{items.map(renderToolCard)}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== PHẦN 2: KHU VỰC TÀI CHÍNH (DOPISERY FINANCE) ==================== */}
      {filteredFinanceGuides.length > 0 && (
        <section id="guide-finance" className="scroll-mt-24 space-y-5">
          <div className="rounded-3xl bg-gradient-to-r from-[#004B49] via-[#006B68] to-[#00827E] text-white p-5 sm:p-7 shadow-lg shadow-emerald-950/15 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/20 border border-[#FFC62F]/50 text-[#FFC62F] text-[11px] font-bold uppercase tracking-wider">
                <Landmark className="w-3.5 h-3.5" />
                <span>Phần 2 • Khu vực Tài chính Độc lập</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Hướng dẫn sử dụng DopiSery Finance
              </h2>
              <p className="text-xs sm:text-sm text-white/85 max-w-2xl leading-relaxed">
                Hướng dẫn chi tiết cách nhập thông số, giải thích ý nghĩa các chỉ số tài chính (Actual/365, PMT, DSR, Stress Test, ROI, CAGR, XIRR, YTM, NOI), cách đọc bảng kết quả và các giả định cần lưu ý.
              </p>
            </div>
            <AppLink
              to="finance-overview"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#006B68] hover:bg-emerald-50 font-bold text-xs sm:text-sm shadow-sm transition shrink-0 cursor-pointer"
            >
              <span>Mở DopiSery Finance</span>
              <ExternalLink className="w-4 h-4" />
            </AppLink>
          </div>

          <div className="space-y-6">
            {filteredFinanceGuides.map((fin) => {
              const Icon = fin.toolId === 'loan-calculator' ? Briefcase : TrendingUp;
              return (
                <article
                  key={fin.toolId}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-900/60 shadow-xs overflow-hidden"
                >
                  {/* Finance Tool Card Header */}
                  <div className="p-5 sm:p-6 bg-emerald-50/50 dark:bg-emerald-950/20 border-b border-emerald-100 dark:border-emerald-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="w-11 h-11 rounded-xl bg-[#006B68] text-[#FFC62F] flex items-center justify-center shrink-0 shadow-xs">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-extrabold text-[#0B132B] dark:text-white">
                            {fin.title}
                          </h3>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-[#006B68] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            {fin.badge}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {fin.purpose}
                        </p>
                      </div>
                    </div>
                    <AppLink
                      to={fin.toolId}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#006B68] hover:bg-[#00524F] text-white text-xs font-bold transition shrink-0 cursor-pointer"
                    >
                      <span>Mở công cụ</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </AppLink>
                  </div>

                  {/* Finance Tool Guide Body */}
                  <div className="p-5 sm:p-6 space-y-6">
                    {/* A. Cách nhập dữ liệu */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#006B68] dark:text-emerald-400 flex items-center gap-2">
                        <ListChecks className="w-4 h-4 shrink-0" />
                        <span>Cách nhập dữ liệu đầu vào</span>
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {fin.inputSections.map((sec) => (
                          <div
                            key={sec.label}
                            className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 space-y-1"
                          >
                            <p className="text-xs sm:text-sm font-bold text-[#0B132B] dark:text-white">
                              {sec.label}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                              {sec.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* B. Ý nghĩa các chỉ số */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#006B68] dark:text-emerald-400 flex items-center gap-2">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>Ý nghĩa các chỉ số quan trọng</span>
                      </h4>
                      <div className="space-y-2.5">
                        {fin.metricsExplained.map((m) => (
                          <div
                            key={m.metric}
                            className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start gap-1.5 sm:gap-4"
                          >
                            <span className="text-xs sm:text-sm font-bold text-[#006B68] dark:text-emerald-400 sm:w-64 shrink-0">
                              {m.metric}
                            </span>
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {m.meaning}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* C. Cách đọc kết quả & D. Giả định */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/60 p-4 space-y-2">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                          Cách đọc kết quả, lưu & xuất báo cáo
                        </h4>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4 leading-relaxed">
                          {fin.readingResults.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/60 p-4 space-y-2">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Giả định & lưu ý trong phép tính</span>
                        </h4>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4 leading-relaxed">
                          {fin.assumptionsAndLimits.map((a) => (
                            <li key={a}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== PHẦN 3: KHO TÀI LIỆU CÔNG CỤ (COMING SOON) ==================== */}
      {showLibrarySection && (
        <section id="guide-library" className="scroll-mt-24">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/90 dark:border-amber-900/60 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Library className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
                    Phần 3 • Kho tài liệu công cụ
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/70 text-[10px] font-extrabold uppercase tracking-wider">
                    <Clock className="w-3 h-3" />
                    COMING SOON
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white">
                  Kho tài liệu công cụ – DopiSery Library (Chưa hỗ trợ tải tài liệu)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                  Chuyên mục <strong>Kho tài liệu công cụ</strong> hiện đang trong giai đoạn phát triển (<strong>Coming Soon</strong>) và <strong>chưa hỗ trợ đăng tải hay tải xuống tài liệu</strong>. Khi ra mắt chính thức, quản trị viên sẽ đăng tải các biểu mẫu, tệp Excel, Word, PDF và tài nguyên văn phòng miễn phí kèm hướng dẫn tra cứu cụ thể tại đây.
                </p>
              </div>
            </div>

            <AppLink
              to="library"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-[#0B132B] dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-blue-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition shrink-0 cursor-pointer"
            >
              <span>Xem trang Kho tài liệu</span>
              <ChevronRight className="w-4 h-4" />
            </AppLink>
          </div>
        </section>
      )}

      {/* ==================== PHẦN 4: CÂU HỎI THƯỜNG GẶP (FAQ) ==================== */}
      {filteredFaqs.length > 0 && (
        <section id="guide-faq" className="scroll-mt-24 space-y-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
              Phần 4 • Giải đáp nhanh
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B132B] dark:text-white tracking-tight mt-0.5 flex items-center gap-2">
              <HelpCircle className="w-6 h-6 text-[#2563EB] dark:text-blue-400 shrink-0" />
              <span>Câu hỏi thường gặp (FAQ)</span>
            </h2>
          </div>

          <div className="space-y-2.5">
            {filteredFaqs.map((faq, idx) => {
              const isOpen = isSearching || openFaqIdx === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition cursor-pointer"
                  >
                    <span className="text-sm sm:text-[15px] font-bold text-[#0B132B] dark:text-white leading-snug">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#2563EB]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bottom Legal & Support Strip */}
      <section className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#0B132B] dark:text-white">
            Cần tìm hiểu thêm về quy định bảo mật & điều khoản?
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Xem chi tiết 10 điều khoản sử dụng, kiến trúc bảo mật trình duyệt hoặc gửi phản hồi trực tiếp cho quản trị viên.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <AppLink
            to="terms"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-slate-100 hover:border-blue-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Điều khoản sử dụng</span>
          </AppLink>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/80 transition cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Quyền riêng tư</span>
          </button>
          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition cursor-pointer"
            >
              <span>Gửi phản hồi</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
