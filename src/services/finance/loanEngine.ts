/**
 * DopiSery Banking & Credit Loan Calculation Engine.
 *
 * Legal & methodological foundation:
 * - Thông tư 39/2016/TT-NHNN & Thông tư 29/2026/TT-NHNN (hiệu lực 15/08/2026):
 *   Lãi suất, lịch trả nợ, ân hạn và phí phản ánh theo thỏa thuận khoản vay người dùng nhập.
 * - Thông tư 14/2017/TT-NHNN:
 *   Phương pháp tính lãi chuẩn Actual/365 (Số dư thực tế × Số ngày duy trì số dư × Lãi suất năm / 365)
 *   hoặc phương pháp định kỳ theo quy ước hợp đồng.
 */
import {
  DayCountBasis,
  PaymentFrequency,
  addMonthsAnchored,
  computePeriodInterest,
  daysBetweenActual,
  getMonthsPerPeriod,
  getPeriodsPerYear,
} from './actual365';
import { clampNumber, roundDecimal, roundVnd, safeDivide } from './decimal';
import { DatedCashFlow, calculateXIRR } from './financialMath';

export type LoanPurposeType =
  | 'home'
  | 'car'
  | 'consumer'
  | 'business'
  | 'investment'
  | 'other';

export type InterestStructureType =
  | 'fixed'
  | 'preferential_floating'
  | 'floating_formula'
  | 'multi_stage';

export type RepaymentMethodType =
  | 'declining_equal_principal' // Trả gốc đều, lãi theo dư nợ giảm dần
  | 'annuity'                   // Trả góp đều định kỳ (Niên kim PMT)
  | 'bullet_principal'          // Trả lãi định kỳ, gốc cuối kỳ
  | 'flat_rate';                // Lãi tính trên dư nợ gốc ban đầu (Flat Rate)

export type GraceInterestMode =
  | 'pay_interest'          // Ân hạn gốc, vẫn trả lãi định kỳ
  | 'defer_interest_no_cap' // Ân hạn cả gốc và lãi (không nhập gốc, thu lãi dồn khi hết ân hạn)
  | 'capitalize_interest';  // Ân hạn cả gốc và lãi, lãi cộng vào dư nợ gốc

export interface InterestRateStage {
  id: string;
  fromMonth: number; // 1-indexed inclusive
  toMonth: number | null; // inclusive; null = through maturity
  annualRatePercent: number;
}

export type FeeCategoryType =
  | 'origination'   // Phí hồ sơ
  | 'appraisal'     // Phí thẩm định
  | 'valuation'     // Phí định giá tài sản
  | 'disbursement'  // Phí giải ngân
  | 'management'    // Phí quản lý khoản vay
  | 'insurance'     // Phí bảo hiểm khoản vay / tài sản
  | 'other';        // Chi phí khác

export interface LoanFeeItem {
  id: string;
  category: FeeCategoryType;
  name: string;
  enabled: boolean;
  timing: 'upfront' | 'periodic';
  calcType: 'percent_principal' | 'percent_balance' | 'fixed_vnd';
  value: number; // % (if percent_*) or VNĐ (if fixed_vnd)
}

export interface LoanInput {
  // Group A: Loan Info
  principalVnd: number;
  loanType: LoanPurposeType;
  disbursementDate: string; // YYYY-MM-DD
  termUnit: 'months' | 'years';
  termMonths: number;
  collateralValueVnd?: number;

  // Group B: Interest Rate
  interestStructure: InterestStructureType;
  fixedRatePercent: number;

  // Preferential -> Floating
  preferentialRatePercent: number;
  preferentialMonths: number;
  postPreferentialStartDate?: string;
  postPreferentialRatePercent: number;

  // Floating by Formula
  referenceRatePercent: number;
  marginPercent: number;
  adjustmentCycleMonths: number;
  firstAdjustmentDate?: string;
  floorRatePercent?: number;
  capRatePercent?: number;

  // Multi-stage custom table
  rateStages: InterestRateStage[];

  // Group C & D: Repayment & Day-Count Basis
  repaymentMethod: RepaymentMethodType;
  paymentFrequency: PaymentFrequency;
  dayCountBasis: DayCountBasis;

  // Group E: Grace Period
  graceMonths: number;
  graceInterestMode: GraceInterestMode;

  // Group F: Fees
  fees: LoanFeeItem[];
  prepaymentFeePercent: number;
  prepaymentMinFeeVnd?: number;
}

export interface LoanScheduleRow {
  period: number;
  periodStartDate: string;
  paymentDate: string;
  year: number;
  daysInPeriod: number;
  annualRatePercent: number;
  isGracePeriod: boolean;
  openingBalanceVnd: number;
  principalPaidVnd: number;
  interestPaidVnd: number;
  capitalizedInterestVnd: number;
  feePaidVnd: number;
  totalPaymentVnd: number;
  endingBalanceVnd: number;
}

export interface LoanAnnualSummaryRow {
  year: number;
  periodsCount: number;
  openingBalanceVnd: number;
  principalPaidVnd: number;
  interestPaidVnd: number;
  feePaidVnd: number;
  totalPaymentVnd: number;
  endingBalanceVnd: number;
}

export interface LoanCalculationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];

  // Overview KPIs (10 mandatory metrics)
  principalVnd: number;
  ltvPercent: number | null;
  totalPeriods: number;
  firstPeriodPaymentVnd: number;
  averagePeriodPaymentVnd: number;
  maxPeriodPaymentVnd: number;
  maxPaymentPeriodNumber: number;
  totalPrincipalPaidVnd: number;
  totalCapitalizedInterestVnd: number;
  totalInterestPaidVnd: number;
  upfrontFeesVnd: number;
  periodicFeesVnd: number;
  totalFeesVnd: number;
  totalAmountPayableVnd: number;
  finalEndingBalanceVnd: number;
  finalPaymentDate: string;
  effectiveAprXirrPercent: number | null;
  flatToDecliningEquivalentRatePercent: number | null;

  schedule: LoanScheduleRow[];
  annualSummary: LoanAnnualSummaryRow[];
}

