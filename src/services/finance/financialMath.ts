/**
 * Shared Investment & Fixed-Income Financial Mathematics Engine.
 * Clearly separates ROI, CAGR, Periodic IRR, Dated XIRR, Payback Period, Break-Even, and Bond YTM.
 * Never conflates metrics or fabricates non-convergent XIRR values.
 */
import { daysBetweenActual, parseIsoDateUtc } from './actual365';
import { safeDivide } from './decimal';

export interface DatedCashFlow {
  date: string; // YYYY-MM-DD
  amount: number; // Negative = cash outflow (investment/cost/debt payment), Positive = cash inflow (income/sale)
  label?: string;
}

export interface MetricResult {
  valuePercent: number | null;
  valid: boolean;
  warning?: string;
  error?: string;
}

export interface PaybackResult {
  recovered: boolean;
  years: number | null;
  months: number | null;
  recoveryDate?: string;
  summaryLabel: string;
}

/**
 * 1. ROI (Return on Investment) = Net Profit / Total Invested Capital * 100%
 */
export function calculateROI(netProfit: number, totalInvestedCapital: number): MetricResult {
  if (!Number.isFinite(netProfit) || !Number.isFinite(totalInvestedCapital) || totalInvestedCapital <= 0) {
    return {
      valuePercent: null,
      valid: false,
      error: 'Tổng vốn đầu tư phải lớn hơn 0 để tính ROI.',
    };
  }
  return {
    valuePercent: (netProfit / totalInvestedCapital) * 100,
    valid: true,
  };
}

/**
 * 2. CAGR (Compound Annual Growth Rate) = ((Ending / Beginning)^(1 / Years) - 1) * 100%
 * Strictly applicable to single lump-sum investments without intermediate external cash flows.
 */
export function calculateCAGR(
  beginningValue: number,
  endingValue: number,
  holdingYears: number
): MetricResult {
  if (!Number.isFinite(beginningValue) || beginningValue <= 0) {
    return { valuePercent: null, valid: false, error: 'Vốn ban đầu phải lớn hơn 0 để tính CAGR.' };
  }
  if (!Number.isFinite(holdingYears) || holdingYears <= 0) {
    return { valuePercent: null, valid: false, error: 'Thời gian nắm giữ phải lớn hơn 0 năm.' };
  }
  if (!Number.isFinite(endingValue) || endingValue < 0) {
    return { valuePercent: null, valid: false, error: 'Giá trị cuối kỳ âm, không thể tính CAGR chuẩn.' };
  }
  if (endingValue === 0) {
    return { valuePercent: -100, valid: true };
  }
  const cagr = (Math.pow(endingValue / beginningValue, 1 / holdingYears) - 1) * 100;
  return {
    valuePercent: cagr,
    valid: Number.isFinite(cagr),
  };
}

function countSignChanges(values: number[]): number {
  let changes = 0;
  let prevSign = 0;
  for (const v of values) {
    if (Math.abs(v) < 1e-9) continue;
    const sign = v > 0 ? 1 : -1;
    if (prevSign !== 0 && sign !== prevSign) {
      changes++;
    }
    prevSign = sign;
  }
  return changes;
}

/**
 * 3. Periodic IRR (Internal Rate of Return for evenly spaced periods).
 * Returns annualized effective or nominal rate when periodsPerYear is supplied.
 */
