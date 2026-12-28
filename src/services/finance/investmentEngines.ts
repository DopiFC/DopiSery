/**
 * DopiSery Multi-Asset Investment Calculation Engines (7 Dedicated Asset Classes).
 *
 * Strictly enforces domain-specific formulas for each asset class:
 * 1. Gold (Lượng/Chỉ/Phân/Gram, breakeven, +5%/+10% targets, ±3/5/10% sensitivity)
 * 2. Stocks (Multi-lot weighted avg cost, cash vs stock dividends, DCA, 3 scenarios, XIRR)
 * 3. Real Estate (Gross/Net yield, NOI excl. debt, Cap Rate, Cash-on-Cash, loanEngine link, XIRR)
 * 4. Savings (End-of-term / monthly / upfront payout, rollover compounding, early withdrawal penalty)
 * 5. Bonds (Current yield, solved YTM != coupon, after-tax XIRR, credit/liquidity risk notice)
 * 6. Investment Funds (Open-ended / ETF, DCA, buy/management/redemption fee drag, 2y open-ended exemption)
 * 7. Custom / Business Asset (Arbitrary dated cash flows -> ROI, XIRR w/ non-convergence handling, Payback)
 */

import {
  addMonthsAnchored,
  daysBetweenActual,
  DayCountBasis,
} from './actual365';
import { roundDecimal, roundVnd, safeDivide } from './decimal';
import {
  DatedCashFlow,
  MetricResult,
  PaybackResult,
  calculateCAGR,
  calculateDatedPaybackPeriod,
  calculateROI,
  calculateXIRR,
  solveBondAnnualYtm,
} from './financialMath';
import {
  LoanInput,
  RepaymentMethodType,
  calculateLoanSchedule,
  createDefaultLoanFees,
} from './loanEngine';
import { GoldWeightUnit, convertGoldUnits } from './taxFeeConfig';

// ============================================================================
// Common Result Structures
// ============================================================================

export type InvestmentAssetId =
  | 'gold'
  | 'stocks'
  | 'real_estate'
  | 'savings'
  | 'bonds'
  | 'funds'
  | 'custom';

export interface InvestmentScenarioSummary {
  id: 'conservative' | 'base' | 'optimistic' | string;
  label: string;
  assumptionDetail: string;
  totalCashOutVnd: number;
  expectedValueVnd: number;
  netProfitVnd: number;
  roiPercent: number | null;
  xirrPercent: number | null;
}

export interface InvestmentTimelineRow {
  periodLabel: string;
  date: string;
  cashOutVnd: number;
  cashInVnd: number;
  netCashFlowVnd: number;
  endingValueVnd: number;
  cumulativeProfitVnd: number;
  note?: string;
}

export interface BaseInvestmentResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  totalCashOutVnd: number;
  expectedValueVnd: number; // Total economic value received (ending asset value + net interim cash received)
  grossProfitVnd: number;
  totalCostsAndTaxesVnd: number;
  netProfitVnd: number;
  roi: MetricResult;
  cagr: MetricResult;
  xirr: MetricResult;
  payback: PaybackResult;
  scenarios: InvestmentScenarioSummary[];
  timeline: InvestmentTimelineRow[];
  datedCashFlows: DatedCashFlow[];
}

// ============================================================================
// 1. GOLD INVESTMENT ENGINE
// ============================================================================

export interface GoldInvestmentInput {
  goldType: string; // e.g. 'Vàng miếng SJC', 'Vàng nhẫn 9999', 'Vàng 24K'
  unit: GoldWeightUnit;
  quantity: number;
  buyPricePerUnitVnd: number;
  expectedSellPricePerUnitVnd: number;
  buyFeeType: 'percent' | 'fixed_vnd';
  buyFeeValue: number;
  sellFeeType: 'percent' | 'fixed_vnd';
  sellFeeValue: number;
  annualStorageCostVnd: number;
  sellTaxPercent: number; // Default 0% (MoF 30/06/2026: gold transfer tax not yet collected), editable
  buyDate: string;
  holdingMonths: number;
}

export interface GoldSensitivityRow {
  deltaPercent: number;
  label: string;
  sellPricePerUnitVnd: number;
  netProfitVnd: number;
  roiPercent: number | null;
}

export interface GoldInvestmentResult extends BaseInvestmentResult {
  gramsTotal: number;
  luongTotal: number;
  chiTotal: number;
  costBasisVnd: number;
  buyFeeVnd: number;
  sellFeeVnd: number;
  sellTaxVnd: number;
  totalHoldingCostVnd: number;
  grossSellValueVnd: number;
  netSellRevenueVnd: number;
  breakEvenSellPricePerUnitVnd: number;
  targetPriceFor5PctRoiVnd: number;
  targetPriceFor10PctRoiVnd: number;
  sensitivityRows: GoldSensitivityRow[];
}

