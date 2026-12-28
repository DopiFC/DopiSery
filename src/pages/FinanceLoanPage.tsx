import React from 'react';
import { FinanceSubNav } from '../features/finance/shared/FinanceSubNav';
import { LoanCalculatorView } from '../features/finance/loan/LoanCalculatorView';

export const FinanceLoanPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-fade-in">
      <FinanceSubNav activePage="loan-calculator" breadcrumbLabel="Ước tính khoản vay" />

      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
          Công cụ ước tính khoản vay (Loan Calculator)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Mô phỏng đầy đủ lịch trả nợ theo từng kỳ, cơ sở tính lãi Actual/365, giai đoạn lãi suất ưu đãi – thả nổi, thời gian ân hạn, chỉ số DSR, Stress Test và kế hoạch trả nợ trước hạn.
        </p>
      </div>

      <LoanCalculatorView />
    </div>
  );
};
