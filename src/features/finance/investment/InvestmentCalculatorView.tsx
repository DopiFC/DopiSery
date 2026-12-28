import React, { useMemo, useState } from 'react';
import {
  Coins,
  LineChart,
  Building2,
  PiggyBank,
  Landmark,
  PieChart,
  Briefcase,
  BarChart3,
  Layers,
  Table2,
  Scale,
  FileText,
  FileSpreadsheet,
  Download,
  Plus,
  Trash2,
  AlertTriangle,
  Info,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import {
  InvestmentAssetId,
  GoldInvestmentInput,
  StockInvestmentInput,
  RealEstateInvestmentInput,
  SavingsInvestmentInput,
  BondInvestmentInput,
  FundInvestmentInput,
  CustomAssetInvestmentInput,
  BaseInvestmentResult,
  calculateGoldInvestment,
  calculateStockInvestment,
  calculateRealEstateInvestment,
  calculateSavingsInvestment,
  calculateBondInvestment,
  calculateFundInvestment,
  calculateCustomAssetInvestment,
} from '../../../services/finance/investmentEngines';
import { DayCountBasis, formatViDate } from '../../../services/finance/actual365';
import { RepaymentMethodType } from '../../../services/finance/loanEngine';
import {
  GoldWeightUnit,
  TAX_FEE_CONFIG_LAST_UPDATED,
  getTaxRulesForAsset,
} from '../../../services/finance/taxFeeConfig';
import { formatCompactVnd, formatPercent, formatVnd } from '../../../services/finance/decimal';
import {
  FinanceReportPayload,
  MANDATORY_FINANCE_DISCLAIMER,
  exportFinanceReportToCsv,
  exportFinanceReportToExcel,
  exportFinanceReportToPdf,
} from '../../../services/finance/reportExportService';
import { ScenarioManagerBar } from '../shared/ScenarioManagerBar';
import { InvestmentCharts } from './InvestmentCharts';

type ResultTab = 'overview' | 'scenarios' | 'cashflows' | 'tax_rules';

interface InvestmentStateBundle {
  asset: InvestmentAssetId;
  gold: GoldInvestmentInput;
  stocks: StockInvestmentInput;
  real_estate: RealEstateInvestmentInput;
  savings: SavingsInvestmentInput;
  bonds: BondInvestmentInput;
  funds: FundInvestmentInput;
  custom: CustomAssetInvestmentInput;
}

const ASSET_TABS: Array<{
  id: InvestmentAssetId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'gold', label: 'Vàng', shortLabel: 'Vàng', icon: Coins },
  { id: 'stocks', label: 'Chứng khoán', shortLabel: 'Cổ phiếu', icon: LineChart },
  { id: 'real_estate', label: 'Bất động sản', shortLabel: 'BĐS', icon: Building2 },
  { id: 'savings', label: 'Tiết kiệm', shortLabel: 'Tiết kiệm', icon: PiggyBank },
  { id: 'bonds', label: 'Trái phiếu', shortLabel: 'Trái phiếu', icon: Landmark },
  { id: 'funds', label: 'Quỹ đầu tư', shortLabel: 'Quỹ/ETF', icon: PieChart },
  { id: 'custom', label: 'Kinh doanh / Khác', shortLabel: 'Khác', icon: Briefcase },
];

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addYearIso(iso: string, years: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y + years}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function createInitialState(): InvestmentStateBundle {
  const today = getTodayIso();
  return {
    asset: 'gold',
    gold: {
      goldType: 'Vàng nhẫn 9999',
      unit: 'luong',
      quantity: 2,
      buyPricePerUnitVnd: 85_000_000,
      expectedSellPricePerUnitVnd: 95_000_000,
      buyFeeType: 'fixed_vnd',
      buyFeeValue: 0,
      sellFeeType: 'fixed_vnd',
      sellFeeValue: 0,
      annualStorageCostVnd: 0,
      sellTaxPercent: 0,
      buyDate: today,
      holdingMonths: 12,
    },
    stocks: {
      ticker: 'FPT',
      mode: 'lots',
      lots: [
        { id: 'lot-1', date: today, shares: 1000, pricePerShareVnd: 100_000 },
        { id: 'lot-2', date: addYearIso(today, 0).replace(/-\d{2}-/, '-06-'), shares: 500, pricePerShareVnd: 112_000 },
      ],
      dcaStartDate: today,
      dcaInitialAmountVnd: 50_000_000,
      dcaMonthlyAmountVnd: 10_000_000,
      dcaMonths: 12,
      dcaInitialSharePriceVnd: 100_000,
      dcaMonthlyPriceGrowthPercent: 0.8,
      sellDate: addYearIso(today, 1),
      conservativeSellPriceVnd: 105_000,
      baseSellPriceVnd: 125_000,
      optimisticSellPriceVnd: 145_000,
      cashDividendPerShareVnd: 2000,
      cashDividendTaxPercent: 5,
      stockDividendRatioPercent: 10,
      buyFeePercent: 0.15,
      sellFeePercent: 0.15,
      sellTaxPercent: 0.1,
    },
    real_estate: {
      purchaseDate: today,
      purchasePriceVnd: 4_000_000_000,
      areaSqm: 75,
      useLoan: true,
      loanAmountVnd: 2_000_000_000,
      loanAnnualRatePercent: 9.0,
      loanTermMonths: 180,
      loanRepaymentMethod: 'annuity',
      buyBrokeragePercent: 1.0,
      notaryAndLegalFeeVnd: 15_000_000,
      registrationTaxPercent: 0.5,
      renovationCostVnd: 120_000_000,
      otherUpfrontCostVnd: 0,
      monthlyRentVnd: 18_000_000,
      vacancyRatePercent: 8.33,
      annualRentGrowthPercent: 3.0,
      monthlyManagementFeeVnd: 1_500_000,
      annualMaintenanceAndOpsVnd: 12_000_000,
      rentalTaxMode: 'vn_2026_individual',
      customRentalTaxPercent: 0,
      holdingYears: 5,
      expectedSalePriceVnd: 5_100_000_000,
      sellBrokeragePercent: 1.0,
      sellTransferTaxPercent: 2.0,
      otherSellCostVnd: 0,
    },
    savings: {
      principalVnd: 500_000_000,
      startDate: today,
      termMonths: 12,
      annualRatePercent: 5.8,
      dayCountBasis: 'actual_365',
      payoutMode: 'end_of_term',
      rolloverCycles: 2,
      compoundOnRollover: true,
      interestTaxPercent: 0,
      simulateEarlyWithdraw: true,
      earlyWithdrawDays: 180,
      nonTermRatePercent: 0.1,
    },
    bonds: {
      bondType: 'corporate',
      faceValueVnd: 100_000,
      purchasePriceVnd: 96_000,
      quantity: 2000,
      couponRatePercent: 9.5,
      couponsPerYear: 2,
      purchaseDate: today,
      yearsToMaturity: 3,
      buyFeePercent: 0.1,
      couponTaxPercent: 5.0,
      sellBeforeMaturity: false,
      earlyExitPriceVnd: 98_000,
      earlyExitYears: 2,
      sellTransferTaxPercent: 0.1,
    },
    funds: {
      fundType: 'open_ended',
      startDate: today,
      initialInvestmentVnd: 50_000_000,
      monthlyContributionVnd: 5_000_000,
      holdingMonths: 36,
      initialNavVnd: 20_000,
      expectedAnnualReturnPercent: 11.5,
      buyFeePercent: 0.5,
      annualManagementFeePercent: 1.5,
      sellRedemptionFeePercent: 0,
      sellTaxPercent: 0,
    },
    custom: {
      projectName: 'Dự án kinh doanh mô phỏng',
      exitTaxAndCostPercent: 0,
      cashFlows: [
        { id: 'c1', date: today, label: 'Đầu tư vốn ban đầu', direction: 'outflow', amountVnd: 300_000_000 },
        { id: 'c2', date: addYearIso(today, 1), label: 'Dòng tiền ròng năm 1', direction: 'inflow', amountVnd: 140_000_000 },
        { id: 'c3', date: addYearIso(today, 2), label: 'Dòng tiền ròng năm 2', direction: 'inflow', amountVnd: 160_000_000 },
        { id: 'c4', date: addYearIso(today, 3), label: 'Năm 3 + Giá trị thu hồi', direction: 'inflow', amountVnd: 220_000_000 },
      ],
    },
  };
}