export function calculateGoldInvestment(input: GoldInvestmentInput): GoldInvestmentResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    errors.push('Khối lượng vàng mua phải lớn hơn 0.');
  }
  if (!Number.isFinite(input.buyPricePerUnitVnd) || input.buyPricePerUnitVnd <= 0) {
    errors.push('Giá mua mỗi đơn vị phải lớn hơn 0.');
  }
  if (!Number.isFinite(input.expectedSellPricePerUnitVnd) || input.expectedSellPricePerUnitVnd < 0) {
    errors.push('Giá bán dự kiến không được âm.');
  }
  if (!Number.isFinite(input.holdingMonths) || input.holdingMonths <= 0) {
    errors.push('Thời gian nắm giữ phải lớn hơn 0 tháng.');
  }

  const gramsTotal = roundDecimal(convertGoldUnits(Math.max(0, input.quantity), input.unit, 'gram'), 4);
  const luongTotal = roundDecimal(convertGoldUnits(Math.max(0, input.quantity), input.unit, 'luong'), 4);
  const chiTotal = roundDecimal(convertGoldUnits(Math.max(0, input.quantity), input.unit, 'chi'), 4);

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      totalCashOutVnd: 0,
      expectedValueVnd: 0,
      grossProfitVnd: 0,
      totalCostsAndTaxesVnd: 0,
      netProfitVnd: 0,
      roi: { valuePercent: null, valid: false },
      cagr: { valuePercent: null, valid: false },
      xirr: { valuePercent: null, valid: false },
      payback: { recovered: false, years: null, months: null, summaryLabel: 'Chưa hợp lệ' },
      scenarios: [],
      timeline: [],
      datedCashFlows: [],
      gramsTotal,
      luongTotal,
      chiTotal,
      costBasisVnd: 0,
      buyFeeVnd: 0,
      sellFeeVnd: 0,
      sellTaxVnd: 0,
      totalHoldingCostVnd: 0,
      grossSellValueVnd: 0,
      netSellRevenueVnd: 0,
      breakEvenSellPricePerUnitVnd: 0,
      targetPriceFor5PctRoiVnd: 0,
      targetPriceFor10PctRoiVnd: 0,
      sensitivityRows: [],
    };
  }

  const holdingYears = input.holdingMonths / 12;
  const sellDate = addMonthsAnchored(input.buyDate, Math.max(1, Math.round(input.holdingMonths)));

  const rawBuyValue = input.quantity * input.buyPricePerUnitVnd;
  const buyFeeVnd =
    input.buyFeeType === 'percent'
      ? roundVnd((rawBuyValue * Math.max(0, input.buyFeeValue)) / 100)
      : roundVnd(Math.max(0, input.buyFeeValue));

  const costBasisVnd = roundVnd(rawBuyValue + buyFeeVnd);
  const totalHoldingCostVnd = roundVnd(Math.max(0, input.annualStorageCostVnd) * holdingYears);
  const totalCashOutVnd = costBasisVnd + totalHoldingCostVnd;

  const evalAtSellPrice = (sellPricePerUnit: number) => {
    const grossSell = roundVnd(input.quantity * Math.max(0, sellPricePerUnit));
    const sFee =
      input.sellFeeType === 'percent'
        ? roundVnd((grossSell * Math.max(0, input.sellFeeValue)) / 100)
        : roundVnd(Math.max(0, input.sellFeeValue));
    const sTax = roundVnd((grossSell * Math.max(0, input.sellTaxPercent)) / 100);
    const netSell = grossSell - sFee - sTax;
    const netProf = netSell - totalCashOutVnd;
    const roiM = calculateROI(netProf, totalCashOutVnd);
    const flows: DatedCashFlow[] = [
      { date: input.buyDate, amount: -costBasisVnd, label: 'Mua vàng + phí mua' },
    ];
    if (totalHoldingCostVnd > 0) {
      flows.push({ date: sellDate, amount: -totalHoldingCostVnd, label: 'Chi phí lưu giữ' });
    }
    flows.push({ date: sellDate, amount: netSell, label: 'Doanh thu bán vàng ròng' });
    const xirrM = calculateXIRR(flows);
    return { grossSell, sFee, sTax, netSell, netProf, roiM, xirrM, flows };
  };

  const base = evalAtSellPrice(input.expectedSellPricePerUnitVnd);
  const grossProfitVnd = base.grossSell - roundVnd(rawBuyValue);
  const totalCostsAndTaxesVnd = buyFeeVnd + base.sFee + base.sTax + totalHoldingCostVnd;

  // Exact analytical target sell price per unit for target ROI %:
  // netSell = Q * P * (1 - sellPctRate) - fixedSellFee = totalCashOut * (1 + targetRoi)
  const sellPctRate =
    (input.sellFeeType === 'percent' ? Math.max(0, input.sellFeeValue) : 0) / 100 +
    Math.max(0, input.sellTaxPercent) / 100;
  const fixedSellFee = input.sellFeeType === 'fixed_vnd' ? Math.max(0, input.sellFeeValue) : 0;
  const denom = input.quantity * Math.max(0.01, 1 - sellPctRate);

  const solveTargetPrice = (targetRoiDecimal: number) =>
    roundVnd(safeDivide(totalCashOutVnd * (1 + targetRoiDecimal) + fixedSellFee, denom, 0));

  const breakEvenSellPricePerUnitVnd = solveTargetPrice(0);
  const targetPriceFor5PctRoiVnd = solveTargetPrice(0.05);
  const targetPriceFor10PctRoiVnd = solveTargetPrice(0.1);

  const sensitivityDeltas = [-10, -5, -3, 0, 3, 5, 10];
  const sensitivityRows: GoldSensitivityRow[] = sensitivityDeltas.map((delta) => {
    const p = roundVnd(input.expectedSellPricePerUnitVnd * (1 + delta / 100));
    const ev = evalAtSellPrice(p);
    return {
      deltaPercent: delta,
      label: delta === 0 ? 'Giá bán dự kiến (Cơ sở)' : `Giá bán ${delta > 0 ? `+${delta}%` : `${delta}%`}`,
      sellPricePerUnitVnd: p,
      netProfitVnd: ev.netProf,
      roiPercent: ev.roiM.valuePercent !== null ? roundDecimal(ev.roiM.valuePercent, 2) : null,
    };
  });

  const cagr = calculateCAGR(totalCashOutVnd, Math.max(0, base.netSell), holdingYears);

  const consEv = evalAtSellPrice(roundVnd(input.expectedSellPricePerUnitVnd * 0.95));
  const optEv = evalAtSellPrice(roundVnd(input.expectedSellPricePerUnitVnd * 1.1));
  const scenarios: InvestmentScenarioSummary[] = [
    {
      id: 'conservative',
      label: 'Thận trọng (-5% giá bán dự kiến)',
      assumptionDetail: `Giá bán giả định ${roundVnd(input.expectedSellPricePerUnitVnd * 0.95).toLocaleString('vi-VN')} đ/${input.unit}`,
      totalCashOutVnd,
      expectedValueVnd: consEv.netSell,
      netProfitVnd: consEv.netProf,
      roiPercent: consEv.roiM.valuePercent !== null ? roundDecimal(consEv.roiM.valuePercent, 2) : null,
      xirrPercent: consEv.xirrM.valuePercent !== null ? roundDecimal(consEv.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'base',
      label: 'Cơ sở (Giá bán bạn nhập)',
      assumptionDetail: `Giá bán giả định ${roundVnd(input.expectedSellPricePerUnitVnd).toLocaleString('vi-VN')} đ/${input.unit}`,
      totalCashOutVnd,
      expectedValueVnd: base.netSell,
      netProfitVnd: base.netProf,
      roiPercent: base.roiM.valuePercent !== null ? roundDecimal(base.roiM.valuePercent, 2) : null,
      xirrPercent: base.xirrM.valuePercent !== null ? roundDecimal(base.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'optimistic',
      label: 'Tích cực (+10% giá bán dự kiến)',
      assumptionDetail: `Giá bán giả định ${roundVnd(input.expectedSellPricePerUnitVnd * 1.1).toLocaleString('vi-VN')} đ/${input.unit}`,
      totalCashOutVnd,
      expectedValueVnd: optEv.netSell,
      netProfitVnd: optEv.netProf,
      roiPercent: optEv.roiM.valuePercent !== null ? roundDecimal(optEv.roiM.valuePercent, 2) : null,
      xirrPercent: optEv.xirrM.valuePercent !== null ? roundDecimal(optEv.xirrM.valuePercent, 2) : null,
    },
  ];

  const timeline: InvestmentTimelineRow[] = [
    {
      periodLabel: 'Mua vào',
      date: input.buyDate,
      cashOutVnd: costBasisVnd,
      cashInVnd: 0,
      netCashFlowVnd: -costBasisVnd,
      endingValueVnd: roundVnd(rawBuyValue),
      cumulativeProfitVnd: -buyFeeVnd,
      note: `${input.quantity} ${input.unit} (${gramsTotal}g)`,
    },
    {
      periodLabel: 'Bán ra dự kiến',
      date: sellDate,
      cashOutVnd: totalHoldingCostVnd,
      cashInVnd: base.netSell,
      netCashFlowVnd: base.netSell - totalHoldingCostVnd,
      endingValueVnd: base.netSell,
      cumulativeProfitVnd: base.netProf,
      note: 'Doanh thu sau phí bán & thuế',
    },
  ];

  return {
    valid: true,
    errors,
    warnings,
    totalCashOutVnd,
    expectedValueVnd: base.netSell,
    grossProfitVnd,
    totalCostsAndTaxesVnd,
    netProfitVnd: base.netProf,
    roi: base.roiM,
    cagr,
    xirr: base.xirrM,
    payback: calculateDatedPaybackPeriod(base.flows),
    scenarios,
    timeline,
    datedCashFlows: base.flows,
    gramsTotal,
    luongTotal,
    chiTotal,
    costBasisVnd,
    buyFeeVnd,
    sellFeeVnd: base.sFee,
    sellTaxVnd: base.sTax,
    totalHoldingCostVnd,
    grossSellValueVnd: base.grossSell,
    netSellRevenueVnd: base.netSell,
    breakEvenSellPricePerUnitVnd,
    targetPriceFor5PctRoiVnd,
    targetPriceFor10PctRoiVnd,
    sensitivityRows,
  };
}

// ============================================================================
// 2. STOCK INVESTMENT ENGINE (Multi-Lot + DCA + Cash/Stock Dividends)
// ============================================================================

export interface StockPurchaseLot {
  id: string;
  date: string;
  shares: number;
  pricePerShareVnd: number;
}

export interface StockInvestmentInput {
  ticker: string;
  mode: 'lots' | 'dca';
  // Multi-lot mode
  lots: StockPurchaseLot[];
  // DCA mode
  dcaStartDate: string;
  dcaInitialAmountVnd: number;
  dcaMonthlyAmountVnd: number;
  dcaMonths: number;
  dcaInitialSharePriceVnd: number;
  dcaMonthlyPriceGrowthPercent: number; // Assumed monthly price drift for DCA simulation

  // Exit & Scenario prices
  sellDate: string;
  conservativeSellPriceVnd: number;
  baseSellPriceVnd: number;
  optimisticSellPriceVnd: number;

  // Dividends (Cash & Stock handled strictly separately)
  cashDividendPerShareVnd: number; // Total cash dividend per original/held share over holding period
  cashDividendTaxPercent: number; // Default 5% per Luật TNCN 109/2025
  stockDividendRatioPercent: number; // e.g. 15 means 15% stock dividend (adds shares, NOT cash!)

  // Fees & Transfer Tax
  buyFeePercent: number; // User brokerage fee e.g. 0.15%
  sellFeePercent: number; // User brokerage fee e.g. 0.15%
  sellTaxPercent: number; // Default 0.1% on transfer value per Luật TNCN 109/2025
}

export interface StockInvestmentResult extends BaseInvestmentResult {
  totalSharesBought: number;
  bonusStockDividendShares: number;
  totalSharesFinal: number;
  averageCostPerShareVnd: number;
  totalBuyFeesVnd: number;
  totalSellFeesVnd: number;
  sellTaxVnd: number;
  grossCashDividendsVnd: number;
  dividendTaxVnd: number;
  netCashDividendsVnd: number;
  priceGainLossVnd: number;
}

export function calculateStockInvestment(input: StockInvestmentInput): StockInvestmentResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const buyFlows: Array<{ date: string; shares: number; buyValue: number; fee: number }> = [];

  if (input.mode === 'lots') {
    const validLots = (input.lots || []).filter((l) => l.shares > 0 && l.pricePerShareVnd > 0);
    if (validLots.length === 0) {
      errors.push('Cần nhập ít nhất một lệnh mua cổ phiếu có số lượng và giá mua > 0.');
    }
    for (const lot of validLots) {
      const val = lot.shares * lot.pricePerShareVnd;
      const fee = (val * Math.max(0, input.buyFeePercent)) / 100;
      buyFlows.push({ date: lot.date, shares: lot.shares, buyValue: val, fee });
    }
  } else {
    if (input.dcaMonths <= 0) errors.push('Số tháng mua tích lũy (DCA) phải lớn hơn 0.');
    if (input.dcaInitialSharePriceVnd <= 0) errors.push('Giá cổ phiếu khởi điểm phải lớn hơn 0.');
    if (input.dcaInitialAmountVnd <= 0 && input.dcaMonthlyAmountVnd <= 0) {
      errors.push('Cần nhập vốn ban đầu hoặc số tiền mua định kỳ hằng tháng > 0.');
    }

    if (errors.length === 0) {
      const feeRate = Math.max(0, input.buyFeePercent) / 100;
      const g = (input.dcaMonthlyPriceGrowthPercent || 0) / 100;
      for (let m = 0; m < Math.floor(input.dcaMonths); m++) {
        const dt = addMonthsAnchored(input.dcaStartDate, m);
        const contrib = (m === 0 ? Math.max(0, input.dcaInitialAmountVnd) : 0) + Math.max(0, input.dcaMonthlyAmountVnd);
        if (contrib <= 0) continue;
        const simPrice = Math.max(100, input.dcaInitialSharePriceVnd * Math.pow(1 + g, m));
        const netBuyVal = contrib / (1 + feeRate);
        const fee = contrib - netBuyVal;
        const shares = netBuyVal / simPrice;
        buyFlows.push({ date: dt, shares, buyValue: netBuyVal, fee });
      }
    }
  }

  if (input.baseSellPriceVnd < 0) {
    errors.push('Giá bán dự kiến không được âm.');
  }

  if (errors.length > 0 || buyFlows.length === 0) {
    return {
      valid: false,
      errors,
      warnings,
      totalCashOutVnd: 0,
      expectedValueVnd: 0,
      grossProfitVnd: 0,
      totalCostsAndTaxesVnd: 0,
      netProfitVnd: 0,
      roi: { valuePercent: null, valid: false },
      cagr: { valuePercent: null, valid: false },
      xirr: { valuePercent: null, valid: false },
      payback: { recovered: false, years: null, months: null, summaryLabel: 'Chưa hợp lệ' },
      scenarios: [],
      timeline: [],
      datedCashFlows: [],
      totalSharesBought: 0,
      bonusStockDividendShares: 0,
      totalSharesFinal: 0,
      averageCostPerShareVnd: 0,
      totalBuyFeesVnd: 0,
      totalSellFeesVnd: 0,
      sellTaxVnd: 0,
      grossCashDividendsVnd: 0,
      dividendTaxVnd: 0,
      netCashDividendsVnd: 0,
      priceGainLossVnd: 0,
    };
  }

  buyFlows.sort((a, b) => a.date.localeCompare(b.date));
  const firstDate = buyFlows[0].date;
  const effectiveSellDate =
    input.mode === 'dca'
      ? addMonthsAnchored(input.dcaStartDate, Math.max(1, Math.floor(input.dcaMonths)))
      : input.sellDate >= firstDate
      ? input.sellDate
      : addMonthsAnchored(firstDate, 12);

  if (input.mode === 'lots' && input.sellDate < firstDate) {
    warnings.push('Ngày bán nhỏ hơn ngày mua đầu tiên — hệ thống tự lùi ngày bán thêm 12 tháng để tính XIRR hợp lệ.');
  }

  const totalSharesBought = buyFlows.reduce((s, b) => s + b.shares, 0);
  const totalBuyValueRaw = buyFlows.reduce((s, b) => s + b.buyValue, 0);
  const totalBuyFeesVnd = roundVnd(buyFlows.reduce((s, b) => s + b.fee, 0));
  const totalCashOutVnd = roundVnd(totalBuyValueRaw + totalBuyFeesVnd);

  // Stock dividend increases share count & dilutes average cost per share — NEVER counted as cash!
  const stockDivRatio = Math.max(0, input.stockDividendRatioPercent || 0) / 100;
  const bonusStockDividendShares = totalSharesBought * stockDivRatio;
  const totalSharesFinal = totalSharesBought + bonusStockDividendShares;
  const averageCostPerShareVnd = roundVnd(safeDivide(totalCashOutVnd, totalSharesFinal, 0));

  // Cash dividends taxed separately (default 5%)
  const grossCashDividendsVnd = roundVnd(
    totalSharesBought * Math.max(0, input.cashDividendPerShareVnd || 0)
  );
  const dividendTaxVnd = roundVnd(
    (grossCashDividendsVnd * Math.max(0, input.cashDividendTaxPercent)) / 100
  );
  const netCashDividendsVnd = grossCashDividendsVnd - dividendTaxVnd;

  if (bonusStockDividendShares > 0) {
    warnings.push(
      `Cổ tức bằng cổ phiếu (${input.stockDividendRatioPercent}%) được cộng vào số lượng cổ phiếu (+${roundDecimal(
        bonusStockDividendShares,
        2
      )} CP) và điều chỉnh hạ giá vốn bình quân, không tính là tiền mặt đã nhận.`
    );
  }

  const evalAtPrice = (sellPrice: number) => {
    const grossSell = roundVnd(totalSharesFinal * Math.max(0, sellPrice));
    const sellFee = roundVnd((grossSell * Math.max(0, input.sellFeePercent)) / 100);
    const sellTax = roundVnd((grossSell * Math.max(0, input.sellTaxPercent)) / 100);
    const netSell = grossSell - sellFee - sellTax;
    const expectedVal = netSell + netCashDividendsVnd;
    const netProfit = expectedVal - totalCashOutVnd;
    const roiM = calculateROI(netProfit, totalCashOutVnd);

    const flows: DatedCashFlow[] = buyFlows.map((b, i) => ({
      date: b.date,
      amount: -roundVnd(b.buyValue + b.fee),
      label: `Mua đợt ${i + 1}`,
    }));
    if (netCashDividendsVnd > 0) {
      flows.push({
        date: effectiveSellDate,
        amount: netCashDividendsVnd,
        label: 'Cổ tức tiền mặt thực nhận (sau thuế)',
      });
    }
    flows.push({
      date: effectiveSellDate,
      amount: netSell,
      label: 'Tiền bán cổ phiếu ròng',
    });

    const xirrM = calculateXIRR(flows);
    return { grossSell, sellFee, sellTax, netSell, expectedVal, netProfit, roiM, xirrM, flows };
  };

  const base = evalAtPrice(input.baseSellPriceVnd);
  const cons = evalAtPrice(input.conservativeSellPriceVnd);
  const opt = evalAtPrice(input.optimisticSellPriceVnd);

  const holdingYears = Math.max(1 / 365, daysBetweenActual(firstDate, effectiveSellDate) / 365);
  const cagr =
    buyFlows.length === 1
      ? calculateCAGR(totalCashOutVnd, Math.max(0, base.expectedVal), holdingYears)
      : {
          valuePercent: null,
          valid: false,
          warning: 'Có nhiều đợt góp vốn nên dùng XIRR thay cho CAGR đơn giản.',
        };

  const priceGainLossVnd = base.grossSell - roundVnd(totalBuyValueRaw);
  const grossProfitVnd = priceGainLossVnd + grossCashDividendsVnd;
  const totalCostsAndTaxesVnd = totalBuyFeesVnd + base.sellFee + base.sellTax + dividendTaxVnd;

  const scenarios: InvestmentScenarioSummary[] = [
    {
      id: 'conservative',
      label: 'Kịch bản Thận trọng',
      assumptionDetail: `Giá bán giả định ${input.conservativeSellPriceVnd.toLocaleString('vi-VN')} đ/CP`,
      totalCashOutVnd,
      expectedValueVnd: cons.expectedVal,
      netProfitVnd: cons.netProfit,
      roiPercent: cons.roiM.valuePercent !== null ? roundDecimal(cons.roiM.valuePercent, 2) : null,
      xirrPercent: cons.xirrM.valuePercent !== null ? roundDecimal(cons.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'base',
      label: 'Kịch bản Cơ sở',
      assumptionDetail: `Giá bán giả định ${input.baseSellPriceVnd.toLocaleString('vi-VN')} đ/CP`,
      totalCashOutVnd,
      expectedValueVnd: base.expectedVal,
      netProfitVnd: base.netProfit,
      roiPercent: base.roiM.valuePercent !== null ? roundDecimal(base.roiM.valuePercent, 2) : null,
      xirrPercent: base.xirrM.valuePercent !== null ? roundDecimal(base.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'optimistic',
      label: 'Kịch bản Tích cực',
      assumptionDetail: `Giá bán giả định ${input.optimisticSellPriceVnd.toLocaleString('vi-VN')} đ/CP`,
      totalCashOutVnd,
      expectedValueVnd: opt.expectedVal,
      netProfitVnd: opt.netProfit,
      roiPercent: opt.roiM.valuePercent !== null ? roundDecimal(opt.roiM.valuePercent, 2) : null,
      xirrPercent: opt.xirrM.valuePercent !== null ? roundDecimal(opt.xirrM.valuePercent, 2) : null,
    },
  ];

  let cumOut = 0;
  let cumShares = 0;
  const timeline: InvestmentTimelineRow[] = buyFlows.map((b, i) => {
    const out = roundVnd(b.buyValue + b.fee);
    cumOut += out;
    cumShares += b.shares;
    const markVal = roundVnd(cumShares * (b.buyValue / Math.max(1e-9, b.shares)));
    return {
      periodLabel: input.mode === 'dca' ? `Tháng ${i + 1}` : `Đợt mua ${i + 1}`,
      date: b.date,
      cashOutVnd: out,
      cashInVnd: 0,
      netCashFlowVnd: -out,
      endingValueVnd: markVal,
      cumulativeProfitVnd: markVal - cumOut,
      note: `+${roundDecimal(b.shares, 2)} CP`,
    };
  });
  timeline.push({
    periodLabel: 'Bán & nhận cổ tức',
    date: effectiveSellDate,
    cashOutVnd: 0,
    cashInVnd: base.expectedVal,
    netCashFlowVnd: base.expectedVal,
    endingValueVnd: base.expectedVal,
    cumulativeProfitVnd: base.netProfit,
    note: `${roundDecimal(totalSharesFinal, 2)} CP (đã gồm cổ tức CP)`,
  });

  return {
    valid: true,
    errors,
    warnings,
    totalCashOutVnd,
    expectedValueVnd: base.expectedVal,
    grossProfitVnd,
    totalCostsAndTaxesVnd,
    netProfitVnd: base.netProfit,
    roi: base.roiM,
    cagr,
    xirr: base.xirrM,
    payback: calculateDatedPaybackPeriod(base.flows),
    scenarios,
    timeline,
    datedCashFlows: base.flows,
    totalSharesBought: roundDecimal(totalSharesBought, 4),
    bonusStockDividendShares: roundDecimal(bonusStockDividendShares, 4),
    totalSharesFinal: roundDecimal(totalSharesFinal, 4),
    averageCostPerShareVnd,
    totalBuyFeesVnd,
    totalSellFeesVnd: base.sellFee,
    sellTaxVnd: base.sellTax,
    grossCashDividendsVnd,
    dividendTaxVnd,
    netCashDividendsVnd,
    priceGainLossVnd,
  };
}

// ============================================================================
// 3. REAL ESTATE INVESTMENT ENGINE (Deep Cash Flow + Loan Linkage)
// ============================================================================

export interface RealEstateInvestmentInput {
  purchaseDate: string;
  purchasePriceVnd: number;
  areaSqm: number;
  // Financing (optionally linked to Loan Engine)
  useLoan: boolean;
  loanAmountVnd: number;
  loanAnnualRatePercent: number;
  loanTermMonths: number;
  loanRepaymentMethod: RepaymentMethodType;

  // Upfront Purchase Costs
  buyBrokeragePercent: number;
  notaryAndLegalFeeVnd: number;
  registrationTaxPercent: number; // Stamp duty default 0.5% (NĐ 10/2022 & NĐ 175/2025)
  renovationCostVnd: number;
  otherUpfrontCostVnd: number;

  // Rental Operations
  monthlyRentVnd: number;
  vacancyRatePercent: number; // e.g. 8.33% = 1 month vacant/yr
  annualRentGrowthPercent: number;
  monthlyManagementFeeVnd: number;
  annualMaintenanceAndOpsVnd: number;
  rentalTaxMode: 'vn_2026_individual' | 'custom_percent';
  customRentalTaxPercent: number;

  // Exit / Sale
  holdingYears: number;
  expectedSalePriceVnd: number;
  sellBrokeragePercent: number;
  sellTransferTaxPercent: number; // Default 2% individual PIT per Luật TNCN 109/2025
  otherSellCostVnd: number;
}

export interface RealEstateInvestmentResult extends BaseInvestmentResult {
  pricePerSqmVnd: number;
  initialEquityRequiredVnd: number;
  upfrontCostsTotalVnd: number;
  year1GrossRentVnd: number;
  year1EffectiveRentVnd: number;
  year1OperatingExpensesVnd: number;
  year1NoiVnd: number; // Strictly excludes mortgage debt service
  year1DebtServiceVnd: number;
  year1NetCashFlowVnd: number;
  grossRentalYieldPercent: number;
  netRentalYieldPercent: number;
  capRatePercent: number;
  cashOnCashYear1Percent: number;
  totalCumulativeNetRentalCashFlowVnd: number;
  totalDebtServicePaidDuringHoldVnd: number;
  remainingLoanBalanceAtSaleVnd: number;
  netSaleProceedsBeforeDebtVnd: number;
  netEquityProceedsAtSaleVnd: number;
}

/**
 * Vietnam 2026 individual rental tax rule (NĐ 68/2026 & NĐ 141/2026, Luật TNCN 109/2025):
 * - Annual rental revenue <= 1,000,000,000 VNĐ: exempt (0 VNĐ).
 * - Annual rental revenue > 1,000,000,000 VNĐ: VAT 5% on full revenue + PIT 5% on excess over 1 tỷ.
 */
function computeVn2026IndividualRentalTax(annualRevenueVnd: number): number {
  const threshold = 1_000_000_000;
  if (annualRevenueVnd <= threshold) return 0;
  const vat = annualRevenueVnd * 0.05;
  const pit = (annualRevenueVnd - threshold) * 0.05;
  return roundVnd(vat + pit);
}

export function calculateRealEstateInvestment(
  input: RealEstateInvestmentInput
): RealEstateInvestmentResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Number.isFinite(input.purchasePriceVnd) || input.purchasePriceVnd <= 0) {
    errors.push('Giá mua bất động sản phải lớn hơn 0.');
  }
  if (!Number.isFinite(input.holdingYears) || input.holdingYears <= 0 || input.holdingYears > 50) {
    errors.push('Thời gian nắm giữ phải từ 1 đến 50 năm.');
  }
  const effectiveLoan = input.useLoan ? Math.max(0, Math.min(input.purchasePriceVnd, input.loanAmountVnd)) : 0;
  if (input.useLoan && input.loanAmountVnd > input.purchasePriceVnd) {
    warnings.push('Số tiền vay vượt quá giá mua BĐS — đã giới hạn tối đa bằng 100% giá mua.');
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      totalCashOutVnd: 0,
      expectedValueVnd: 0,
      grossProfitVnd: 0,
      totalCostsAndTaxesVnd: 0,
      netProfitVnd: 0,
      roi: { valuePercent: null, valid: false },
      cagr: { valuePercent: null, valid: false },
      xirr: { valuePercent: null, valid: false },
      payback: { recovered: false, years: null, months: null, summaryLabel: 'Chưa hợp lệ' },
      scenarios: [],
      timeline: [],
      datedCashFlows: [],
      pricePerSqmVnd: 0,
      initialEquityRequiredVnd: 0,
      upfrontCostsTotalVnd: 0,
      year1GrossRentVnd: 0,
      year1EffectiveRentVnd: 0,
      year1OperatingExpensesVnd: 0,
      year1NoiVnd: 0,
      year1DebtServiceVnd: 0,
      year1NetCashFlowVnd: 0,
      grossRentalYieldPercent: 0,
      netRentalYieldPercent: 0,
      capRatePercent: 0,
      cashOnCashYear1Percent: 0,
      totalCumulativeNetRentalCashFlowVnd: 0,
      totalDebtServicePaidDuringHoldVnd: 0,
      remainingLoanBalanceAtSaleVnd: 0,
      netSaleProceedsBeforeDebtVnd: 0,
      netEquityProceedsAtSaleVnd: 0,
    };
  }

  const pricePerSqmVnd =
    input.areaSqm > 0 ? roundVnd(input.purchasePriceVnd / input.areaSqm) : 0;

  const buyBrokerageVnd = roundVnd((input.purchasePriceVnd * Math.max(0, input.buyBrokeragePercent)) / 100);
  const regTaxVnd = roundVnd((input.purchasePriceVnd * Math.max(0, input.registrationTaxPercent)) / 100);
  const upfrontCostsTotalVnd = roundVnd(
    buyBrokerageVnd +
      regTaxVnd +
      Math.max(0, input.notaryAndLegalFeeVnd) +
      Math.max(0, input.renovationCostVnd) +
      Math.max(0, input.otherUpfrontCostVnd)
  );

  const downPaymentVnd = Math.max(0, input.purchasePriceVnd - effectiveLoan);
  const initialEquityRequiredVnd = downPaymentVnd + upfrontCostsTotalVnd;

  const holdMonths = Math.max(1, Math.round(input.holdingYears * 12));
  const saleDate = addMonthsAnchored(input.purchaseDate, holdMonths);

  // Linked Loan Engine schedule if leveraged
  let monthlyDebtSchedule: Array<{ date: string; payment: number; endingBalance: number }> = [];
  if (effectiveLoan > 0 && input.loanTermMonths > 0) {
    const loanCfg: LoanInput = {
      principalVnd: effectiveLoan,
      loanType: 'home',
      disbursementDate: input.purchaseDate,
      termUnit: 'months',
      termMonths: Math.max(1, Math.round(input.loanTermMonths)),
      interestStructure: 'fixed',
      fixedRatePercent: Math.max(0, input.loanAnnualRatePercent),
      preferentialRatePercent: 0,
      preferentialMonths: 0,
      postPreferentialRatePercent: Math.max(0, input.loanAnnualRatePercent),
      referenceRatePercent: Math.max(0, input.loanAnnualRatePercent),
      marginPercent: 0,
      adjustmentCycleMonths: 12,
      rateStages: [],
      repaymentMethod: input.loanRepaymentMethod,
      paymentFrequency: 'monthly',
      dayCountBasis: 'actual_365',
      graceMonths: 0,
      graceInterestMode: 'pay_interest',
      fees: createDefaultLoanFees(),
      prepaymentFeePercent: 0,
    };
    const loanRes = calculateLoanSchedule(loanCfg);
    if (loanRes.valid) {
      monthlyDebtSchedule = loanRes.schedule.map((r) => ({
        date: r.paymentDate,
        payment: r.totalPaymentVnd,
        endingBalance: r.endingBalanceVnd,
      }));
    }
  }

  const remainingLoanBalanceAtSaleVnd =
    effectiveLoan <= 0
      ? 0
      : holdMonths >= monthlyDebtSchedule.length
      ? 0
      : monthlyDebtSchedule[holdMonths - 1]?.endingBalance ?? 0;

  const occupancyFactor = Math.max(0, Math.min(1, 1 - Math.max(0, input.vacancyRatePercent) / 100));
  const rentGrowth = (input.annualRentGrowthPercent || 0) / 100;

  // Build month-by-month operating & debt cash flows across holding period
  const baseFlows: DatedCashFlow[] = [
    { date: input.purchaseDate, amount: -initialEquityRequiredVnd, label: 'Vốn tự có + Chi phí mua ban đầu' },
  ];

  const timeline: InvestmentTimelineRow[] = [];
  let year1GrossRentVnd = 0;
  let year1EffectiveRentVnd = 0;
  let year1OperatingExpensesVnd = 0;
  let year1DebtServiceVnd = 0;
  let totalRentalTaxAndOpsVnd = 0;
  let totalDebtServicePaidDuringHoldVnd = 0;
  let totalCumulativeNetRentalCashFlowVnd = 0;
  let extraNegativeCashFlowOutVnd = 0;

  const wholeYears = Math.ceil(holdMonths / 12);
  let cumulativeNetCf = -initialEquityRequiredVnd;

  for (let yr = 1; yr <= wholeYears; yr++) {
    const startM = (yr - 1) * 12 + 1;
    const endM = Math.min(holdMonths, yr * 12);
    const monthsInYr = endM - startM + 1;

    const monthlyRentThisYr = input.monthlyRentVnd * Math.pow(1 + rentGrowth, yr - 1);
    const grossRentYr = roundVnd(monthlyRentThisYr * monthsInYr);
    const effectiveRentYr = roundVnd(grossRentYr * occupancyFactor);

    const rentalTaxYr =
      input.rentalTaxMode === 'vn_2026_individual'
        ? computeVn2026IndividualRentalTax(effectiveRentYr)
        : roundVnd((effectiveRentYr * Math.max(0, input.customRentalTaxPercent)) / 100);

    const mgmtYr = roundVnd(Math.max(0, input.monthlyManagementFeeVnd) * monthsInYr);
    const maintYr = roundVnd((Math.max(0, input.annualMaintenanceAndOpsVnd) * monthsInYr) / 12);
    const opexYr = mgmtYr + maintYr + rentalTaxYr;
    const noiYr = effectiveRentYr - opexYr;

    let debtYr = 0;
    for (let m = startM; m <= endM; m++) {
      const mDate = addMonthsAnchored(input.purchaseDate, m);
      const mRentNet = (effectiveRentYr - opexYr) / monthsInYr;
      const mDebt = monthlyDebtSchedule[m - 1]?.payment ?? 0;
      debtYr += mDebt;
      const mNet = roundVnd(mRentNet - mDebt);
      if (mNet !== 0) {
        baseFlows.push({
          date: mDate,
          amount: mNet,
          label: `Dòng tiền thuê ròng sau nợ T${m}`,
        });
      }
      if (mNet < 0) extraNegativeCashFlowOutVnd += Math.abs(mNet);
    }

    if (yr === 1) {
      year1GrossRentVnd = grossRentYr;
      year1EffectiveRentVnd = effectiveRentYr;
      year1OperatingExpensesVnd = opexYr;
      year1DebtServiceVnd = debtYr;
    }

    totalRentalTaxAndOpsVnd += opexYr;
    totalDebtServicePaidDuringHoldVnd += debtYr;
    const netCfYr = noiYr - debtYr;
    totalCumulativeNetRentalCashFlowVnd += netCfYr;
    cumulativeNetCf += netCfYr;

    const yrEndDate = addMonthsAnchored(input.purchaseDate, endM);
    const estMidPropVal = roundVnd(
      input.purchasePriceVnd +
        ((input.expectedSalePriceVnd - input.purchasePriceVnd) * endM) / holdMonths
    );
    const remDebtYr =
      effectiveLoan <= 0 ? 0 : monthlyDebtSchedule[endM - 1]?.endingBalance ?? 0;

    timeline.push({
      periodLabel: `Năm ${yr}`,
      date: yrEndDate,
      cashOutVnd: yr === 1 ? initialEquityRequiredVnd + opexYr + debtYr : opexYr + debtYr,
      cashInVnd: effectiveRentYr,
      netCashFlowVnd: netCfYr,
      endingValueVnd: Math.max(0, estMidPropVal - remDebtYr),
      cumulativeProfitVnd: cumulativeNetCf + Math.max(0, estMidPropVal - remDebtYr),
      note: `NOI: ${noiYr.toLocaleString('vi-VN')} đ`,
    });
  }

  const year1NoiVnd = year1EffectiveRentVnd - year1OperatingExpensesVnd;
  const year1NetCashFlowVnd = year1NoiVnd - year1DebtServiceVnd;

  // Core Real Estate Ratios
  const grossRentalYieldPercent = roundDecimal(
    safeDivide(year1GrossRentVnd, input.purchasePriceVnd, 0) * 100,
    2
  );
  const netRentalYieldPercent = roundDecimal(
    safeDivide(year1NoiVnd, input.purchasePriceVnd, 0) * 100,
    2
  );
  const capRatePercent = netRentalYieldPercent; // Standard Cap Rate = Year 1 NOI / Property Value
  const cashOnCashYear1Percent = roundDecimal(
    safeDivide(year1NetCashFlowVnd, initialEquityRequiredVnd, 0) * 100,
    2
  );

  // Total equity committed = initial equity + any negative monthly cash-flow top-ups
  const totalEquityCommittedVnd = initialEquityRequiredVnd + extraNegativeCashFlowOutVnd;

  const evalAtSalePrice = (salePrice: number) => {
    const sellBrok = roundVnd((salePrice * Math.max(0, input.sellBrokeragePercent)) / 100);
    const sellTax = roundVnd((salePrice * Math.max(0, input.sellTransferTaxPercent)) / 100);
    const sellCosts = sellBrok + sellTax + roundVnd(Math.max(0, input.otherSellCostVnd));
    const netBeforeDebt = salePrice - sellCosts;
    const netEquityAtSale = netBeforeDebt - remainingLoanBalanceAtSaleVnd;

    const netProfit = totalCumulativeNetRentalCashFlowVnd + netEquityAtSale - initialEquityRequiredVnd;
    const expectedValue = totalEquityCommittedVnd + netProfit;
    const roiM = calculateROI(netProfit, totalEquityCommittedVnd);

    const flows = [
      ...baseFlows,
      {
        date: saleDate,
        amount: netEquityAtSale,
        label: 'Tiền bán BĐS sau chi phí & tất toán dư nợ vay',
      },
    ];
    const xirrM = calculateXIRR(flows);
    return { sellCosts, netBeforeDebt, netEquityAtSale, netProfit, expectedValue, roiM, xirrM, flows };
  };

  const base = evalAtSalePrice(input.expectedSalePriceVnd);
  const totalCostsAndTaxesVnd = upfrontCostsTotalVnd + totalRentalTaxAndOpsVnd + base.sellCosts;
  const grossProfitVnd =
    input.expectedSalePriceVnd - input.purchasePriceVnd + totalCumulativeNetRentalCashFlowVnd + totalRentalTaxAndOpsVnd;

  // Scenario Matrix required by prompt: 0%/yr, +3%/yr, +5%/yr, -5% total + user base
  const scenarioDefs = [
    {
      id: 'down_5',
      label: 'Giảm giá -5%',
      price: roundVnd(input.purchasePriceVnd * 0.95),
      detail: 'Giá bán giảm 5% so với giá mua',
    },
    {
      id: 'flat_0',
      label: 'Không tăng giá (0%/năm)',
      price: roundVnd(input.purchasePriceVnd),
      detail: 'Giá bán bằng giá mua ban đầu',
    },
    {
      id: 'grow_3',
      label: 'Tăng +3%/năm',
      price: roundVnd(input.purchasePriceVnd * Math.pow(1.03, input.holdingYears)),
      detail: `Tăng trưởng giả định +3%/năm trong ${input.holdingYears} năm`,
    },
    {
      id: 'grow_5',
      label: 'Tăng +5%/năm',
      price: roundVnd(input.purchasePriceVnd * Math.pow(1.05, input.holdingYears)),
      detail: `Tăng trưởng giả định +5%/năm trong ${input.holdingYears} năm`,
    },
    {
      id: 'base',
      label: 'Cơ sở (Giá bán bạn nhập)',
      price: roundVnd(input.expectedSalePriceVnd),
      detail: `Giá bán giả định ${roundVnd(input.expectedSalePriceVnd).toLocaleString('vi-VN')} đ`,
    },
  ];

  const scenarios: InvestmentScenarioSummary[] = scenarioDefs.map((s) => {
    const ev = evalAtSalePrice(s.price);
    return {
      id: s.id,
      label: s.label,
      assumptionDetail: `${s.detail} (${s.price.toLocaleString('vi-VN')} đ)`,
      totalCashOutVnd: totalEquityCommittedVnd,
      expectedValueVnd: ev.expectedValue,
      netProfitVnd: ev.netProfit,
      roiPercent: ev.roiM.valuePercent !== null ? roundDecimal(ev.roiM.valuePercent, 2) : null,
      xirrPercent: ev.xirrM.valuePercent !== null ? roundDecimal(ev.xirrM.valuePercent, 2) : null,
    };
  });

  if (timeline.length > 0) {
    const last = timeline[timeline.length - 1];
    last.cashInVnd += Math.max(0, base.netEquityAtSale);
    last.netCashFlowVnd += base.netEquityAtSale;
    last.endingValueVnd = base.netEquityAtSale;
    last.cumulativeProfitVnd = base.netProfit;
    last.note = `Bán BĐS & trừ dư nợ ${remainingLoanBalanceAtSaleVnd.toLocaleString('vi-VN')} đ`;
  }

  return {
    valid: true,
    errors,
    warnings,
    totalCashOutVnd: totalEquityCommittedVnd,
    expectedValueVnd: base.expectedValue,
    grossProfitVnd,
    totalCostsAndTaxesVnd,
    netProfitVnd: base.netProfit,
    roi: base.roiM,
    cagr: {
      valuePercent: null,
      valid: false,
      warning: 'Bất động sản có nhiều dòng tiền thuê/trả nợ định kỳ nên dùng XIRR theo ngày thực tế.',
    },
    xirr: base.xirrM,
    payback: calculateDatedPaybackPeriod(base.flows),
    scenarios,
    timeline,
    datedCashFlows: base.flows,
    pricePerSqmVnd,
    initialEquityRequiredVnd,
    upfrontCostsTotalVnd,
    year1GrossRentVnd,
    year1EffectiveRentVnd,
    year1OperatingExpensesVnd,
    year1NoiVnd,
    year1DebtServiceVnd,
    year1NetCashFlowVnd,
    grossRentalYieldPercent,
    netRentalYieldPercent,
    capRatePercent,
    cashOnCashYear1Percent,
    totalCumulativeNetRentalCashFlowVnd,
    totalDebtServicePaidDuringHoldVnd,
    remainingLoanBalanceAtSaleVnd,
    netSaleProceedsBeforeDebtVnd: base.netBeforeDebt,
    netEquityProceedsAtSaleVnd: base.netEquityAtSale,
  };
}

