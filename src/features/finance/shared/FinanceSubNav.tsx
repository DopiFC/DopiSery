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
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
          <AppLink
            to="home"
            className="inline-flex items-center gap-1 hover:text-[#2563EB] dark:hover:text-blue-400 font-medium transition"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </AppLink>
          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          <AppLink
            to="finance-overview"
            className={`hover:text-[#2563EB] dark:hover:text-blue-400 font-medium transition ${
              activePage === 'finance-overview'
                ? 'text-[#0B132B] dark:text-white font-bold'
                : ''
            }`}
          >
            DopiSery Finance
          </AppLink>
          {activePage !== 'finance-overview' && (
            <>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
              <span className="font-bold text-[#0B132B] dark:text-white">{breadcrumbLabel}</span>
            </>
          )}
        </nav>

        <AppLink
          to="home"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-blue-300 hover:text-[#2563EB] dark:hover:text-blue-400 font-semibold transition"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Về Công cụ văn phòng</span>
        </AppLink>
      </div>

      {/* Dedicated DopiSery Finance Identity Bar */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0B132B] via-[#132147] to-[#173061] text-white p-3 sm:p-4 shadow-lg shadow-slate-900/15 border border-slate-800/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-900/40 shrink-0">
              <Landmark className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold tracking-tight text-sm sm:text-base">
                  DopiSery Finance
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <ShieldCheck className="w-3 h-3" />
                  100% Tính toán cục bộ
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 truncate">
                Khu vực công cụ tài chính cá nhân độc lập — khoản vay, dòng tiền & hiệu quả đầu tư
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:items-center gap-1 bg-white/10 p-1 rounded-xl border border-white/10">
            {FINANCE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activePage === tab.id;
              return (
                <AppLink
                  key={tab.id}
                  to={tab.id}
                  className={`inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-white text-[#0B132B] shadow-sm'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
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