export const InvestmentCalculatorView: React.FC = () => {
  const [state, setState] = useState<InvestmentStateBundle>(() => createInitialState());
  const [activeTab, setActiveTab] = useState<ResultTab>('overview');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const goldRes = useMemo(() => calculateGoldInvestment(state.gold), [state.gold]);
  const stockRes = useMemo(() => calculateStockInvestment(state.stocks), [state.stocks]);
  const reRes = useMemo(() => calculateRealEstateInvestment(state.real_estate), [state.real_estate]);
  const savingsRes = useMemo(() => calculateSavingsInvestment(state.savings), [state.savings]);
  const bondRes = useMemo(() => calculateBondInvestment(state.bonds), [state.bonds]);
  const fundRes = useMemo(() => calculateFundInvestment(state.funds), [state.funds]);
  const customRes = useMemo(() => calculateCustomAssetInvestment(state.custom), [state.custom]);

  const activeResult: BaseInvestmentResult = (() => {
    switch (state.asset) {
      case 'gold':
        return goldRes;
      case 'stocks':
        return stockRes;
      case 'real_estate':
        return reRes;
      case 'savings':
        return savingsRes;
      case 'bonds':
        return bondRes;
      case 'funds':
        return fundRes;
      case 'custom':
        return customRes;
    }
  })();

  const activeAssetLabel =
    ASSET_TABS.find((t) => t.id === state.asset)?.label || state.asset;
  const assetTaxRules = useMemo(() => getTaxRulesForAsset(state.asset), [state.asset]);

  const updateAssetState = <K extends Exclude<keyof InvestmentStateBundle, 'asset'>>(
    assetKey: K,
    patch: Partial<InvestmentStateBundle[K]>
  ) => {
    setState((prev) => ({
      ...prev,
      [assetKey]: { ...prev[assetKey], ...patch },
    }));
  };

  const buildReportPayload = (): FinanceReportPayload => {
    return {
      reportTitle: `BÁO CÁO ƯỚC TÍNH ĐẦU TƯ (${activeAssetLabel.toUpperCase()}) — DOPISERY FINANCE`,
      subtitle: `Phân tích lợi nhuận, thuế phí và dòng tiền theo kịch bản giả định`,
      inputSummary: [
        { label: 'Kênh tài sản', value: activeAssetLabel },
        { label: 'Tổng vốn bỏ ra', value: formatVnd(activeResult.totalCashOutVnd) },
        { label: 'Tổng thuế & chi phí', value: formatVnd(activeResult.totalCostsAndTaxesVnd) },
        { label: 'Thời gian hoàn vốn (ước tính)', value: activeResult.payback.summaryLabel },
      ],
      kpiSummary: [
        { label: 'Tổng tiền bỏ ra', value: formatVnd(activeResult.totalCashOutVnd) },
        { label: 'Giá trị dự kiến nhận về', value: formatVnd(activeResult.expectedValueVnd) },
        { label: 'Lợi nhuận ròng sau thuế & phí', value: formatVnd(activeResult.netProfitVnd) },
        {
          label: 'ROI (Tỷ suất sinh lời tổng)',
          value: activeResult.roi.valuePercent !== null ? formatPercent(activeResult.roi.valuePercent) : 'N/A',
        },
        {
          label: 'XIRR (Lãi suất thực theo ngày)',
          value:
            activeResult.xirr.valid && activeResult.xirr.valuePercent !== null
              ? `${activeResult.xirr.valuePercent.toFixed(2)}%/năm`
              : activeResult.xirr.error || 'Không hội tụ',
        },
        {
          label: 'CAGR (Bình quân năm một lần góp)',
          value:
            activeResult.cagr.valid && activeResult.cagr.valuePercent !== null
              ? `${activeResult.cagr.valuePercent.toFixed(2)}%/năm`
              : 'Dùng XIRR cho nhiều dòng tiền',
        },
      ],
      assumptions: [
        'Tất cả giá bán dự kiến, tỷ suất sinh lời và thuế/phí đều là giả định do người dùng tự nhập và điều chỉnh.',
        `Bảng thuế/phí tham chiếu đối chiếu theo quy định Việt Nam cập nhật ngày ${TAX_FEE_CONFIG_LAST_UPDATED}.`,
        'Không sử dụng giá thị trường giả và không cam kết lợi nhuận tương lai.',
      ],
      tables: [
        {
          title: 'So_sanh_kich_ban',
          headers: ['Kịch bản', 'Giả định', 'Vốn bỏ ra', 'Giá trị nhận', 'Lợi nhuận ròng', 'ROI %', 'XIRR %/năm'],
          rows: activeResult.scenarios.map((s) => [
            s.label,
            s.assumptionDetail,
            formatVnd(s.totalCashOutVnd),
            formatVnd(s.expectedValueVnd),
            formatVnd(s.netProfitVnd),
            s.roiPercent !== null ? `${s.roiPercent}%` : '—',
            s.xirrPercent !== null ? `${s.xirrPercent}%` : '—',
          ]),
        },
        {
          title: 'Dong_tien_theo_moc',
          headers: ['Mốc', 'Ngày', 'Chi ra', 'Thu về', 'Dòng tiền ròng', 'Giá trị cuối mốc', 'Ghi chú'],
          rows: activeResult.timeline.map((t) => [
            t.periodLabel,
            formatViDate(t.date),
            formatVnd(t.cashOutVnd),
            formatVnd(t.cashInVnd),
            formatVnd(t.netCashFlowVnd),
            formatVnd(t.endingValueVnd),
            t.note || '',
          ]),
        },
      ],
      fileBaseName: `DopiSery_BaoCao_DauTu_${state.asset}_${getTodayIso()}`,
    };
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setExportMessage(null);
    try {
      await exportFinanceReportToPdf(buildReportPayload());
      setExportMessage('Đã xuất báo cáo đầu tư PDF tiếng Việt thành công.');
    } catch (err) {
      setExportMessage(`Lỗi xuất PDF: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 7 Asset Class Selector Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-2 shadow-2xs">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {ASSET_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = state.asset === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setState((prev) => ({ ...prev, asset: tab.id }))}
                className={`flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#0B132B] to-[#1E3A8A] text-white shadow-sm'
                    : 'bg-slate-50/80 dark:bg-slate-800/50 text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Local Scenario Persistence */}
      <ScenarioManagerBar<InvestmentStateBundle>
        domain="investment"
        currentPayload={state}
        subType={state.asset}
        defaultNameHint={`${activeAssetLabel} (${formatCompactVnd(activeResult.totalCashOutVnd)})`}
        onLoadScenario={(payload) => {
          if (payload?.asset) setState(payload);
        }}
      />

      {/* Main 2-Column Investment Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Dedicated Form per Asset Class */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <h2 className="text-sm font-extrabold text-[#0B132B] dark:text-white">
              Thông số đầu tư: {activeAssetLabel}
            </h2>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
              Người dùng tự nhập
            </span>
          </div>

          {/* FORM 1: GOLD */}
          {state.asset === 'gold' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Loại vàng</label>
                  <select
                    value={state.gold.goldType}
                    onChange={(e) => updateAssetState('gold', { goldType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium"
                  >
                    <option value="Vàng nhẫn 9999">Vàng nhẫn trơn 9999</option>
                    <option value="Vàng miếng SJC">Vàng miếng SJC</option>
                    <option value="Vàng 24K">Vàng 24K / trang sức</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Đơn vị đo</label>
                  <select
                    value={state.gold.unit}
                    onChange={(e) => updateAssetState('gold', { unit: e.target.value as GoldWeightUnit })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium"
                  >
                    <option value="luong">Lượng / Cây (37,5g)</option>
                    <option value="chi">Chỉ (3,75g)</option>
                    <option value="phan">Phân (0,375g)</option>
                    <option value="gram">Gram (g)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Khối lượng mua ({state.gold.unit})
                  </label>
                  <input
                    type="number"
                    min={0.01}
                    step={0.5}
                    value={state.gold.quantity}
                    onChange={(e) => updateAssetState('gold', { quantity: Math.max(0, Number(e.target.value)) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Thời gian nắm giữ (tháng)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={state.gold.holdingMonths}
                    onChange={(e) =>
                      updateAssetState('gold', { holdingMonths: Math.max(1, Math.floor(Number(e.target.value))) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 text-[11px] text-amber-900 dark:text-amber-200">
                Quy đổi chính xác: <strong>{goldRes.luongTotal} lượng</strong> ={' '}
                <strong>{goldRes.chiTotal} chỉ</strong> = <strong>{goldRes.gramsTotal} gram</strong>.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Giá mua / 1 {state.gold.unit} (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500_000}
                    value={state.gold.buyPricePerUnitVnd}
                    onChange={(e) =>
                      updateAssetState('gold', { buyPricePerUnitVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Giá bán dự kiến / 1 {state.gold.unit}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500_000}
                    value={state.gold.expectedSellPricePerUnitVnd}
                    onChange={(e) =>
                      updateAssetState('gold', { expectedSellPricePerUnitVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phí mua (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    step={100_000}
                    value={state.gold.buyFeeValue}
                    onChange={(e) =>
                      updateAssetState('gold', {
                        buyFeeType: 'fixed_vnd',
                        buyFeeValue: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phí bán (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    step={100_000}
                    value={state.gold.sellFeeValue}
                    onChange={(e) =>
                      updateAssetState('gold', {
                        sellFeeType: 'fixed_vnd',
                        sellFeeValue: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Chi phí lưu giữ / năm (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100_000}
                    value={state.gold.annualStorageCostVnd}
                    onChange={(e) =>
                      updateAssetState('gold', { annualStorageCostVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Thuế bán vàng (%, mặc định 0%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={state.gold.sellTaxPercent}
                    onChange={(e) =>
                      updateAssetState('gold', { sellTaxPercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* FORM 2: STOCKS */}
          {state.asset === 'stocks' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Mã cổ phiếu</label>
                  <input
                    type="text"
                    value={state.stocks.ticker}
                    onChange={(e) => updateAssetState('stocks', { ticker: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phương thức mua</label>
                  <select
                    value={state.stocks.mode}
                    onChange={(e) => updateAssetState('stocks', { mode: e.target.value as 'lots' | 'dca' })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="lots">Mua theo từng đợt (giá vốn BQ)</option>
                    <option value="dca">Tích lũy định kỳ (DCA tháng)</option>
                  </select>
                </div>
              </div>

              {state.stocks.mode === 'lots' ? (
                <div className="space-y-2">
                  <div className="font-semibold text-slate-700 dark:text-slate-300">
                    Các đợt mua (Ngày • Số CP • Giá mua VNĐ)
                  </div>
                  {state.stocks.lots.map((lot, idx) => (
                    <div key={lot.id} className="grid grid-cols-12 gap-1.5 items-center">
                      <input
                        type="date"
                        value={lot.date}
                        onChange={(e) => {
                          const next = [...state.stocks.lots];
                          next[idx] = { ...lot, date: e.target.value };
                          updateAssetState('stocks', { lots: next });
                        }}
                        className="col-span-4 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                      />
                      <input
                        type="number"
                        min={1}
                        value={lot.shares}
                        onChange={(e) => {
                          const next = [...state.stocks.lots];
                          next[idx] = { ...lot, shares: Math.max(0, Number(e.target.value)) };
                          updateAssetState('stocks', { lots: next });
                        }}
                        placeholder="SL"
                        className="col-span-3 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold tabular-nums"
                      />
                      <input
                        type="number"
                        min={100}
                        step={500}
                        value={lot.pricePerShareVnd}
                        onChange={(e) => {
                          const next = [...state.stocks.lots];
                          next[idx] = { ...lot, pricePerShareVnd: Math.max(0, Number(e.target.value)) };
                          updateAssetState('stocks', { lots: next });
                        }}
                        placeholder="Giá"
                        className="col-span-4 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold tabular-nums"
                      />
                      <button
                        type="button"
                        disabled={state.stocks.lots.length <= 1}
                        onClick={() =>
                          updateAssetState('stocks', {
                            lots: state.stocks.lots.filter((l) => l.id !== lot.id),
                          })
                        }
                        className="col-span-1 text-rose-500 disabled:opacity-30 cursor-pointer flex justify-center"
                        aria-label="Xóa đợt mua"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateAssetState('stocks', {
                        lots: [
                          ...state.stocks.lots,
                          {
                            id: `lot-${Date.now()}`,
                            date: getTodayIso(),
                            shares: 500,
                            pricePerShareVnd: state.stocks.baseSellPriceVnd || 100_000,
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 font-bold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm lần mua bổ sung
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold mb-1">Vốn ban đầu (VNĐ)</label>
                    <input
                      type="number"
                      min={0}
                      step={5_000_000}
                      value={state.stocks.dcaInitialAmountVnd}
                      onChange={(e) =>
                        updateAssetState('stocks', { dcaInitialAmountVnd: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Mua thêm mỗi tháng</label>
                    <input
                      type="number"
                      min={0}
                      step={1_000_000}
                      value={state.stocks.dcaMonthlyAmountVnd}
                      onChange={(e) =>
                        updateAssetState('stocks', { dcaMonthlyAmountVnd: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Số tháng DCA</label>
                    <input
                      type="number"
                      min={1}
                      value={state.stocks.dcaMonths}
                      onChange={(e) =>
                        updateAssetState('stocks', { dcaMonths: Math.max(1, Math.floor(Number(e.target.value))) })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Giá CP khởi điểm</label>
                    <input
                      type="number"
                      min={100}
                      step={1000}
                      value={state.stocks.dcaInitialSharePriceVnd}
                      onChange={(e) =>
                        updateAssetState('stocks', { dcaInitialSharePriceVnd: Math.max(100, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Giá bán Thận trọng</label>
                  <input
                    type="number"
                    step={1000}
                    value={state.stocks.conservativeSellPriceVnd}
                    onChange={(e) =>
                      updateAssetState('stocks', { conservativeSellPriceVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Giá bán Cơ sở</label>
                  <input
                    type="number"
                    step={1000}
                    value={state.stocks.baseSellPriceVnd}
                    onChange={(e) =>
                      updateAssetState('stocks', { baseSellPriceVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-300 dark:border-blue-800 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Giá bán Tích cực</label>
                  <input
                    type="number"
                    step={1000}
                    value={state.stocks.optimisticSellPriceVnd}
                    onChange={(e) =>
                      updateAssetState('stocks', { optimisticSellPriceVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Ngày bán dự kiến</label>
                  <input
                    type="date"
                    value={state.stocks.sellDate}
                    onChange={(e) => updateAssetState('stocks', { sellDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Cổ tức tiền mặt (đ/CP)</label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={state.stocks.cashDividendPerShareVnd}
                    onChange={(e) =>
                      updateAssetState('stocks', { cashDividendPerShareVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Cổ tức bằng cổ phiếu (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={state.stocks.stockDividendRatioPercent}
                    onChange={(e) =>
                      updateAssetState('stocks', { stockDividendRatioPercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Thuế bán CP (%, TNCN 0.1%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.05}
                    value={state.stocks.sellTaxPercent}
                    onChange={(e) =>
                      updateAssetState('stocks', { sellTaxPercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phí mua / bán CTCK (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.05}
                    value={state.stocks.buyFeePercent}
                    onChange={(e) => {
                      const v = Math.max(0, Number(e.target.value));
                      updateAssetState('stocks', { buyFeePercent: v, sellFeePercent: v });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Thuế cổ tức tiền mặt (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={state.stocks.cashDividendTaxPercent}
                    onChange={(e) =>
                      updateAssetState('stocks', { cashDividendTaxPercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* FORM 3: REAL ESTATE */}
          {state.asset === 'real_estate' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Giá mua BĐS (VNĐ)</label>
                  <input
                    type="number"
                    step={100_000_000}
                    value={state.real_estate.purchasePriceVnd}
                    onChange={(e) =>
                      updateAssetState('real_estate', { purchasePriceVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Diện tích (m²)</label>
                  <input
                    type="number"
                    min={1}
                    value={state.real_estate.areaSqm}
                    onChange={(e) =>
                      updateAssetState('real_estate', { areaSqm: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 p-2.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-800/50 font-bold text-[#0B132B] dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.real_estate.useLoan}
                  onChange={(e) => updateAssetState('real_estate', { useLoan: e.target.checked })}
                />
                <span>Có sử dụng đòn bẩy vay ngân hàng (liên kết Loan Engine)</span>
              </label>

              {state.real_estate.useLoan && (
                <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Số tiền vay (VNĐ)</label>
                    <input
                      type="number"
                      step={50_000_000}
                      value={state.real_estate.loanAmountVnd}
                      onChange={(e) =>
                        updateAssetState('real_estate', { loanAmountVnd: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Lãi suất vay (%/năm)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={state.real_estate.loanAnnualRatePercent}
                      onChange={(e) =>
                        updateAssetState('real_estate', {
                          loanAnnualRatePercent: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Kỳ hạn vay (tháng)</label>
                    <input
                      type="number"
                      min={12}
                      value={state.real_estate.loanTermMonths}
                      onChange={(e) =>
                        updateAssetState('real_estate', {
                          loanTermMonths: Math.max(1, Math.floor(Number(e.target.value))),
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Phương thức trả nợ</label>
                    <select
                      value={state.real_estate.loanRepaymentMethod}
                      onChange={(e) =>
                        updateAssetState('real_estate', {
                          loanRepaymentMethod: e.target.value as RepaymentMethodType,
                        })
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                    >
                      <option value="annuity">Trả góp đều (PMT)</option>
                      <option value="declining_equal_principal">Gốc đều giảm dần</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Giá thuê / tháng (VNĐ)</label>
                  <input
                    type="number"
                    step={1_000_000}
                    value={state.real_estate.monthlyRentVnd}
                    onChange={(e) =>
                      updateAssetState('real_estate', { monthlyRentVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tỷ lệ trống phòng (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={state.real_estate.vacancyRatePercent}
                    onChange={(e) =>
                      updateAssetState('real_estate', { vacancyRatePercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phí quản lý / tháng</label>
                  <input
                    type="number"
                    step={100_000}
                    value={state.real_estate.monthlyManagementFeeVnd}
                    onChange={(e) =>
                      updateAssetState('real_estate', {
                        monthlyManagementFeeVnd: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Chi phí sửa chữa ban đầu</label>
                  <input
                    type="number"
                    step={10_000_000}
                    value={state.real_estate.renovationCostVnd}
                    onChange={(e) =>
                      updateAssetState('real_estate', { renovationCostVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số năm nắm giữ</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={state.real_estate.holdingYears}
                    onChange={(e) =>
                      updateAssetState('real_estate', {
                        holdingYears: Math.max(1, Math.floor(Number(e.target.value))),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Giá bán dự kiến (VNĐ)</label>
                  <input
                    type="number"
                    step={100_000_000}
                    value={state.real_estate.expectedSalePriceVnd}
                    onChange={(e) =>
                      updateAssetState('real_estate', { expectedSalePriceVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-300 dark:border-blue-800 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Thuế TNCN bán BĐS (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={state.real_estate.sellTransferTaxPercent}
                    onChange={(e) =>
                      updateAssetState('real_estate', {
                        sellTransferTaxPercent: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phí môi giới bán (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={state.real_estate.sellBrokeragePercent}
                    onChange={(e) =>
                      updateAssetState('real_estate', { sellBrokeragePercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* FORM 4: SAVINGS */}
          {state.asset === 'savings' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Số tiền gửi (VNĐ)</label>
                  <input
                    type="number"
                    step={10_000_000}
                    value={state.savings.principalVnd}
                    onChange={(e) =>
                      updateAssetState('savings', { principalVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lãi suất (%/năm)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={state.savings.annualRatePercent}
                    onChange={(e) =>
                      updateAssetState('savings', { annualRatePercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kỳ hạn (tháng)</label>
                  <input
                    type="number"
                    min={1}
                    value={state.savings.termMonths}
                    onChange={(e) =>
                      updateAssetState('savings', { termMonths: Math.max(1, Math.floor(Number(e.target.value))) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số chu kỳ tái tục</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={state.savings.rolloverCycles}
                    onChange={(e) =>
                      updateAssetState('savings', { rolloverCycles: Math.max(1, Math.floor(Number(e.target.value))) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phương thức nhận lãi</label>
                  <select
                    value={state.savings.payoutMode}
                    onChange={(e) =>
                      updateAssetState('savings', {
                        payoutMode: e.target.value as 'end_of_term' | 'monthly' | 'upfront',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="end_of_term">Nhận lãi cuối kỳ</option>
                    <option value="monthly">Nhận lãi hàng tháng</option>
                    <option value="upfront">Nhận lãi đầu kỳ</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Cơ sở tính ngày</label>
                  <select
                    value={state.savings.dayCountBasis}
                    onChange={(e) =>
                      updateAssetState('savings', { dayCountBasis: e.target.value as DayCountBasis })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="actual_365">Actual/365 (TT14/2017)</option>
                    <option value="periodic_equal">Định kỳ theo tháng</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.savings.compoundOnRollover}
                  onChange={(e) => updateAssetState('savings', { compoundOnRollover: e.target.checked })}
                />
                <span>Tự động nhập lãi vào gốc khi tái tục (lãi kép)</span>
              </label>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="font-bold text-slate-700 dark:text-slate-200">
                  Mô phỏng rút trước hạn (lãi không kỳ hạn)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] mb-1">Số ngày thực gửi</label>
                    <input
                      type="number"
                      min={1}
                      value={state.savings.earlyWithdrawDays}
                      onChange={(e) =>
                        updateAssetState('savings', {
                          simulateEarlyWithdraw: true,
                          earlyWithdrawDays: Math.max(1, Math.floor(Number(e.target.value))),
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] mb-1">LS không kỳ hạn (%/năm)</label>
                    <input
                      type="number"
                      min={0}
                      step={0.05}
                      value={state.savings.nonTermRatePercent}
                      onChange={(e) =>
                        updateAssetState('savings', { nonTermRatePercent: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FORM 5: BONDS */}
          {state.asset === 'bonds' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Loại trái phiếu</label>
                  <select
                    value={state.bonds.bondType}
                    onChange={(e) => {
                      const bType = e.target.value as 'corporate' | 'government';
                      updateAssetState('bonds', {
                        bondType: bType,
                        couponTaxPercent: bType === 'government' ? 0 : 5,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="corporate">Trái phiếu doanh nghiệp (Thuế lãi 5%)</option>
                    <option value="government">Trái phiếu Chính phủ (Miễn thuế lãi 0%)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số lượng trái phiếu</label>
                  <input
                    type="number"
                    min={1}
                    value={state.bonds.quantity}
                    onChange={(e) =>
                      updateAssetState('bonds', { quantity: Math.max(1, Math.floor(Number(e.target.value))) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Mệnh giá 1 TP (VNĐ)</label>
                  <input
                    type="number"
                    step={10_000}
                    value={state.bonds.faceValueVnd}
                    onChange={(e) =>
                      updateAssetState('bonds', { faceValueVnd: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Giá mua thực tế / TP</label>
                  <input
                    type="number"
                    step={1000}
                    value={state.bonds.purchasePriceVnd}
                    onChange={(e) =>
                      updateAssetState('bonds', { purchasePriceVnd: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-300 dark:border-blue-800 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lãi suất Coupon (%/năm)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={state.bonds.couponRatePercent}
                    onChange={(e) =>
                      updateAssetState('bonds', { couponRatePercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kỳ trả lãi / năm</label>
                  <select
                    value={state.bonds.couponsPerYear}
                    onChange={(e) =>
                      updateAssetState('bonds', { couponsPerYear: Number(e.target.value) as 1 | 2 | 4 })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value={1}>1 lần / năm</option>
                    <option value={2}>2 lần / năm (6 tháng)</option>
                    <option value={4}>4 lần / năm (Hàng quý)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số năm đến đáo hạn</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={state.bonds.yearsToMaturity}
                    onChange={(e) =>
                      updateAssetState('bonds', { yearsToMaturity: Math.max(0.5, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Thuế lãi coupon (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={state.bonds.couponTaxPercent}
                    onChange={(e) =>
                      updateAssetState('bonds', { couponTaxPercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* FORM 6: FUNDS */}
          {state.asset === 'funds' && (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Loại quỹ</label>
                  <select
                    value={state.funds.fundType}
                    onChange={(e) => {
                      const fType = e.target.value as 'open_ended' | 'etf';
                      updateAssetState('funds', {
                        fundType: fType,
                        sellTaxPercent: fType === 'open_ended' && state.funds.holdingMonths >= 24 ? 0 : 0.1,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="open_ended">Quỹ mở (Open-ended)</option>
                    <option value="etf">Quỹ hoán đổi danh mục (ETF)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Thời gian đầu tư (tháng)</label>
                  <input
                    type="number"
                    min={1}
                    value={state.funds.holdingMonths}
                    onChange={(e) => {
                      const m = Math.max(1, Math.floor(Number(e.target.value)));
                      updateAssetState('funds', {
                        holdingMonths: m,
                        sellTaxPercent: state.funds.fundType === 'open_ended' && m >= 24 ? 0 : 0.1,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Vốn đầu tư ban đầu (VNĐ)</label>
                  <input
                    type="number"
                    step={5_000_000}
                    value={state.funds.initialInvestmentVnd}
                    onChange={(e) =>
                      updateAssetState('funds', { initialInvestmentVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Góp định kỳ DCA / tháng</label>
                  <input
                    type="number"
                    step={1_000_000}
                    value={state.funds.monthlyContributionVnd}
                    onChange={(e) =>
                      updateAssetState('funds', { monthlyContributionVnd: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tỷ suất gộp giả định (%/năm)</label>
                  <input
                    type="number"
                    step={0.5}
                    value={state.funds.expectedAnnualReturnPercent}
                    onChange={(e) =>
                      updateAssetState('funds', { expectedAnnualReturnPercent: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-300 dark:border-blue-800 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phí quản lý quỹ (%/năm)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={state.funds.annualManagementFeePercent}
                    onChange={(e) =>
                      updateAssetState('funds', { annualManagementFeePercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phí mua / Phí bán CCQ (%)</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={state.funds.buyFeePercent}
                      onChange={(e) =>
                        updateAssetState('funds', { buyFeePercent: Math.max(0, Number(e.target.value)) })
                      }
                      aria-label="Phí mua %"
                      className="w-full px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={state.funds.sellRedemptionFeePercent}
                      onChange={(e) =>
                        updateAssetState('funds', {
                          sellRedemptionFeePercent: Math.max(0, Number(e.target.value)),
                        })
                      }
                      aria-label="Phí bán %"
                      className="w-full px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Thuế bán CCQ (%)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.05}
                    value={state.funds.sellTaxPercent}
                    onChange={(e) =>
                      updateAssetState('funds', { sellTaxPercent: Math.max(0, Number(e.target.value)) })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}

          {/* FORM 7: CUSTOM / BUSINESS */}
          {state.asset === 'custom' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Tên dự án / tài sản</label>
                <input
                  type="text"
                  value={state.custom.projectName}
                  onChange={(e) => updateAssetState('custom', { projectName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold"
                />
              </div>

              <div className="space-y-2">
                <div className="font-semibold text-slate-700 dark:text-slate-300">
                  Bảng dòng tiền theo ngày thực tế (Chi ra / Thu về)
                </div>
                {state.custom.cashFlows.map((cf, idx) => (
                  <div key={cf.id} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="date"
                      value={cf.date}
                      onChange={(e) => {
                        const next = [...state.custom.cashFlows];
                        next[idx] = { ...cf, date: e.target.value };
                        updateAssetState('custom', { cashFlows: next });
                      }}
                      className="col-span-4 px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                    />
                    <select
                      value={cf.direction}
                      onChange={(e) => {
                        const next = [...state.custom.cashFlows];
                        next[idx] = { ...cf, direction: e.target.value as 'outflow' | 'inflow' };
                        updateAssetState('custom', { cashFlows: next });
                      }}
                      className="col-span-3 px-1.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold"
                    >
                      <option value="outflow">Chi (-)</option>
                      <option value="inflow">Thu (+)</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      step={5_000_000}
                      value={cf.amountVnd}
                      onChange={(e) => {
                        const next = [...state.custom.cashFlows];
                        next[idx] = { ...cf, amountVnd: Math.max(0, Number(e.target.value)) };
                        updateAssetState('custom', { cashFlows: next });
                      }}
                      className="col-span-4 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={state.custom.cashFlows.length <= 2}
                      onClick={() =>
                        updateAssetState('custom', {
                          cashFlows: state.custom.cashFlows.filter((x) => x.id !== cf.id),
                        })
                      }
                      className="col-span-1 text-rose-500 disabled:opacity-30 cursor-pointer flex justify-center"
                      aria-label="Xóa dòng tiền"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateAssetState('custom', {
                      cashFlows: [
                        ...state.custom.cashFlows,
                        {
                          id: `c-${Date.now()}`,
                          date: addYearIso(getTodayIso(), 1),
                          label: `Dòng tiền #${state.custom.cashFlows.length + 1}`,
                          direction: 'inflow',
                          amountVnd: 100_000_000,
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 font-bold text-[#2563EB] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm dòng tiền mới
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: 3 Highlight Cards, KPIs, Exports & Analysis Tabs */}
        <div className="lg:col-span-7 space-y-4">
          {!activeResult.valid && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs">
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <AlertTriangle className="w-4 h-4" />
                Thông số đầu vào chưa hợp lệ:
              </div>
              <ul className="list-disc pl-5">
                {activeResult.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {activeResult.valid && (
            <>
              {/* 3 PROMINENT HIGHLIGHT CARDS */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-[#0B132B] text-white shadow-md">
                  <div className="text-[11px] text-slate-300 font-semibold">Tổng vốn bỏ ra</div>
                  <div className="text-xl font-extrabold tabular-nums mt-1">
                    {formatCompactVnd(activeResult.totalCashOutVnd)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                    {formatVnd(activeResult.totalCashOutVnd)}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4338CA] text-white shadow-md">
                  <div className="text-[11px] text-blue-100 font-semibold">Giá trị dự kiến nhận về</div>
                  <div className="text-xl font-extrabold tabular-nums mt-1">
                    {formatCompactVnd(activeResult.expectedValueVnd)}
                  </div>
                  <div className="text-[10px] text-blue-200 mt-0.5 tabular-nums">
                    {formatVnd(activeResult.expectedValueVnd)}
                  </div>
                </div>

                <div
                  className={`p-4 rounded-2xl text-white shadow-md ${
                    activeResult.netProfitVnd >= 0
                      ? 'bg-gradient-to-br from-emerald-600 to-teal-700'
                      : 'bg-gradient-to-br from-rose-600 to-red-700'
                  }`}
                >
                  <div className="text-[11px] text-white/90 font-semibold">
                    Lợi nhuận ròng (sau thuế & phí)
                  </div>
                  <div className="text-xl font-extrabold tabular-nums mt-1">
                    {activeResult.netProfitVnd >= 0 ? '+' : ''}
                    {formatCompactVnd(activeResult.netProfitVnd)}
                  </div>
                  <div className="text-[10px] text-white/80 mt-0.5 tabular-nums">
                    ROI:{' '}
                    {activeResult.roi.valuePercent !== null
                      ? formatPercent(activeResult.roi.valuePercent)
                      : 'N/A'}{' '}
                    • XIRR:{' '}
                    {activeResult.xirr.valid && activeResult.xirr.valuePercent !== null
                      ? `${activeResult.xirr.valuePercent.toFixed(2)}%/năm`
                      : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Warnings Banner */}
              {activeResult.warnings.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs space-y-1">
                  {activeResult.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Asset-Specific KPI Strip + Export Actions */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-[#0B132B] dark:text-white">
                    Chỉ số chuyên sâu — {activeAssetLabel}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isExportingPdf}
                      onClick={handleExportPdf}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B132B] hover:bg-slate-800 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isExportingPdf ? 'Đang xuất...' : 'PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportFinanceReportToExcel(buildReportPayload());
                        setExportMessage('Đã xuất Excel (.xlsx) thành công.');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportFinanceReportToCsv(buildReportPayload());
                        setExportMessage('Đã xuất CSV (UTF-8 BOM) thành công.');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                {exportMessage && (
                  <div className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{exportMessage}</span>
                  </div>
                )}

                {/* Asset-Specific Metric Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
                  {state.asset === 'gold' && (
                    <>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Điểm hòa vốn</div>
                        <div className="font-bold mt-0.5">{formatVnd(goldRes.breakEvenSellPricePerUnitVnd)}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Giá bán đạt +5% ROI</div>
                        <div className="font-bold text-emerald-600 mt-0.5">
                          {formatVnd(goldRes.targetPriceFor5PctRoiVnd)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Giá bán đạt +10% ROI</div>
                        <div className="font-bold text-emerald-700 mt-0.5">
                          {formatVnd(goldRes.targetPriceFor10PctRoiVnd)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Tổng phí & lưu giữ</div>
                        <div className="font-bold mt-0.5">{formatVnd(goldRes.totalCostsAndTaxesVnd)}</div>
                      </div>
                    </>
                  )}

                  {state.asset === 'stocks' && (
                    <>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Giá vốn bình quân</div>
                        <div className="font-bold mt-0.5">{formatVnd(stockRes.averageCostPerShareVnd)}/CP</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Tổng CP (sau cổ tức CP)</div>
                        <div className="font-bold mt-0.5">
                          {stockRes.totalSharesFinal.toLocaleString('vi-VN')} CP
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Cổ tức tiền mặt sau thuế</div>
                        <div className="font-bold text-emerald-600 mt-0.5">
                          {formatVnd(stockRes.netCashDividendsVnd)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Tổng thuế & phí GD</div>
                        <div className="font-bold text-rose-600 mt-0.5">
                          {formatVnd(stockRes.totalCostsAndTaxesVnd)}
                        </div>
                      </div>
                    </>
                  )}

                  {state.asset === 'real_estate' && (
                    <>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">NOI Năm 1 (chưa tính nợ)</div>
                        <div className="font-bold text-emerald-600 mt-0.5">
                          {formatCompactVnd(reRes.year1NoiVnd)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Gross / Net Yield (Cap Rate)</div>
                        <div className="font-bold mt-0.5">
                          {reRes.grossRentalYieldPercent}% / {reRes.capRatePercent}%
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Cash-on-Cash Năm 1</div>
                        <div className="font-bold text-blue-600 mt-0.5">{reRes.cashOnCashYear1Percent}%</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Dư nợ vay trừ lúc bán</div>
                        <div className="font-bold text-amber-600 mt-0.5">
                          {formatCompactVnd(reRes.remainingLoanBalanceAtSaleVnd)}
                        </div>
                      </div>
                    </>
                  )}

                  {state.asset === 'savings' && (
                    <>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Ngày đáo hạn cuối</div>
                        <div className="font-bold mt-0.5">{formatViDate(savingsRes.maturityDate)}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Lãi suất thực hiệu quả</div>
                        <div className="font-bold text-emerald-600 mt-0.5">
                          {savingsRes.effectiveAnnualYieldPercent ?? '—'}%/năm
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Lãi nếu rút trước hạn</div>
                        <div className="font-bold text-amber-600 mt-0.5">
                          {savingsRes.earlyWithdrawInterestVnd !== null
                            ? formatVnd(savingsRes.earlyWithdrawInterestVnd)
                            : '—'}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Thiệt hại lãi rút sớm</div>
                        <div className="font-bold text-rose-600 mt-0.5">
                          {savingsRes.earlyWithdrawInterestLossVnd !== null
                            ? `-${formatVnd(savingsRes.earlyWithdrawInterestLossVnd)}`
                            : '—'}
                        </div>
                      </div>
                    </>
                  )}

                  {state.asset === 'bonds' && (
                    <>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Current Yield</div>
                        <div className="font-bold mt-0.5">{bondRes.currentYieldPercent}%/năm</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">YTM trước thuế</div>
                        <div className="font-bold text-blue-600 mt-0.5">{bondRes.ytmGrossPercent ?? '—'}%/năm</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">YTM sau thuế</div>
                        <div className="font-bold text-emerald-600 mt-0.5">
                          {bondRes.ytmNetAfterTaxPercent ?? '—'}%/năm
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Tổng thuế coupon</div>
                        <div className="font-bold text-rose-600 mt-0.5">{formatVnd(bondRes.totalCouponTaxVnd)}</div>
                      </div>
                    </>
                  )}

                  {state.asset === 'funds' && (
                    <>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Số CCQ tích lũy</div>
                        <div className="font-bold mt-0.5">
                          {fundRes.totalUnitsAccumulated.toLocaleString('vi-VN')}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">NAV cuối kỳ dự kiến</div>
                        <div className="font-bold mt-0.5">{formatVnd(fundRes.endingNavVnd)}</div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Tỷ suất ròng sau phí QL</div>
                        <div className="font-bold text-emerald-600 mt-0.5">
                          {fundRes.netAnnualReturnAfterMgmtFeePercent}%/năm
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Tác động phí & thuế</div>
                        <div className="font-bold text-rose-600 mt-0.5">
                          {formatCompactVnd(fundRes.totalCostsAndTaxesVnd)}
                        </div>
                      </div>
                    </>
                  )}

                  {state.asset === 'custom' && (
                    <>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Tổng dòng tiền thu</div>
                        <div className="font-bold text-emerald-600 mt-0.5">
                          {formatCompactVnd(customRes.totalGrossInflowsVnd)}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">ROI tổng</div>
                        <div className="font-bold mt-0.5">
                          {customRes.roi.valuePercent !== null ? formatPercent(customRes.roi.valuePercent) : 'N/A'}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">XIRR theo ngày</div>
                        <div className="font-bold text-blue-600 mt-0.5">
                          {customRes.xirr.valid && customRes.xirr.valuePercent !== null
                            ? `${customRes.xirr.valuePercent.toFixed(2)}%/năm`
                            : 'Không hội tụ'}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <div className="text-[10px] text-slate-500">Thời gian hoàn vốn</div>
                        <div className="font-bold mt-0.5">{customRes.payback.summaryLabel}</div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Detail Analysis Tabs */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className="flex items-center gap-1 p-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
                  {(
                    [
                      { id: 'overview', label: 'Biểu đồ & Phân tích', icon: BarChart3 },
                      { id: 'scenarios', label: 'So sánh kịch bản', icon: Layers },
                      { id: 'cashflows', label: 'Dòng tiền chi tiết', icon: Table2 },
                      { id: 'tax_rules', label: 'Thuế & Phí tham chiếu', icon: Scale },
                    ] as Array<{ id: ResultTab; label: string; icon: React.ComponentType<{ className?: string }> }>
                  ).map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                          activeTab === t.id
                            ? 'bg-white dark:bg-slate-900 text-[#2563EB] dark:text-blue-400 shadow-xs border border-slate-200/80 dark:border-slate-700'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 sm:p-5">
                  {/* TAB 1: CHARTS + GOLD SENSITIVITY */}
                  {activeTab === 'overview' && (
                    <div className="space-y-5">
                      <InvestmentCharts result={activeResult} assetTitle={activeAssetLabel} />

                      {state.asset === 'gold' && goldRes.sensitivityRows.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
                            Ma trận nhạy cảm giá vàng (-10% đến +10%)
                          </h4>
                          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full text-xs text-right border-collapse min-w-[460px]">
                              <thead>
                                <tr className="bg-slate-100 dark:bg-slate-800 font-bold">
                                  <th className="py-2 px-3 text-left">Biến động giá bán</th>
                                  <th className="py-2 px-3">Giá bán / {state.gold.unit}</th>
                                  <th className="py-2 px-3">Lợi nhuận ròng</th>
                                  <th className="py-2 px-3">ROI %</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                                {goldRes.sensitivityRows.map((row) => (
                                  <tr
                                    key={row.deltaPercent}
                                    className={
                                      row.deltaPercent === 0 ? 'bg-blue-50/50 dark:bg-blue-950/30 font-semibold' : ''
                                    }
                                  >
                                    <td className="py-2 px-3 text-left">{row.label}</td>
                                    <td className="py-2 px-3">{formatVnd(row.sellPricePerUnitVnd)}</td>
                                    <td
                                      className={`py-2 px-3 font-bold ${
                                        row.netProfitVnd >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                      }`}
                                    >
                                      {row.netProfitVnd >= 0 ? '+' : ''}
                                      {formatVnd(row.netProfitVnd)}
                                    </td>
                                    <td className="py-2 px-3">
                                      {row.roiPercent !== null ? `${row.roiPercent}%` : '—'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: SCENARIOS */}
                  {activeTab === 'scenarios' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Bảng so sánh các kịch bản giả định (Thận trọng / Cơ sở / Tích cực). Đây là mô phỏng độ nhạy, không phải cam kết hay dự báo giá tài sản.
                      </p>
                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                        <table className="w-full text-xs text-right border-collapse min-w-[560px]">
                          <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800 font-bold">
                              <th className="py-2.5 px-3 text-left">Kịch bản</th>
                              <th className="py-2.5 px-3">Vốn bỏ ra</th>
                              <th className="py-2.5 px-3">Giá trị nhận</th>
                              <th className="py-2.5 px-3">Lợi nhuận ròng</th>
                              <th className="py-2.5 px-3">ROI</th>
                              <th className="py-2.5 px-3">XIRR/năm</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                            {activeResult.scenarios.map((sc) => (
                              <tr key={sc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td className="py-2.5 px-3 text-left">
                                  <div className="font-bold text-[#0B132B] dark:text-white">{sc.label}</div>
                                  <div className="text-[10px] text-slate-500">{sc.assumptionDetail}</div>
                                </td>
                                <td className="py-2.5 px-3">{formatCompactVnd(sc.totalCashOutVnd)}</td>
                                <td className="py-2.5 px-3 font-semibold">{formatCompactVnd(sc.expectedValueVnd)}</td>
                                <td
                                  className={`py-2.5 px-3 font-bold ${
                                    sc.netProfitVnd >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                  }`}
                                >
                                  {sc.netProfitVnd >= 0 ? '+' : ''}
                                  {formatCompactVnd(sc.netProfitVnd)}
                                </td>
                                <td className="py-2.5 px-3">
                                  {sc.roiPercent !== null ? `${sc.roiPercent}%` : '—'}
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-blue-600 dark:text-blue-400">
                                  {sc.xirrPercent !== null ? `${sc.xirrPercent}%` : '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: CASH FLOW TIMELINE */}
                  {activeTab === 'cashflows' && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                      <table className="w-full text-xs text-right border-collapse min-w-[600px]">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-800 font-bold">
                            <th className="py-2.5 px-3 text-left">Mốc</th>
                            <th className="py-2.5 px-3 text-left">Ngày</th>
                            <th className="py-2.5 px-3">Chi ra</th>
                            <th className="py-2.5 px-3">Thu về</th>
                            <th className="py-2.5 px-3">Giá trị tài sản</th>
                            <th className="py-2.5 px-3">Lãi/Lỗ lũy kế</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                          {activeResult.timeline.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-2 px-3 text-left">
                                <div className="font-semibold text-[#0B132B] dark:text-white">
                                  {row.periodLabel}
                                </div>
                                {row.note && <div className="text-[10px] text-slate-400">{row.note}</div>}
                              </td>
                              <td className="py-2 px-3 text-left whitespace-nowrap">{formatViDate(row.date)}</td>
                              <td className="py-2 px-3 text-rose-600">{formatVnd(row.cashOutVnd)}</td>
                              <td className="py-2 px-3 text-emerald-600">{formatVnd(row.cashInVnd)}</td>
                              <td className="py-2 px-3 font-medium">{formatVnd(row.endingValueVnd)}</td>
                              <td
                                className={`py-2 px-3 font-bold ${
                                  row.cumulativeProfitVnd >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                              >
                                {row.cumulativeProfitVnd >= 0 ? '+' : ''}
                                {formatVnd(row.cumulativeProfitVnd)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* TAB 4: AUDITABLE TAX & FEE CONFIGURATION TABLE */}
                  {activeTab === 'tax_rules' && (
                    <div className="space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span>
                          Ngày đối chiếu văn bản gần nhất: <strong>{TAX_FEE_CONFIG_LAST_UPDATED}</strong> (áp dụng cá nhân cư trú tại Việt Nam; tổ chức/doanh nghiệp áp dụng luật thuế TNDN riêng).
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {assetTaxRules.length === 0 ? (
                          <p className="text-slate-500 py-3">
                            Tài sản tùy chỉnh không gắn mức thuế cố định — bạn tự nhập tỷ lệ thuế/chi phí theo thực tế dự án.
                          </p>
                        ) : (
                          assetTaxRules.map((rule) => (
                            <div
                              key={rule.id}
                              className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-[#0B132B] dark:text-white">{rule.name}</span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    rule.status === 'verified_regulation'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                  }`}
                                >
                                  {rule.status === 'verified_regulation'
                                    ? 'Đã đối chiếu văn bản'
                                    : 'Tùy biểu phí / người dùng nhập'}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-700 dark:text-slate-300">
                                <strong>Cách tính:</strong> {rule.calculationBasis}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                <strong>Căn cứ:</strong> {rule.legalCitation} (Hiệu lực: {rule.effectiveDate})
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-400">{rule.notes}</p>
                              <a
                                href={rule.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                              >
                                <span>{rule.sourceTitle}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Mandatory Financial Disclaimer */}
          <div className="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>{MANDATORY_FINANCE_DISCLAIMER}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