export interface AffordabilityInput {
  netMonthlyIncomeVnd: number;
  monthlyLivingExpensesVnd: number;
  otherMonthlyDebtPaymentsVnd: number;
  otherPeriodicObligationsVnd: number;
}

export interface AffordabilityResult {
  newLoanMonthlyEquivalentVnd: number;
  newLoanPeakMonthlyEquivalentVnd: number;
  totalMonthlyDebtServiceVnd: number;
  peakMonthlyDebtServiceVnd: number;
  dsrAveragePercent: number | null;
  dsrPeakPercent: number | null;
  remainingDisposableAverageVnd: number;
  remainingDisposablePeakVnd: number;
  riskBand: 'comfortable' | 'moderate' | 'stretched' | 'critical' | 'unknown';
  assessmentNote: string;
}

export interface StressTestScenarioRow {
  id: string;
  label: string;
  rateDeltaPercent: number;
  incomeDeltaPercent: number;
  firstPaymentVnd: number;
  maxPaymentVnd: number;
  averageMonthlyPaymentVnd: number;
  paymentDiffMonthlyVnd: number;
  totalInterestVnd: number;
  interestDiffVnd: number;
  dsrPeakPercent: number | null;
  remainingDisposablePeakVnd: number | null;
}

export interface PrepaymentSimulationInput {
  prepaymentType: 'partial' | 'full';
  atPeriod: number; // 1-indexed period at which extra principal is paid (after scheduled payment of that period)
  prepaymentAmountVnd: number; // ignored when prepaymentType === 'full'
  strategy: 'reduce_payment' | 'shorten_term'; // Option A vs Option B
  feeType: 'percent' | 'fixed_vnd';
  feeValue: number; // % of prepaid principal or fixed VNĐ
}

export interface PrepaymentSimulationResult {
  valid: boolean;
  error?: string;
  prepaymentDate: string;
  prepaidPrincipalVnd: number;
  prepaymentFeeVnd: number;
  scheduledPaymentAtDateVnd: number;
  totalPayableOnPrepaymentDateVnd: number;
  remainingBalanceAfterPrepayVnd: number;
  baselineTotalInterestVnd: number;
  newTotalInterestVnd: number;
  interestSavedVnd: number;
  netSavingsAfterFeeVnd: number;
  baselinePeriods: number;
  newTotalPeriods: number;
  periodsShortened: number;
  monthsShortened: number;
  newNextPeriodPaymentVnd: number;
  newSchedule: LoanScheduleRow[];
}

/**
 * Resolves the applicable annual interest rate (%) for a given period.
 */
export function resolveAnnualRateForPeriod(
  input: LoanInput,
  periodIndex1: number,
  periodStartMonth1: number, // 1-indexed month from disbursement
  periodStartDate: string,
  rateShiftPercent = 0
): number {
  let baseRate = input.fixedRatePercent;

  switch (input.interestStructure) {
    case 'fixed': {
      baseRate = input.fixedRatePercent;
      break;
    }
    case 'preferential_floating': {
      const prefMonths = Math.max(0, Math.floor(input.preferentialMonths));
      const switchedByDate =
        Boolean(input.postPreferentialStartDate) &&
        daysBetweenActual(input.postPreferentialStartDate!, periodStartDate) >= 0;
      const switchedByMonth = periodStartMonth1 > prefMonths;
      if (prefMonths === 0 || switchedByDate || switchedByMonth) {
        baseRate = input.postPreferentialRatePercent;
      } else {
        baseRate = input.preferentialRatePercent;
      }
      break;
    }
    case 'floating_formula': {
      const beforeFirstAdjustment =
        Boolean(input.firstAdjustmentDate) &&
        daysBetweenActual(input.firstAdjustmentDate!, periodStartDate) < 0;

      if (beforeFirstAdjustment && input.preferentialRatePercent > 0) {
        baseRate = input.preferentialRatePercent;
      } else {
        let formulaRate = Math.max(0, input.referenceRatePercent + input.marginPercent);
        if (
          typeof input.floorRatePercent === 'number' &&
          input.floorRatePercent > 0 &&
          formulaRate < input.floorRatePercent
        ) {
          formulaRate = input.floorRatePercent;
        }
        if (
          typeof input.capRatePercent === 'number' &&
          input.capRatePercent > 0 &&
          formulaRate > input.capRatePercent
        ) {
          formulaRate = input.capRatePercent;
        }
        baseRate = formulaRate;
      }
      break;
    }
    case 'multi_stage': {
      if (input.rateStages && input.rateStages.length > 0) {
        const matched = input.rateStages.find(
          (st) =>
            periodStartMonth1 >= st.fromMonth &&
            (st.toMonth === null || st.toMonth <= 0 || periodStartMonth1 <= st.toMonth)
        );
        if (matched) {
          baseRate = matched.annualRatePercent;
        } else {
          baseRate = input.rateStages[input.rateStages.length - 1].annualRatePercent;
        }
      }
      break;
    }
  }

  return Math.max(0, baseRate + rateShiftPercent);
}

function computeUpfrontFees(principalVnd: number, fees: LoanFeeItem[]): number {
  let sum = 0;
  for (const f of fees) {
    if (!f.enabled || f.timing !== 'upfront' || f.value <= 0) continue;
    if (f.calcType === 'fixed_vnd') {
      sum += f.value;
    } else {
      sum += (principalVnd * f.value) / 100;
    }
  }
  return roundVnd(sum);
}