// ============================================================================
// 4. SAVINGS DEPOSIT ENGINE (Term, Payout Mode, Rollover, Early Withdrawal)
// ============================================================================

export interface SavingsInvestmentInput {
  principalVnd: number;
  startDate: string;
  termMonths: number;
  annualRatePercent: number;
  dayCountBasis: DayCountBasis;
  payoutMode: 'end_of_term' | 'monthly' | 'upfront';
  rolloverCycles: number; // 1 = single term, >1 = auto-rollover
  compoundOnRollover: boolean; // true = reinvest principal + interest; false = principal only
  interestTaxPercent: number; // Default 0% for resident individuals (Luật TNCN 109/2025)
  simulateEarlyWithdraw: boolean;
  earlyWithdrawDays: number;
  nonTermRatePercent: number; // e.g. 0.1% – 0.5%/yr
}

export interface SavingsInvestmentResult extends BaseInvestmentResult {
  totalGrossInterestVnd: number;
  totalTaxVnd: number;
  totalNetInterestVnd: number;
  maturityDate: string;
  effectiveAnnualYieldPercent: number | null;
  earlyWithdrawInterestVnd: number | null;
  earlyWithdrawTotalReceivedVnd: number | null;
  earlyWithdrawInterestLossVnd: number | null;
}

