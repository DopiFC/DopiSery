/**
 * High-precision currency & decimal helpers for Vietnamese Dong (VNĐ) and financial ratios.
 * Avoids premature rounding during intermediate steps and eliminates IEEE-754 drift
 * when reconciling amortization principal totals.
 */

export function isFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

export function sanitizeNonNegative(val: number, fallback = 0): number {
  if (!Number.isFinite(val) || val < 0) return fallback;
  return val;
}

/**
 * Rounds currency to integer VNĐ at settlement/schedule boundaries using half-away-from-zero
 * while avoiding float representation artifacts like 1000.4999999999999.
 */
export function roundVnd(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  const sign = amount < 0 ? -1 : 1;
  const abs = Math.abs(amount);
  return sign * Math.round(abs + 1e-9);
}

/**
 * Rounds a decimal value to a specified number of fractional digits cleanly.
 */
export function roundDecimal(value: number, decimals = 4): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * factor + 1e-9)) / factor;
}

export function safeDivide(numerator: number, denominator: number, fallback = 0): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || Math.abs(denominator) < 1e-12) {
    return fallback;
  }
  return numerator / denominator;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function formatVnd(amount: number, showUnit = true): string {
  if (!Number.isFinite(amount)) return showUnit ? '0 ₫' : '0';
  const rounded = roundVnd(amount);
  const formatted = new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 0,
  }).format(rounded);
  return showUnit ? `${formatted} ₫` : formatted;
}

export function formatCompactVnd(amount: number): string {
  if (!Number.isFinite(amount)) return '0 ₫';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(abs / 1_000_000_000)} tỷ ₫`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(abs / 1_000_000)} tr ₫`;
  }
  return formatVnd(amount);
}

export function formatPercent(ratePercent: number, fractionDigits = 2): string {
  if (!Number.isFinite(ratePercent)) return '0%';
  return `${new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(ratePercent)}%`;
}

export function parseVndInput(raw: string | number): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const cleaned = String(raw).replace(/[^\d-]/g, '');
  if (!cleaned || cleaned === '-') return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}