function computePeriodicFeesForPeriod(
  principalVnd: number,
  openingBalanceVnd: number,
  fees: LoanFeeItem[]
): number {
  let sum = 0;
  for (const f of fees) {
    if (!f.enabled || f.timing !== 'periodic' || f.value <= 0) continue;
    if (f.calcType === 'fixed_vnd') {
      sum += f.value;
    } else if (f.calcType === 'percent_principal') {
      sum += (principalVnd * f.value) / 100;
    } else if (f.calcType === 'percent_balance') {
      sum += (openingBalanceVnd * f.value) / 100;
    }
  }
  return roundVnd(sum);
}

function computeStandardAnnuityPmt(
  balance: number,
  periodicRateDecimal: number,
  remainingPeriods: number
): number {
  if (remainingPeriods <= 0 || balance <= 0) return 0;
  if (periodicRateDecimal <= 1e-10) {
    return balance / remainingPeriods;
  }
  const factor = Math.pow(1 + periodicRateDecimal, remainingPeriods);
  return (balance * periodicRateDecimal * factor) / (factor - 1);
}

/**
 * Core Loan Schedule & Summary Calculator.
 */
export function calculateLoanSchedule(
  input: LoanInput,
  rateShiftPercent = 0
): LoanCalculationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const principalVnd = roundVnd(input.principalVnd);
  if (principalVnd <= 0) {
    errors.push('Số tiền vay phải lớn hơn 0 VNĐ.');
  }

  const totalMonths =
    input.termUnit === 'years'
      ? Math.round(input.termMonths)
      : Math.round(input.termMonths);

  if (!Number.isFinite(totalMonths) || totalMonths <= 0) {
    errors.push('Thời hạn vay phải lớn hơn 0 tháng.');
  }
  if (totalMonths > 600) {
    errors.push('Thời hạn vay tối đa hỗ trợ là 600 tháng (50 năm).');
  }

  const monthsPerPeriod = getMonthsPerPeriod(input.paymentFrequency);
  const periodsPerYear = getPeriodsPerYear(input.paymentFrequency);

  if (totalMonths % monthsPerPeriod !== 0) {
    warnings.push(
      `Thời hạn ${totalMonths} tháng không chia hết cho chu kỳ ${monthsPerPeriod} tháng/kỳ; kỳ cuối sẽ được tất toán gọn vào ngày đáo hạn.`
    );
  }

  const totalPeriods = Math.max(1, Math.ceil(totalMonths / monthsPerPeriod));
  const graceMonths = clampNumber(Math.floor(input.graceMonths || 0), 0, Math.max(0, totalMonths - monthsPerPeriod));
  const gracePeriods = Math.min(totalPeriods - 1, Math.floor(graceMonths / monthsPerPeriod));

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      principalVnd: Math.max(0, principalVnd),
      ltvPercent: null,
      totalPeriods: 0,
      firstPeriodPaymentVnd: 0,
      averagePeriodPaymentVnd: 0,
      maxPeriodPaymentVnd: 0,
      maxPaymentPeriodNumber: 1,
      totalPrincipalPaidVnd: 0,
      totalCapitalizedInterestVnd: 0,
      totalInterestPaidVnd: 0,
      upfrontFeesVnd: 0,
      periodicFeesVnd: 0,
      totalFeesVnd: 0,
      totalAmountPayableVnd: 0,
      finalEndingBalanceVnd: 0,
      finalPaymentDate: input.disbursementDate,
      effectiveAprXirrPercent: null,
      flatToDecliningEquivalentRatePercent: null,
      schedule: [],
      annualSummary: [],
    };
  }

  if (input.repaymentMethod === 'flat_rate') {
    warnings.push(
      'Phương thức Flat Rate tính lãi trên dư nợ gốc ban đầu suốt thời gian vay nên chi phí lãi thực tế cao hơn nhiều so với lãi suất dư nợ giảm dần cùng con số danh nghĩa.'
    );
  }

  const upfrontFeesVnd = computeUpfrontFees(principalVnd, input.fees || []);
  const schedule: LoanScheduleRow[] = [];

  let currentBalance = principalVnd;
  let deferredUnpaidInterest = 0;
  let totalCapitalizedInterestVnd = 0;

  let cachedAnnuityPmt = 0;
  let lastAnnuityRate = -1;

  const activePrincipalPeriods = Math.max(1, totalPeriods - gracePeriods);

  for (let p = 1; p <= totalPeriods; p++) {
    const startMonthOffset = (p - 1) * monthsPerPeriod;
    const endMonthOffset = Math.min(totalMonths, p * monthsPerPeriod);
    const periodStartMonth1 = startMonthOffset + 1;

    const periodStartDate = addMonthsAnchored(input.disbursementDate, startMonthOffset);
    const paymentDate = addMonthsAnchored(input.disbursementDate, endMonthOffset);

    const annualRatePercent = resolveAnnualRateForPeriod(
      input,
      p,
      periodStartMonth1,
      periodStartDate,
      rateShiftPercent
    );

    const isGrace = p <= gracePeriods;
    const openingBalance = roundVnd(currentBalance);

    // Compute raw interest for this period according to repayment method & day-count basis
    const interestBaseBalance =
      input.repaymentMethod === 'flat_rate' ? principalVnd : openingBalance;

    const { interest: rawInterest, days } = computePeriodInterest(
      interestBaseBalance,
      annualRatePercent,
      periodStartDate,
      paymentDate,
      input.dayCountBasis,
      input.paymentFrequency
    );

    const periodInterestVnd = roundVnd(rawInterest);
    const periodicFeeVnd = computePeriodicFeesForPeriod(
      principalVnd,
      openingBalance,
      input.fees || []
    );

    let principalPaidVnd = 0;
    let interestPaidVnd = 0;
    let capitalizedInterestVnd = 0;

    if (isGrace) {
      principalPaidVnd = 0;
      if (input.graceInterestMode === 'pay_interest') {
        interestPaidVnd = periodInterestVnd;
      } else if (input.graceInterestMode === 'defer_interest_no_cap') {
        interestPaidVnd = 0;
        deferredUnpaidInterest += periodInterestVnd;
      } else if (input.graceInterestMode === 'capitalize_interest') {
        interestPaidVnd = 0;
        capitalizedInterestVnd = periodInterestVnd;
        currentBalance = roundVnd(openingBalance + capitalizedInterestVnd);
        totalCapitalizedInterestVnd += capitalizedInterestVnd;
      }
    } else {
      const remainingPeriods = totalPeriods - p + 1;
      const isFinalPeriod = p === totalPeriods;

      // Settle any deferred non-capitalized grace interest on the first active repayment period
      const settledDeferredInterest = deferredUnpaidInterest;
      deferredUnpaidInterest = 0;
      interestPaidVnd = periodInterestVnd + settledDeferredInterest;

      if (input.repaymentMethod === 'declining_equal_principal' || input.repaymentMethod === 'flat_rate') {
        if (isFinalPeriod) {
          principalPaidVnd = openingBalance;
        } else {
          // Divide remaining balance evenly across remaining periods so capitalized grace balance also amortizes cleanly
          const postGraceBase =
            p === gracePeriods + 1
              ? roundVnd(openingBalance / activePrincipalPeriods)
              : roundVnd(openingBalance / remainingPeriods);
          principalPaidVnd = Math.min(openingBalance, postGraceBase);
        }
      } else if (input.repaymentMethod === 'bullet_principal') {
        principalPaidVnd = isFinalPeriod ? openingBalance : 0;
      } else if (input.repaymentMethod === 'annuity') {
        if (isFinalPeriod) {
          principalPaidVnd = openingBalance;
        } else {
          // Recompute annuity target payment whenever interest rate changes or on first post-grace period
          const nominalPeriodicRate = annualRatePercent / 100 / periodsPerYear;
          if (Math.abs(annualRatePercent - lastAnnuityRate) > 1e-8 || p === gracePeriods + 1) {
            cachedAnnuityPmt = computeStandardAnnuityPmt(
              openingBalance,
              nominalPeriodicRate,
              remainingPeriods
            );
            lastAnnuityRate = annualRatePercent;
          }

          // Under periodic_equal basis, PMT is exact; under Actual/365, actual day-count interest varies slightly (28-31 days)
          const targetPmtVnd = roundVnd(cachedAnnuityPmt);
          const rawPrincipal = targetPmtVnd - periodInterestVnd;
          principalPaidVnd = clampNumber(rawPrincipal, 0, openingBalance);
        }
      }

      currentBalance = Math.max(0, roundVnd(openingBalance - principalPaidVnd));
    }

    const endingBalanceVnd = isGrace && input.graceInterestMode === 'capitalize_interest'
      ? currentBalance
      : Math.max(0, roundVnd(openingBalance - principalPaidVnd));

    const totalPaymentVnd = principalPaidVnd + interestPaidVnd + periodicFeeVnd;
    const payYear = Number(paymentDate.slice(0, 4)) || new Date().getFullYear();

    schedule.push({
      period: p,
      periodStartDate,
      paymentDate,
      year: payYear,
      daysInPeriod: days,
      annualRatePercent: roundDecimal(annualRatePercent, 4),
      isGracePeriod: isGrace,
      openingBalanceVnd: openingBalance,
      principalPaidVnd,
      interestPaidVnd,
      capitalizedInterestVnd,
      feePaidVnd: periodicFeeVnd,
      totalPaymentVnd,
      endingBalanceVnd,
    });
  }

  // Aggregate summary metrics
  let totalPrincipalPaidVnd = 0;
  let totalInterestPaidVnd = 0;
  let periodicFeesVnd = 0;
  let maxPeriodPaymentVnd = 0;
  let maxPaymentPeriodNumber = 1;

  for (const row of schedule) {
    totalPrincipalPaidVnd += row.principalPaidVnd;
    totalInterestPaidVnd += row.interestPaidVnd;
    periodicFeesVnd += row.feePaidVnd;
    if (row.totalPaymentVnd > maxPeriodPaymentVnd) {
      maxPeriodPaymentVnd = row.totalPaymentVnd;
      maxPaymentPeriodNumber = row.period;
    }
  }

  const totalFeesVnd = upfrontFeesVnd + periodicFeesVnd;
  const totalAmountPayableVnd = totalPrincipalPaidVnd + totalInterestPaidVnd + totalFeesVnd;
  const firstPeriodPaymentVnd = schedule.length > 0 ? schedule[0].totalPaymentVnd : 0;
  const sumPeriodicPayments = schedule.reduce((acc, r) => acc + r.totalPaymentVnd, 0);
  const averagePeriodPaymentVnd =
    schedule.length > 0 ? roundVnd(sumPeriodicPayments / schedule.length) : 0;
  const finalRow = schedule[schedule.length - 1];
  const finalEndingBalanceVnd = finalRow ? finalRow.endingBalanceVnd : 0;
  const finalPaymentDate = finalRow ? finalRow.paymentDate : input.disbursementDate;

  // Annual aggregation
  const byYear = new Map<number, LoanAnnualSummaryRow>();
  for (const row of schedule) {
    const existing = byYear.get(row.year);
    if (!existing) {
      byYear.set(row.year, {
        year: row.year,
        periodsCount: 1,
        openingBalanceVnd: row.openingBalanceVnd,
        principalPaidVnd: row.principalPaidVnd,
        interestPaidVnd: row.interestPaidVnd,
        feePaidVnd: row.feePaidVnd,
        totalPaymentVnd: row.totalPaymentVnd,
        endingBalanceVnd: row.endingBalanceVnd,
      });
    } else {
      existing.periodsCount += 1;
      existing.principalPaidVnd += row.principalPaidVnd;
      existing.interestPaidVnd += row.interestPaidVnd;
      existing.feePaidVnd += row.feePaidVnd;
      existing.totalPaymentVnd += row.totalPaymentVnd;
      existing.endingBalanceVnd = row.endingBalanceVnd;
    }
  }
  const annualSummary = Array.from(byYear.values()).sort((a, b) => a.year - b.year);

  // Effective APR / Cost of borrowing via dated XIRR (Borrower receives principal - upfrontFees at t0, pays totalPaymentVnd each period)
  const borrowerFlows: DatedCashFlow[] = [
    { date: input.disbursementDate, amount: Math.max(1, principalVnd - upfrontFeesVnd) },
    ...schedule.map((r) => ({ date: r.paymentDate, amount: -r.totalPaymentVnd })),
  ];
  const aprRes = calculateXIRR(borrowerFlows);
  const effectiveAprXirrPercent = aprRes.valid && aprRes.valuePercent !== null
    ? roundDecimal(aprRes.valuePercent, 2)
    : null;

  // Flat-rate to declining-balance equivalent nominal rate (excluding fees)
  let flatToDecliningEquivalentRatePercent: number | null = null;
  if (input.repaymentMethod === 'flat_rate') {
    const pureLoanFlows: DatedCashFlow[] = [
      { date: input.disbursementDate, amount: principalVnd },
      ...schedule.map((r) => ({
        date: r.paymentDate,
        amount: -(r.principalPaidVnd + r.interestPaidVnd),
      })),
    ];
    const eqXirr = calculateXIRR(pureLoanFlows);
    if (eqXirr.valid && eqXirr.valuePercent !== null) {
      // Nominal annual rate compounded `periodsPerYear`
      const eff = eqXirr.valuePercent / 100;
      const nom = periodsPerYear * (Math.pow(1 + eff, 1 / periodsPerYear) - 1) * 100;
      flatToDecliningEquivalentRatePercent = roundDecimal(nom, 2);
    }
  }

  const ltvPercent =
    input.collateralValueVnd && input.collateralValueVnd > 0
      ? roundDecimal((principalVnd / input.collateralValueVnd) * 100, 2)
      : null;

  return {
    valid: true,
    errors,
    warnings,
    principalVnd,
    ltvPercent,
    totalPeriods,
    firstPeriodPaymentVnd,
    averagePeriodPaymentVnd,
    maxPeriodPaymentVnd,
    maxPaymentPeriodNumber,
    totalPrincipalPaidVnd,
    totalCapitalizedInterestVnd,
    totalInterestPaidVnd,
    upfrontFeesVnd,
    periodicFeesVnd,
    totalFeesVnd,
    totalAmountPayableVnd,
    finalEndingBalanceVnd,
    finalPaymentDate,
    effectiveAprXirrPercent,
    flatToDecliningEquivalentRatePercent,
    schedule,
    annualSummary,
  };
}