export function calculateSavingsInvestment(input: SavingsInvestmentInput): SavingsInvestmentResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (input.principalVnd <= 0) errors.push('Số tiền gửi phải lớn hơn 0.');
  if (input.termMonths <= 0) errors.push('Kỳ hạn gửi phải lớn hơn 0 tháng.');
  if (input.annualRatePercent < 0) errors.push('Lãi suất không được âm.');

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      totalCashOutVnd: 0,
      expectedValueVnd: 0,
      grossProfitVnd: 0,
      totalCostsAndTaxesVnd: 0,
      netProfitVnd: 0,
      roi: { valuePercent: null, valid: false },
      cagr: { valuePercent: null, valid: false },
      xirr: { valuePercent: null, valid: false },
      payback: { recovered: false, years: null, months: null, summaryLabel: 'Chưa hợp lệ' },
      scenarios: [],
      timeline: [],
      datedCashFlows: [],
      totalGrossInterestVnd: 0,
      totalTaxVnd: 0,
      totalNetInterestVnd: 0,
      maturityDate: input.startDate,
      effectiveAnnualYieldPercent: null,
      earlyWithdrawInterestVnd: null,
      earlyWithdrawTotalReceivedVnd: null,
      earlyWithdrawInterestLossVnd: null,
    };
  }

  const cycles = Math.max(1, Math.min(30, Math.floor(input.rolloverCycles || 1)));
  const taxRate = Math.max(0, input.interestTaxPercent || 0) / 100;

  const evalAtRate = (ratePct: number) => {
    let currentPrincipal = roundVnd(input.principalVnd);
    let totalGrossInt = 0;
    let totalTax = 0;
    let totalPaidOutNetInt = 0;
    const flows: DatedCashFlow[] = [
      { date: input.startDate, amount: -roundVnd(input.principalVnd), label: 'Gửi tiền gốc' },
    ];
    const timeline: InvestmentTimelineRow[] = [];

    let cycleStart = input.startDate;
    for (let c = 1; c <= cycles; c++) {
      const cycleEnd = addMonthsAnchored(input.startDate, c * Math.round(input.termMonths));
      const actualDays = Math.max(0, daysBetweenActual(cycleStart, cycleEnd));
      const cycleYearFraction =
        input.dayCountBasis === 'actual_365'
          ? actualDays / 365
          : input.dayCountBasis === 'actual_360'
          ? actualDays / 360
          : input.termMonths / 12;
      const interest = currentPrincipal * (Math.max(0, ratePct) / 100) * cycleYearFraction;
      const grossInt = roundVnd(interest);
      const tax = roundVnd(grossInt * taxRate);
      const netInt = grossInt - tax;

      totalGrossInt += grossInt;
      totalTax += tax;

      if (input.payoutMode === 'upfront') {
        flows.push({ date: cycleStart, amount: netInt, label: `Lãi đầu kỳ vòng ${c}` });
        totalPaidOutNetInt += netInt;
      } else if (input.payoutMode === 'monthly') {
        const mCount = Math.max(1, Math.round(input.termMonths));
        const perMonth = roundVnd(netInt / mCount);
        for (let m = 1; m <= mCount; m++) {
          const dt = addMonthsAnchored(cycleStart, m);
          const amt = m === mCount ? netInt - perMonth * (mCount - 1) : perMonth;
          flows.push({ date: dt, amount: amt, label: `Lãi tháng ${m} (vòng ${c})` });
        }
        totalPaidOutNetInt += netInt;
      } else if (input.compoundOnRollover && c < cycles) {
        currentPrincipal += netInt;
      } else if (c < cycles) {
        flows.push({ date: cycleEnd, amount: netInt, label: `Lãi cuối kỳ vòng ${c}` });
        totalPaidOutNetInt += netInt;
      } else {
        totalPaidOutNetInt += netInt;
      }

      const endVal =
        input.payoutMode === 'end_of_term' && input.compoundOnRollover && c < cycles
          ? currentPrincipal
          : currentPrincipal + (c === cycles && input.payoutMode === 'end_of_term' ? netInt : 0);

      timeline.push({
        periodLabel: `Kỳ hạn ${c} (${input.termMonths}T)`,
        date: cycleEnd,
        cashOutVnd: c === 1 ? roundVnd(input.principalVnd) : 0,
        cashInVnd: c === cycles ? endVal : input.compoundOnRollover ? 0 : netInt,
        netCashFlowVnd: c === cycles ? endVal : input.compoundOnRollover ? 0 : netInt,
        endingValueVnd: endVal,
        cumulativeProfitVnd: totalGrossInt - totalTax,
        note: `Lãi ròng kỳ: ${netInt.toLocaleString('vi-VN')} đ`,
      });

      cycleStart = cycleEnd;
    }

    const finalMaturityDate = cycleStart;
    const finalTerminalInflow =
      input.payoutMode === 'end_of_term'
        ? currentPrincipal +
          (cycles === 1 || !input.compoundOnRollover
            ? totalGrossInt - totalTax - (cycles > 1 ? totalPaidOutNetInt - (totalGrossInt - totalTax) : 0)
            : 0)
        : currentPrincipal;

    // Simpler exact final inflow calculation:
    // Total economic value = initial principal + totalNetInterest; subtract already-pushed interim payouts
    const totalNetInt = totalGrossInt - totalTax;
    const expectedValue = roundVnd(input.principalVnd) + totalNetInt;
    const alreadyPushedInflows = flows
      .filter((f) => f.amount > 0)
      .reduce((a, b) => a + b.amount, 0);
    const terminalAmount = expectedValue - alreadyPushedInflows;
    flows.push({
      date: finalMaturityDate,
      amount: terminalAmount,
      label: 'Tất toán gốc & lãi cuối kỳ',
    });

    const roiM = calculateROI(totalNetInt, roundVnd(input.principalVnd));
    const xirrM = calculateXIRR(flows);
    const years = Math.max(1 / 365, daysBetweenActual(input.startDate, finalMaturityDate) / 365);
    const cagrM = calculateCAGR(roundVnd(input.principalVnd), expectedValue, years);

    void finalTerminalInflow;
    return {
      totalGrossInt,
      totalTax,
      totalNetInt,
      expectedValue,
      finalMaturityDate,
      flows,
      timeline,
      roiM,
      xirrM,
      cagrM,
    };
  };

  const base = evalAtRate(input.annualRatePercent);
  const cons = evalAtRate(Math.max(0, input.annualRatePercent - 1));
  const opt = evalAtRate(input.annualRatePercent + 1);

  let earlyWithdrawInterestVnd: number | null = null;
  let earlyWithdrawTotalReceivedVnd: number | null = null;
  let earlyWithdrawInterestLossVnd: number | null = null;

  if (input.simulateEarlyWithdraw && input.earlyWithdrawDays > 0) {
    const grossEarly = roundVnd(
      (input.principalVnd * (Math.max(0, input.nonTermRatePercent) / 100) * input.earlyWithdrawDays) / 365
    );
    earlyWithdrawInterestVnd = roundVnd(grossEarly * (1 - taxRate));
    earlyWithdrawTotalReceivedVnd = roundVnd(input.principalVnd) + earlyWithdrawInterestVnd;
    earlyWithdrawInterestLossVnd = Math.max(0, base.totalNetInt - earlyWithdrawInterestVnd);
  }

  const scenarios: InvestmentScenarioSummary[] = [
    {
      id: 'conservative',
      label: 'Lãi suất -1%/năm',
      assumptionDetail: `Giả định ${Math.max(0, input.annualRatePercent - 1).toFixed(2)}%/năm`,
      totalCashOutVnd: roundVnd(input.principalVnd),
      expectedValueVnd: cons.expectedValue,
      netProfitVnd: cons.totalNetInt,
      roiPercent: cons.roiM.valuePercent !== null ? roundDecimal(cons.roiM.valuePercent, 2) : null,
      xirrPercent: cons.xirrM.valuePercent !== null ? roundDecimal(cons.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'base',
      label: 'Lãi suất bạn nhập',
      assumptionDetail: `${input.annualRatePercent.toFixed(2)}%/năm • ${cycles} chu kỳ`,
      totalCashOutVnd: roundVnd(input.principalVnd),
      expectedValueVnd: base.expectedValue,
      netProfitVnd: base.totalNetInt,
      roiPercent: base.roiM.valuePercent !== null ? roundDecimal(base.roiM.valuePercent, 2) : null,
      xirrPercent: base.xirrM.valuePercent !== null ? roundDecimal(base.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'optimistic',
      label: 'Lãi suất +1%/năm',
      assumptionDetail: `Giả định ${(input.annualRatePercent + 1).toFixed(2)}%/năm`,
      totalCashOutVnd: roundVnd(input.principalVnd),
      expectedValueVnd: opt.expectedValue,
      netProfitVnd: opt.totalNetInt,
      roiPercent: opt.roiM.valuePercent !== null ? roundDecimal(opt.roiM.valuePercent, 2) : null,
      xirrPercent: opt.xirrM.valuePercent !== null ? roundDecimal(opt.xirrM.valuePercent, 2) : null,
    },
  ];

  return {
    valid: true,
    errors,
    warnings,
    totalCashOutVnd: roundVnd(input.principalVnd),
    expectedValueVnd: base.expectedValue,
    grossProfitVnd: base.totalGrossInt,
    totalCostsAndTaxesVnd: base.totalTax,
    netProfitVnd: base.totalNetInt,
    roi: base.roiM,
    cagr: base.cagrM,
    xirr: base.xirrM,
    payback: calculateDatedPaybackPeriod(base.flows),
    scenarios,
    timeline: base.timeline,
    datedCashFlows: base.flows,
    totalGrossInterestVnd: base.totalGrossInt,
    totalTaxVnd: base.totalTax,
    totalNetInterestVnd: base.totalNetInt,
    maturityDate: base.finalMaturityDate,
    effectiveAnnualYieldPercent:
      base.xirrM.valuePercent !== null ? roundDecimal(base.xirrM.valuePercent, 2) : null,
    earlyWithdrawInterestVnd,
    earlyWithdrawTotalReceivedVnd,
    earlyWithdrawInterestLossVnd,
  };
}

// ============================================================================
// 5. BOND INVESTMENT ENGINE (Current Yield, YTM != Coupon, After-tax XIRR)
// ============================================================================

export interface BondInvestmentInput {
  bondType: 'corporate' | 'government';
  faceValueVnd: number; // Mệnh giá 1 trái phiếu (e.g. 100,000 VNĐ)
  purchasePriceVnd: number; // Giá mua thực tế 1 trái phiếu (có thể < hoặc > mệnh giá)
  quantity: number;
  couponRatePercent: number; // %/năm trên mệnh giá
  couponsPerYear: 1 | 2 | 4;
  purchaseDate: string;
  yearsToMaturity: number;
  buyFeePercent: number;
  couponTaxPercent: number; // Default 5% corporate, 0% government (Điều 24 Luật TNCN 109/2025)
  sellBeforeMaturity: boolean;
  earlyExitPriceVnd?: number;
  earlyExitYears?: number;
  sellTransferTaxPercent: number; // Default 0.1% if sold before maturity
}

export interface BondInvestmentResult extends BaseInvestmentResult {
  totalFaceValueVnd: number;
  annualGrossCouponVnd: number;
  currentYieldPercent: number;
  ytmGrossPercent: number | null;
  ytmNetAfterTaxPercent: number | null;
  totalGrossCouponsVnd: number;
  totalCouponTaxVnd: number;
  capitalGainOrLossVnd: number;
}

export function calculateBondInvestment(input: BondInvestmentInput): BondInvestmentResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (input.faceValueVnd <= 0 || input.purchasePriceVnd <= 0 || input.quantity <= 0) {
    errors.push('Mệnh giá, giá mua và số lượng trái phiếu phải lớn hơn 0.');
  }
  if (input.yearsToMaturity <= 0) {
    errors.push('Thời gian còn lại đến đáo hạn phải lớn hơn 0 năm.');
  }

  if (input.bondType === 'corporate') {
    warnings.push(
      'Trái phiếu doanh nghiệp có rủi ro tín dụng (khả năng thanh toán gốc/lãi của tổ chức phát hành) và rủi ro thanh khoản khi bán trước hạn.'
    );
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      totalCashOutVnd: 0,
      expectedValueVnd: 0,
      grossProfitVnd: 0,
      totalCostsAndTaxesVnd: 0,
      netProfitVnd: 0,
      roi: { valuePercent: null, valid: false },
      cagr: { valuePercent: null, valid: false },
      xirr: { valuePercent: null, valid: false },
      payback: { recovered: false, years: null, months: null, summaryLabel: 'Chưa hợp lệ' },
      scenarios: [],
      timeline: [],
      datedCashFlows: [],
      totalFaceValueVnd: 0,
      annualGrossCouponVnd: 0,
      currentYieldPercent: 0,
      ytmGrossPercent: null,
      ytmNetAfterTaxPercent: null,
      totalGrossCouponsVnd: 0,
      totalCouponTaxVnd: 0,
      capitalGainOrLossVnd: 0,
    };
  }

  const totalFaceValueVnd = roundVnd(input.faceValueVnd * input.quantity);
  const rawBuy = roundVnd(input.purchasePriceVnd * input.quantity);
  const buyFeeVnd = roundVnd((rawBuy * Math.max(0, input.buyFeePercent)) / 100);
  const totalCashOutVnd = rawBuy + buyFeeVnd;

  const annualGrossCouponVnd = roundVnd(
    (totalFaceValueVnd * Math.max(0, input.couponRatePercent)) / 100
  );
  const currentYieldPercent = roundDecimal(
    safeDivide(annualGrossCouponVnd, rawBuy, 0) * 100,
    2
  );

  const effectiveHoldYears =
    input.sellBeforeMaturity && input.earlyExitYears && input.earlyExitYears > 0
      ? Math.min(input.yearsToMaturity, input.earlyExitYears)
      : input.yearsToMaturity;

  const monthsPerCoupon = 12 / input.couponsPerYear;
  const totalCouponCount = Math.max(1, Math.round(effectiveHoldYears * input.couponsPerYear));
  const couponTaxRate = Math.max(0, input.couponTaxPercent) / 100;

  const grossCouponPerPeriod = annualGrossCouponVnd / input.couponsPerYear;
  const grossFutureInflows: Array<{ date: string; grossOrNetInflow: number }> = [];
  const netFutureInflows: Array<{ date: string; grossOrNetInflow: number }> = [];
  const datedCashFlows: DatedCashFlow[] = [
    { date: input.purchaseDate, amount: -totalCashOutVnd, label: 'Mua trái phiếu + phí' },
  ];
  const timeline: InvestmentTimelineRow[] = [];

  let totalGrossCouponsVnd = 0;
  let totalCouponTaxVnd = 0;
  let cumulativeNetCf = -totalCashOutVnd;

  const terminalGrossPrice = input.sellBeforeMaturity
    ? roundVnd((input.earlyExitPriceVnd ?? input.purchasePriceVnd) * input.quantity)
    : totalFaceValueVnd;
  const sellTaxVnd = input.sellBeforeMaturity
    ? roundVnd((terminalGrossPrice * Math.max(0, input.sellTransferTaxPercent)) / 100)
    : 0;
  const terminalNetPrincipal = terminalGrossPrice - sellTaxVnd;

  for (let i = 1; i <= totalCouponCount; i++) {
    const dt = addMonthsAnchored(input.purchaseDate, Math.round(i * monthsPerCoupon));
    const gCoup = roundVnd(grossCouponPerPeriod);
    const cTax = roundVnd(gCoup * couponTaxRate);
    const nCoup = gCoup - cTax;

    totalGrossCouponsVnd += gCoup;
    totalCouponTaxVnd += cTax;

    const isLast = i === totalCouponCount;
    const grossFlow = gCoup + (isLast ? terminalGrossPrice : 0);
    const netFlow = nCoup + (isLast ? terminalNetPrincipal : 0);

    grossFutureInflows.push({ date: dt, grossOrNetInflow: grossFlow });
    netFutureInflows.push({ date: dt, grossOrNetInflow: netFlow });
    datedCashFlows.push({
      date: dt,
      amount: netFlow,
      label: isLast
        ? input.sellBeforeMaturity
          ? 'Coupon cuối + Tiền bán trước hạn'
          : 'Coupon cuối + Đáo hạn mệnh giá'
        : `Trả lãi coupon kỳ ${i}`,
    });

    cumulativeNetCf += netFlow;
    timeline.push({
      periodLabel: `Kỳ ${i}`,
      date: dt,
      cashOutVnd: i === 1 ? totalCashOutVnd : 0,
      cashInVnd: netFlow,
      netCashFlowVnd: netFlow,
      endingValueVnd: isLast ? netFlow : totalFaceValueVnd,
      cumulativeProfitVnd: isLast ? cumulativeNetCf : cumulativeNetCf + totalFaceValueVnd,
      note: isLast ? 'Bao gồm hoàn gốc/bán' : 'Coupon sau thuế',
    });
  }

  const ytmGross = solveBondAnnualYtm(
    totalCashOutVnd,
    input.purchaseDate,
    grossFutureInflows,
    input.couponsPerYear
  );
  const ytmNet = solveBondAnnualYtm(
    totalCashOutVnd,
    input.purchaseDate,
    netFutureInflows,
    input.couponsPerYear
  );

  const totalNetCoupons = totalGrossCouponsVnd - totalCouponTaxVnd;
  const expectedValueVnd = totalNetCoupons + terminalNetPrincipal;
  const capitalGainOrLossVnd = terminalGrossPrice - rawBuy;
  const grossProfitVnd = totalGrossCouponsVnd + capitalGainOrLossVnd;
  const totalCostsAndTaxesVnd = buyFeeVnd + totalCouponTaxVnd + sellTaxVnd;
  const netProfitVnd = expectedValueVnd - totalCashOutVnd;

  const roi = calculateROI(netProfitVnd, totalCashOutVnd);
  const xirr = calculateXIRR(datedCashFlows);

  // Scenarios: Re-evaluate at -3% price (early exit discount), Base, +3% price (or yield shift)
  const makePriceScenario = (
    id: 'conservative' | 'base' | 'optimistic',
    label: string,
    mult: number
  ): InvestmentScenarioSummary => {
    const exitVal = id === 'base' ? terminalNetPrincipal : roundVnd(terminalNetPrincipal * mult);
    const expV = totalNetCoupons + exitVal;
    const prof = expV - totalCashOutVnd;
    const r = calculateROI(prof, totalCashOutVnd);
    const scFlows = datedCashFlows.map((f, idx) =>
      idx === datedCashFlows.length - 1 ? { ...f, amount: f.amount - terminalNetPrincipal + exitVal } : f
    );
    const x = calculateXIRR(scFlows);
    return {
      id,
      label,
      assumptionDetail:
        id === 'base'
          ? input.sellBeforeMaturity
            ? 'Bán trước hạn theo giá bạn nhập'
            : 'Nắm giữ đến ngày đáo hạn nhận đủ mệnh giá'
          : `Giá trị thu hồi gốc giả định ${mult < 1 ? '-5%' : '+3%'}`,
      totalCashOutVnd,
      expectedValueVnd: expV,
      netProfitVnd: prof,
      roiPercent: r.valuePercent !== null ? roundDecimal(r.valuePercent, 2) : null,
      xirrPercent: x.valuePercent !== null ? roundDecimal(x.valuePercent, 2) : null,
    };
  };

  return {
    valid: true,
    errors,
    warnings,
    totalCashOutVnd,
    expectedValueVnd,
    grossProfitVnd,
    totalCostsAndTaxesVnd,
    netProfitVnd,
    roi,
    cagr: {
      valuePercent: null,
      valid: false,
      warning: 'Trái phiếu có dòng tiền coupon định kỳ nên dùng YTM và XIRR thay cho CAGR.',
    },
    xirr,
    payback: calculateDatedPaybackPeriod(datedCashFlows),
    scenarios: [
      makePriceScenario('conservative', 'Thận trọng (Rủi ro chiết khấu bán sớm)', 0.95),
      makePriceScenario('base', 'Cơ sở (Đúng kế hoạch)', 1),
      makePriceScenario('optimistic', 'Tích cực (Bán chênh giá khi lãi suất giảm)', 1.03),
    ],
    timeline,
    datedCashFlows,
    totalFaceValueVnd,
    annualGrossCouponVnd,
    currentYieldPercent,
    ytmGrossPercent:
      ytmGross.nominalYtmPercent !== null ? roundDecimal(ytmGross.nominalYtmPercent, 2) : null,
    ytmNetAfterTaxPercent:
      ytmNet.nominalYtmPercent !== null ? roundDecimal(ytmNet.nominalYtmPercent, 2) : null,
    totalGrossCouponsVnd,
    totalCouponTaxVnd,
    capitalGainOrLossVnd,
  };
}

