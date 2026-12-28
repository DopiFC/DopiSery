import React from 'react';
import {
  Briefcase,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  Calculator,
  Scale,
  Coins,
  Building2,
  LineChart,
  PiggyBank,
  Info,
} from 'lucide-react';
import { AppLink } from '../routes/RouterContext';
import { FinanceSubNav } from '../features/finance/shared/FinanceSubNav';
import { MANDATORY_FINANCE_DISCLAIMER } from '../services/finance/reportExportService';
import { TAX_FEE_CONFIG_LAST_UPDATED } from '../services/finance/taxFeeConfig';

export const FinanceOverviewPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 animate-fade-in">
      <FinanceSubNav activePage="finance-overview" breadcrumbLabel="Tổng quan Tài chính" />

      {/* Finance Hero Section */}
      <section className="text-center max-w-3xl mx-auto space-y-3 pt-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800/70">
          <Calculator className="w-3.5 h-3.5" />
          DopiSery Finance • Phân tích & Mô phỏng Tài chính Cá nhân
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#0B132B] dark:text-white tracking-tight leading-tight">
          Quản lý và ước tính tài chính thông minh
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
          Công cụ hỗ trợ bạn mô phỏng khoản vay, đánh giá dòng tiền và ước tính hiệu quả đầu tư.
        </p>
      </section>

      {/* Two Primary Independent Finance Tool Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Loan Calculator */}
        <AppLink
          to="loan-calculator"
          className="group relative rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8 shadow-lg shadow-slate-900/5 hover:shadow-xl hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-200 flex flex-col justify-between gap-6"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0B132B] to-[#2563EB] text-white flex items-center justify-center shadow-lg shadow-blue-900/20 group-hover:scale-105 transition-transform">
                <Briefcase className="w-7 h-7" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-300 border border-blue-200/80 dark:border-blue-800">
                Chuẩn Actual/365 • TT 14/2017 & TT 29/2026
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B132B] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition">
                Ước tính khoản vay
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Lập lịch trả nợ chi tiết theo từng kỳ, so sánh 4 phương thức trả nợ, lãi ưu đãi → thả nổi, ân hạn gốc, chỉ số DSR, Stress Test lãi suất và mô phỏng trả nợ trước hạn.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
              <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 font-medium">
                Gốc đều / Niên kim PMT / Flat
              </div>
              <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 font-medium">
                DSR & 6 kịch bản Stress Test
              </div>
              <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 font-medium">
                Trả trước hạn (PA A vs PA B)
              </div>
              <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 font-medium">
                Xuất báo cáo PDF, Excel, CSV
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-sm font-bold text-[#2563EB] dark:text-blue-400">
              Mở công cụ ước tính khoản vay
            </span>
            <span className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center group-hover:translate-x-1 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </AppLink>

        {/* Card 2: Investment Return Calculator */}
        <AppLink
          to="investment-calculator"
          className="group relative rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-6 sm:p-8 shadow-lg shadow-slate-900/5 hover:shadow-xl hover:border-emerald-300 dark:hover:border-emerald-700 transition-all duration-200 flex flex-col justify-between gap-6"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-lg shadow-emerald-900/20 group-hover:scale-105 transition-transform">
                <TrendingUp className="w-7 h-7" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800">
                7 kênh tài sản • ROI / CAGR / XIRR
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B132B] dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                Ước tính lợi nhuận đầu tư
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Bộ máy tính chuyên biệt cho 7 loại tài sản: Vàng, Chứng khoán (DCA & cổ tức), Bất động sản (NOI, Cap Rate, đòn bẩy vay), Tiết kiệm, Trái phiếu (YTM), Quỹ đầu tư và Tài sản tự định nghĩa.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/50 font-semibold">
                <Coins className="w-3.5 h-3.5" /> Vàng
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/50 font-semibold">
                <LineChart className="w-3.5 h-3.5" /> Chứng khoán
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/50 font-semibold">
                <Building2 className="w-3.5 h-3.5" /> Bất động sản
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50 font-semibold">
                <PiggyBank className="w-3.5 h-3.5" /> Tiết kiệm • Trái phiếu • Quỹ
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              Mở công cụ ước tính đầu tư
            </span>
            <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:translate-x-1 transition-transform">
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </AppLink>
      </section>

      {/* Transparency, Privacy & Legal Governance Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-400">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="font-bold text-sm text-[#0B132B] dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Bảo mật dữ liệu tài chính tuyệt đối
          </div>
          <p className="leading-relaxed">
            Mọi số tiền vay, thu nhập, danh mục đầu tư và kịch bản lưu trữ chỉ nằm trên trình duyệt của bạn (RAM / localStorage) và không bao giờ gửi ra máy chủ bên ngoài.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="font-bold text-sm text-[#0B132B] dark:text-white flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#2563EB]" />
            Cập nhật khung pháp lý & thuế Việt Nam
          </div>
          <p className="leading-relaxed">
            Đối chiếu Thông tư 39/2016, Thông tư 14/2017, Thông tư 29/2026/TT-NHNN và Luật Thuế TNCN 109/2025/QH15 (cập nhật tham chiếu {TAX_FEE_CONFIG_LAST_UPDATED}), cho phép người dùng chỉnh sửa linh hoạt mọi thuế suất/phí.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2">
          <div className="font-bold text-sm text-[#0B132B] dark:text-white flex items-center gap-2">
            <Calculator className="w-4 h-4 text-indigo-600" />
            Công thức minh bạch, không dự báo giả
          </div>
          <p className="leading-relaxed">
            Phân biệt rõ ROI, CAGR và XIRR theo ngày dòng tiền thực tế. Không tự tạo giá thị trường giả hay cam kết lợi nhuận.
          </p>
        </div>
      </section>

      <div className="p-4 rounded-2xl bg-slate-100/90 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>{MANDATORY_FINANCE_DISCLAIMER}</span>
      </div>
    </div>
  );
};