export function calculateIRR(
  cashFlows: number[],
  options: { annualizeWithPeriodsPerYear?: number } = {}
): MetricResult {
  const clean = cashFlows.filter((v) => Number.isFinite(v));
  if (clean.length < 2) {
    return { valuePercent: null, valid: false, error: 'Cần tối thiểu 2 kỳ dòng tiền để tính IRR.' };
  }

  const signChanges = countSignChanges(clean);
  if (signChanges === 0) {
    return {
      valuePercent: null,
      valid: false,
      error: 'Dòng tiền không đổi dấu (cần có cả dòng tiền chi ra âm và dòng tiền thu về dương).',
    };
  }

  const npv = (r: number): number => {
    let sum = 0;
    const base = 1 + r;
    if (base <= 0) return Number.NaN;
    let denom = 1;
    for (let t = 0; t < clean.length; t++) {
      sum += clean[t] / denom;
      denom *= base;
    }
    return sum;
  };

  const dNpv = (r: number): number => {
    let sum = 0;
    const base = 1 + r;
    for (let t = 1; t < clean.length; t++) {
      sum -= (t * clean[t]) / Math.pow(base, t + 1);
    }
    return sum;
  };

  const root = solveBracketedAndNewton(npv, dNpv, -0.999, 10.0);
  if (root === null) {
    return {
      valuePercent: null,
      valid: false,
      error: 'IRR không hội tụ trong miền hợp lệ với cấu trúc dòng tiền này.',
    };
  }

  const periodsPerYear = options.annualizeWithPeriodsPerYear || 1;
  const effectiveAnnual =
    periodsPerYear > 1 ? (Math.pow(1 + root, periodsPerYear) - 1) * 100 : root * 100;

  return {
    valuePercent: effectiveAnnual,
    valid: true,
    warning:
      signChanges > 1
        ? `Dòng tiền đổi dấu ${signChanges} lần; phương trình IRR có thể tồn tại nhiều nghiệm (đang hiển thị nghiệm gần mức sinh lời kinh tế nhất).`
        : undefined,
  };
}

/**
 * 4. Dated XIRR (Extended Internal Rate of Return on exact calendar dates, Actual/365).
 * Aggregates same-date cash flows, checks sign changes, searches bracketed roots, and refines via Newton-Raphson.
 */
export function calculateXIRR(rawFlows: DatedCashFlow[]): MetricResult {
  const byDate = new Map<string, number>();
  for (const item of rawFlows) {
    if (!item || !item.date || !Number.isFinite(item.amount) || Math.abs(item.amount) < 1e-6) {
      continue;
    }
    const iso = item.date.slice(0, 10);
    byDate.set(iso, (byDate.get(iso) || 0) + item.amount);
  }

  const merged = Array.from(byDate.entries())
    .map(([date, amount]) => ({ date, amount, ts: parseIsoDateUtc(date).getTime() }))
    .filter((f) => Math.abs(f.amount) >= 1e-6)
    .sort((a, b) => a.ts - b.ts);

  if (merged.length < 2) {
    return {
      valuePercent: null,
      valid: false,
      error: 'Cần ít nhất 2 ngày phát sinh dòng tiền khác nhau để tính XIRR.',
    };
  }

  const signChanges = countSignChanges(merged.map((m) => m.amount));
  if (signChanges === 0) {
    return {
      valuePercent: null,
      valid: false,
      error: 'Dòng tiền không có cả chiều đầu tư (âm) và thu hồi (dương) nên không xác định được XIRR.',
    };
  }

  const d0 = merged[0].date;
  const yearFracs = merged.map((m) => daysBetweenActual(d0, m.date) / 365);
  if (yearFracs[yearFracs.length - 1] <= 0) {
    return {
      valuePercent: null,
      valid: false,
      error: 'Khoảng thời gian giữa các dòng tiền bằng 0 ngày.',
    };
  }

  const xnpv = (r: number): number => {
    if (r <= -0.999999) return Number.NaN;
    const base = 1 + r;
    let sum = 0;
    for (let i = 0; i < merged.length; i++) {
      sum += merged[i].amount / Math.pow(base, yearFracs[i]);
    }
    return sum;
  };

  const dXnpv = (r: number): number => {
    const base = 1 + r;
    let sum = 0;
    for (let i = 1; i < merged.length; i++) {
      const t = yearFracs[i];
      if (t === 0) continue;
      sum -= (t * merged[i].amount) / Math.pow(base, t + 1);
    }
    return sum;
  };

  const root = solveBracketedAndNewton(xnpv, dXnpv, -0.995, 50.0);
  if (root === null || !Number.isFinite(root)) {
    return {
      valuePercent: null,
      valid: false,
      error: 'XIRR không hội tụ với bộ dòng tiền đã nhập. Vui lòng kiểm tra lại ngày và giá trị dòng tiền.',
    };
  }

  // Verify multiple roots across broad grid when signChanges > 1
  let multiRootWarning: string | undefined;
  if (signChanges > 1) {
    const foundRoots = countDistinctRootsOnGrid(xnpv, -0.95, 10.0, 200);
    if (foundRoots > 1) {
      multiRootWarning = `Phát hiện ${foundRoots} nghiệm XIRR khác nhau do dòng tiền đổi dấu ${signChanges} lần. Hãy kết hợp xem thêm Lợi nhuận ròng (VNĐ) và ROI.`;
    } else {
      multiRootWarning = `Dòng tiền đổi dấu ${signChanges} lần (có tái đầu tư/chi phí xen kẽ); cần đối chiếu thêm Lợi nhuận ròng và ROI.`;
    }
  }

  return {
    valuePercent: root * 100,
    valid: true,
    warning: multiRootWarning,
  };
}

