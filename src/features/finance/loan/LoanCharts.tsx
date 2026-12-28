import React, { useMemo, useState } from 'react';
import { LoanCalculationResult } from '../../../services/finance/loanEngine';
import { formatCompactVnd, formatVnd } from '../../../services/finance/decimal';

interface LoanChartsProps {
  result: LoanCalculationResult;
}

export const LoanCharts: React.FC<LoanChartsProps> = ({ result }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Use annual buckets when schedule > 24 periods so SVG stays crisp and legible
  const bars = useMemo(() => {
    if (result.schedule.length <= 24) {
      return result.schedule.map((r) => ({
        label: `K${r.period}`,
        fullLabel: `Kỳ ${r.period} (${r.paymentDate})`,
        principal: r.principalPaidVnd,
        interest: r.interestPaidVnd,
        fee: r.feePaidVnd,
        total: r.totalPaymentVnd,
        endingBalance: r.endingBalanceVnd,
      }));
    }
    return result.annualSummary.map((a) => ({
      label: `${a.year}`,
      fullLabel: `Năm ${a.year} (${a.periodsCount} kỳ)`,
      principal: a.principalPaidVnd,
      interest: a.interestPaidVnd,
      fee: a.feePaidVnd,
      total: a.totalPaymentVnd,
      endingBalance: a.endingBalanceVnd,
    }));
  }, [result]);

  const totalCost = Math.max(1, result.totalAmountPayableVnd);
  const principalPct = (result.totalPrincipalPaidVnd / totalCost) * 100;
  const interestPct = (result.totalInterestPaidVnd / totalCost) * 100;
  const feesPct = (result.totalFeesVnd / totalCost) * 100;

  const maxBarTotal = Math.max(...bars.map((b) => b.total), 1);
  const maxBalance = Math.max(result.principalVnd, ...bars.map((b) => b.endingBalance), 1);

  const chartW = 680;
  const chartH = 220;
  const padL = 62;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const balancePoints = useMemo(() => {
    if (bars.length === 0) return '';
    const pts: string[] = [];
    // Include t=0 starting balance
    const totalPts = bars.length;
    pts.push(`${padL},${padT + plotH * (1 - result.principalVnd / maxBalance)}`);
    bars.forEach((b, i) => {
      const x = padL + ((i + 1) / totalPts) * plotW;
      const y = padT + plotH * (1 - b.endingBalance / maxBalance);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    });
    return pts.join(' ');
  }, [bars, maxBalance, plotH, plotW, result.principalVnd]);

  const balanceAreaPath = useMemo(() => {
    if (!balancePoints) return '';
    const baseY = (padT + plotH).toFixed(1);
    return `M ${padL},${baseY} L ${balancePoints.replace(/ /g, ' L ')} L ${(padL + plotW).toFixed(1)},${baseY} Z`;
  }, [balancePoints, plotH, plotW]);

  const activeBar = hoveredIdx !== null ? bars[hoveredIdx] : null;

  return (
    <div className="space-y-5">
      {/* 1. Total Payment Composition Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
            Cơ cấu tổng số tiền phải thanh toán
          </h4>
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
            Tổng: {formatVnd(result.totalAmountPayableVnd)}
          </span>
        </div>

        <div className="w-full h-4 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-700">
          <div
            style={{ width: `${principalPct}%` }}
            className="bg-[#2563EB] h-full transition-all"
            title={`Tiền gốc: ${principalPct.toFixed(1)}%`}
          />
          <div
            style={{ width: `${interestPct}%` }}
            className="bg-amber-500 h-full transition-all"
            title={`Tiền lãi: ${interestPct.toFixed(1)}%`}
          />
          {feesPct > 0 && (
            <div
              style={{ width: `${feesPct}%` }}
              className="bg-emerald-500 h-full transition-all"
              title={`Phí: ${feesPct.toFixed(1)}%`}
            />
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
              Tiền gốc ({principalPct.toFixed(1)}%)
            </span>
            <strong className="text-[#0B132B] dark:text-white tabular-nums">
              {formatCompactVnd(result.totalPrincipalPaidVnd)}
            </strong>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Tiền lãi ({interestPct.toFixed(1)}%)
            </span>
            <strong className="text-amber-600 dark:text-amber-400 tabular-nums">
              {formatCompactVnd(result.totalInterestPaidVnd)}
            </strong>
          </div>
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Tổng phí ({feesPct.toFixed(1)}%)
            </span>
            <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatCompactVnd(result.totalFeesVnd)}
            </strong>
          </div>
        </div>
      </div>

      {/* 2. Stacked Principal + Interest Payment Chart */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
              Biểu đồ thanh toán Gốc & Lãi {result.schedule.length <= 24 ? 'theo từng kỳ' : 'tổng hợp theo năm'}
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Di chuột lên cột để xem chi tiết gốc, lãi và dư nợ còn lại
            </p>
          </div>
          {activeBar && (
            <div className="text-[11px] bg-slate-900 text-white px-3 py-1.5 rounded-xl flex flex-wrap items-center gap-2.5 tabular-nums">
              <span className="font-bold text-blue-300">{activeBar.fullLabel}</span>
              <span>Gốc: {formatCompactVnd(activeBar.principal)}</span>
              <span>Lãi: {formatCompactVnd(activeBar.interest)}</span>
              <span>Tổng: {formatCompactVnd(activeBar.total)}</span>
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[460px] h-auto"
            role="img"
            aria-label="Biểu đồ cột chồng tiền gốc và tiền lãi khoản vay"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const y = padT + plotH * (1 - tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-400 text-[9px]"
                  >
                    {formatCompactVnd(maxBarTotal * tick)}
                  </text>
                </g>
              );
            })}

            {bars.map((b, idx) => {
              const slotW = plotW / Math.max(1, bars.length);
              const barW = Math.max(6, Math.min(28, slotW * 0.68));
              const x = padL + idx * slotW + (slotW - barW) / 2;

              const hPrincipal = (b.principal / maxBarTotal) * plotH;
              const hInterest = (b.interest / maxBarTotal) * plotH;
              const hFee = (b.fee / maxBarTotal) * plotH;

              const yPrincipal = padT + plotH - hPrincipal;
              const yInterest = yPrincipal - hInterest;
              const yFee = yInterest - hFee;

              const showLabel =
                bars.length <= 14 ||
                idx === 0 ||
                idx === bars.length - 1 ||
                idx % Math.ceil(bars.length / 10) === 0;

              return (
                <g
                  key={idx}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={yPrincipal}
                    width={barW}
                    height={Math.max(0, hPrincipal)}
                    rx={1.5}
                    className={hoveredIdx === idx ? 'fill-blue-700' : 'fill-[#2563EB]'}
                  />
                  <rect
                    x={x}
                    y={yInterest}
                    width={barW}
                    height={Math.max(0, hInterest)}
                    rx={1.5}
                    className={hoveredIdx === idx ? 'fill-amber-600' : 'fill-amber-400'}
                  />
                  {hFee > 0.5 && (
                    <rect
                      x={x}
                      y={yFee}
                      width={barW}
                      height={Math.max(0, hFee)}
                      rx={1.5}
                      className="fill-emerald-500"
                    />
                  )}
                  {showLabel && (
                    <text
                      x={x + barW / 2}
                      y={chartH - 12}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[9px]"
                    >
                      {b.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 3. Remaining Balance Trajectory Curve */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
            Lộ trình giảm dư nợ gốc còn lại
          </h4>
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            Đáo hạn: {result.finalPaymentDate} (Dư nợ cuối: 0 đ)
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[460px] h-auto"
            role="img"
            aria-label="Đường cong giảm dư nợ gốc theo thời gian"
          >
            <defs>
              <linearGradient id="loanBalanceGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#059669" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#059669" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const y = padT + plotH * (1 - tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="3 3"
                  />
                  <text x={padL - 8} y={y + 3.5} textAnchor="end" className="fill-slate-400 text-[9px]">
                    {formatCompactVnd(maxBalance * tick)}
                  </text>
                </g>
              );
            })}

            {balanceAreaPath && <path d={balanceAreaPath} fill="url(#loanBalanceGrad)" />}
            {balancePoints && (
              <polyline
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={balancePoints}
              />
            )}

            <text x={padL} y={chartH - 12} textAnchor="start" className="fill-slate-400 text-[9px]">
              Giải ngân
            </text>
            <text
              x={chartW - padR}
              y={chartH - 12}
              textAnchor="end"
              className="fill-slate-400 text-[9px]"
            >
              Tất toán ({bars[bars.length - 1]?.label || ''})
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};