// ============================================================================
// 6. INVESTMENT FUNDS ENGINE (Open-Ended & ETF, DCA, Fee Drag, 2-Yr Exemption)
// ============================================================================

export interface FundInvestmentInput {
  fundType: 'open_ended' | 'etf';
  startDate: string;
  initialInvestmentVnd: number;
  monthlyContributionVnd: number;
  holdingMonths: number;
  initialNavVnd: number;
  expectedAnnualReturnPercent: number; // Gross return assumption BEFORE management fee
  buyFeePercent: number;
  annualManagementFeePercent: number;
  sellRedemptionFeePercent: number;
  sellTaxPercent: number; // 0% if open-ended held >= 24 months (Điều 43 Luật TNCN 109/2025), 0.1% otherwise
}

export interface FundInvestmentResult extends BaseInvestmentResult {
  totalUnitsAccumulated: number;
  endingNavVnd: number;
  totalBuyFeesVnd: number;
  estimatedManagementFeeDragVnd: number;
  redemptionFeeVnd: number;
  sellTaxVnd: number;
  netAnnualReturnAfterMgmtFeePercent: number;
}

export function calculateFundInvestment(input: FundInvestmentInput): FundInvestmentResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (input.initialInvestmentVnd <= 0 && input.monthlyContributionVnd <= 0) {
    errors.push('Cần nhập số tiền đầu tư ban đầu hoặc mức góp định kỳ hằng tháng > 0.');
  }
  if (input.holdingMonths <= 0 || input.holdingMonths > 480) {
    errors.push('Thời gian đầu tư phải từ 1 đến 480 tháng.');
  }
  if (input.initialNavVnd <= 0) {
    errors.push('Giá NAV khởi điểm phải lớn hơn 0.');
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      totalCashOutVnd: 0,
      expectedValueVnd: 0,
      grossProfitVnd: 0,
      totalCostsAndTaxesVnd: 0,
      netProfitVnd: 0,
      roi: { valuePercent: null, valid: false },
      cagr: { valuePercent: null, valid: false },
      xirr: { valuePercent: null, valid: false },
      payback: { recovered: false, years: null, months: null, summaryLabel: 'Chưa hợp lệ' },
      scenarios: [],
      timeline: [],
      datedCashFlows: [],
      totalUnitsAccumulated: 0,
      endingNavVnd: 0,
      totalBuyFeesVnd: 0,
      estimatedManagementFeeDragVnd: 0,
      redemptionFeeVnd: 0,
      sellTaxVnd: 0,
      netAnnualReturnAfterMgmtFeePercent: 0,
    };
  }

  if (input.fundType === 'open_ended' && input.holdingMonths >= 24 && input.sellTaxPercent === 0) {
    warnings.push(
      'Đang áp dụng miễn thuế TNCN chuyển nhượng chứng chỉ quỹ mở nắm giữ từ 2 năm trở lên theo Điều 43 Luật Thuế TNCN 109/2025/QH15 (bạn vẫn có thể sửa mức thuế nếu cần).'
    );
  }

  const months = Math.floor(input.holdingMonths);
  const buyFeeRate = Math.max(0, input.buyFeePercent) / 100;
  const mgmtFeeRate = Math.max(0, input.annualManagementFeePercent) / 100;
  const sellFeeRate = Math.max(0, input.sellRedemptionFeePercent) / 100;
  const sellTaxRate = Math.max(0, input.sellTaxPercent) / 100;

  const simulateAtGrossAnnualReturn = (grossAnnualReturnPct: number) => {
    const grossMonthlyR = Math.pow(1 + grossAnnualReturnPct / 100, 1 / 12) - 1;
    const netAnnualR = (1 + grossAnnualReturnPct / 100) * (1 - mgmtFeeRate) - 1;
    const netMonthlyR = Math.pow(Math.max(0.01, 1 + netAnnualR), 1 / 12) - 1;

    let navNet = input.initialNavVnd;
    let navGross = input.initialNavVnd;
    let unitsNet = 0;
    let unitsGrossNoFee = 0;
    let totalCashOut = 0;
    let totalBuyFees = 0;

    const flows: DatedCashFlow[] = [];
    const timeline: InvestmentTimelineRow[] = [];

    for (let m = 0; m < months; m++) {
      const dt = addMonthsAnchored(input.startDate, m);
      const contrib = (m === 0 ? Math.max(0, input.initialInvestmentVnd) : 0) + Math.max(0, input.monthlyContributionVnd);
      if (contrib > 0) {
        const fee = contrib * buyFeeRate;
        const netInvest = contrib - fee;
        unitsNet += netInvest / navNet;
        unitsGrossNoFee += contrib / navGross;
        totalCashOut += contrib;
        totalBuyFees += fee;
        flows.push({ date: dt, amount: -roundVnd(contrib), label: `Đầu tư tháng ${m + 1}` });
      }

      // Compound 1 month forward
      navNet *= 1 + netMonthlyR;
      navGross *= 1 + grossMonthlyR;

      if ((m + 1) % 12 === 0 || m === months - 1) {
        const endDt = addMonthsAnchored(input.startDate, m + 1);
        const curGrossVal = roundVnd(unitsNet * navNet);
        timeline.push({
          periodLabel: `Năm ${Math.ceil((m + 1) / 12)} (T${m + 1})`,
          date: endDt,
          cashOutVnd: roundVnd(totalCashOut),
          cashInVnd: 0,
          netCashFlowVnd: -roundVnd(totalCashOut),
          endingValueVnd: curGrossVal,
          cumulativeProfitVnd: curGrossVal - roundVnd(totalCashOut),
          note: `NAV: ${roundVnd(navNet).toLocaleString('vi-VN')} đ`,
        });
      }
    }

    const endDate = addMonthsAnchored(input.startDate, months);
    const grossPortfolioNetNav = roundVnd(unitsNet * navNet);
    const hypotheticalNoFeePortfolio = roundVnd(unitsGrossNoFee * navGross);
    const redemptionFee = roundVnd(grossPortfolioNetNav * sellFeeRate);
    const sellTax = roundVnd(grossPortfolioNetNav * sellTaxRate);
    const netProceeds = grossPortfolioNetNav - redemptionFee - sellTax;
    const totalOutRounded = roundVnd(totalCashOut);
    const netProfit = netProceeds - totalOutRounded;
    const mgmtDrag = Math.max(0, hypotheticalNoFeePortfolio - grossPortfolioNetNav - roundVnd(totalBuyFees));

    flows.push({ date: endDate, amount: netProceeds, label: 'Tất toán chứng chỉ quỹ ròng' });
    const roiM = calculateROI(netProfit, totalOutRounded);
    const xirrM = calculateXIRR(flows);
    const cagrM =
      input.monthlyContributionVnd <= 0
        ? calculateCAGR(totalOutRounded, Math.max(0, netProceeds), months / 12)
        : {
            valuePercent: null,
            valid: false,
            warning: 'Quỹ có góp vốn định kỳ DCA nên dùng XIRR để đo tỷ suất sinh lời thực.',
          };

    if (timeline.length > 0) {
      const last = timeline[timeline.length - 1];
      last.cashInVnd = netProceeds;
      last.endingValueVnd = netProceeds;
      last.cumulativeProfitVnd = netProfit;
      last.note = 'Giá trị ròng sau phí bán & thuế';
    }

    return {
      totalOutRounded,
      netProceeds,
      grossPortfolioNetNav,
      netProfit,
      totalBuyFees: roundVnd(totalBuyFees),
      mgmtDrag: roundVnd(mgmtDrag),
      redemptionFee,
      sellTax,
      unitsNet: roundDecimal(unitsNet, 4),
      navNet: roundVnd(navNet),
      netAnnualReturnPct: roundDecimal(netAnnualR * 100, 2),
      roiM,
      xirrM,
      cagrM,
      flows,
      timeline,
    };
  };

  const base = simulateAtGrossAnnualReturn(input.expectedAnnualReturnPercent);
  const cons = simulateAtGrossAnnualReturn(input.expectedAnnualReturnPercent - 3);
  const opt = simulateAtGrossAnnualReturn(input.expectedAnnualReturnPercent + 3);

  const scenarios: InvestmentScenarioSummary[] = [
    {
      id: 'conservative',
      label: 'Thận trọng (-3%/năm)',
      assumptionDetail: `Tỷ suất gộp giả định ${(input.expectedAnnualReturnPercent - 3).toFixed(1)}%/năm`,
      totalCashOutVnd: cons.totalOutRounded,
      expectedValueVnd: cons.netProceeds,
      netProfitVnd: cons.netProfit,
      roiPercent: cons.roiM.valuePercent !== null ? roundDecimal(cons.roiM.valuePercent, 2) : null,
      xirrPercent: cons.xirrM.valuePercent !== null ? roundDecimal(cons.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'base',
      label: 'Cơ sở (Mức bạn nhập)',
      assumptionDetail: `Tỷ suất gộp giả định ${input.expectedAnnualReturnPercent.toFixed(1)}%/năm`,
      totalCashOutVnd: base.totalOutRounded,
      expectedValueVnd: base.netProceeds,
      netProfitVnd: base.netProfit,
      roiPercent: base.roiM.valuePercent !== null ? roundDecimal(base.roiM.valuePercent, 2) : null,
      xirrPercent: base.xirrM.valuePercent !== null ? roundDecimal(base.xirrM.valuePercent, 2) : null,
    },
    {
      id: 'optimistic',
      label: 'Tích cực (+3%/năm)',
      assumptionDetail: `Tỷ suất gộp giả định ${(input.expectedAnnualReturnPercent + 3).toFixed(1)}%/năm`,
      totalCashOutVnd: opt.totalOutRounded,
      expectedValueVnd: opt.netProceeds,
      netProfitVnd: opt.netProfit,
      roiPercent: opt.roiM.valuePercent !== null ? roundDecimal(opt.roiM.valuePercent, 2) : null,
      xirrPercent: opt.xirrM.valuePercent !== null ? roundDecimal(opt.xirrM.valuePercent, 2) : null,
    },
  ];

  const totalCostsAndTaxesVnd =
    base.totalBuyFees + base.mgmtDrag + base.redemptionFee + base.sellTax;

  return {
    valid: true,
    errors,
    warnings,
    totalCashOutVnd: base.totalOutRounded,
    expectedValueVnd: base.netProceeds,
    grossProfitVnd: base.netProfit + totalCostsAndTaxesVnd,
    totalCostsAndTaxesVnd,
    netProfitVnd: base.netProfit,
    roi: base.roiM,
    cagr: base.cagrM,
    xirr: base.xirrM,
    payback: calculateDatedPaybackPeriod(base.flows),
    scenarios,
    timeline: base.timeline,
    datedCashFlows: base.flows,
    totalUnitsAccumulated: base.unitsNet,
    endingNavVnd: base.navNet,
    totalBuyFeesVnd: base.totalBuyFees,
    estimatedManagementFeeDragVnd: base.mgmtDrag,
    redemptionFeeVnd: base.redemptionFee,
    sellTaxVnd: base.sellTax,
    netAnnualReturnAfterMgmtFeePercent: base.netAnnualReturnPct,
  };
}

