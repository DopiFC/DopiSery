import React from 'react';
import { BaseInvestmentResult } from '../../../services/finance/investmentEngines';
import { formatCompactVnd, formatVnd } from '../../../services/finance/decimal';

interface InvestmentChartsProps {
  result: BaseInvestmentResult;
  assetTitle: string;
}

export const InvestmentCharts: React.FC<InvestmentChartsProps> = ({ result, assetTitle }) => {
  const scenarios = result.scenarios;
  const maxScenarioVal = Math.max(
    ...scenarios.map((s) => Math.max(s.totalCashOutVnd, s.expectedValueVnd)),
    1
  );

  const timeline = result.timeline;
  const maxTimelineVal = Math.max(
    ...timeline.map((t) => Math.max(Math.abs(t.endingValueVnd), Math.abs(t.cashOutVnd))),
    1
  );

  const svgW = 640;
  const svgH = 200;
  const padL = 62;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  return (
    <div className="space-y-5">
      {/* Scenario Comparison Bar Chart */}
      {scenarios.length > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700/70 space-y-3">
          <div>
            <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
              So sánh giá trị dự kiến theo kịch bản ({assetTitle})
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Các kịch bản dựa trên giả định do người dùng điều chỉnh, không phải dự báo thị trường
            </p>
          </div>

          <div className="space-y-3">
            {scenarios.map((sc) => {
              const outW = Math.min(100, (sc.totalCashOutVnd / maxScenarioVal) * 100);
              const valW = Math.min(100, (Math.max(0, sc.expectedValueVnd) / maxScenarioVal) * 100);
              const isGain = sc.netProfitVnd >= 0;

              return (
                <div key={sc.id} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-bold text-[#0B132B] dark:text-white">{sc.label}</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isGain
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {sc.netProfitVnd >= 0 ? '+' : ''}
                      {formatVnd(sc.netProfitVnd)}
                      {sc.roiPercent !== null ? ` (${sc.roiPercent > 0 ? '+' : ''}${sc.roiPercent}%)` : ''}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                      <span className="w-16 shrink-0">Vốn bỏ ra</span>
                      <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full bg-slate-500 dark:bg-slate-400 rounded-full"
                          style={{ width: `${outW}%` }}
                        />
                      </div>
                      <span className="w-20 text-right tabular-nums">
                        {formatCompactVnd(sc.totalCashOutVnd)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-slate-500">
                      <span className="w-16 shrink-0">Giá trị nhận</span>
                      <div className="flex-1 h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${isGain ? 'bg-emerald-500' : 'bg-rose-500'}`}
                          style={{ width: `${valW}%` }}
                        />
                      </div>
                      <span className="w-20 text-right font-bold text-[#0B132B] dark:text-white tabular-nums">
                        {formatCompactVnd(sc.expectedValueVnd)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Value / Cash Flow Trajectory SVG */}
      {timeline.length >= 2 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
            Biểu đồ tăng trưởng giá trị tài sản theo mốc thời gian
          </h4>
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[440px] h-auto"
              role="img"
              aria-label="Biểu đồ giá trị tài sản theo thời gian"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                const y = padT + plotH * (1 - tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-slate-800"
                      strokeDasharray="3 3"
                    />
                    <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px]">
                      {formatCompactVnd(maxTimelineVal * tick)}
                    </text>
                  </g>
                );
              })}

              {timeline.map((row, idx) => {
                const slotW = plotW / timeline.length;
                const barW = Math.max(10, Math.min(36, slotW * 0.58));
                const x = padL + idx * slotW + (slotW - barW) / 2;
                const h = (Math.max(0, row.endingValueVnd) / maxTimelineVal) * plotH;
                const y = padT + plotH - h;
                const showLabel =
                  timeline.length <= 10 ||
                  idx === 0 ||
                  idx === timeline.length - 1 ||
                  idx % Math.ceil(timeline.length / 8) === 0;

                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(2, h)}
                      rx={3}
                      className={
                        row.cumulativeProfitVnd >= 0
                          ? 'fill-emerald-500/85'
                          : 'fill-blue-500/85'
                      }
                    />
                    {showLabel && (
                      <text
                        x={x + barW / 2}
                        y={svgH - 12}
                        textAnchor="middle"
                        className="fill-slate-500 dark:fill-slate-400 text-[9px]"
                      >
                        {row.periodLabel.slice(0, 11)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
