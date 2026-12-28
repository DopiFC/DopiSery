/**
 * Comprehensive unit test suite for DopiSery Banking & Credit Loan Engine.
 * Covers 11+ banking scenarios plus strict accounting invariants across every schedule.
 */
import assert from 'node:assert/strict';
import {
  LoanInput,
  LoanCalculationResult,
  calculateLoanSchedule,
  calculateLoanAffordability,
  runLoanStressTests,
  simulateLoanPrepayment,
  createDefaultLoanFees,
} from '../../../../services/finance/loanEngine';
import { daysBetweenActual } from '../../../../services/finance/actual365';

function makeBaseInput(overrides: Partial<LoanInput> = {}): LoanInput {
  return {
    principalVnd: 1_000_000_000, // 1 tỷ VNĐ
    loanType: 'home',
    disbursementDate: '2026-09-01',
    termUnit: 'years',
    termMonths: 120, // 10 năm
    collateralValueVnd: 1_500_000_000,
    interestStructure: 'fixed',
    fixedRatePercent: 9,
    preferentialRatePercent: 6.5,
    preferentialMonths: 12,
    postPreferentialRatePercent: 10.5,
    referenceRatePercent: 7.0,
    marginPercent: 3.5,
    adjustmentCycleMonths: 3,
    floorRatePercent: 6.0,
    capRatePercent: 13.0,
    rateStages: [
      { id: 's1', fromMonth: 1, toMonth: 12, annualRatePercent: 6.5 },
      { id: 's2', fromMonth: 13, toMonth: 24, annualRatePercent: 9.5 },
      { id: 's3', fromMonth: 25, toMonth: null, annualRatePercent: 10.5 },
    ],
    repaymentMethod: 'declining_equal_principal',
    paymentFrequency: 'monthly',
    dayCountBasis: 'actual_365',
    graceMonths: 0,
    graceInterestMode: 'pay_interest',
    fees: createDefaultLoanFees(),
    prepaymentFeePercent: 2,
    prepaymentMinFeeVnd: 0,
    ...overrides,
  };
}

function assertAccountingInvariants(label: string, res: LoanCalculationResult, input: LoanInput) {
  assert.equal(res.valid, true, `${label}: expected valid result, got errors: ${res.errors.join('; ')}`);
  assert.ok(res.schedule.length > 0, `${label}: schedule must not be empty`);

  // 1. Final ending balance MUST be 0
  assert.equal(res.finalEndingBalanceVnd, 0, `${label}: final balance must be 0`);
  assert.equal(res.schedule[res.schedule.length - 1].endingBalanceVnd, 0, `${label}: last row balance must be 0`);

  // 2. Total principal paid == principal + total capitalized interest
  assert.equal(
    res.totalPrincipalPaidVnd,
    input.principalVnd + res.totalCapitalizedInterestVnd,
    `${label}: total principal paid (${res.totalPrincipalPaidVnd}) !== principal (${input.principalVnd}) + capitalized (${res.totalCapitalizedInterestVnd})`
  );

  // 3. No negative amounts on any row & balance continuity
  let sumPrincipal = 0;
  let sumInterest = 0;
  let sumPeriodicFees = 0;
  for (let i = 0; i < res.schedule.length; i++) {
    const r = res.schedule[i];
    assert.ok(r.openingBalanceVnd >= 0, `${label} p${r.period}: negative opening balance`);
    assert.ok(r.principalPaidVnd >= 0, `${label} p${r.period}: negative principal`);
    assert.ok(r.interestPaidVnd >= 0, `${label} p${r.period}: negative interest`);
    assert.ok(r.feePaidVnd >= 0, `${label} p${r.period}: negative fee`);
    assert.ok(r.endingBalanceVnd >= 0, `${label} p${r.period}: negative ending balance`);
    assert.equal(
      r.totalPaymentVnd,
      r.principalPaidVnd + r.interestPaidVnd + r.feePaidVnd,
      `${label} p${r.period}: row total mismatch`
    );
    assert.equal(
      r.endingBalanceVnd,
      r.openingBalanceVnd + r.capitalizedInterestVnd - r.principalPaidVnd,
      `${label} p${r.period}: ending balance continuity mismatch`
    );
    if (i > 0) {
      assert.equal(
        r.openingBalanceVnd,
        res.schedule[i - 1].endingBalanceVnd,
        `${label} p${r.period}: opening balance !== prev ending balance`
      );
    }
    sumPrincipal += r.principalPaidVnd;
    sumInterest += r.interestPaidVnd;
    sumPeriodicFees += r.feePaidVnd;
  }

  assert.equal(sumPrincipal, res.totalPrincipalPaidVnd, `${label}: schedule principal sum mismatch`);
  assert.equal(sumInterest, res.totalInterestPaidVnd, `${label}: schedule interest sum mismatch`);
  assert.equal(sumPeriodicFees, res.periodicFeesVnd, `${label}: periodic fees sum mismatch`);
  assert.equal(
    res.totalAmountPayableVnd,
    res.totalPrincipalPaidVnd + res.totalInterestPaidVnd + res.totalFeesVnd,
    `${label}: total payable invariant failed`
  );

  // 4. Annual summary matches schedule totals
  const annP = res.annualSummary.reduce((a, b) => a + b.principalPaidVnd, 0);
  const annI = res.annualSummary.reduce((a, b) => a + b.interestPaidVnd, 0);
  const annF = res.annualSummary.reduce((a, b) => a + b.feePaidVnd, 0);
  assert.equal(annP, res.totalPrincipalPaidVnd, `${label}: annual principal sum mismatch`);
  assert.equal(annI, res.totalInterestPaidVnd, `${label}: annual interest sum mismatch`);
  assert.equal(annF, res.periodicFeesVnd, `${label}: annual fee sum mismatch`);
}