/**
 * Affordability & Debt Service Ratio (DSR) evaluation.
 * DSR = Total Monthly Debt Service / Net Monthly Income * 100%
 */
export function calculateLoanAffordability(
  loanResult: LoanCalculationResult,
  paymentFrequency: PaymentFrequency,
  affordability: AffordabilityInput
): AffordabilityResult {
  const monthsPerPeriod = getMonthsPerPeriod(paymentFrequency);
  const newLoanMonthlyEquivalentVnd = roundVnd(
    loanResult.averagePeriodPaymentVnd / monthsPerPeriod
  );
  const newLoanPeakMonthlyEquivalentVnd = roundVnd(
    loanResult.maxPeriodPaymentVnd / monthsPerPeriod
  );

  const existingMonthlyObligations = roundVnd(
    Math.max(0, affordability.otherMonthlyDebtPaymentsVnd || 0) +
      Math.max(0, affordability.otherPeriodicObligationsVnd || 0)
  );
  const livingExpenses = roundVnd(Math.max(0, affordability.monthlyLivingExpensesVnd || 0));
  const netIncome = roundVnd(Math.max(0, affordability.netMonthlyIncomeVnd || 0));

  const totalMonthlyDebtServiceVnd = newLoanMonthlyEquivalentVnd + existingMonthlyObligations;
  const peakMonthlyDebtServiceVnd = newLoanPeakMonthlyEquivalentVnd + existingMonthlyObligations;

  const remainingDisposableAverageVnd =
    netIncome - totalMonthlyDebtServiceVnd - livingExpenses;
  const remainingDisposablePeakVnd =
    netIncome - peakMonthlyDebtServiceVnd - livingExpenses;

  if (netIncome <= 0) {
    return {
      newLoanMonthlyEquivalentVnd,
      newLoanPeakMonthlyEquivalentVnd,
      totalMonthlyDebtServiceVnd,
      peakMonthlyDebtServiceVnd,
      dsrAveragePercent: null,
      dsrPeakPercent: null,
      remainingDisposableAverageVnd,
      remainingDisposablePeakVnd,
      riskBand: 'unknown',
      assessmentNote: 'Nhập thu nhập ròng hằng tháng để đánh giá tỷ lệ nghĩa vụ trả nợ (DSR).',
    };
  }

  const dsrAveragePercent = roundDecimal((totalMonthlyDebtServiceVnd / netIncome) * 100, 2);
  const dsrPeakPercent = roundDecimal((peakMonthlyDebtServiceVnd / netIncome) * 100, 2);

  let riskBand: AffordabilityResult['riskBand'] = 'comfortable';
  let assessmentNote =
    'Tỷ lệ nghĩa vụ nợ ở vùng an toàn (< 35% thu nhập ròng), dòng tiền dự phòng tốt.';

  if (dsrPeakPercent > 65 || remainingDisposablePeakVnd < 0) {
    riskBand = 'critical';
    assessmentNote =
      'Cảnh báo áp lực trả nợ rất cao (DSR đỉnh > 65% hoặc thu nhập còn lại sau chi tiêu bị âm). Cân nhắc kéo dài kỳ hạn hoặc giảm số tiền vay.';
  } else if (dsrPeakPercent > 50) {
    riskBand = 'stretched';
    assessmentNote =
      'Áp lực trả nợ khá căng (DSR đỉnh 50% – 65%). Nên dự phòng quỹ thanh khoản tối thiểu 6 tháng chi phí.';
  } else if (dsrPeakPercent >= 35) {
    riskBand = 'moderate';
    assessmentNote =
      'Tỷ lệ trả nợ ở mức trung bình (35% – 50% thu nhập ròng), cần kiểm soát biến động lãi suất sau thời gian ưu đãi.';
  }

  return {
    newLoanMonthlyEquivalentVnd,
    newLoanPeakMonthlyEquivalentVnd,
    totalMonthlyDebtServiceVnd,
    peakMonthlyDebtServiceVnd,
    dsrAveragePercent,
    dsrPeakPercent,
    remainingDisposableAverageVnd,
    remainingDisposablePeakVnd,
    riskBand,
    assessmentNote,
  };
}

