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
        <div className="fin-subcard p-4 sm:p-5 space-y-3.5">
          <div>
            <h4 className="text-sm font-bold fin-text">
              So sánh giá trị dự kiến theo kịch bản ({assetTitle})
            </h4>
            <p className="text-[11px] fin-muted">
              Các kịch bản dựa trên giả định do người dùng điều chỉnh, không phải dự báo thị trường
            </p>
          </div>

          <div className="space-y-3">
            {scenarios.map((sc) => {
              const outW = Math.min(100, (sc.totalCashOutVnd / maxScenarioVal) * 100);
              const valW = Math.min(100, (Math.max(0, sc.expectedValueVnd) / maxScenarioVal) * 100);
              const isGain = sc.netProfitVnd >= 0;

              return (
                <div key={sc.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-bold fin-text">{sc.label}</span>
                    <span
                      className={`font-bold tabular-nums ${
                        isGain
                          ? 'text-[#0D9488] dark:text-[#14B8A6]'
                          : 'text-[#DC2626] dark:text-[#F87171]'
                      }`}
                    >
                      {sc.netProfitVnd >= 0 ? '+' : ''}
                      {formatVnd(sc.netProfitVnd)}
                      {sc.roiPercent !== null ? ` (${sc.roiPercent > 0 ? '+' : ''}${sc.roiPercent}%)` : ''}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[10px] fin-muted">
                      <span className="w-16 shrink-0">Vốn bỏ ra</span>
                      <div className="flex-1 h-2 rounded-full bg-[var(--fin-border)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${outW}%`, backgroundColor: '#526B69' }}
                        />
                      </div>
                      <span className="w-20 text-right tabular-nums">
                        {formatCompactVnd(sc.totalCashOutVnd)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] fin-muted">
                      <span className="w-16 shrink-0">Giá trị nhận</span>
                      <div className="flex-1 h-2.5 rounded-full bg-[var(--fin-border)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${valW}%`,
                            backgroundColor: isGain ? '#006B68' : '#DC2626',
                          }}
                        />
                      </div>
                      <span className="w-20 text-right font-bold fin-text tabular-nums">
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
        <div className="fin-card p-4 sm:p-5 space-y-2.5">
          <h4 className="text-sm font-bold fin-text">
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
                      stroke="var(--fin-border)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      fill="var(--fin-text-muted)"
                      className="text-[9px] tabular-nums"
                    >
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
                const isLast = idx === timeline.length - 1;

                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(2, h)}
                      rx={3}
                      fill={
                        isLast
                          ? '#006B68'
                          : row.cumulativeProfitVnd >= 0
                          ? '#14B8A6'
                          : '#0F766E'
                      }
                    />
                    {isLast && h > 6 && (
                      <rect
                        x={x}
                        y={y}
                        width={barW}
                        height={3}
                        rx={1.5}
                        fill="#FFC62F"
                      />
                    )}
                    {showLabel && (
                      <text
                        x={x + barW / 2}
                        y={svgH - 12}
                        textAnchor="middle"
                        fill="var(--fin-text-muted)"
                        className="text-[9px] tabular-nums"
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
