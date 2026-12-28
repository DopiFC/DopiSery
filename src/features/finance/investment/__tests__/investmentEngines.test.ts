/**
 * Comprehensive unit test suite for DopiSery Multi-Asset Investment Engines (all 7 asset classes + XIRR edge cases).
 */
import assert from 'node:assert/strict';
import {
  calculateGoldInvestment,
  calculateStockInvestment,
  calculateRealEstateInvestment,
  calculateSavingsInvestment,
  calculateBondInvestment,
  calculateFundInvestment,
  calculateCustomAssetInvestment,
} from '../../../../services/finance/investmentEngines';
import { calculateXIRR } from '../../../../services/finance/financialMath';
import { convertGoldUnits } from '../../../../services/finance/taxFeeConfig';

function runTests() {
  let passed = 0;

  // 1. Gold unit conversions & breakeven / target prices / sensitivity
  {
    assert.equal(convertGoldUnits(1, 'luong', 'gram'), 37.5);
    assert.equal(convertGoldUnits(1, 'luong', 'chi'), 10);
    assert.equal(convertGoldUnits(1, 'chi', 'gram'), 3.75);
    assert.equal(convertGoldUnits(1, 'phan', 'gram'), 0.375);

    const res = calculateGoldInvestment({
      goldType: 'Vàng nhẫn 9999',
      unit: 'luong',
      quantity: 2,
      buyPricePerUnitVnd: 85_000_000,
      expectedSellPricePerUnitVnd: 95_000_000,
      buyFeeType: 'fixed_vnd',
      buyFeeValue: 500_000,
      sellFeeType: 'fixed_vnd',
      sellFeeValue: 500_000,
      annualStorageCostVnd: 0,
      sellTaxPercent: 0,
      buyDate: '2026-01-01',
      holdingMonths: 12,
    });
    assert.equal(res.valid, true);
    assert.equal(res.gramsTotal, 75);
    assert.equal(res.costBasisVnd, 170_500_000);
    assert.equal(res.netSellRevenueVnd, 189_500_000);
    assert.equal(res.netProfitVnd, 19_000_000);
    // Breakeven price = (170,500,000 + 500,000) / 2 = 85,500,000
    assert.equal(res.breakEvenSellPricePerUnitVnd, 85_500_000);
    assert.ok(res.targetPriceFor10PctRoiVnd > res.targetPriceFor5PctRoiVnd);
    assert.equal(res.sensitivityRows.length, 7);
    console.log(`PASS 1/8: Gold engine (75g, breakeven=${res.breakEvenSellPricePerUnitVnd.toLocaleString('vi-VN')}đ, ROI=${res.roi.valuePercent?.toFixed(2)}%)`);
    passed++;
  }

  // 2. Stocks: Multi-lot weighted average cost + cash dividend (5% tax) + stock dividend (non-cash share adj) + DCA
  {
    const resLots = calculateStockInvestment({
      ticker: 'FPT',
      mode: 'lots',
      lots: [
        { id: '1', date: '2026-01-01', shares: 1000, pricePerShareVnd: 100_000 },
        { id: '2', date: '2026-04-01', shares: 1000, pricePerShareVnd: 120_000 },
      ],
      dcaStartDate: '2026-01-01',
      dcaInitialAmountVnd: 0,
      dcaMonthlyAmountVnd: 0,
      dcaMonths: 12,
      dcaInitialSharePriceVnd: 100_000,
      dcaMonthlyPriceGrowthPercent: 0,
      sellDate: '2027-01-01',
      conservativeSellPriceVnd: 110_000,
      baseSellPriceVnd: 130_000,
      optimisticSellPriceVnd: 150_000,
      cashDividendPerShareVnd: 2000, // 2000 * 2000 shares = 4,000,000 gross -> 5% tax = 200,000 -> 3,800,000 net
      cashDividendTaxPercent: 5,
      stockDividendRatioPercent: 10, // +200 bonus shares => 2,200 total shares (NOT cash!)
      buyFeePercent: 0.15,
      sellFeePercent: 0.15,
      sellTaxPercent: 0.1,
    });
    assert.equal(resLots.valid, true);
    assert.equal(resLots.totalSharesBought, 2000);
    assert.equal(resLots.bonusStockDividendShares, 200);
    assert.equal(resLots.totalSharesFinal, 2200);
    assert.equal(resLots.grossCashDividendsVnd, 4_000_000);
    assert.equal(resLots.dividendTaxVnd, 200_000);
    assert.equal(resLots.netCashDividendsVnd, 3_800_000);
    // Weighted avg cost = (220,000,000 + 330,000) / 2200 = 100,150
    assert.equal(resLots.averageCostPerShareVnd, 100_150);
    assert.ok(resLots.xirr.valid && (resLots.xirr.valuePercent || 0) > 25);

    const resDca = calculateStockInvestment({
      ticker: 'VCB',
      mode: 'dca',
      lots: [],
      dcaStartDate: '2026-01-01',
      dcaInitialAmountVnd: 20_000_000,
      dcaMonthlyAmountVnd: 5_000_000,
      dcaMonths: 12,
      dcaInitialSharePriceVnd: 80_000,
      dcaMonthlyPriceGrowthPercent: 1,
      sellDate: '2027-01-01',
      conservativeSellPriceVnd: 85_000,
      baseSellPriceVnd: 95_000,
      optimisticSellPriceVnd: 110_000,
      cashDividendPerShareVnd: 0,
      cashDividendTaxPercent: 5,
      stockDividendRatioPercent: 0,
      buyFeePercent: 0.15,
      sellFeePercent: 0.15,
      sellTaxPercent: 0.1,
    });
    assert.equal(resDca.valid, true);
    assert.equal(resDca.totalCashOutVnd, 80_000_000);
    assert.ok(resDca.totalSharesFinal > 900);
    console.log(`PASS 2/8: Stock engine (Multi-lot avg=${resLots.averageCostPerShareVnd.toLocaleString('vi-VN')}đ, XIRR=${resLots.xirr.valuePercent?.toFixed(2)}%, DCA shares=${resDca.totalSharesFinal.toFixed(1)})`);
    passed++;
  }

  // 3. Real Estate: NOI strictly excludes debt service, Cap Rate, Cash-on-Cash, Loan linkage, Remaining balance subtracted at sale
  {
    const res = calculateRealEstateInvestment({
      purchaseDate: '2026-01-01',
      purchasePriceVnd: 4_000_000_000,
      areaSqm: 80,
      useLoan: true,
      loanAmountVnd: 2_000_000_000,
      loanAnnualRatePercent: 9,
      loanTermMonths: 180,
      loanRepaymentMethod: 'annuity',
      buyBrokeragePercent: 1,
      notaryAndLegalFeeVnd: 15_000_000,
      registrationTaxPercent: 0.5,
      renovationCostVnd: 100_000_000,
      otherUpfrontCostVnd: 0,
      monthlyRentVnd: 20_000_000,
      vacancyRatePercent: 0,
      annualRentGrowthPercent: 3,
      monthlyManagementFeeVnd: 1_500_000,
      annualMaintenanceAndOpsVnd: 12_000_000,
      rentalTaxMode: 'vn_2026_individual', // 240M/yr <= 1 tỷ -> exempt (0 VNĐ)
      customRentalTaxPercent: 0,
      holdingYears: 5,
      expectedSalePriceVnd: 5_200_000_000,
      sellBrokeragePercent: 1,
      sellTransferTaxPercent: 2,
      otherSellCostVnd: 0,
    });
    assert.equal(res.valid, true);
    assert.equal(res.pricePerSqmVnd, 50_000_000);
    assert.equal(res.year1GrossRentVnd, 240_000_000);
    // Opex Yr1 = 1.5M*12 + 12M + 0 tax = 30M => NOI = 210M (EXCLUDING mortgage!)
    assert.equal(res.year1OperatingExpensesVnd, 30_000_000);
    assert.equal(res.year1NoiVnd, 210_000_000);
    assert.equal(res.grossRentalYieldPercent, 6.0);
    assert.equal(res.capRatePercent, 5.25); // 210M / 4,000M = 5.25%
    assert.ok(res.year1DebtServiceVnd > 200_000_000, 'Linked loan schedule must compute real Yr1 debt service');
    assert.ok(
      res.remainingLoanBalanceAtSaleVnd > 1_000_000_000 && res.remainingLoanBalanceAtSaleVnd < 2_000_000_000,
      `Remaining 15y mortgage after 5y should be between 1B and 2B, got ${res.remainingLoanBalanceAtSaleVnd}`
    );
    assert.equal(
      res.netEquityProceedsAtSaleVnd,
      res.netSaleProceedsBeforeDebtVnd - res.remainingLoanBalanceAtSaleVnd
    );
    assert.ok(res.xirr.valid);
    console.log(`PASS 3/8: Real Estate engine (NOI=210M, CapRate=${res.capRatePercent}%, RemDebt=${res.remainingLoanBalanceAtSaleVnd.toLocaleString('vi-VN')}đ, XIRR=${res.xirr.valuePercent?.toFixed(2)}%)`);
    passed++;
  }

  // 4. Savings: Compounding rollover vs early withdrawal loss
  {
    const res = calculateSavingsInvestment({
      principalVnd: 500_000_000,
      startDate: '2026-01-01',
      termMonths: 12,
      annualRatePercent: 6.0,
      dayCountBasis: 'periodic_equal',
      payoutMode: 'end_of_term',
      rolloverCycles: 2,
      compoundOnRollover: true,
      interestTaxPercent: 0,
      simulateEarlyWithdraw: true,
      earlyWithdrawDays: 180,
      nonTermRatePercent: 0.1,
    });
    assert.equal(res.valid, true);
    // Year 1: 30,000,000; Year 2 on 530M: 31,800,000 => Total = 61,800,000
    assert.equal(res.totalNetInterestVnd, 61_800_000);
    assert.equal(res.expectedValueVnd, 561_800_000);
    assert.ok((res.earlyWithdrawInterestLossVnd || 0) > 60_000_000);
    console.log(`PASS 4/8: Savings engine (2y compounded net int=${res.totalNetInterestVnd.toLocaleString('vi-VN')}đ, early loss=${res.earlyWithdrawInterestLossVnd?.toLocaleString('vi-VN')}đ)`);
    passed++;
  }

  // 5. Bonds: Bought at discount -> YTM MUST exceed Coupon Rate & Current Yield
  {
    const resDiscount = calculateBondInvestment({
      bondType: 'corporate',
      faceValueVnd: 100_000,
      purchasePriceVnd: 92_000, // Discount bond
      quantity: 1000,
      couponRatePercent: 10,
      couponsPerYear: 2,
      purchaseDate: '2026-01-01',
      yearsToMaturity: 3,
      buyFeePercent: 0,
      couponTaxPercent: 5,
      sellBeforeMaturity: false,
      sellTransferTaxPercent: 0.1,
    });
    assert.equal(resDiscount.valid, true);
    assert.ok(resDiscount.currentYieldPercent > 10, 'Current yield of discount bond > coupon rate');
    assert.ok(
      resDiscount.ytmGrossPercent !== null && resDiscount.ytmGrossPercent > resDiscount.currentYieldPercent,
      `Gross YTM (${resDiscount.ytmGrossPercent}) must exceed Current Yield (${resDiscount.currentYieldPercent}) for discount bond`
    );
    assert.ok(
      resDiscount.ytmNetAfterTaxPercent !== null &&
        resDiscount.ytmNetAfterTaxPercent < resDiscount.ytmGrossPercent,
      'After-tax YTM must be lower than gross YTM when 5% coupon tax applies'
    );
    assert.ok(resDiscount.warnings.length > 0, 'Corporate bond must include credit/liquidity risk warning');
    console.log(
      `PASS 5/8: Bond engine (Coupon=10%, CurrentYield=${resDiscount.currentYieldPercent}%, YTM Gross=${resDiscount.ytmGrossPercent}%, YTM Net=${resDiscount.ytmNetAfterTaxPercent}%)`
    );
    passed++;
  }

  // 6. Funds: Open-ended DCA + management fee drag + 2-year exemption notice
  {
    const res = calculateFundInvestment({
      fundType: 'open_ended',
      startDate: '2026-01-01',
      initialInvestmentVnd: 50_000_000,
      monthlyContributionVnd: 5_000_000,
      holdingMonths: 36,
      initialNavVnd: 20_000,
      expectedAnnualReturnPercent: 12,
      buyFeePercent: 0.5,
      annualManagementFeePercent: 1.5,
      sellRedemptionFeePercent: 0,
      sellTaxPercent: 0,
    });
    assert.equal(res.valid, true);
    assert.equal(res.totalCashOutVnd, 230_000_000);
    assert.ok(res.estimatedManagementFeeDragVnd > 0, 'Management fee drag must be positive');
    assert.ok(res.expectedValueVnd > res.totalCashOutVnd);
    assert.ok(res.xirr.valid && (res.xirr.valuePercent || 0) > 8 && (res.xirr.valuePercent || 0) < 12);
    console.log(`PASS 6/8: Fund engine (DCA 230M -> ${res.expectedValueVnd.toLocaleString('vi-VN')}đ, XIRR=${res.xirr.valuePercent?.toFixed(2)}%, fee drag=${res.estimatedManagementFeeDragVnd.toLocaleString('vi-VN')}đ)`);
    passed++;
  }

  // 7. Custom Asset: Multi-date irregular cash flows -> XIRR & Payback
  {
    const res = calculateCustomAssetInvestment({
      projectName: 'Quán cà phê mô phỏng',
      exitTaxAndCostPercent: 0,
      cashFlows: [
        { id: '1', date: '2026-01-01', label: 'Đầu tư ban đầu', direction: 'outflow', amountVnd: 300_000_000 },
        { id: '2', date: '2026-07-01', label: 'Bổ sung vốn lưu động', direction: 'outflow', amountVnd: 50_000_000 },
        { id: '3', date: '2027-01-01', label: 'Lợi nhuận năm 1', direction: 'inflow', amountVnd: 150_000_000 },
        { id: '4', date: '2028-01-01', label: 'Lợi nhuận năm 2 + sang nhượng', direction: 'inflow', amountVnd: 320_000_000 },
      ],
    });
    assert.equal(res.valid, true);
    assert.equal(res.totalCashOutVnd, 350_000_000);
    assert.equal(res.expectedValueVnd, 470_000_000);
    assert.equal(res.netProfitVnd, 120_000_000);
    assert.ok(res.xirr.valid && (res.xirr.valuePercent || 0) > 15 && (res.xirr.valuePercent || 0) < 25);
    assert.equal(res.payback.recovered, true);
    console.log(`PASS 7/8: Custom asset engine (Net=${res.netProfitVnd.toLocaleString('vi-VN')}đ, XIRR=${res.xirr.valuePercent?.toFixed(2)}%, Payback=${res.payback.summaryLabel})`);
    passed++;
  }

  // 8. XIRR Non-convergence / All-same-sign edge case handling
  {
    const allOut = calculateXIRR([
      { date: '2026-01-01', amount: -100 },
      { date: '2027-01-01', amount: -200 },
    ]);
    assert.equal(allOut.valid, false);
    assert.equal(allOut.valuePercent, null);
    assert.ok(Boolean(allOut.error), 'Must report clear error when cash flows do not change sign');

    const sameDate = calculateXIRR([
      { date: '2026-01-01', amount: -100 },
      { date: '2026-01-01', amount: 150 },
    ]);
    assert.equal(sameDate.valid, false);
    assert.ok(Boolean(sameDate.error), 'Must report clear error when all dates are identical');

    console.log('PASS 8/8: XIRR invalid/non-convergent cash flows handled honestly without fabricating numbers');
    passed++;
  }

  console.log(`\nALL INVESTMENT ENGINE TESTS PASSED: ${passed}/8`);
}

runTests();