/**
 * Runs 5 standard banking stress-test scenarios (+1%, +2%, +3% interest rate; -10%, -20% net income).
 */
export function runLoanStressTests(
  input: LoanInput,
  baseline: LoanCalculationResult,
  affordability?: AffordabilityInput
): StressTestScenarioRow[] {
  if (!baseline.valid) return [];

  const monthsPerPeriod = getMonthsPerPeriod(input.paymentFrequency);
  const baseMonthlyAvg = roundVnd(baseline.averagePeriodPaymentVnd / monthsPerPeriod);

  const scenarios: Array<{
    id: string;
    label: string;
    rateDeltaPercent: number;
    incomeDeltaPercent: number;
  }> = [
    { id: 'rate_plus_1', label: 'Lãi suất tăng +1,0%/năm', rateDeltaPercent: 1, incomeDeltaPercent: 0 },
    { id: 'rate_plus_2', label: 'Lãi suất tăng +2,0%/năm', rateDeltaPercent: 2, incomeDeltaPercent: 0 },
    { id: 'rate_plus_3', label: 'Lãi suất tăng +3,0%/năm', rateDeltaPercent: 3, incomeDeltaPercent: 0 },
    { id: 'inc_minus_10', label: 'Thu nhập ròng giảm -10%', rateDeltaPercent: 0, incomeDeltaPercent: -10 },
    { id: 'inc_minus_20', label: 'Thu nhập ròng giảm -20%', rateDeltaPercent: 0, incomeDeltaPercent: -20 },
    { id: 'combined_shock', label: 'Kết hợp: Lãi +2%/năm & Thu nhập -15%', rateDeltaPercent: 2, incomeDeltaPercent: -15 },
  ];

  return scenarios.map((sc) => {
    const simLoan =
      sc.rateDeltaPercent === 0
        ? baseline
        : calculateLoanSchedule(input, sc.rateDeltaPercent);

    const simMonthlyAvg = roundVnd(simLoan.averagePeriodPaymentVnd / monthsPerPeriod);
    let dsrPeakPercent: number | null = null;
    let remainingDisposablePeakVnd: number | null = null;

    if (affordability && affordability.netMonthlyIncomeVnd > 0) {
      const shockedIncome = roundVnd(
        affordability.netMonthlyIncomeVnd * (1 + sc.incomeDeltaPercent / 100)
      );
      const aff = calculateLoanAffordability(simLoan, input.paymentFrequency, {
        ...affordability,
        netMonthlyIncomeVnd: shockedIncome,
      });
      dsrPeakPercent = aff.dsrPeakPercent;
      remainingDisposablePeakVnd = aff.remainingDisposablePeakVnd;
    }

    return {
      id: sc.id,
      label: sc.label,
      rateDeltaPercent: sc.rateDeltaPercent,
      incomeDeltaPercent: sc.incomeDeltaPercent,
      firstPaymentVnd: simLoan.firstPeriodPaymentVnd,
      maxPaymentVnd: simLoan.maxPeriodPaymentVnd,
      averageMonthlyPaymentVnd: simMonthlyAvg,
      paymentDiffMonthlyVnd: simMonthlyAvg - baseMonthlyAvg,
      totalInterestVnd: simLoan.totalInterestPaidVnd,
      interestDiffVnd: simLoan.totalInterestPaidVnd - baseline.totalInterestPaidVnd,
      dsrPeakPercent,
      remainingDisposablePeakVnd,
    };
  });
}

