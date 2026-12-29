import React from 'react';
import {
  Landmark,
  TrendingUp,
  LayoutGrid,
  ChevronRight,
  Home,
  ShieldCheck,
  Briefcase,
} from 'lucide-react';
import { AppLink } from '../../../routes/RouterContext';
import { ToolId } from '../../../types';
import '../financeTheme.css';

interface FinanceSubNavProps {
  activePage: 'finance-overview' | 'loan-calculator' | 'investment-calculator';
  breadcrumbLabel: string;
}

const FINANCE_TABS: Array<{
  id: ToolId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'finance-overview', label: 'Tổng quan Tài chính', shortLabel: 'Tổng quan', icon: Landmark },
  { id: 'loan-calculator', label: 'Ước tính khoản vay', shortLabel: 'Khoản vay', icon: Briefcase },
  {
    id: 'investment-calculator',
    label: 'Ước tính đầu tư',
    shortLabel: 'Đầu tư',
    icon: TrendingUp,
  },
];

export const FinanceSubNav: React.FC<FinanceSubNavProps> = ({ activePage, breadcrumbLabel }) => {
  return (
    <div className="space-y-4">
      {/* Breadcrumb & Quick Switch to Office Tools */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 fin-muted">
          <AppLink
            to="home"
            className="inline-flex items-center gap-1 hover:text-[var(--fin-primary)] font-medium transition"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </AppLink>
          <ChevronRight className="w-3.5 h-3.5 opacity-55" />
          <AppLink
            to="finance-overview"
            className={`hover:text-[var(--fin-primary)] font-medium transition ${
              activePage === 'finance-overview' ? 'fin-text font-bold' : ''
            }`}
          >
            DopiSery Finance
          </AppLink>
          {activePage !== 'finance-overview' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 opacity-55" />
              <span className="font-bold fin-text">{breadcrumbLabel}</span>
            </>
          )}
        </nav>

        <AppLink
          to="home"
          className="fin-office-pill inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Về Công cụ văn phòng</span>
        </AppLink>
      </div>

      {/* Dedicated BIDV-Inspired Emerald Teal & Apricot Gold Identity Banner */}
      <div className="fin-hero-banner p-4 sm:p-5">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="fin-hero-icon w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5 sm:w-6 sm:h-6 text-[#FFC62F]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold tracking-tight text-base sm:text-lg text-white">
                  DopiSery Finance
                </span>
                <span className="fin-hero-badge inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3 h-3 text-[#FFC62F]" />
                  100% Tính toán cục bộ
                </span>
              </div>
              <p className="text-xs text-white/80 mt-0.5 leading-snug sm:truncate">
                Khu vực công cụ tài chính cá nhân độc lập — khoản vay, dòng tiền & hiệu quả đầu tư
              </p>
            </div>
          </div>

          <div className="fin-tab-rail grid grid-cols-3 sm:flex sm:items-center gap-1 shrink-0">
            {FINANCE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activePage === tab.id;
              return (
                <AppLink
                  key={tab.id}
                  to={tab.id}
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-2 text-[11px] sm:text-xs whitespace-nowrap ${
                    isActive ? 'fin-tab-item-active' : 'fin-tab-item'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </AppLink>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