function runTests() {
  let passed = 0;

  // Case 1: Declining equal principal + Actual/365 (TT14/2017)
  {
    const input = makeBaseInput({
      principalVnd: 120_000_000,
      termMonths: 12,
      fixedRatePercent: 12,
      disbursementDate: '2026-01-01',
      repaymentMethod: 'declining_equal_principal',
      dayCountBasis: 'actual_365',
    });
    const res = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 1 Declining Equal Principal Actual/365', res, input);
    // Period 1: Jan 1 -> Feb 1 = 31 actual days
    assert.equal(daysBetweenActual('2026-01-01', '2026-02-01'), 31);
    assert.equal(res.schedule[0].daysInPeriod, 31);
    const expectedInt1 = Math.round((120_000_000 * 0.12 * 31) / 365);
    assert.equal(res.schedule[0].interestPaidVnd, expectedInt1);
    assert.equal(res.schedule[0].principalPaidVnd, 10_000_000);
    // Period 2: Feb 1 -> Mar 1 (2026 non-leap) = 28 actual days
    assert.equal(res.schedule[1].daysInPeriod, 28);
    assert.ok(res.schedule[0].totalPaymentVnd > res.schedule[11].totalPaymentVnd, 'Declining payments must decrease');
    console.log('PASS 1/12: Declining equal principal + Actual/365 (TT14/2017 exact day count)');
    passed++;
  }

  // Case 2: Annuity (PMT) with periodic monthly basis — exact textbook PMT verification
  {
    const input = makeBaseInput({
      principalVnd: 1_000_000_000,
      termMonths: 120,
      fixedRatePercent: 12,
      repaymentMethod: 'annuity',
      dayCountBasis: 'periodic_equal',
    });
    const res = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 2 Annuity PMT', res, input);
    const r = 0.12 / 12;
    const expectedPmt = Math.round((1_000_000_000 * r * Math.pow(1 + r, 120)) / (Math.pow(1 + r, 120) - 1));
    assert.ok(
      Math.abs(res.schedule[0].totalPaymentVnd - expectedPmt) <= 5,
      `Expected PMT ~${expectedPmt}, got ${res.schedule[0].totalPaymentVnd}`
    );
    assert.equal(res.schedule[0].totalPaymentVnd, res.schedule[50].totalPaymentVnd, 'Fixed annuity payment should stay level');
    console.log(`PASS 2/12: Annuity PMT exact formula (${res.schedule[0].totalPaymentVnd.toLocaleString('vi-VN')} đ/tháng)`);
    passed++;
  }

  // Case 3: Bullet principal (pay interest periodically, full principal at maturity)
  {
    const input = makeBaseInput({
      principalVnd: 500_000_000,
      termMonths: 24,
      fixedRatePercent: 10,
      repaymentMethod: 'bullet_principal',
      dayCountBasis: 'periodic_equal',
    });
    const res = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 3 Bullet Principal', res, input);
    for (let i = 0; i < 23; i++) {
      assert.equal(res.schedule[i].principalPaidVnd, 0);
      assert.equal(res.schedule[i].endingBalanceVnd, 500_000_000);
    }
    assert.equal(res.schedule[23].principalPaidVnd, 500_000_000);
    assert.equal(res.schedule[23].endingBalanceVnd, 0);
    console.log('PASS 3/12: Bullet principal (interest-only + maturity balloon)');
    passed++;
  }

  // Case 4: Flat rate vs Declining equivalent rate conversion
  {
    const input = makeBaseInput({
      principalVnd: 120_000_000,
      termMonths: 12,
      fixedRatePercent: 10,
      repaymentMethod: 'flat_rate',
      dayCountBasis: 'periodic_equal',
    });
    const res = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 4 Flat Rate', res, input);
    assert.equal(res.totalInterestPaidVnd, 12_000_000, '10% flat for 1 year on 120M must be 12M');
    assert.ok(
      res.flatToDecliningEquivalentRatePercent !== null &&
        res.flatToDecliningEquivalentRatePercent > 17 &&
        res.flatToDecliningEquivalentRatePercent < 20,
      `10% flat 12m declining equivalent should be ~18%, got ${res.flatToDecliningEquivalentRatePercent}`
    );
    console.log(
      `PASS 4/12: Flat rate (10% flat ≈ ${res.flatToDecliningEquivalentRatePercent}%/năm dư nợ giảm dần)`
    );
    passed++;
  }

  // Case 5: Preferential -> Floating rate transition
  {
    const input = makeBaseInput({
      principalVnd: 2_000_000_000,
      termMonths: 60,
      interestStructure: 'preferential_floating',
      preferentialRatePercent: 6.0,
      preferentialMonths: 12,
      postPreferentialRatePercent: 11.0,
      repaymentMethod: 'annuity',
      dayCountBasis: 'actual_365',
    });
    const res = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 5 Preferential -> Floating', res, input);
    assert.equal(res.schedule[0].annualRatePercent, 6.0);
    assert.equal(res.schedule[11].annualRatePercent, 6.0);
    assert.equal(res.schedule[12].annualRatePercent, 11.0);
    assert.ok(
      res.schedule[12].totalPaymentVnd > res.schedule[11].totalPaymentVnd,
      'Payment must jump after preferential period ends'
    );
    console.log('PASS 5/12: Preferential -> Floating annuity re-amortization');
    passed++;
  }

  // Case 6: Floating formula with Floor & Cap enforcement
  {
    const cappedInput = makeBaseInput({
      termMonths: 24,
      interestStructure: 'floating_formula',
      referenceRatePercent: 10,
      marginPercent: 5, // 15% > cap 12.5%
      capRatePercent: 12.5,
      floorRatePercent: 7.0,
    });
    const resCap = calculateLoanSchedule(cappedInput);
    assertAccountingInvariants('Case 6a Floating Cap', resCap, cappedInput);
    assert.equal(resCap.schedule[0].annualRatePercent, 12.5);

    const flooredInput = makeBaseInput({
      termMonths: 24,
      interestStructure: 'floating_formula',
      referenceRatePercent: 4,
      marginPercent: 1.5, // 5.5% < floor 7.0%
      capRatePercent: 12.5,
      floorRatePercent: 7.0,
    });
    const resFloor = calculateLoanSchedule(flooredInput);
    assertAccountingInvariants('Case 6b Floating Floor', resFloor, flooredInput);
    assert.equal(resFloor.schedule[0].annualRatePercent, 7.0);
    console.log('PASS 6/12: Floating formula floor/cap clamping');
    passed++;
  }

  // Case 7: Multi-stage custom rate schedule (3 stages)
  {
    const input = makeBaseInput({
      termMonths: 36,
      interestStructure: 'multi_stage',
      rateStages: [
        { id: '1', fromMonth: 1, toMonth: 12, annualRatePercent: 6.5 },
        { id: '2', fromMonth: 13, toMonth: 24, annualRatePercent: 9.5 },
        { id: '3', fromMonth: 25, toMonth: null, annualRatePercent: 11.5 },
      ],
    });
    const res = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 7 Multi-stage', res, input);
    assert.equal(res.schedule[0].annualRatePercent, 6.5);
    assert.equal(res.schedule[12].annualRatePercent, 9.5);
    assert.equal(res.schedule[24].annualRatePercent, 11.5);
    console.log('PASS 7/12: Multi-stage custom rate schedule');
    passed++;
  }

  // Case 8: Grace period — all 3 modes (pay_interest, defer_interest_no_cap, capitalize_interest)
  {
    for (const mode of ['pay_interest', 'defer_interest_no_cap', 'capitalize_interest'] as const) {
      const input = makeBaseInput({
        principalVnd: 600_000_000,
        termMonths: 24,
        graceMonths: 6,
        graceInterestMode: mode,
        repaymentMethod: 'declining_equal_principal',
        dayCountBasis: 'periodic_equal',
        fixedRatePercent: 12,
      });
      const res = calculateLoanSchedule(input);
      assertAccountingInvariants(`Case 8 Grace (${mode})`, res, input);
      assert.equal(res.schedule[0].isGracePeriod, true);
      assert.equal(res.schedule[0].principalPaidVnd, 0);
      assert.equal(res.schedule[5].isGracePeriod, true);
      assert.equal(res.schedule[6].isGracePeriod, false);
      assert.ok(res.schedule[6].principalPaidVnd > 0);
      if (mode === 'capitalize_interest') {
        assert.ok(res.totalCapitalizedInterestVnd > 0, 'Capitalized interest must be positive');
        assert.ok(res.schedule[5].endingBalanceVnd > 600_000_000, 'Balance must grow during capitalized grace');
      } else if (mode === 'defer_interest_no_cap') {
        assert.equal(res.schedule[0].interestPaidVnd, 0);
        assert.ok(res.schedule[6].interestPaidVnd > res.schedule[7].interestPaidVnd, 'Deferred interest collected at end of grace');
      }
    }
    console.log('PASS 8/12: All 3 grace period modes (pay_interest, defer_no_cap, capitalize)');
    passed++;
  }

  // Case 9: Quarterly & Annual frequencies + Upfront & Periodic fees + XIRR Effective APR
  {
    const fees = createDefaultLoanFees().map((f) =>
      f.category === 'origination'
        ? { ...f, enabled: true, timing: 'upfront' as const, calcType: 'percent_principal' as const, value: 1.0 }
        : f.category === 'management'
        ? { ...f, enabled: true, timing: 'periodic' as const, calcType: 'fixed_vnd' as const, value: 100_000 }
        : f
    );
    const input = makeBaseInput({
      principalVnd: 400_000_000,
      termMonths: 24,
      paymentFrequency: 'quarterly',
      fixedRatePercent: 10,
      fees,
    });
    const res = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 9 Quarterly + Fees', res, input);
    assert.equal(res.totalPeriods, 8);
    assert.equal(res.upfrontFeesVnd, 4_000_000);
    assert.equal(res.periodicFeesVnd, 800_000);
    assert.equal(res.totalFeesVnd, 4_800_000);
    assert.ok(res.effectiveAprXirrPercent !== null && res.effectiveAprXirrPercent > 10, 'Effective APR including fees must exceed nominal 10%');
    console.log(
      `PASS 9/12: Quarterly frequency + upfront/periodic fees (Effective APR=${res.effectiveAprXirrPercent}%)`
    );
    passed++;
  }

  // Case 10: Prepayment simulation — Option A (reduce payment), Option B (shorten term), Full payoff
  {
    const input = makeBaseInput({
      principalVnd: 1_200_000_000,
      termMonths: 120,
      fixedRatePercent: 10,
      repaymentMethod: 'annuity',
      dayCountBasis: 'periodic_equal',
    });
    const base = calculateLoanSchedule(input);
    assertAccountingInvariants('Case 10 Baseline', base, input);

    const optA = simulateLoanPrepayment(input, base, {
      prepaymentType: 'partial',
      atPeriod: 12,
      prepaymentAmountVnd: 300_000_000,
      strategy: 'reduce_payment',
      feeType: 'percent',
      feeValue: 2,
    });
    assert.equal(optA.valid, true);
    assert.equal(optA.prepaymentFeeVnd, 6_000_000);
    assert.equal(optA.newTotalPeriods, 120);
    assert.ok(optA.interestSavedVnd > 0);
    assert.ok(optA.newNextPeriodPaymentVnd < base.schedule[12].totalPaymentVnd);

    const optB = simulateLoanPrepayment(input, base, {
      prepaymentType: 'partial',
      atPeriod: 12,
      prepaymentAmountVnd: 300_000_000,
      strategy: 'shorten_term',
      feeType: 'percent',
      feeValue: 2,
    });
    assert.equal(optB.valid, true);
    assert.ok(optB.periodsShortened > 0, `Option B must shorten term, got ${optB.periodsShortened}`);
    assert.ok(
      optB.interestSavedVnd > optA.interestSavedVnd,
      'Shortening term must save more interest than reducing payment'
    );

    const fullPayoff = simulateLoanPrepayment(input, base, {
      prepaymentType: 'full',
      atPeriod: 24,
      prepaymentAmountVnd: 0,
      strategy: 'reduce_payment',
      feeType: 'fixed_vnd',
      feeValue: 5_000_000,
    });
    assert.equal(fullPayoff.valid, true);
    assert.equal(fullPayoff.remainingBalanceAfterPrepayVnd, 0);
    assert.equal(fullPayoff.periodsShortened, 96);
    assert.equal(fullPayoff.prepaymentFeeVnd, 5_000_000);
    console.log(
      `PASS 10/12: Prepayment OptA saves ${optA.interestSavedVnd.toLocaleString('vi-VN')}đ | OptB shortens ${optB.monthsShortened}m & saves ${optB.interestSavedVnd.toLocaleString('vi-VN')}đ`
    );
    passed++;
  }

  // Case 11: DSR Affordability & 6-scenario Stress Test
  {
    const input = makeBaseInput({
      principalVnd: 1_500_000_000,
      termMonths: 180,
      fixedRatePercent: 9,
      repaymentMethod: 'annuity',
    });
    const base = calculateLoanSchedule(input);
    const aff = calculateLoanAffordability(base, 'monthly', {
      netMonthlyIncomeVnd: 45_000_000,
      monthlyLivingExpensesVnd: 15_000_000,
      otherMonthlyDebtPaymentsVnd: 2_000_000,
      otherPeriodicObligationsVnd: 0,
    });
    assert.ok(aff.dsrAveragePercent !== null && aff.dsrAveragePercent > 30 && aff.dsrAveragePercent < 50);
    const stress = runLoanStressTests(input, base, {
      netMonthlyIncomeVnd: 45_000_000,
      monthlyLivingExpensesVnd: 15_000_000,
      otherMonthlyDebtPaymentsVnd: 2_000_000,
      otherPeriodicObligationsVnd: 0,
    });
    assert.equal(stress.length, 6);
    assert.ok(stress[2].interestDiffVnd > stress[1].interestDiffVnd && stress[1].interestDiffVnd > stress[0].interestDiffVnd);
    assert.ok((stress[4].dsrPeakPercent || 0) > (stress[3].dsrPeakPercent || 0));
    console.log(`PASS 11/12: DSR (${aff.dsrPeakPercent}%) + 6 Stress-Test shocks monotonic`);
    passed++;
  }

  // Case 12: Zero-interest loan + invalid input guardrails
  {
    const zeroRate = makeBaseInput({
      principalVnd: 120_000_000,
      termMonths: 12,
      fixedRatePercent: 0,
      repaymentMethod: 'annuity',
    });
    const resZero = calculateLoanSchedule(zeroRate);
    assertAccountingInvariants('Case 12a 0% interest', resZero, zeroRate);
    assert.equal(resZero.totalInterestPaidVnd, 0);
    assert.equal(resZero.schedule[0].totalPaymentVnd, 10_000_000);

    const invalid = calculateLoanSchedule(makeBaseInput({ principalVnd: -500, termMonths: 0 }));
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.length >= 2);
    console.log('PASS 12/12: 0% interest edge case + invalid input validation');
    passed++;
  }

  console.log(`\nALL LOAN ENGINE TESTS PASSED: ${passed}/12`);
}

runTests();
