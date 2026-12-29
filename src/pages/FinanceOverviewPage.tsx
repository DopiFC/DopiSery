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
    <div className="finance-theme -my-6 sm:-my-8 py-6 sm:py-8 space-y-8 animate-fade-in">
      <FinanceSubNav activePage="finance-overview" breadcrumbLabel="Tổng quan Tài chính" />

      {/* Finance Hero Section */}
      <section className="text-center max-w-3xl mx-auto space-y-3 pt-1">
        <div className="fin-badge-soft inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold">
          <Calculator className="w-3.5 h-3.5" />
          DopiSery Finance • Phân tích & Mô phỏng Tài chính Cá nhân
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold fin-text leading-tight">
          Quản lý và ước tính tài chính thông minh
        </h1>
        <p className="text-sm sm:text-base fin-muted leading-relaxed">
          Công cụ hỗ trợ bạn mô phỏng khoản vay, đánh giá dòng tiền và ước tính hiệu quả đầu tư.
        </p>
      </section>

      {/* Two Primary Independent Finance Tool Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Loan Calculator */}
        <AppLink
          to="loan-calculator"
          className="fin-card fin-card-hover group relative p-6 sm:p-8 flex flex-col justify-between gap-6 border-t-[3px] border-t-[#006B68] dark:border-t-[#14B8A6]"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform border border-[#FFC62F]/40"
                style={{ background: 'linear-gradient(135deg, #004B49 0%, #006B68 100%)' }}
              >
                <Briefcase className="w-7 h-7 text-[#FFC62F]" />
              </div>
              <span className="fin-badge-soft text-[11px] font-bold px-3 py-1 rounded-full">
                Chuẩn Actual/365 • TT 14/2017 & TT 29/2026
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold fin-text group-hover:text-[var(--fin-primary)] transition">
                Ước tính khoản vay
              </h2>
              <p className="text-sm fin-muted leading-relaxed">
                Lập lịch trả nợ chi tiết theo từng kỳ, so sánh 4 phương thức trả nợ, lãi ưu đãi → thả nổi, ân hạn gốc, chỉ số DSR, Stress Test lãi suất và mô phỏng trả nợ trước hạn.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs fin-text">
              <div className="fin-subcard px-3 py-2.5 font-medium">
                Gốc đều / Niên kim PMT / Flat
              </div>
              <div className="fin-subcard px-3 py-2.5 font-medium">
                DSR & 6 kịch bản Stress Test
              </div>
              <div className="fin-subcard px-3 py-2.5 font-medium">
                Trả trước hạn (PA A vs PA B)
              </div>
              <div className="fin-subcard px-3 py-2.5 font-medium">
                Xuất báo cáo PDF, Excel, CSV
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[var(--fin-border)]">
            <span className="text-sm font-bold fin-primary-text">
              Mở công cụ ước tính khoản vay
            </span>
            <span className="w-9 h-9 rounded-xl bg-[var(--fin-primary-soft)] text-[var(--fin-primary)] flex items-center justify-center group-hover:bg-[#006B68] group-hover:text-white group-hover:translate-x-1 transition-all">
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </AppLink>

        {/* Card 2: Investment Return Calculator */}
        <AppLink
          to="investment-calculator"
          className="fin-card fin-card-hover group relative p-6 sm:p-8 flex flex-col justify-between gap-6 border-t-[3px] border-t-[#FFC62F]"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform border border-[#FFC62F]/50"
                style={{ background: 'linear-gradient(135deg, #005855 0%, #00827E 100%)' }}
              >
                <TrendingUp className="w-7 h-7 text-[#FFC62F]" />
              </div>
              <span className="fin-badge-gold text-[11px] font-bold px-3 py-1 rounded-full">
                7 kênh tài sản • ROI / CAGR / XIRR
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold fin-text group-hover:text-[var(--fin-primary)] transition">
                Ước tính lợi nhuận đầu tư
              </h2>
              <p className="text-sm fin-muted leading-relaxed">
                Bộ máy tính chuyên biệt cho 7 loại tài sản: Vàng, Chứng khoán (DCA & cổ tức), Bất động sản (NOI, Cap Rate, đòn bẩy vay), Tiết kiệm, Trái phiếu (YTM), Quỹ đầu tư và Tài sản tự định nghĩa.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <span className="fin-badge-gold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold">
                <Coins className="w-3.5 h-3.5" /> Vàng
              </span>
              <span className="fin-badge-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold">
                <LineChart className="w-3.5 h-3.5" /> Chứng khoán
              </span>
              <span className="fin-badge-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold">
                <Building2 className="w-3.5 h-3.5" /> Bất động sản
              </span>
              <span className="fin-badge-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-semibold">
                <PiggyBank className="w-3.5 h-3.5" /> Tiết kiệm • Trái phiếu • Quỹ
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[var(--fin-border)]">
            <span className="text-sm font-bold fin-primary-text">
              Mở công cụ ước tính đầu tư
            </span>
            <span className="w-9 h-9 rounded-xl bg-[var(--fin-primary-soft)] text-[var(--fin-primary)] flex items-center justify-center group-hover:bg-[#006B68] group-hover:text-white group-hover:translate-x-1 transition-all">
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </AppLink>
      </section>

      {/* Transparency, Privacy & Legal Governance Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs fin-muted">
        <div className="fin-card p-5 space-y-2">
          <div className="font-bold text-sm fin-text flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[var(--fin-primary-soft)] text-[var(--fin-primary)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            Bảo mật dữ liệu tài chính tuyệt đối
          </div>
          <p className="leading-relaxed">
            Mọi số tiền vay, thu nhập, danh mục đầu tư và kịch bản lưu trữ chỉ nằm trên trình duyệt của bạn (RAM / localStorage) và không bao giờ gửi ra máy chủ bên ngoài.
          </p>
        </div>

        <div className="fin-card p-5 space-y-2">
          <div className="font-bold text-sm fin-text flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[var(--fin-accent-soft)] text-[var(--fin-accent-text)] flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4" />
            </span>
            Cập nhật khung pháp lý & thuế Việt Nam
          </div>
          <p className="leading-relaxed">
            Đối chiếu Thông tư 39/2016, Thông tư 14/2017, Thông tư 29/2026/TT-NHNN và Luật Thuế TNCN 109/2025/QH15 (cập nhật tham chiếu {TAX_FEE_CONFIG_LAST_UPDATED}), cho phép người dùng chỉnh sửa linh hoạt mọi thuế suất/phí.
          </p>
        </div>

        <div className="fin-card p-5 space-y-2">
          <div className="font-bold text-sm fin-text flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[var(--fin-primary-soft)] text-[var(--fin-primary)] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </span>
            Công thức minh bạch, không dự báo giả
          </div>
          <p className="leading-relaxed">
            Phân biệt rõ ROI, CAGR và XIRR theo ngày dòng tiền thực tế. Không tự tạo giá thị trường giả hay cam kết lợi nhuận.
          </p>
        </div>
      </section>

      <div className="fin-disclaimer p-4 text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[var(--fin-accent-text)] shrink-0 mt-0.5" />
        <span>{MANDATORY_FINANCE_DISCLAIMER}</span>
      </div>
    </div>
  );
};
