import React from 'react';
import { ShieldCheck, Sun, Moon, Menu, X, Landmark, FileText, Home, Library } from 'lucide-react';
import { ToolId } from '../types';
import { BrandLogo } from './BrandLogo';
import { TOTAL_TOOLS_COUNT } from '../data/tools';
import { AppLink, useRouter } from '../routes/RouterContext';

interface HeaderProps {
  currentTool: ToolId;
  onOpenPrivacy: () => void;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const FINANCE_TOOL_IDS: ToolId[] = [
  'finance-overview',
  'loan-calculator',
  'investment-calculator',
];

const NON_OFFICE_TOOL_IDS: ToolId[] = [
  'home',
  ...FINANCE_TOOL_IDS,
  'library',
  'guide',
  'terms',
  'privacy',
];

export const Header: React.FC<HeaderProps> = ({
  currentTool,
  onOpenPrivacy,
  isMenuOpen,
  onToggleMenu,
  isDark,
  onToggleTheme,
}) => {
  const { navigate } = useRouter();
  const isFinanceArea = FINANCE_TOOL_IDS.includes(currentTool);
  const isLibraryArea = currentTool === 'library';
  const isOfficeToolPage = !NON_OFFICE_TOOL_IDS.includes(currentTool);

  const handleGoOfficeTools = () => {
    if (currentTool !== 'home') {
      navigate('home');
      setTimeout(() => {
        document.getElementById('tools-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.getElementById('tools-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-blue-100/80 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-2.5 min-[380px]:px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-1.5 min-[380px]:gap-2 h-16">
          {/* Left: Brand Logo, Name & Tagline */}
          <AppLink
            to="home"
            className="flex items-center text-left rounded-xl py-1 hover:opacity-90 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0"
            title="Về trang chủ DopiSery"
          >
            <BrandLogo size="md" showSubtitle={true} />
          </AppLink>

          {/* Center-Left (Desktop xl+): Clean 4-Area Switcher (Trang chủ / Công cụ văn phòng / Tài chính / Kho tài liệu) */}
          <nav
            aria-label="Khu vực chính"
            className="hidden xl:inline-flex items-center gap-1 p-1 rounded-full bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 mx-2"
          >
            <AppLink
              to="home"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                currentTool === 'home'
                  ? 'bg-white dark:bg-slate-900 text-[#0B132B] dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Trang chủ</span>
            </AppLink>

            <button
              type="button"
              onClick={handleGoOfficeTools}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                isOfficeToolPage
                  ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Công cụ văn phòng</span>
            </button>

            <AppLink
              to="finance-overview"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                isFinanceArea
                  ? 'bg-gradient-to-r from-[#004B49] to-[#006B68] text-white shadow-xs'
                  : 'text-[#006B68] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Tài chính</span>
            </AppLink>

            <AppLink
              to="library"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                isLibraryArea
                  ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400'
              }`}
            >
              <Library className="w-3.5 h-3.5" />
              <span>Kho tài liệu</span>
            </AppLink>
          </nav>

          {/* Right: Security Status Pill, Circular Light/Dark Toggle, Pill Hamburger Menu Button at far right edge */}
          <div className="flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2 shrink-0 ml-auto">
            {/* Compact Finance Shortcut on Tablet & Laptop (md..xl) */}
            <AppLink
              to="finance-overview"
              className={`hidden md:inline-flex xl:hidden items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition whitespace-nowrap ${
                isFinanceArea
                  ? 'bg-[#006B68] text-white border-[#006B68]'
                  : 'bg-emerald-50 dark:bg-emerald-950/60 text-[#006B68] dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Tài chính</span>
            </AppLink>

            {/* Compact Library Shortcut on Laptop (lg..xl) */}
            <AppLink
              to="library"
              className={`hidden lg:inline-flex xl:hidden items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition whitespace-nowrap ${
                isLibraryArea
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 border-blue-200 dark:border-blue-800'
              }`}
            >
              <Library className="w-3.5 h-3.5" />
              <span>Kho tài liệu</span>
            </AppLink>

            {/* Security Status Label */}
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="inline-flex items-center justify-center gap-1.5 w-7 h-7 min-[380px]:w-8 min-[380px]:h-8 sm:w-auto sm:h-auto sm:px-3.5 sm:py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/90 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50 transition cursor-pointer"
              title="100% Bảo mật - Xem chi tiết kiến trúc xử lý trực tiếp trên trình duyệt"
              aria-label="100% Bảo mật"
            >
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">100% Bảo mật</span>
            </button>

            {/* Circular Light / Dark Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center justify-center w-7 h-7 min-[380px]:w-8 min-[380px]:h-8 sm:w-9 sm:h-9 rounded-full border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer shadow-2xs"
              aria-label={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-600" />
              )}
            </button>

            {/* Pill Hamburger Menu Button */}
            <button
              type="button"
              onClick={onToggleMenu}
              aria-expanded={isMenuOpen}
              aria-controls="dopisery-feature-drawer"
              aria-label={isMenuOpen ? 'Đóng menu tính năng' : 'Mở menu tính năng'}
              className={`inline-flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2 px-2 min-[380px]:px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-semibold text-[11px] min-[380px]:text-xs sm:text-sm transition-all duration-200 active:scale-[0.98] cursor-pointer shadow-md ${
                isMenuOpen
                  ? 'bg-[#0B132B] text-white dark:bg-slate-700 shadow-slate-900/15'
                  : 'bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white shadow-blue-600/25'
              }`}
            >
              {isMenuOpen ? (
                <X className="w-3.5 h-3.5 min-[380px]:w-4 sm:w-[18px] sm:h-[18px] text-white shrink-0" />
              ) : (
                <Menu className="w-3.5 h-3.5 min-[380px]:w-4 sm:w-[18px] sm:h-[18px] text-white shrink-0" />
              )}
              <span className="whitespace-nowrap">Menu tính năng</span>
              <span className="hidden min-[390px]:inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-white/20 text-white text-[11px] font-bold">
                {TOTAL_TOOLS_COUNT + 2}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
