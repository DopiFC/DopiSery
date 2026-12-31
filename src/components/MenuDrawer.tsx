import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Home,
  Check,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Heart,
  Mail,
  BookOpen,
  LayoutGrid,
  Scale,
  Search,
  Landmark,
  Briefcase,
  TrendingUp,
  Library,
  Clock,
} from 'lucide-react';
import { ToolId } from '../types';
import {
  TOOL_CATEGORIES,
  TOOLS_DATA,
  TOTAL_TOOLS_COUNT,
  ToolCategoryId,
  filterTools,
  normalizeSearchText,
} from '../data/tools';
import { ToolIcon } from './ToolIcon';
import { AppLink } from '../routes/RouterContext';

interface FinanceMenuLink {
  id: ToolId;
  name: string;
  tagline: string;
  badge?: string;
  keywords: string[];
  icon: 'overview' | 'loan' | 'invest';
}

const FINANCE_MENU_ITEMS: FinanceMenuLink[] = [
  {
    id: 'finance-overview',
    name: 'Tổng quan DopiSery Finance',
    tagline: 'Khu vực công cụ tài chính cá nhân độc lập',
    keywords: ['tai chinh', 'finance', 'tong quan', 'tien te', 'dong tien'],
    icon: 'overview',
  },
  {
    id: 'loan-calculator',
    name: 'Ước tính khoản vay',
    tagline: 'Lịch trả nợ, Actual/365, PMT, DSR & trả trước hạn',
    badge: 'Mới',
    keywords: ['vay', 'khoan vay', 'loan', 'lai suat', 'tra gop', 'pmt', 'dsr', 'ngan hang', 'stress test'],
    icon: 'loan',
  },
  {
    id: 'investment-calculator',
    name: 'Ước tính lợi nhuận đầu tư',
    tagline: 'Vàng, Chứng khoán, BĐS, Tiết kiệm, Trái phiếu, Quỹ',
    badge: '7 kênh',
    keywords: ['dau tu', 'investment', 'vang', 'chung khoan', 'co phieu', 'bat dong san', 'tiet kiem', 'trai phieu', 'quy', 'xirr', 'roi', 'ytm', 'dca'],
    icon: 'invest',
  },
];

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTool: ToolId;
  onOpenDonate: () => void;
  onOpenFeedback: () => void;
  onOpenPrivacy: () => void;
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  isOpen,
  onClose,
  currentTool,
  onOpenDonate,
  onOpenFeedback,
  onOpenPrivacy,
}) => {
  const [drawerQuery, setDrawerQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<ToolCategoryId, boolean>>({
    convert: true,
    security: true,
    edit: true,
    optimize: true,
    office: true,
  });

  useEffect(() => {
    if (!isOpen) {
      setDrawerQuery('');
      return;
    }
    const activeToolMeta = TOOLS_DATA.find((t) => t.id === currentTool);
    if (activeToolMeta) {
      setExpandedGroups((prev) => ({
        ...prev,
        [activeToolMeta.category]: true,
      }));
    }
  }, [isOpen, currentTool]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const matchingTools = useMemo(
    () => filterTools(drawerQuery, 'all'),
    [drawerQuery]
  );

  const matchingFinanceItems = useMemo(() => {
    const q = normalizeSearchText(drawerQuery);
    if (!q) return FINANCE_MENU_ITEMS;
    return FINANCE_MENU_ITEMS.filter((item) => {
      const hay = normalizeSearchText(`${item.name} ${item.tagline} ${item.keywords.join(' ')}`);
      return hay.includes(q);
    });
  }, [drawerQuery]);

  const matchesLibrary = useMemo(() => {
    const q = normalizeSearchText(drawerQuery);
    if (!q) return true;
    return normalizeSearchText(
      'kho tai lieu cong cu dopisery library bieu mau excel word pdf coming soon thu vien'
    ).includes(q);
  }, [drawerQuery]);

  const toggleGroup = (categoryId: ToolCategoryId) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const isSearching = drawerQuery.trim().length > 0;

  return (
    <div
      id="dopisery-feature-drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Menu tính năng DopiSery"
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 overflow-hidden transition-[visibility] duration-300 ${
        isOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
      }`}
    >
      {/* Soft Blurred Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-900/45 dark:bg-slate-950/75 backdrop-blur-xs transition-opacity duration-300 cursor-pointer ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      />

      {/* Right Slide-in Drawer (88% viewport on mobile, max 420px on desktop) */}
      <aside
        className={`fixed top-0 right-0 bottom-0 w-[88vw] max-w-[420px] bg-white dark:bg-slate-900 shadow-2xl border-l border-blue-100 dark:border-slate-800 flex flex-col z-10 h-full transform transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="shrink-0 px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFF] dark:bg-slate-900/95 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white flex items-center justify-center shadow-sm shrink-0">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#0B132B] dark:text-white truncate">
                    Menu tính năng
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60 shrink-0">
                    {TOTAL_TOOLS_COUNT + 2} công cụ
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  Văn phòng • Finance • Kho tài liệu
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
              aria-label="Đóng menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Search Inside Menu */}
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={drawerQuery}
              onChange={(e) => setDrawerQuery(e.target.value)}
              placeholder="Tìm nhanh: Word, PDF, khoản vay, đầu tư, thư viện..."
              aria-label="Tìm nhanh công cụ trong menu"
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-xs text-[#0B132B] dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none transition"
            />
            {isSearching && (
              <button
                type="button"
                onClick={() => setDrawerQuery('')}
                className="absolute right-2 p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Xóa tìm kiếm trong menu"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {/* 1. TRANG CHỦ */}
          {!isSearching && (
            <AppLink
              to="home"
              onNavigate={onClose}
              className={`w-full flex items-center justify-between p-3 rounded-xl border transition text-left cursor-pointer ${
                currentTool === 'home'
                  ? 'bg-blue-50/90 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800'
                  : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                  <Home className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#0B132B] dark:text-white flex items-center gap-2">
                    <span>Trang chủ</span>
                    {currentTool === 'home' && (
                      <span className="text-[10px] font-semibold text-[#2563EB] dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-1.5 py-0.5 rounded">
                        Đang mở
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Tổng quan nền tảng DopiSery
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </AppLink>
          )}

          {/* 2. CÔNG CỤ VĂN PHÒNG (Accordion Categories) */}
          {matchingTools.length > 0 && (
            <div className="px-1 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Công cụ văn phòng ({matchingTools.length})
            </div>
          )}

          <div className="space-y-2.5">
            {TOOL_CATEGORIES.map((category) => {
              const items = matchingTools.filter((t) => t.category === category.id);
              if (items.length === 0) return null;

              const isExpanded = isSearching || expandedGroups[category.id];

              return (
                <div
                  key={category.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleGroup(category.id)}
                    aria-expanded={isExpanded}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 truncate">
                        {category.label}
                      </span>
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700">
                        {items.length}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                      isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-2 pb-2 pt-1 space-y-1 bg-white dark:bg-slate-900 border-t border-slate-200/60 dark:border-slate-800/80">
                        {items.map((item) => {
                          const isActive = currentTool === item.id;
                          return (
                            <AppLink
                              key={item.id}
                              to={item.id}
                              onNavigate={onClose}
                              className={`w-full group flex items-center gap-3 p-2.5 rounded-xl transition text-left cursor-pointer ${
                                isActive
                                  ? 'bg-blue-50/90 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/80'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                              }`}
                            >
                              <div
                                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${item.iconBgClass} ${item.iconColorClass}`}
                              >
                                <ToolIcon iconName={item.iconName} className="w-4 h-4" />
                              </div>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`text-sm font-semibold leading-snug ${
                                      isActive
                                        ? 'text-[#2563EB] dark:text-blue-300'
                                        : 'text-[#0B132B] dark:text-slate-100 group-hover:text-[#2563EB] dark:group-hover:text-blue-300'
                                    }`}
                                  >
                                    {item.name}
                                  </span>
                                  {item.badge && (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/80 text-[#2563EB] dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 shrink-0">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                                  {item.tagline}
                                </p>
                              </div>

                              {isActive ? (
                                <Check className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                              )}
                            </AppLink>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 3. DOPISERY FINANCE (Separate Area) */}
          {matchingFinanceItems.length > 0 && (
            <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-800/60 bg-gradient-to-b from-[#006B68]/[0.04] to-emerald-50/40 dark:from-emerald-950/30 dark:to-slate-900 overflow-hidden">
              <div className="px-3.5 py-2.5 flex items-center justify-between bg-gradient-to-r from-[#004B49] to-[#006B68] text-white">
                <div className="flex items-center gap-2">
                  <Landmark className="w-3.5 h-3.5 text-[#FFC62F]" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider">
                    DopiSery Finance
                  </span>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/20 text-[#FFC62F] border border-[#FFC62F]/40">
                  Tài chính riêng
                </span>
              </div>
              <div className="p-2 space-y-1">
                {matchingFinanceItems.map((item) => {
                  const isActive = currentTool === item.id;
                  const IconComp =
                    item.icon === 'loan'
                      ? Briefcase
                      : item.icon === 'invest'
                      ? TrendingUp
                      : Landmark;
                  return (
                    <AppLink
                      key={item.id}
                      to={item.id}
                      onNavigate={onClose}
                      className={`w-full group flex items-center gap-3 p-2.5 rounded-xl transition text-left cursor-pointer ${
                        isActive
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700'
                          : 'hover:bg-white dark:hover:bg-slate-800/60 border border-transparent'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#004B49] to-[#006B68] text-[#FFC62F] flex items-center justify-center shrink-0 shadow-xs">
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-bold text-[#0B132B] dark:text-white group-hover:text-[#006B68] dark:group-hover:text-emerald-300 leading-snug">
                            {item.name}
                          </span>
                          {item.badge && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-[#006B68] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {item.tagline}
                        </p>
                      </div>
                      {isActive ? (
                        <Check className="w-4 h-4 text-[#006B68] dark:text-emerald-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#006B68] transition shrink-0" />
                      )}
                    </AppLink>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. KHO TÀI LIỆU CÔNG CỤ (DOPISERY LIBRARY — COMING SOON) */}
          {matchesLibrary && (
            <AppLink
              to="library"
              onNavigate={onClose}
              className={`w-full group flex items-center justify-between gap-3 p-3 rounded-2xl border transition text-left cursor-pointer ${
                currentTool === 'library'
                  ? 'bg-blue-50/90 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700'
                  : 'bg-gradient-to-r from-blue-50/60 to-indigo-50/50 dark:from-slate-800/70 dark:to-indigo-950/30 border-blue-200/80 dark:border-slate-700/80 hover:border-blue-400 dark:hover:border-blue-600'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Library className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-[#0B132B] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-300">
                      Kho tài liệu công cụ
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/70 shrink-0">
                      <Clock className="w-2.5 h-2.5" />
                      Coming Soon
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    DopiSery Library • Tài liệu & biểu mẫu miễn phí
                  </p>
                </div>
              </div>
              {currentTool === 'library' ? (
                <Check className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] transition shrink-0" />
              )}
            </AppLink>
          )}

          {isSearching &&
            matchingTools.length === 0 &&
            matchingFinanceItems.length === 0 &&
            !matchesLibrary && (
              <div className="p-6 text-center rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                Không tìm thấy công cụ nào khớp với &ldquo;{drawerQuery}&rdquo;.
              </div>
            )}

          {/* 5 & 6. HƯỚNG DẪN SỬ DỤNG, ĐIỀU KHOẢN SỬ DỤNG & HỖ TRỢ */}
          <div className="pt-2 space-y-2">
            <div className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Hướng dẫn, Pháp lý & Hỗ trợ
            </div>

            <AppLink
              to="guide"
              onNavigate={onClose}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                currentTool === 'guide'
                  ? 'bg-blue-100/80 dark:bg-blue-950/70 border-blue-300 dark:border-blue-700 text-blue-900 dark:text-blue-200'
                  : 'bg-blue-50/70 hover:bg-blue-100/70 dark:bg-blue-950/30 dark:hover:bg-blue-950/50 text-blue-900 dark:text-blue-200 border-blue-200/70 dark:border-blue-800/50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="block font-bold">Hướng dẫn sử dụng</span>
                  <span className="text-[11px] text-blue-700/80 dark:text-blue-300/80 font-normal">
                    Chi tiết 14 công cụ VP, Finance & FAQ
                  </span>
                </div>
              </div>
              {currentTool === 'guide' ? (
                <Check className="w-4 h-4 text-[#2563EB] shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-blue-500 shrink-0" />
              )}
            </AppLink>

            <AppLink
              to="terms"
              onNavigate={onClose}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                currentTool === 'terms'
                  ? 'bg-slate-200/80 dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-[#0B132B] dark:text-white'
                  : 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-700 dark:bg-slate-700 text-white flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="block font-bold">Điều khoản sử dụng</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                    10 điều quy định pháp lý & bảo mật
                  </span>
                </div>
              </div>
              {currentTool === 'terms' ? (
                <Check className="w-4 h-4 text-slate-700 dark:text-slate-200 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </AppLink>

            <button
              type="button"
              onClick={onOpenFeedback}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/60 text-xs font-semibold transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="block font-bold">Gửi phản hồi & Góp ý</span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-normal">
                    Báo lỗi kỹ thuật hoặc đề xuất tính năng
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenDonate}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-amber-50/80 hover:bg-amber-100/80 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 text-amber-900 dark:text-amber-200 border border-amber-200/70 dark:border-amber-800/40 text-xs font-semibold transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <Heart className="w-4 h-4 fill-white" />
                </div>
                <div className="text-left">
                  <span className="block font-bold">Ủng hộ tác giả</span>
                  <span className="text-[11px] text-amber-700/90 dark:text-amber-300/80 font-normal">
                    Duy trì DopiSery miễn phí
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-amber-500 shrink-0" />
            </button>
          </div>
        </div>

        {/* Drawer Footer */}
        <div className="shrink-0 p-4 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/95 space-y-2.5">
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="w-full flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 text-xs font-semibold hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 transition cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Chính sách quyền riêng tư • Xử lý cục bộ</span>
            </div>
            <ChevronRight className="w-4 h-4 opacity-70 shrink-0" />
          </button>

          <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 px-1">
            <span>DopiSery • Document & Finance Tools</span>
            <span className="font-medium">v3.1.0</span>
          </div>
        </div>
      </aside>
    </div>
  );
};
