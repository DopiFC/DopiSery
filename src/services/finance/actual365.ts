/**
 * Calendar date & day-count basis calculations for Vietnamese banking & fixed-income schedules.
 * Implements Actual/365 per Thông tư 14/2017/TT-NHNN (1 year = 365 days; exact days from
 * start date inclusive to end date exclusive) alongside contractual periodic & 360 conventions.
 */

export type DayCountBasis =
  | 'actual_365'     // Thông tư 14/2017/TT-NHNN: Số ngày thực tế duy trì số dư / 365
  | 'periodic_equal' // Tỷ lệ lãi suất định kỳ đều (r_năm / số kỳ trong năm)
  | 'actual_360'     // Quy ước hợp đồng Actual/360
  | 'thirty_360';    // Quy ước hợp đồng 30/360

export type PaymentFrequency = 'monthly' | 'quarterly' | 'yearly';

export function getPeriodsPerYear(frequency: PaymentFrequency): number {
  switch (frequency) {
    case 'monthly':
      return 12;
    case 'quarterly':
      return 4;
    case 'yearly':
      return 1;
  }
}

export function getMonthsPerPeriod(frequency: PaymentFrequency): number {
  switch (frequency) {
    case 'monthly':
      return 1;
    case 'quarterly':
      return 3;
    case 'yearly':
      return 12;
  }
}

/**
 * Parses YYYY-MM-DD into a UTC midnight Date object so local DST/timezone shifts never alter day counts.
 */
export function parseIsoDateUtc(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((isoDate || '').trim());
  if (!match) {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(Date.UTC(year, month, day));
}

export function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatViDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((isoDate || '').trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Adds `monthsToAdd` months while preserving anchor day-of-month (clamping to month end,
 * e.g., Jan 31 + 1 month -> Feb 28/29; Jan 31 + 2 months -> Mar 31).
 */
export function addMonthsAnchored(anchorIso: string, monthsToAdd: number): string {
  const anchor = parseIsoDateUtc(anchorIso);
  const anchorDay = anchor.getUTCDate();
  const totalMonths = anchor.getUTCFullYear() * 12 + anchor.getUTCMonth() + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;

  // Last day of targetMonth
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(anchorDay, lastDayOfTargetMonth);
  return formatIsoDateUtc(new Date(Date.UTC(targetYear, targetMonth, clampedDay)));
}

/**
 * Exact number of calendar days between startIso (inclusive) and endIso (exclusive).
 */
export function daysBetweenActual(startIso: string, endIso: string): number {
  const d1 = parseIsoDateUtc(startIso).getTime();
  const d2 = parseIsoDateUtc(endIso).getTime();
  const MS_PER_DAY = 86_400_000;
  return Math.round((d2 - d1) / MS_PER_DAY);
}

/**
 * Computes the year fraction for a payment period [startIso, endIso) under the chosen day-count basis.
 */
export function computeYearFraction(
  startIso: string,
  endIso: string,
  basis: DayCountBasis,
  frequency: PaymentFrequency = 'monthly'
): { days: number; yearFraction: number } {
  const actualDays = Math.max(0, daysBetweenActual(startIso, endIso));

  switch (basis) {
    case 'actual_365':
      return { days: actualDays, yearFraction: actualDays / 365 };
    case 'actual_360':
      return { days: actualDays, yearFraction: actualDays / 360 };
    case 'thirty_360': {
      const months = getMonthsPerPeriod(frequency);
      const d30 = months * 30;
      return { days: d30, yearFraction: d30 / 360 };
    }
    case 'periodic_equal': {
      const periodsPerYear = getPeriodsPerYear(frequency);
      return { days: actualDays, yearFraction: 1 / periodsPerYear };
    }
  }
}

/**
 * Computes period interest per Thông tư 14/2017/TT-NHNN or selected contract convention.
 * Note: annualRatePercent is e.g. 8.5 for 8.5%/year.
 */
export function computePeriodInterest(
  balanceVnd: number,
  annualRatePercent: number,
  startIso: string,
  endIso: string,
  basis: DayCountBasis,
  frequency: PaymentFrequency = 'monthly'
): { interest: number; days: number; yearFraction: number } {
  if (balanceVnd <= 0 || annualRatePercent <= 0) {
    const { days, yearFraction } = computeYearFraction(startIso, endIso, basis, frequency);
    return { interest: 0, days, yearFraction };
  }
  const { days, yearFraction } = computeYearFraction(startIso, endIso, basis, frequency);
  const rateDecimal = annualRatePercent / 100;
  const interest = balanceVnd * rateDecimal * yearFraction;
  return { interest, days, yearFraction };
}