/**
 * Early Prepayment Simulator (Partial or Full at period `atPeriod`, Option A reduce payment vs Option B shorten term).
 */
export function simulateLoanPrepayment(
  input: LoanInput,
  baseline: LoanCalculationResult,
  prepay: PrepaymentSimulationInput
): PrepaymentSimulationResult {
  if (!baseline.valid || baseline.schedule.length === 0) {
    return {
      valid: false,
      error: 'Cần có lịch trả nợ gốc hợp lệ trước khi mô phỏng trả nợ trước hạn.',
      prepaymentDate: input.disbursementDate,
      prepaidPrincipalVnd: 0,
      prepaymentFeeVnd: 0,
      scheduledPaymentAtDateVnd: 0,
      totalPayableOnPrepaymentDateVnd: 0,
      remainingBalanceAfterPrepayVnd: 0,
      baselineTotalInterestVnd: 0,
      newTotalInterestVnd: 0,
      interestSavedVnd: 0,
      netSavingsAfterFeeVnd: 0,
      baselinePeriods: 0,
      newTotalPeriods: 0,
      periodsShortened: 0,
      monthsShortened: 0,
      newNextPeriodPaymentVnd: 0,
      newSchedule: [],
    };
  }

  const totalPeriods = baseline.schedule.length;
  const k = clampNumber(Math.floor(prepay.atPeriod), 1, totalPeriods);
  const pivotRow = baseline.schedule[k - 1];

  if (pivotRow.endingBalanceVnd <= 0) {
    return {
      valid: false,
      error: `Tại cuối kỳ ${k}, dư nợ gốc đã bằng 0 VNĐ (khoản vay đã tất toán). Hãy chọn kỳ sớm hơn.`,
      prepaymentDate: pivotRow.paymentDate,
      prepaidPrincipalVnd: 0,
      prepaymentFeeVnd: 0,
      scheduledPaymentAtDateVnd: pivotRow.totalPaymentVnd,
      totalPayableOnPrepaymentDateVnd: pivotRow.totalPaymentVnd,
      remainingBalanceAfterPrepayVnd: 0,
      baselineTotalInterestVnd: baseline.totalInterestPaidVnd,
      newTotalInterestVnd: baseline.totalInterestPaidVnd,
      interestSavedVnd: 0,
      netSavingsAfterFeeVnd: 0,
      baselinePeriods: totalPeriods,
      newTotalPeriods: totalPeriods,
      periodsShortened: 0,
      monthsShortened: 0,
      newNextPeriodPaymentVnd: 0,
      newSchedule: baseline.schedule,
    };
  }

  const availableBalance = pivotRow.endingBalanceVnd;
  const prepaidPrincipalVnd =
    prepay.prepaymentType === 'full'
      ? availableBalance
      : clampNumber(roundVnd(prepay.prepaymentAmountVnd), 1, availableBalance);

  const prepaymentFeeVnd =
    prepay.feeType === 'fixed_vnd'
      ? roundVnd(Math.max(0, prepay.feeValue))
      : roundVnd(
          Math.max(
            input.prepaymentMinFeeVnd || 0,
            (prepaidPrincipalVnd * Math.max(0, prepay.feeValue)) / 100
          )
        );

  const remainingBalanceAfterPrepayVnd = Math.max(0, availableBalance - prepaidPrincipalVnd);
  const totalPayableOnPrepaymentDateVnd =
    pivotRow.totalPaymentVnd + prepaidPrincipalVnd + prepaymentFeeVnd;

  // Prefix rows up to period k (updating period k with the prepayment settlement)
  const prefixRows: LoanScheduleRow[] = baseline.schedule.slice(0, k - 1).map((r) => ({ ...r }));
  const updatedPivot: LoanScheduleRow = {
    ...pivotRow,
    principalPaidVnd: pivotRow.principalPaidVnd + prepaidPrincipalVnd,
    feePaidVnd: pivotRow.feePaidVnd + prepaymentFeeVnd,
    totalPaymentVnd: totalPayableOnPrepaymentDateVnd,
    endingBalanceVnd: remainingBalanceAfterPrepayVnd,
  };
  prefixRows.push(updatedPivot);

  const monthsPerPeriod = getMonthsPerPeriod(input.paymentFrequency);
  const periodsPerYear = getPeriodsPerYear(input.paymentFrequency);

  // If paid off 100%
  if (remainingBalanceAfterPrepayVnd === 0) {
    const newTotalInterestVnd = prefixRows.reduce((acc, r) => acc + r.interestPaidVnd, 0);
    const interestSavedVnd = Math.max(0, baseline.totalInterestPaidVnd - newTotalInterestVnd);
    const periodsShortened = totalPeriods - k;
    return {
      valid: true,
      prepaymentDate: pivotRow.paymentDate,
      prepaidPrincipalVnd,
      prepaymentFeeVnd,
      scheduledPaymentAtDateVnd: pivotRow.totalPaymentVnd,
      totalPayableOnPrepaymentDateVnd,
      remainingBalanceAfterPrepayVnd: 0,
      baselineTotalInterestVnd: baseline.totalInterestPaidVnd,
      newTotalInterestVnd,
      interestSavedVnd,
      netSavingsAfterFeeVnd: interestSavedVnd - prepaymentFeeVnd,
      baselinePeriods: totalPeriods,
      newTotalPeriods: k,
      periodsShortened,
      monthsShortened: periodsShortened * monthsPerPeriod,
      newNextPeriodPaymentVnd: 0,
      newSchedule: prefixRows,
    };
  }

  // Partial prepayment: rebuild remaining schedule from period k+1 onward
  const remainingOriginalPeriods = totalPeriods - k;
  const baselineNextRow = baseline.schedule[k];
  const targetKeepPayment = baselineNextRow
    ? baselineNextRow.principalPaidVnd + baselineNextRow.interestPaidVnd
    : roundVnd(remainingBalanceAfterPrepayVnd / Math.max(1, remainingOriginalPeriods));

  const tailRows: LoanScheduleRow[] = [];
  let bal = remainingBalanceAfterPrepayVnd;
  let lastAnnuityRate = -1;
  let cachedAnnuityPmt = 0;

  for (let p = k + 1; p <= totalPeriods && bal > 0; p++) {
    const origRow = baseline.schedule[p - 1];
    const openingBalance = bal;
    const annualRatePercent = origRow.annualRatePercent;

    const interestBase =
      input.repaymentMethod === 'flat_rate' ? remainingBalanceAfterPrepayVnd : openingBalance;

    const { interest: rawInterest, days } = computePeriodInterest(
      interestBase,
      annualRatePercent,
      origRow.periodStartDate,
      origRow.paymentDate,
      input.dayCountBasis,
      input.paymentFrequency
    );
    const interestPaidVnd = roundVnd(rawInterest);
    const periodicFeeVnd = computePeriodicFeesForPeriod(
      baseline.principalVnd,
      openingBalance,
      input.fees || []
    );

    const remLeft = totalPeriods - p + 1;
    let principalPaidVnd = 0;

    if (prepay.strategy === 'reduce_payment') {
      // Option A: Keep original maturity period count, lower periodic payment
      if (p === totalPeriods) {
        principalPaidVnd = openingBalance;
      } else if (input.repaymentMethod === 'bullet_principal') {
        principalPaidVnd = 0;
      } else if (input.repaymentMethod === 'annuity') {
        const nominalPeriodicRate = annualRatePercent / 100 / periodsPerYear;
        if (Math.abs(annualRatePercent - lastAnnuityRate) > 1e-8 || p === k + 1) {
          cachedAnnuityPmt = computeStandardAnnuityPmt(openingBalance, nominalPeriodicRate, remLeft);
          lastAnnuityRate = annualRatePercent;
        }
        principalPaidVnd = clampNumber(
          roundVnd(cachedAnnuityPmt) - interestPaidVnd,
          0,
          openingBalance
        );
      } else {
        principalPaidVnd = Math.min(openingBalance, roundVnd(openingBalance / remLeft));
      }
    } else {
      // Option B: Keep periodic payment level as before prepayment, shorten loan term
      if (p === totalPeriods) {
        principalPaidVnd = openingBalance;
      } else {
        const desiredPrincipal = Math.max(
          origRow.principalPaidVnd,
          targetKeepPayment - interestPaidVnd
        );
        principalPaidVnd = clampNumber(roundVnd(desiredPrincipal), 1, openingBalance);
      }
    }

    bal = Math.max(0, openingBalance - principalPaidVnd);
    tailRows.push({
      period: p,
      periodStartDate: origRow.periodStartDate,
      paymentDate: origRow.paymentDate,
      year: origRow.year,
      daysInPeriod: days,
      annualRatePercent,
      isGracePeriod: false,
      openingBalanceVnd: openingBalance,
      principalPaidVnd,
      interestPaidVnd,
      capitalizedInterestVnd: 0,
      feePaidVnd: periodicFeeVnd,
      totalPaymentVnd: principalPaidVnd + interestPaidVnd + periodicFeeVnd,
      endingBalanceVnd: bal,
    });
  }

  const newSchedule = [...prefixRows, ...tailRows];
  const newTotalInterestVnd = newSchedule.reduce((acc, r) => acc + r.interestPaidVnd, 0);
  const interestSavedVnd = Math.max(0, baseline.totalInterestPaidVnd - newTotalInterestVnd);
  const newTotalPeriods = newSchedule.length;
  const periodsShortened = Math.max(0, totalPeriods - newTotalPeriods);

  return {
    valid: true,
    prepaymentDate: pivotRow.paymentDate,
    prepaidPrincipalVnd,
    prepaymentFeeVnd,
    scheduledPaymentAtDateVnd: pivotRow.totalPaymentVnd,
    totalPayableOnPrepaymentDateVnd,
    remainingBalanceAfterPrepayVnd,
    baselineTotalInterestVnd: baseline.totalInterestPaidVnd,
    newTotalInterestVnd,
    interestSavedVnd,
    netSavingsAfterFeeVnd: interestSavedVnd - prepaymentFeeVnd,
    baselinePeriods: totalPeriods,
    newTotalPeriods,
    periodsShortened,
    monthsShortened: periodsShortened * monthsPerPeriod,
    newNextPeriodPaymentVnd: tailRows.length > 0 ? tailRows[0].totalPaymentVnd : 0,
    newSchedule,
  };
}