function countDistinctRootsOnGrid(
  fn: (r: number) => number,
  minR: number,
  maxR: number,
  steps: number
): number {
  let count = 0;
  let prevR = minR;
  let prevF = fn(prevR);
  for (let i = 1; i <= steps; i++) {
    const curR = minR + ((maxR - minR) * i) / steps;
    const curF = fn(curR);
    if (Number.isFinite(prevF) && Number.isFinite(curF) && prevF * curF <= 0) {
      count++;
    }
    prevR = curR;
    prevF = curF;
  }
  return count;
}

function solveBracketedAndNewton(
  fn: (r: number) => number,
  dfn: (r: number) => number,
  minBound: number,
  maxBound: number
): number | null {
  // 1. Try fast Newton-Raphson from realistic economic guesses (0.1, 0.05, 0.2, -0.1)
  for (const guess of [0.08, 0.0, 0.2, -0.15, 0.5]) {
    let r = guess;
    for (let iter = 0; iter < 50; iter++) {
      const f = fn(r);
      if (!Number.isFinite(f)) break;
      if (Math.abs(f) < 1e-7) return r;
      const df = dfn(r);
      if (!Number.isFinite(df) || Math.abs(df) < 1e-12) break;
      const next = r - f / df;
      if (next <= minBound || next >= maxBound) break;
      if (Math.abs(next - r) < 1e-9 && Math.abs(fn(next)) < 1e-5) {
        return next;
      }
      r = next;
    }
  }

  // 2. Reliable bracket scan + bisection fallback across [minBound, maxBound]
  const gridPoints = [
    -0.995, -0.95, -0.9, -0.8, -0.7, -0.6, -0.5, -0.4, -0.3, -0.2, -0.1, -0.05,
    0.0, 0.03, 0.06, 0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1.0, 1.5, 2.0, 3.0, 5.0, 10.0, 25.0, maxBound,
  ].filter((x) => x >= minBound && x <= maxBound);

  let bracketLow: number | null = null;
  let bracketHigh: number | null = null;
  let bestAbsMid = Infinity;

  for (let i = 0; i < gridPoints.length - 1; i++) {
    const a = gridPoints[i];
    const b = gridPoints[i + 1];
    const fa = fn(a);
    const fb = fn(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) continue;
    if (Math.abs(fa) < 1e-8) return a;
    if (Math.abs(fb) < 1e-8) return b;
    if (fa * fb < 0) {
      // Prefer the bracket closest to 0%..15% normal economic returns
      const midDist = Math.abs((a + b) / 2 - 0.08);
      if (midDist < bestAbsMid) {
        bestAbsMid = midDist;
        bracketLow = a;
        bracketHigh = b;
      }
    }
  }

  if (bracketLow === null || bracketHigh === null) {
    return null;
  }

  let lo = bracketLow;
  let hi = bracketHigh;
  let flo = fn(lo);

  for (let iter = 0; iter < 90; iter++) {
    const mid = 0.5 * (lo + hi);
    const fmid = fn(mid);
    if (!Number.isFinite(fmid)) return null;
    if (Math.abs(fmid) < 1e-7 || Math.abs(hi - lo) < 1e-10) {
      return mid;
    }
    if (flo * fmid <= 0) {
      hi = mid;
    } else {
      lo = mid;
      flo = fmid;
    }
  }

  return 0.5 * (lo + hi);
}

