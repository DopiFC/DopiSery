import React from 'react';
import { Landmark, Briefcase, TrendingUp, ArrowRight, ShieldCheck } from 'lucide-react';
import { ToolGrid } from '../components/ToolGrid';
import { Tet2027Widget } from '../components/Tet2027Widget';
import { AppLink, useRouter } from '../routes/RouterContext';

interface HomePageProps {
  onOpenPrivacy: () => void;
  onOpenGuide: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onOpenPrivacy,
  onOpenGuide,
}) => {
  const { navigate } = useRouter();

  return (
    <div className="space-y-12 sm:space-y-16">
      <ToolGrid
        onSelectTool={(id) => navigate(id)}
        onOpenPrivacy={onOpenPrivacy}
        onOpenGuide={onOpenGuide}
      />

      {/* Dedicated DopiSery Finance Showcase Section (Visually Separate from Office Tools) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#0B132B] via-[#122248] to-[#0F2F3C] text-white p-6 sm:p-10 shadow-xl shadow-slate-900/15 border border-slate-800 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
                <Landmark className="w-3.5 h-3.5" />
                <span>DOPISERY FINANCE • KHU VỰC TÀI CHÍNH CÁ NHÂN ĐỘC LẬP</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Quản lý và ước tính tài chính thông minh
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Khu vực riêng tách biệt khỏi nhóm công cụ văn phòng — hỗ trợ mô phỏng khoản vay theo chuẩn Actual/365 và ước tính hiệu quả đầu tư chuyên sâu trên 7 kênh tài sản.
              </p>
            </div>

            <AppLink
              to="finance-overview"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#0B132B] font-extrabold text-sm shadow-lg shadow-emerald-950/30 transition shrink-0"
            >
              <span>Khám phá DopiSery Finance</span>
              <ArrowRight className="w-4 h-4" />
            </AppLink>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AppLink
              to="loan-calculator"
              className="group p-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-blue-400/50 transition flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-blue-500/25 border border-blue-400/30 text-blue-300 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-extrabold text-base text-white group-hover:text-blue-300 transition">
                    Ước tính khoản vay (Loan Calculator)
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    4 phương thức trả nợ, lãi ưu đãi → thả nổi, ân hạn, DSR, Stress Test 6 kịch bản & trả nợ trước hạn.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-1 transition shrink-0 mt-1" />
            </AppLink>

            <AppLink
              to="investment-calculator"
              className="group p-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-emerald-400/50 transition flex items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-extrabold text-base text-white group-hover:text-emerald-300 transition">
                    Ước tính lợi nhuận đầu tư (7 kênh tài sản)
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Vàng, Chứng khoán (DCA & cổ tức), BĐS (NOI, Cap Rate), Tiết kiệm, Trái phiếu (YTM), Quỹ & Dự án kinh doanh.
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-1 transition shrink-0 mt-1" />
            </AppLink>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-300 pt-1">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Mọi phép tính, kịch bản lưu trữ và báo cáo PDF/Excel/CSV đều xử lý trực tiếp trên trình duyệt — bảo mật dữ liệu tài chính tuyệt đối.</span>
          </div>
        </div>
      </section>

      <Tet2027Widget />
    </div>
  );
};
