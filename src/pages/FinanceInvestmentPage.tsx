import React from 'react';
import { FinanceSubNav } from '../features/finance/shared/FinanceSubNav';
import { InvestmentCalculatorView } from '../features/finance/investment/InvestmentCalculatorView';

export const FinanceInvestmentPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-fade-in">
      <FinanceSubNav activePage="investment-calculator" breadcrumbLabel="Ước tính lợi nhuận đầu tư" />

      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
          Công cụ ước tính lợi nhuận đầu tư (Investment Return Calculator)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
          Tính toán chuyên biệt cho 7 kênh đầu tư (Vàng, Chứng khoán, Bất động sản, Tiết kiệm, Trái phiếu, Quỹ mở/ETF và Dự án kinh doanh) với phân tách rõ ROI, CAGR, XIRR, YTM và biểu thuế/phí có thể tùy chỉnh.
        </p>
      </div>

      <InvestmentCalculatorView />
    </div>
  );
};