export function createDefaultLoanFees(): LoanFeeItem[] {
  return [
    {
      id: 'fee_origination',
      category: 'origination',
      name: 'Phí hồ sơ',
      enabled: false,
      timing: 'upfront',
      calcType: 'fixed_vnd',
      value: 0,
    },
    {
      id: 'fee_appraisal',
      category: 'appraisal',
      name: 'Phí thẩm định tín dụng',
      enabled: false,
      timing: 'upfront',
      calcType: 'percent_principal',
      value: 0,
    },
    {
      id: 'fee_valuation',
      category: 'valuation',
      name: 'Phí định giá tài sản bảo đảm',
      enabled: false,
      timing: 'upfront',
      calcType: 'fixed_vnd',
      value: 0,
    },
    {
      id: 'fee_disbursement',
      category: 'disbursement',
      name: 'Phí giải ngân',
      enabled: false,
      timing: 'upfront',
      calcType: 'fixed_vnd',
      value: 0,
    },
    {
      id: 'fee_management',
      category: 'management',
      name: 'Phí quản lý khoản vay',
      enabled: false,
      timing: 'periodic',
      calcType: 'fixed_vnd',
      value: 0,
    },
    {
      id: 'fee_insurance',
      category: 'insurance',
      name: 'Phí bảo hiểm (theo thỏa thuận)',
      enabled: false,
      timing: 'upfront',
      calcType: 'percent_principal',
      value: 0,
    },
  ];
}