// ============================================================================
// 7. CUSTOM / BUSINESS ASSET ENGINE (Arbitrary Dated Cash Flows + XIRR)
// ============================================================================

export interface CustomCashFlowItem {
  id: string;
  date: string;
  label: string;
  direction: 'outflow' | 'inflow';
  amountVnd: number;
}

export interface CustomAssetInvestmentInput {
  projectName: string;
  cashFlows: CustomCashFlowItem[];
  exitTaxAndCostPercent: number; // Applied only on positive inflows if user specifies
}

export interface CustomAssetInvestmentResult extends BaseInvestmentResult {
  totalGrossInflowsVnd: number;
  totalExitCostsVnd: number;
}

export function calculateCustomAssetInvestment(
  input: CustomAssetInvestmentInput
): CustomAssetInvestmentResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const validItems = (input.cashFlows || []).filter(
    (cf) => cf.date && Number.isFinite(cf.amountVnd) && cf.amountVnd > 0
  );
  if (validItems.length < 2) {
    errors.push('Cần nhập ít nhất 2 dòng tiền có ngày và số tiền > 0 (gồm chi ra và thu về).');
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      warnings,
      totalCashOutVnd: 0,
      expectedValueVnd: 0,
      grossProfitVnd: 0,
      totalCostsAndTaxesVnd: 0,
      netProfitVnd: 0,
      roi: { valuePercent: null, valid: false },
      cagr: { valuePercent: null, valid: false },
      xirr: { valuePercent: null, valid: false },
      payback: { recovered: false, years: null, months: null, summaryLabel: 'Chưa hợp lệ' },
      scenarios: [],
      timeline: [],
      datedCashFlows: [],
      totalGrossInflowsVnd: 0,
      totalExitCostsVnd: 0,
    };
  }

  const sorted = [...validItems].sort((a, b) => a.date.localeCompare(b.date));
  const taxRate = Math.max(0, input.exitTaxAndCostPercent || 0) / 100;

  let totalCashOutVnd = 0;
  let totalGrossInflowsVnd = 0;
  let totalExitCostsVnd = 0;
  let cumNet = 0;

  const datedCashFlows: DatedCashFlow[] = [];
  const timeline: InvestmentTimelineRow[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    const amt = roundVnd(item.amountVnd);
    if (item.direction === 'outflow') {
      totalCashOutVnd += amt;
      cumNet -= amt;
      datedCashFlows.push({ date: item.date, amount: -amt, label: item.label || `Chi #${i + 1}` });
      timeline.push({
        periodLabel: item.label || `Chi #${i + 1}`,
        date: item.date,
        cashOutVnd: amt,
        cashInVnd: 0,
        netCashFlowVnd: -amt,
        endingValueVnd: 0,
        cumulativeProfitVnd: cumNet,
      });
    } else {
      const cost = roundVnd(amt * taxRate);
      const netIn = amt - cost;
      totalGrossInflowsVnd += amt;
      totalExitCostsVnd += cost;
      cumNet += netIn;
      datedCashFlows.push({ date: item.date, amount: netIn, label: item.label || `Thu #${i + 1}` });
      timeline.push({
        periodLabel: item.label || `Thu #${i + 1}`,
        date: item.date,
        cashOutVnd: 0,
        cashInVnd: netIn,
        netCashFlowVnd: netIn,
        endingValueVnd: netIn,
        cumulativeProfitVnd: cumNet,
        note: cost > 0 ? `Đã trừ thuế/phí ${cost.toLocaleString('vi-VN')} đ` : undefined,
      });
    }
  }

  const expectedValueVnd = totalGrossInflowsVnd - totalExitCostsVnd;
  const netProfitVnd = expectedValueVnd - totalCashOutVnd;
  const grossProfitVnd = totalGrossInflowsVnd - totalCashOutVnd;

  const roi = calculateROI(netProfitVnd, totalCashOutVnd);
  const xirr = calculateXIRR(datedCashFlows);
  if (xirr.warning) warnings.push(xirr.warning);
  if (!xirr.valid && xirr.error) warnings.push(`XIRR: ${xirr.error}`);

  const evalScaledInflows = (
    id: 'conservative' | 'base' | 'optimistic',
    label: string,
    mult: number
  ): InvestmentScenarioSummary => {
    const scFlows = datedCashFlows.map((f) =>
      f.amount > 0 ? { ...f, amount: roundVnd(f.amount * mult) } : f
    );
    const expV = scFlows.filter((f) => f.amount > 0).reduce((a, b) => a + b.amount, 0);
    const prof = expV - totalCashOutVnd;
    const r = calculateROI(prof, totalCashOutVnd);
    const x = calculateXIRR(scFlows);
    return {
      id,
      label,
      assumptionDetail:
        mult === 1
          ? 'Theo đúng dòng tiền bạn nhập'
          : `Dòng tiền thu về giả định ${mult < 1 ? '-15%' : '+15%'}`,
      totalCashOutVnd,
      expectedValueVnd: expV,
      netProfitVnd: prof,
      roiPercent: r.valuePercent !== null ? roundDecimal(r.valuePercent, 2) : null,
      xirrPercent: x.valuePercent !== null ? roundDecimal(x.valuePercent, 2) : null,
    };
  };

  return {
    valid: true,
    errors,
    warnings,
    totalCashOutVnd,
    expectedValueVnd,
    grossProfitVnd,
    totalCostsAndTaxesVnd: totalExitCostsVnd,
    netProfitVnd,
    roi,
    cagr: {
      valuePercent: null,
      valid: false,
      warning: 'Dự án kinh doanh / tài sản nhiều dòng tiền theo ngày nên sử dụng XIRR.',
    },
    xirr,
    payback: calculateDatedPaybackPeriod(datedCashFlows),
    scenarios: [
      evalScaledInflows('conservative', 'Thận trọng (-15% dòng tiền thu)', 0.85),
      evalScaledInflows('base', 'Cơ sở (Dòng tiền bạn nhập)', 1.0),
      evalScaledInflows('optimistic', 'Tích cực (+15% dòng tiền thu)', 1.15),
    ],
    timeline,
    datedCashFlows,
    totalGrossInflowsVnd,
    totalExitCostsVnd,
  };
}