/**
 * 5. Payback Period from dated cash flows (exact interpolation when cumulative net cash flow crosses >= 0).
 */
export function calculateDatedPaybackPeriod(rawFlows: DatedCashFlow[]): PaybackResult {
  const sorted = rawFlows
    .filter((f) => f && f.date && Number.isFinite(f.amount) && Math.abs(f.amount) >= 1e-6)
    .slice()
    .sort((a, b) => parseIsoDateUtc(a.date).getTime() - parseIsoDateUtc(b.date).getTime());

  if (sorted.length === 0) {
    return {
      recovered: false,
      years: null,
      months: null,
      summaryLabel: 'Chưa đủ dữ liệu dòng tiền',
    };
  }

  const startDate = sorted[0].date;
  let cumulative = 0;
  let hadNegative = false;

  for (let i = 0; i < sorted.length; i++) {
    const prevCumulative = cumulative;
    cumulative += sorted[i].amount;
    if (cumulative < 0) {
      hadNegative = true;
    }
    if (hadNegative && prevCumulative < 0 && cumulative >= 0) {
      const prevDate = i > 0 ? sorted[i - 1].date : startDate;
      const curDate = sorted[i].date;
      const prevDays = daysBetweenActual(startDate, prevDate);
      const stepDays = Math.max(0, daysBetweenActual(prevDate, curDate));
      const fraction = safeDivide(Math.abs(prevCumulative), sorted[i].amount, 1);
      const exactDays = prevDays + stepDays * Math.min(1, Math.max(0, fraction));
      const years = exactDays / 365;
      const months = years * 12;
      const wholeYears = Math.floor(years);
      const remMonths = Math.round((years - wholeYears) * 12);

      const label =
        wholeYears > 0
          ? `${wholeYears} năm ${remMonths} tháng`
          : `${Math.max(1, Math.round(months))} tháng`;

      return {
        recovered: true,
        years,
        months,
        recoveryDate: curDate,
        summaryLabel: label,
      };
    }
  }

  return {
    recovered: false,
    years: null,
    months: null,
    summaryLabel: 'Chưa hoàn vốn trong kỳ nắm giữ',
  };
}

/**
 * 6. Bond Yield to Maturity (YTM) solver from actual future coupon + principal cash flows.
 * Solves annual compounded/nominal YTM without ever equating coupon rate to YTM.
 */
export function solveBondAnnualYtm(
  totalPurchaseOutflow: number,
  purchaseDate: string,
  futureInflows: Array<{ date: string; grossOrNetInflow: number }>,
  couponsPerYear: number
): { effectiveAnnualYtmPercent: number | null; nominalYtmPercent: number | null; valid: boolean; error?: string } {
  if (totalPurchaseOutflow <= 0 || futureInflows.length === 0) {
    return {
      effectiveAnnualYtmPercent: null,
      nominalYtmPercent: null,
      valid: false,
      error: 'Giá mua thực tế và dòng tiền hoàn trả phải lớn hơn 0.',
    };
  }

  const flows: DatedCashFlow[] = [
    { date: purchaseDate, amount: -Math.abs(totalPurchaseOutflow) },
    ...futureInflows.map((f) => ({ date: f.date, amount: f.grossOrNetInflow })),
  ];

  const xirr = calculateXIRR(flows);
  if (!xirr.valid || xirr.valuePercent === null) {
    return {
      effectiveAnnualYtmPercent: null,
      nominalYtmPercent: null,
      valid: false,
      error: xirr.error || 'Không giải được nghiệm YTM.',
    };
  }

  const effDec = xirr.valuePercent / 100;
  const freq = Math.max(1, couponsPerYear);
  // Convert effective annual yield to bond street-convention nominal annual YTM compounded `freq` times/year
  const nominalDec = freq * (Math.pow(1 + effDec, 1 / freq) - 1);

  return {
    effectiveAnnualYtmPercent: xirr.valuePercent,
    nominalYtmPercent: nominalDec * 100,
    valid: true,
  };
}
