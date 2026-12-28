import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Download,
  FileSpreadsheet,
  FileText,
  BarChart3,
  Table2,
  ShieldAlert,
  FastForward,
  BookOpen,
  Plus,
  Trash2,
  AlertTriangle,
  Info,
  ExternalLink,
  CheckCircle2,
  Sliders,
} from 'lucide-react';
import {
  LoanInput,
  LoanPurposeType,
  InterestStructureType,
  RepaymentMethodType,
  GraceInterestMode,
  AffordabilityInput,
  PrepaymentSimulationInput,
  calculateLoanSchedule,
  calculateLoanAffordability,
  runLoanStressTests,
  simulateLoanPrepayment,
  createDefaultLoanFees,
} from '../../../services/finance/loanEngine';
import { DayCountBasis, PaymentFrequency, formatViDate } from '../../../services/finance/actual365';
import { formatCompactVnd, formatPercent, formatVnd } from '../../../services/finance/decimal';
import { BANKING_LEGAL_REFERENCES } from '../../../services/finance/taxFeeConfig';
import {
  FinanceReportPayload,
  MANDATORY_FINANCE_DISCLAIMER,
  exportFinanceReportToCsv,
  exportFinanceReportToExcel,
  exportFinanceReportToPdf,
} from '../../../services/finance/reportExportService';
import { ScenarioManagerBar } from '../shared/ScenarioManagerBar';
import { LoanCharts } from './LoanCharts';

type LoanResultTab = 'charts' | 'schedule' | 'dsr_stress' | 'prepayment' | 'methodology';

interface LoanScenarioBundle {
  input: LoanInput;
  affordability: AffordabilityInput;
  prepayment: PrepaymentSimulationInput;
}

const LOAN_PURPOSE_OPTIONS: Array<{ value: LoanPurposeType; label: string }> = [
  { value: 'home', label: 'Vay mua nhà / bất động sản' },
  { value: 'car', label: 'Vay mua ô tô' },
  { value: 'consumer', label: 'Vay tiêu dùng cá nhân' },
  { value: 'business', label: 'Vay kinh doanh / hộ kinh doanh' },
  { value: 'investment', label: 'Vay đầu tư tài sản' },
  { value: 'other', label: 'Khoản vay khác' },
];

const REPAYMENT_METHODS: Array<{ value: RepaymentMethodType; title: string; subtitle: string }> = [
  {
    value: 'declining_equal_principal',
    title: 'Gốc đều, dư nợ giảm dần',
    subtitle: 'Gốc trả đều từng kỳ, lãi giảm dần theo dư nợ còn lại',
  },
  {
    value: 'annuity',
    title: 'Trả góp đều (Niên kim PMT)',
    subtitle: 'Tổng gốc + lãi mỗi kỳ tương đương nhau trong kỳ lãi ổn định',
  },
  {
    value: 'bullet_principal',
    title: 'Trả lãi định kỳ, gốc cuối kỳ',
    subtitle: 'Trong kỳ chỉ trả lãi, toàn bộ gốc trả vào ngày đáo hạn',
  },
  {
    value: 'flat_rate',
    title: 'Lãi theo dư nợ ban đầu (Flat)',
    subtitle: 'Tính lãi trên gốc ban đầu — kèm quy đổi lãi dư nợ giảm dần',
  },
];

const DAY_COUNT_OPTIONS: Array<{ value: DayCountBasis; label: string; note: string }> = [
  {
    value: 'actual_365',
    label: 'Actual / 365 (Thông tư 14/2017/TT-NHNN)',
    note: 'Tính theo số ngày thực tế duy trì dư nợ chia 365 ngày',
  },
  {
    value: 'periodic_equal',
    label: 'Định kỳ đều (r_năm / số kỳ)',
    note: 'Mỗi kỳ dùng tỷ lệ r/12 (tháng), r/4 (quý) hoặc r (năm)',
  },
  {
    value: 'actual_360',
    label: 'Actual / 360 (Quy ước hợp đồng)',
    note: 'Số ngày thực tế trong kỳ chia 360',
  },
  {
    value: 'thirty_360',
    label: '30 / 360 (Quy ước chuẩn hóa 30 ngày/tháng)',
    note: 'Mỗi tháng tính 30 ngày, 1 năm tính 360 ngày',
  },
];

function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createInitialLoanInput(): LoanInput {
  return {
    principalVnd: 1_500_000_000,
    loanType: 'home',
    disbursementDate: getTodayIso(),
    termUnit: 'years',
    termMonths: 180,
    collateralValueVnd: 2_200_000_000,
    interestStructure: 'preferential_floating',
    fixedRatePercent: 8.5,
    preferentialRatePercent: 6.5,
    preferentialMonths: 12,
    postPreferentialRatePercent: 10.2,
    referenceRatePercent: 6.8,
    marginPercent: 3.4,
    adjustmentCycleMonths: 3,
    floorRatePercent: 6.0,
    capRatePercent: 14.0,
    rateStages: [
      { id: 'st-1', fromMonth: 1, toMonth: 12, annualRatePercent: 6.5 },
      { id: 'st-2', fromMonth: 13, toMonth: 24, annualRatePercent: 9.5 },
      { id: 'st-3', fromMonth: 25, toMonth: null, annualRatePercent: 10.5 },
    ],
    repaymentMethod: 'declining_equal_principal',
    paymentFrequency: 'monthly',
    dayCountBasis: 'actual_365',
    graceMonths: 0,
    graceInterestMode: 'pay_interest',
    fees: createDefaultLoanFees(),
    prepaymentFeePercent: 2.0,
    prepaymentMinFeeVnd: 0,
  };
}

export const LoanCalculatorView: React.FC = () => {
  const [input, setInput] = useState<LoanInput>(() => createInitialLoanInput());
  const [affordability, setAffordability] = useState<AffordabilityInput>({
    netMonthlyIncomeVnd: 45_000_000,
    monthlyLivingExpensesVnd: 14_000_000,
    otherMonthlyDebtPaymentsVnd: 0,
    otherPeriodicObligationsVnd: 0,
  });
  const [prepayment, setPrepayment] = useState<PrepaymentSimulationInput>({
    prepaymentType: 'partial',
    atPeriod: 24,
    prepaymentAmountVnd: 300_000_000,
    strategy: 'shorten_term',
    feeType: 'percent',
    feeValue: 2.0,
  });

  const [activeTab, setActiveTab] = useState<LoanResultTab>('charts');
  const [scheduleMode, setScheduleMode] = useState<'periodic' | 'annual'>('periodic');
  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');
  const [schedulePage, setSchedulePage] = useState(1);
  const [showAllScheduleRows, setShowAllScheduleRows] = useState(false);
  const [showFeesPanel, setShowFeesPanel] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);

  const result = useMemo(() => calculateLoanSchedule(input), [input]);
  const affordabilityResult = useMemo(
    () => calculateLoanAffordability(result, input.paymentFrequency, affordability),
    [result, input.paymentFrequency, affordability]
  );
  const stressRows = useMemo(
    () => runLoanStressTests(input, result, affordability),
    [input, result, affordability]
  );
  const prepayOptionA = useMemo(
    () => simulateLoanPrepayment(input, result, { ...prepayment, strategy: 'reduce_payment' }),
    [input, result, prepayment]
  );
  const prepayOptionB = useMemo(
    () => simulateLoanPrepayment(input, result, { ...prepayment, strategy: 'shorten_term' }),
    [input, result, prepayment]
  );
  const activePrepay = prepayment.strategy === 'reduce_payment' ? prepayOptionA : prepayOptionB;

  const filteredSchedule = useMemo(() => {
    return result.schedule.filter((r) => {
      if (filterFromDate && r.paymentDate < filterFromDate) return false;
      if (filterToDate && r.paymentDate > filterToDate) return false;
      return true;
    });
  }, [result.schedule, filterFromDate, filterToDate]);

  const rowsPerPage = 24;
  const totalSchedulePages = Math.max(1, Math.ceil(filteredSchedule.length / rowsPerPage));
  const safeSchedulePage = Math.min(schedulePage, totalSchedulePages);
  const visibleScheduleRows = showAllScheduleRows
    ? filteredSchedule
    : filteredSchedule.slice((safeSchedulePage - 1) * rowsPerPage, safeSchedulePage * rowsPerPage);

  const updateField = <K extends keyof LoanInput>(key: K, value: LoanInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const handleTermDisplayChange = (val: number) => {
    const clean = Math.max(1, Math.floor(val || 0));
    const months = input.termUnit === 'years' ? Math.min(480, clean * 12) : Math.min(480, clean);
    updateField('termMonths', months);
  };

  const termDisplayValue =
    input.termUnit === 'years' ? Math.max(1, Math.round(input.termMonths / 12)) : input.termMonths;

  const buildReportPayload = (): FinanceReportPayload => {
    const methodLabel =
      REPAYMENT_METHODS.find((m) => m.value === input.repaymentMethod)?.title || input.repaymentMethod;
    const basisLabel =
      DAY_COUNT_OPTIONS.find((d) => d.value === input.dayCountBasis)?.label || input.dayCountBasis;

    return {
      reportTitle: 'BÁO CÁO MÔ PHỎNG KHOẢN VAY — DOPISERY FINANCE',
      subtitle: `${LOAN_PURPOSE_OPTIONS.find((o) => o.value === input.loanType)?.label || 'Khoản vay'} • ${methodLabel}`,
      inputSummary: [
        { label: 'Số tiền vay', value: formatVnd(input.principalVnd) },
        { label: 'Ngày giải ngân', value: formatViDate(input.disbursementDate) },
        { label: 'Thời hạn vay', value: `${input.termMonths} tháng (${(input.termMonths / 12).toFixed(1)} năm)` },
        { label: 'Phương thức trả nợ', value: methodLabel },
        { label: 'Cơ sở tính lãi', value: basisLabel },
        {
          label: 'Tỷ lệ vay / TSBĐ (LTV)',
          value: result.ltvPercent !== null ? formatPercent(result.ltvPercent) : 'Không khai báo TSBĐ',
        },
        { label: 'Thời gian ân hạn gốc', value: `${input.graceMonths} tháng` },
      ],
      kpiSummary: [
        { label: 'Khoản trả kỳ đầu tiên', value: formatVnd(result.firstPeriodPaymentVnd) },
        { label: 'Khoản trả trung bình/kỳ', value: formatVnd(result.averagePeriodPaymentVnd) },
        {
          label: `Khoản trả cao nhất (Kỳ ${result.maxPaymentPeriodNumber})`,
          value: formatVnd(result.maxPeriodPaymentVnd),
        },
        { label: 'Tổng tiền gốc', value: formatVnd(result.totalPrincipalPaidVnd) },
        { label: 'Tổng tiền lãi', value: formatVnd(result.totalInterestPaidVnd) },
        { label: 'Tổng phí khoản vay', value: formatVnd(result.totalFeesVnd) },
        { label: 'Tổng số tiền phải thanh toán', value: formatVnd(result.totalAmountPayableVnd) },
        { label: 'Ngày thanh toán cuối cùng', value: formatViDate(result.finalPaymentDate) },
        {
          label: 'Lãi suất thực hiệu quả (XIRR)',
          value: result.effectiveAprXirrPercent !== null ? `${result.effectiveAprXirrPercent}%/năm` : 'N/A',
        },
        {
          label: 'Tỷ lệ nghĩa vụ nợ đỉnh (DSR tham khảo)',
          value:
            affordabilityResult.dsrPeakPercent !== null
              ? formatPercent(affordabilityResult.dsrPeakPercent)
              : 'Chưa nhập thu nhập',
        },
      ],
      assumptions: [
        'Các mức lãi suất, phí và kỳ hạn là thông số giả định do người dùng tự nhập, không phải biểu lãi suất công bố chính thức của ngân hàng.',
        'Lãi thực tế ngày áp dụng cơ sở Actual/365 theo Thông tư 14/2017/TT-NHNN (hoặc quy ước hợp đồng do người dùng chọn).',
        'Chỉ số DSR chỉ dùng tham khảo khả năng chi trả cá nhân, không phải phê duyệt tín dụng hay mô hình chấm điểm ngân hàng.',
      ],
      tables: [
        {
          title: 'Tong_hop_theo_nam',
          headers: ['Năm', 'Số kỳ', 'Dư nợ đầu năm', 'Tiền gốc', 'Tiền lãi', 'Phí', 'Tổng thanh toán', 'Dư nợ cuối năm'],
          rows: result.annualSummary.map((a) => [
            a.year,
            a.periodsCount,
            formatVnd(a.openingBalanceVnd),
            formatVnd(a.principalPaidVnd),
            formatVnd(a.interestPaidVnd),
            formatVnd(a.feePaidVnd),
            formatVnd(a.totalPaymentVnd),
            formatVnd(a.endingBalanceVnd),
          ]),
        },
        {
          title: 'Lich_tra_no_chi_tiet',
          headers: ['Kỳ', 'Ngày TT', 'LS %/năm', 'Dư nợ đầu kỳ', 'Tiền gốc', 'Tiền lãi', 'Phí', 'Tổng TT', 'Dư nợ cuối kỳ'],
          rows: result.schedule.map((r) => [
            r.period,
            formatViDate(r.paymentDate),
            `${r.annualRatePercent}%`,
            formatVnd(r.openingBalanceVnd),
            formatVnd(r.principalPaidVnd),
            formatVnd(r.interestPaidVnd),
            formatVnd(r.feePaidVnd),
            formatVnd(r.totalPaymentVnd),
            formatVnd(r.endingBalanceVnd),
          ]),
        },
      ],
      fileBaseName: `DopiSery_BaoCao_KhoanVay_${input.disbursementDate}`,
    };
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    setExportMessage(null);
    try {
      await exportFinanceReportToPdf(buildReportPayload());
      setExportMessage('Đã xuất báo cáo PDF tiếng Việt thành công.');
    } catch (err) {
      setExportMessage(
        `Lỗi xuất PDF: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportExcel = () => {
    exportFinanceReportToExcel(buildReportPayload());
    setExportMessage('Đã xuất bảng tính Excel (.xlsx) thành công.');
  };

  const handleExportCsv = () => {
    exportFinanceReportToCsv(buildReportPayload());
    setExportMessage('Đã xuất tệp CSV (UTF-8 BOM) thành công.');
  };

  const dsrColorClass =
    affordabilityResult.riskBand === 'comfortable'
      ? 'bg-emerald-500'
      : affordabilityResult.riskBand === 'moderate'
      ? 'bg-blue-500'
      : affordabilityResult.riskBand === 'stretched'
      ? 'bg-amber-500'
      : 'bg-rose-600';

  return (
    <div className="space-y-5">
      {/* Local Scenario Save / Load / Rename / Delete */}
      <ScenarioManagerBar<LoanScenarioBundle>
        domain="loan"
        currentPayload={{ input, affordability, prepayment }}
        subType={input.loanType}
        defaultNameHint={`Vay ${formatCompactVnd(input.principalVnd)} - ${input.termMonths}T`}
        onLoadScenario={(payload) => {
          if (payload?.input) setInput(payload.input);
          if (payload?.affordability) setAffordability(payload.affordability);
          if (payload?.prepayment) setPrepayment(payload.prepayment);
        }}
      />

      {/* Main Responsive 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Input Form Groups A -> G */}
        <div className="lg:col-span-5 space-y-4">
          {/* Group A: Loan Info */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h2 className="text-sm font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                  A
                </span>
                Thông tin khoản vay
              </h2>
              <span className="text-[11px] text-slate-400">Thông số do bạn nhập</span>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Số tiền vay (VNĐ)
                  </label>
                  <span className="text-xs font-bold text-[#2563EB] dark:text-blue-400 tabular-nums">
                    {formatCompactVnd(input.principalVnd)}
                  </span>
                </div>
                <input
                  type="number"
                  min={1_000_000}
                  step={10_000_000}
                  value={input.principalVnd}
                  onChange={(e) => updateField('principalVnd', Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-[#0B132B] dark:text-white tabular-nums focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[300_000_000, 500_000_000, 1_000_000_000, 1_500_000_000, 2_000_000_000, 3_000_000_000].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateField('principalVnd', preset)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          input.principalVnd === preset
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                        }`}
                      >
                        {formatCompactVnd(preset)}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Loại khoản vay
                  </label>
                  <select
                    value={input.loanType}
                    onChange={(e) => updateField('loanType', e.target.value as LoanPurposeType)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#0B132B] dark:text-white outline-none focus:border-blue-500"
                  >
                    {LOAN_PURPOSE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Ngày giải ngân
                  </label>
                  <input
                    type="date"
                    value={input.disbursementDate}
                    onChange={(e) => updateField('disbursementDate', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#0B132B] dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Thời hạn vay ({input.termMonths} tháng)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={input.termUnit === 'years' ? 40 : 480}
                      value={termDisplayValue}
                      onChange={(e) => handleTermDisplayChange(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-[#0B132B] dark:text-white tabular-nums outline-none focus:border-blue-500"
                    />
                    <select
                      value={input.termUnit}
                      onChange={(e) => updateField('termUnit', e.target.value as 'months' | 'years')}
                      className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <option value="years">Năm</option>
                      <option value="months">Tháng</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Giá trị TSBĐ (nếu có)
                    </label>
                    {result.ltvPercent !== null && (
                      <span
                        className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                          result.ltvPercent > 80
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }`}
                      >
                        LTV: {result.ltvPercent}%
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={50_000_000}
                    value={input.collateralValueVnd || 0}
                    onChange={(e) =>
                      updateField('collateralValueVnd', Math.max(0, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0B132B] dark:text-white tabular-nums outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Group B: Interest Rate Structure */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                B
              </span>
              Cấu trúc lãi suất (%/năm)
            </h2>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'fixed', label: 'Lãi cố định' },
                  { id: 'preferential_floating', label: 'Ưu đãi → Thả nổi' },
                  { id: 'floating_formula', label: 'Thả nổi theo công thức' },
                  { id: 'multi_stage', label: 'Nhiều giai đoạn' },
                ] as Array<{ id: InterestStructureType; label: string }>
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => updateField('interestStructure', mode.id)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer text-left ${
                    input.interestStructure === mode.id
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-[#2563EB] text-[#2563EB] dark:text-blue-300'
                      : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {input.interestStructure === 'fixed' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Lãi suất cố định suốt thời gian vay (%/năm)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={input.fixedRatePercent}
                  onChange={(e) => updateField('fixedRatePercent', Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-[#0B132B] dark:text-white tabular-nums outline-none focus:border-blue-500"
                />
              </div>
            )}

            {input.interestStructure === 'preferential_floating' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    LS ưu đãi (%/năm)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={input.preferentialRatePercent}
                    onChange={(e) =>
                      updateField('preferentialRatePercent', Math.max(0, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-[#0B132B] dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Số tháng ưu đãi
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={input.termMonths}
                    value={input.preferentialMonths}
                    onChange={(e) =>
                      updateField('preferentialMonths', Math.max(0, Math.floor(Number(e.target.value))))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-[#0B132B] dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    LS sau ưu đãi (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.1}
                    value={input.postPreferentialRatePercent}
                    onChange={(e) =>
                      updateField('postPreferentialRatePercent', Math.max(0, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold text-[#0B132B] dark:text-white tabular-nums"
                  />
                </div>
              </div>
            )}

            {input.interestStructure === 'floating_formula' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Lãi suất tham chiếu (%/năm)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={input.referenceRatePercent}
                      onChange={(e) =>
                        updateField('referenceRatePercent', Math.max(0, Number(e.target.value)))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0B132B] dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Biên độ cộng thêm (%)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      value={input.marginPercent}
                      onChange={(e) => updateField('marginPercent', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0B132B] dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Lãi suất sàn (%/năm, tùy chọn)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={input.floorRatePercent ?? ''}
                      onChange={(e) =>
                        updateField(
                          'floorRatePercent',
                          e.target.value === '' ? undefined : Math.max(0, Number(e.target.value))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0B132B] dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Lãi suất trần (%/năm, tùy chọn)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={input.capRatePercent ?? ''}
                      onChange={(e) =>
                        updateField(
                          'capRatePercent',
                          e.target.value === '' ? undefined : Math.max(0, Number(e.target.value))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0B132B] dark:text-white tabular-nums"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Chu kỳ điều chỉnh (tháng)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={input.adjustmentCycleMonths}
                      onChange={(e) =>
                        updateField('adjustmentCycleMonths', Math.max(1, Math.floor(Number(e.target.value))))
                      }
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0B132B] dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      Ngày ĐC đầu tiên (tùy chọn)
                    </label>
                    <input
                      type="date"
                      value={input.firstAdjustmentDate || ''}
                      onChange={(e) => updateField('firstAdjustmentDate', e.target.value || undefined)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-[#0B132B] dark:text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {input.interestStructure === 'multi_stage' && (
              <div className="space-y-2">
                {input.rateStages.map((stage, idx) => (
                  <div key={stage.id} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="number"
                      min={1}
                      value={stage.fromMonth}
                      onChange={(e) => {
                        const next = [...input.rateStages];
                        next[idx] = { ...stage, fromMonth: Math.max(1, Number(e.target.value)) };
                        updateField('rateStages', next);
                      }}
                      placeholder="Từ T"
                      aria-label="Từ tháng"
                      className="col-span-3 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                    />
                    <input
                      type="number"
                      min={1}
                      value={stage.toMonth ?? ''}
                      onChange={(e) => {
                        const next = [...input.rateStages];
                        next[idx] = {
                          ...stage,
                          toMonth: e.target.value === '' ? null : Math.max(1, Number(e.target.value)),
                        };
                        updateField('rateStages', next);
                      }}
                      placeholder="Đến hết"
                      aria-label="Đến tháng"
                      className="col-span-4 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                    />
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={stage.annualRatePercent}
                      onChange={(e) => {
                        const next = [...input.rateStages];
                        next[idx] = { ...stage, annualRatePercent: Math.max(0, Number(e.target.value)) };
                        updateField('rateStages', next);
                      }}
                      aria-label="Lãi suất %"
                      className="col-span-3 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                    />
                    <button
                      type="button"
                      disabled={input.rateStages.length <= 1}
                      onClick={() =>
                        updateField(
                          'rateStages',
                          input.rateStages.filter((s) => s.id !== stage.id)
                        )
                      }
                      className="col-span-2 p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer flex justify-center"
                      aria-label="Xóa giai đoạn"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const last = input.rateStages[input.rateStages.length - 1];
                    const nextFrom = (last?.toMonth || 24) + 1;
                    updateField('rateStages', [
                      ...input.rateStages,
                      {
                        id: `st-${Date.now()}`,
                        fromMonth: nextFrom,
                        toMonth: null,
                        annualRatePercent: last ? last.annualRatePercent + 1 : 10,
                      },
                    ]);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm giai đoạn lãi suất</span>
                </button>
              </div>
            )}
          </section>

          {/* Group C & D: Repayment Method, Frequency & Day-Count */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center">
                C–D
              </span>
              Phương thức trả nợ & Cơ sở tính lãi
            </h2>

            <div className="space-y-2">
              {REPAYMENT_METHODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => updateField('repaymentMethod', m.value)}
                  className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                    input.repaymentMethod === m.value
                      ? 'bg-blue-50/90 dark:bg-blue-950/50 border-[#2563EB]'
                      : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700/80 hover:border-blue-300'
                  }`}
                >
                  <div className="text-xs font-bold text-[#0B132B] dark:text-white">{m.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {m.subtitle}
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tần suất thanh toán
                </label>
                <select
                  value={input.paymentFrequency}
                  onChange={(e) => updateField('paymentFrequency', e.target.value as PaymentFrequency)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-white"
                >
                  <option value="monthly">Hàng tháng (12 kỳ/năm)</option>
                  <option value="quarterly">Hàng quý (4 kỳ/năm)</option>
                  <option value="yearly">Hàng năm (1 kỳ/năm)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Cơ sở tính lãi
                </label>
                <select
                  value={input.dayCountBasis}
                  onChange={(e) => updateField('dayCountBasis', e.target.value as DayCountBasis)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-white"
                >
                  {DAY_COUNT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Group E & F: Grace Period & Fees */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <span className="w-6 h-6 rounded-lg bg-amber-600 text-white text-xs font-bold flex items-center justify-center">
                E–F
              </span>
              Ân hạn gốc & Phí khoản vay
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Số tháng ân hạn gốc
                </label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, input.termMonths - 1)}
                  value={input.graceMonths}
                  onChange={(e) =>
                    updateField('graceMonths', Math.max(0, Math.floor(Number(e.target.value))))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-[#0B132B] dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Lãi trong thời gian ân hạn
                </label>
                <select
                  value={input.graceInterestMode}
                  disabled={input.graceMonths === 0}
                  onChange={(e) => updateField('graceInterestMode', e.target.value as GraceInterestMode)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-white disabled:opacity-50"
                >
                  <option value="pay_interest">Vẫn trả lãi định kỳ</option>
                  <option value="defer_interest_no_cap">Hoãn lãi (không nhập gốc)</option>
                  <option value="capitalize_interest">Cộng dồn lãi vào gốc</option>
                </select>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowFeesPanel((v) => !v)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Sliders className="w-3.5 h-3.5 text-[#2563EB]" />
                  Cấu hình các khoản phí (đang bật {input.fees.filter((f) => f.enabled).length}/{input.fees.length})
                </span>
                <span className="text-[#2563EB]">{showFeesPanel ? 'Thu gọn' : 'Tùy chỉnh'}</span>
              </button>

              {showFeesPanel && (
                <div className="mt-2.5 space-y-2">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Chỉ bật các khoản phí thực sự có trong hợp đồng của bạn. Mặc định tất cả đều tắt (0 đ).
                  </p>
                  {input.fees.map((fee, idx) => (
                    <div
                      key={fee.id}
                      className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/70 space-y-2"
                    >
                      <label className="flex items-center gap-2 text-xs font-semibold text-[#0B132B] dark:text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={fee.enabled}
                          onChange={(e) => {
                            const next = [...input.fees];
                            next[idx] = { ...fee, enabled: e.target.checked };
                            updateField('fees', next);
                          }}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        <span>{fee.name}</span>
                      </label>
                      {fee.enabled && (
                        <div className="grid grid-cols-3 gap-1.5">
                          <select
                            value={fee.timing}
                            onChange={(e) => {
                              const next = [...input.fees];
                              next[idx] = { ...fee, timing: e.target.value as 'upfront' | 'periodic' };
                              updateField('fees', next);
                            }}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                          >
                            <option value="upfront">Một lần</option>
                            <option value="periodic">Định kỳ</option>
                          </select>
                          <select
                            value={fee.calcType}
                            onChange={(e) => {
                              const next = [...input.fees];
                              next[idx] = {
                                ...fee,
                                calcType: e.target.value as
                                  | 'percent_principal'
                                  | 'percent_balance'
                                  | 'fixed_vnd',
                              };
                              updateField('fees', next);
                            }}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                          >
                            <option value="fixed_vnd">VNĐ cố định</option>
                            <option value="percent_principal">% Gốc vay</option>
                            <option value="percent_balance">% Dư nợ</option>
                          </select>
                          <input
                            type="number"
                            min={0}
                            step={fee.calcType === 'fixed_vnd' ? 100_000 : 0.05}
                            value={fee.value}
                            onChange={(e) => {
                              const next = [...input.fees];
                              next[idx] = { ...fee, value: Math.max(0, Number(e.target.value)) };
                              updateField('fees', next);
                            }}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold tabular-nums"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Group G: Affordability (DSR) Inputs */}
          <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <span className="w-6 h-6 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold flex items-center justify-center">
                G
              </span>
              Thu nhập & Nghĩa vụ tài chính (tính DSR)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Thu nhập ròng / tháng (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1_000_000}
                  value={affordability.netMonthlyIncomeVnd}
                  onChange={(e) =>
                    setAffordability((p) => ({ ...p, netMonthlyIncomeVnd: Math.max(0, Number(e.target.value)) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Chi phí sinh hoạt / tháng
                </label>
                <input
                  type="number"
                  min={0}
                  step={1_000_000}
                  value={affordability.monthlyLivingExpensesVnd}
                  onChange={(e) =>
                    setAffordability((p) => ({
                      ...p,
                      monthlyLivingExpensesVnd: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Khoản vay khác đang trả / tháng
                </label>
                <input
                  type="number"
                  min={0}
                  step={500_000}
                  value={affordability.otherMonthlyDebtPaymentsVnd}
                  onChange={(e) =>
                    setAffordability((p) => ({
                      ...p,
                      otherMonthlyDebtPaymentsVnd: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Nghĩa vụ định kỳ khác / tháng
                </label>
                <input
                  type="number"
                  min={0}
                  step={500_000}
                  value={affordability.otherPeriodicObligationsVnd}
                  onChange={(e) =>
                    setAffordability((p) => ({
                      ...p,
                      otherPeriodicObligationsVnd: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                />
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Results, KPIs, Export & Analysis Tabs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Validation Errors */}
          {!result.valid && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Thông số khoản vay chưa hợp lệ:
              </div>
              <ul className="list-disc pl-5">
                {result.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings (e.g. Flat Rate disclosure) */}
          {result.valid && result.warnings.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Top Hero Summary KPIs + Export Actions */}
          {result.valid && (
            <>
              <div className="rounded-3xl bg-gradient-to-br from-[#0B132B] via-[#13224A] to-[#1D3570] text-white p-5 sm:p-6 shadow-xl shadow-slate-900/15 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-blue-300">
                      Kết quả ước tính khoản vay ({result.totalPeriods} kỳ thanh toán)
                    </span>
                    <div className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-0.5">
                      {formatVnd(result.firstPeriodPaymentVnd)}
                      <span className="text-xs font-medium text-slate-300 ml-2">kỳ đầu tiên</span>
                    </div>
                  </div>

                  {/* Export Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isExportingPdf}
                      onClick={handleExportPdf}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isExportingPdf ? 'Đang xuất...' : 'PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportExcel}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/90 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                {exportMessage && (
                  <div className="text-xs bg-white/15 border border-white/20 rounded-xl px-3 py-1.5 text-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{exportMessage}</span>
                  </div>
                )}

                {/* 10 Overview KPI Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
                    <div className="text-[10px] text-slate-300">Số tiền vay</div>
                    <div className="font-bold text-white mt-0.5 tabular-nums">
                      {formatCompactVnd(result.principalVnd)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
                    <div className="text-[10px] text-slate-300">Trung bình / kỳ</div>
                    <div className="font-bold text-white mt-0.5 tabular-nums">
                      {formatCompactVnd(result.averagePeriodPaymentVnd)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
                    <div className="text-[10px] text-slate-300">
                      Cao nhất (Kỳ {result.maxPaymentPeriodNumber})
                    </div>
                    <div className="font-bold text-amber-300 mt-0.5 tabular-nums">
                      {formatCompactVnd(result.maxPeriodPaymentVnd)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
                    <div className="text-[10px] text-slate-300">Tổng tiền lãi</div>
                    <div className="font-bold text-amber-300 mt-0.5 tabular-nums">
                      {formatCompactVnd(result.totalInterestPaidVnd)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/10 border border-white/10">
                    <div className="text-[10px] text-slate-300">Tổng thanh toán</div>
                    <div className="font-bold text-emerald-300 mt-0.5 tabular-nums">
                      {formatCompactVnd(result.totalAmountPayableVnd)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-1 border-t border-white/10 tabular-nums">
                  <span>Tổng gốc: <strong className="text-white">{formatVnd(result.totalPrincipalPaidVnd)}</strong></span>
                  <span>Tổng phí: <strong className="text-white">{formatVnd(result.totalFeesVnd)}</strong></span>
                  <span>Đáo hạn: <strong className="text-white">{formatViDate(result.finalPaymentDate)}</strong></span>
                  {result.effectiveAprXirrPercent !== null && (
                    <span>
                      LS thực (XIRR):{' '}
                      <strong className="text-emerald-300">{result.effectiveAprXirrPercent}%/năm</strong>
                    </span>
                  )}
                  {result.flatToDecliningEquivalentRatePercent !== null && (
                    <span>
                      Quy đổi dư nợ giảm dần:{' '}
                      <strong className="text-amber-300">
                        ~{result.flatToDecliningEquivalentRatePercent}%/năm
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Analysis Tabs */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xs">
                <div className="flex items-center gap-1 p-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
                  {(
                    [
                      { id: 'charts', label: 'Biểu đồ', icon: BarChart3 },
                      { id: 'schedule', label: 'Lịch trả nợ', icon: Table2 },
                      { id: 'dsr_stress', label: 'DSR & Stress Test', icon: ShieldAlert },
                      { id: 'prepayment', label: 'Trả nợ trước hạn', icon: FastForward },
                      { id: 'methodology', label: 'Cách tính & Pháp lý', icon: BookOpen },
                    ] as Array<{ id: LoanResultTab; label: string; icon: React.ComponentType<{ className?: string }> }>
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
                  {/* TAB 1: CHARTS */}
                  {activeTab === 'charts' && <LoanCharts result={result} />}

                  {/* TAB 2: AMORTIZATION SCHEDULE */}
                  {activeTab === 'schedule' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => setScheduleMode('periodic')}
                            className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                              scheduleMode === 'periodic'
                                ? 'bg-white dark:bg-slate-900 text-[#2563EB] shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Theo từng kỳ ({result.schedule.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setScheduleMode('annual')}
                            className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                              scheduleMode === 'annual'
                                ? 'bg-white dark:bg-slate-900 text-[#2563EB] shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            Tổng hợp theo năm ({result.annualSummary.length})
                          </button>
                        </div>

                        {scheduleMode === 'periodic' && (
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <input
                              type="date"
                              value={filterFromDate}
                              onChange={(e) => {
                                setFilterFromDate(e.target.value);
                                setSchedulePage(1);
                              }}
                              aria-label="Lọc từ ngày"
                              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                            />
                            <span className="text-slate-400">→</span>
                            <input
                              type="date"
                              value={filterToDate}
                              onChange={(e) => {
                                setFilterToDate(e.target.value);
                                setSchedulePage(1);
                              }}
                              aria-label="Lọc đến ngày"
                              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                            />
                            {(filterFromDate || filterToDate) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFilterFromDate('');
                                  setFilterToDate('');
                                }}
                                className="text-[#2563EB] font-semibold hover:underline cursor-pointer"
                              >
                                Xóa lọc
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                        {scheduleMode === 'periodic' ? (
                          <table className="w-full text-xs text-right border-collapse min-w-[740px]">
                            <thead>
                              <tr className="bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                                <th className="py-2.5 px-2.5 text-center">Kỳ</th>
                                <th className="py-2.5 px-2.5 text-left">Ngày TT</th>
                                <th className="py-2.5 px-2.5">Dư nợ đầu kỳ</th>
                                <th className="py-2.5 px-2.5">Tiền gốc</th>
                                <th className="py-2.5 px-2.5">Tiền lãi</th>
                                <th className="py-2.5 px-2.5">Phí</th>
                                <th className="py-2.5 px-2.5">Tổng thanh toán</th>
                                <th className="py-2.5 px-2.5">Dư nợ cuối kỳ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                              {visibleScheduleRows.map((row) => (
                                <tr
                                  key={row.period}
                                  className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40"
                                >
                                  <td className="py-2 px-2.5 text-center font-bold text-slate-600 dark:text-slate-300">
                                    {row.period}
                                    {row.isGracePeriod && (
                                      <span className="ml-1 text-[9px] px-1 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                        ÂH
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-2.5 text-left text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    <div>{formatViDate(row.paymentDate)}</div>
                                    <div className="text-[10px] text-slate-400">
                                      {row.annualRatePercent}% • {row.daysInPeriod}d
                                    </div>
                                  </td>
                                  <td className="py-2 px-2.5">{formatVnd(row.openingBalanceVnd)}</td>
                                  <td className="py-2 px-2.5 font-medium text-[#2563EB] dark:text-blue-400">
                                    {formatVnd(row.principalPaidVnd)}
                                  </td>
                                  <td className="py-2 px-2.5 text-amber-700 dark:text-amber-400">
                                    {formatVnd(row.interestPaidVnd)}
                                  </td>
                                  <td className="py-2 px-2.5 text-slate-500">
                                    {formatVnd(row.feePaidVnd)}
                                  </td>
                                  <td className="py-2 px-2.5 font-bold text-[#0B132B] dark:text-white">
                                    {formatVnd(row.totalPaymentVnd)}
                                  </td>
                                  <td className="py-2 px-2.5 font-medium text-emerald-700 dark:text-emerald-400">
                                    {formatVnd(row.endingBalanceVnd)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <table className="w-full text-xs text-right border-collapse min-w-[680px]">
                            <thead>
                              <tr className="bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                                <th className="py-2.5 px-3 text-center">Năm</th>
                                <th className="py-2.5 px-3 text-center">Số kỳ</th>
                                <th className="py-2.5 px-3">Dư nợ đầu năm</th>
                                <th className="py-2.5 px-3">Tiền gốc</th>
                                <th className="py-2.5 px-3">Tiền lãi</th>
                                <th className="py-2.5 px-3">Phí</th>
                                <th className="py-2.5 px-3">Tổng thanh toán</th>
                                <th className="py-2.5 px-3">Dư nợ cuối năm</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                              {result.annualSummary.map((a) => (
                                <tr key={a.year} className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40">
                                  <td className="py-2 px-3 text-center font-bold">{a.year}</td>
                                  <td className="py-2 px-3 text-center text-slate-500">{a.periodsCount}</td>
                                  <td className="py-2 px-3">{formatVnd(a.openingBalanceVnd)}</td>
                                  <td className="py-2 px-3 font-medium text-[#2563EB] dark:text-blue-400">
                                    {formatVnd(a.principalPaidVnd)}
                                  </td>
                                  <td className="py-2 px-3 text-amber-700 dark:text-amber-400">
                                    {formatVnd(a.interestPaidVnd)}
                                  </td>
                                  <td className="py-2 px-3 text-slate-500">{formatVnd(a.feePaidVnd)}</td>
                                  <td className="py-2 px-3 font-bold text-[#0B132B] dark:text-white">
                                    {formatVnd(a.totalPaymentVnd)}
                                  </td>
                                  <td className="py-2 px-3 font-medium text-emerald-700 dark:text-emerald-400">
                                    {formatVnd(a.endingBalanceVnd)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>

                      {scheduleMode === 'periodic' && filteredSchedule.length > rowsPerPage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="text-slate-500 dark:text-slate-400">
                            Hiển thị {visibleScheduleRows.length} / {filteredSchedule.length} kỳ
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowAllScheduleRows((v) => !v)}
                              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {showAllScheduleRows ? 'Phân trang gọn' : 'Xem toàn bộ lịch'}
                            </button>
                            {!showAllScheduleRows && (
                              <>
                                <button
                                  type="button"
                                  disabled={safeSchedulePage <= 1}
                                  onClick={() => setSchedulePage((p) => Math.max(1, p - 1))}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                                >
                                  Trước
                                </button>
                                <span className="font-bold tabular-nums">
                                  {safeSchedulePage} / {totalSchedulePages}
                                </span>
                                <button
                                  type="button"
                                  disabled={safeSchedulePage >= totalSchedulePages}
                                  onClick={() => setSchedulePage((p) => Math.min(totalSchedulePages, p + 1))}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                                >
                                  Sau
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: DSR AFFORDABILITY & STRESS TEST */}
                  {activeTab === 'dsr_stress' && (
                    <div className="space-y-5">
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
                              Đánh giá khả năng chi trả — Debt Service Ratio (DSR)
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              Chỉ mang tính tham khảo cá nhân, không phải phê duyệt tín dụng của ngân hàng.
                            </p>
                          </div>
                          {affordabilityResult.dsrPeakPercent !== null && (
                            <span className="text-lg font-extrabold text-[#0B132B] dark:text-white tabular-nums">
                              DSR đỉnh: {formatPercent(affordabilityResult.dsrPeakPercent)}
                            </span>
                          )}
                        </div>

                        {affordabilityResult.dsrPeakPercent !== null && (
                          <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className={`h-full transition-all ${dsrColorClass}`}
                              style={{ width: `${Math.min(100, affordabilityResult.dsrPeakPercent)}%` }}
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                            <div className="text-slate-500">Nghĩa vụ nợ TB / tháng</div>
                            <div className="font-bold text-sm text-[#0B132B] dark:text-white mt-0.5 tabular-nums">
                              {formatVnd(affordabilityResult.totalMonthlyDebtServiceVnd)}
                            </div>
                            {affordabilityResult.dsrAveragePercent !== null && (
                              <div className="text-[11px] text-slate-400">
                                DSR TB: {formatPercent(affordabilityResult.dsrAveragePercent)}
                              </div>
                            )}
                          </div>
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                            <div className="text-slate-500">Nghĩa vụ nợ đỉnh / tháng</div>
                            <div className="font-bold text-sm text-amber-600 dark:text-amber-400 mt-0.5 tabular-nums">
                              {formatVnd(affordabilityResult.peakMonthlyDebtServiceVnd)}
                            </div>
                          </div>
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                            <div className="text-slate-500">Còn lại sau nợ đỉnh & sinh hoạt</div>
                            <div
                              className={`font-bold text-sm mt-0.5 tabular-nums ${
                                affordabilityResult.remainingDisposablePeakVnd < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {formatVnd(affordabilityResult.remainingDisposablePeakVnd)}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-800">
                          {affordabilityResult.assessmentNote}
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <div>
                          <h4 className="text-sm font-bold text-[#0B132B] dark:text-white">
                            Kiểm tra sức chịu đựng (Stress Test — 6 kịch bản giả định)
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Mô phỏng độ nhạy khi lãi suất tăng (+1%, +2%, +3%) hoặc thu nhập giảm (-10%, -20%). Không phải dự báo thị trường.
                          </p>
                        </div>

                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                          <table className="w-full text-xs text-right border-collapse min-w-[600px]">
                            <thead>
                              <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold">
                                <th className="py-2.5 px-3 text-left">Kịch bản kiểm tra</th>
                                <th className="py-2.5 px-3">Trả TB/tháng</th>
                                <th className="py-2.5 px-3">Chênh lệch/tháng</th>
                                <th className="py-2.5 px-3">Tổng lãi tăng thêm</th>
                                <th className="py-2.5 px-3">DSR đỉnh</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                              {stressRows.map((sc) => (
                                <tr key={sc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                  <td className="py-2.5 px-3 text-left font-semibold text-[#0B132B] dark:text-white">
                                    {sc.label}
                                  </td>
                                  <td className="py-2.5 px-3">{formatVnd(sc.averageMonthlyPaymentVnd)}</td>
                                  <td
                                    className={`py-2.5 px-3 font-semibold ${
                                      sc.paymentDiffMonthlyVnd > 0
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {sc.paymentDiffMonthlyVnd > 0 ? '+' : ''}
                                    {formatVnd(sc.paymentDiffMonthlyVnd)}
                                  </td>
                                  <td
                                    className={`py-2.5 px-3 font-semibold ${
                                      sc.interestDiffVnd > 0
                                        ? 'text-amber-700 dark:text-amber-400'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {sc.interestDiffVnd > 0 ? '+' : ''}
                                    {formatCompactVnd(sc.interestDiffVnd)}
                                  </td>
                                  <td
                                    className={`py-2.5 px-3 font-bold ${
                                      (sc.dsrPeakPercent || 0) > 65
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : (sc.dsrPeakPercent || 0) > 50
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                    }`}
                                  >
                                    {sc.dsrPeakPercent !== null ? formatPercent(sc.dsrPeakPercent) : '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: EARLY PREPAYMENT SIMULATOR */}
                  {activeTab === 'prepayment' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/70">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Hình thức trả trước
                          </label>
                          <select
                            value={prepayment.prepaymentType}
                            onChange={(e) =>
                              setPrepayment((p) => ({
                                ...p,
                                prepaymentType: e.target.value as 'partial' | 'full',
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                          >
                            <option value="partial">Trả trước một phần gốc</option>
                            <option value="full">Tất toán toàn bộ dư nợ</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Tại kỳ thứ (1 – {result.totalPeriods})
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, result.totalPeriods - 1)}
                            value={prepayment.atPeriod}
                            onChange={(e) =>
                              setPrepayment((p) => ({
                                ...p,
                                atPeriod: Math.max(1, Math.floor(Number(e.target.value))),
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Số tiền trả thêm gốc (VNĐ)
                          </label>
                          <input
                            type="number"
                            disabled={prepayment.prepaymentType === 'full'}
                            min={0}
                            step={10_000_000}
                            value={prepayment.prepaymentAmountVnd}
                            onChange={(e) =>
                              setPrepayment((p) => ({
                                ...p,
                                prepaymentAmountVnd: Math.max(0, Number(e.target.value)),
                              }))
                            }
                            className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                            Phí trả trước hạn
                          </label>
                          <div className="flex gap-1">
                            <input
                              type="number"
                              min={0}
                              step={prepayment.feeType === 'percent' ? 0.1 : 500_000}
                              value={prepayment.feeValue}
                              onChange={(e) =>
                                setPrepayment((p) => ({
                                  ...p,
                                  feeValue: Math.max(0, Number(e.target.value)),
                                }))
                              }
                              className="w-full px-2 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold tabular-nums"
                            />
                            <select
                              value={prepayment.feeType}
                              onChange={(e) =>
                                setPrepayment((p) => ({
                                  ...p,
                                  feeType: e.target.value as 'percent' | 'fixed_vnd',
                                }))
                              }
                              className="px-2 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold"
                            >
                              <option value="percent">%</option>
                              <option value="fixed_vnd">VNĐ</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {!activePrepay.valid ? (
                        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs">
                          {activePrepay.error}
                        </div>
                      ) : (
                        <>
                          {/* Side-by-Side Comparison: Option A vs Option B */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[
                              {
                                key: 'reduce_payment' as const,
                                title: 'Phương án A: Giữ nguyên thời hạn, giảm tiền trả/kỳ',
                                data: prepayOptionA,
                              },
                              {
                                key: 'shorten_term' as const,
                                title: 'Phương án B: Giữ mức trả định kỳ, rút ngắn thời hạn',
                                data: prepayOptionB,
                              },
                            ].map((opt) => (
                              <div
                                key={opt.key}
                                onClick={() => setPrepayment((p) => ({ ...p, strategy: opt.key }))}
                                className={`p-4 rounded-2xl border transition cursor-pointer space-y-2.5 ${
                                  prepayment.strategy === opt.key
                                    ? 'bg-blue-50/70 dark:bg-blue-950/40 border-[#2563EB] shadow-sm'
                                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300'
                                }`}
                              >
                                <div className="text-xs font-extrabold text-[#0B132B] dark:text-white">
                                  {opt.title}
                                </div>
                                <div className="space-y-1.5 text-xs tabular-nums">
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Tiền lãi tiết kiệm được:</span>
                                    <strong className="text-emerald-600 dark:text-emerald-400">
                                      {formatVnd(opt.data.interestSavedVnd)}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Phí trả trước hạn:</span>
                                    <strong className="text-rose-600 dark:text-rose-400">
                                      {formatVnd(opt.data.prepaymentFeeVnd)}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between border-t border-slate-200/70 dark:border-slate-700/70 pt-1.5">
                                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                                      Tiết kiệm ròng sau phí:
                                    </span>
                                    <strong
                                      className={
                                        opt.data.netSavingsAfterFeeVnd >= 0
                                          ? 'text-emerald-700 dark:text-emerald-300'
                                          : 'text-rose-600'
                                      }
                                    >
                                      {formatVnd(opt.data.netSavingsAfterFeeVnd)}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Thời gian rút ngắn:</span>
                                    <strong>
                                      {opt.data.monthsShortened > 0
                                        ? `${opt.data.monthsShortened} tháng (${opt.data.periodsShortened} kỳ)`
                                        : '0 tháng (giữ nguyên kỳ)'}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Kỳ kế tiếp phải trả:</span>
                                    <strong>{formatVnd(opt.data.newNextPeriodPaymentVnd)}</strong>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums">
                            <span>
                              Tổng cần thanh toán ngày{' '}
                              <strong>{formatViDate(activePrepay.prepaymentDate)}</strong> (Kỳ định kỳ + Trả trước gốc + Phí):
                            </span>
                            <strong className="text-base text-[#0B132B] dark:text-white">
                              {formatVnd(activePrepay.totalPayableOnPrepaymentDateVnd)}
                            </strong>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* TAB 5: METHODOLOGY & LEGAL REFERENCES */}
                  {activeTab === 'methodology' && (
                    <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                        <h4 className="font-bold text-sm text-[#0B132B] dark:text-white flex items-center gap-1.5">
                          <Calculator className="w-4 h-4 text-[#2563EB]" />
                          Công thức tính toán áp dụng
                        </h4>
                        <ul className="list-disc pl-5 space-y-1.5">
                          <li>
                            <strong>Tính lãi ngày thực tế (Thông tư 14/2017/TT-NHNN):</strong>{' '}
                            <code>Lãi kỳ = Dư nợ gốc thực tế × Lãi suất năm × Số ngày duy trì dư nợ / 365</code>.
                          </li>
                          <li>
                            <strong>Trả gốc đều, dư nợ giảm dần:</strong>{' '}
                            <code>Gốc kỳ = Số tiền vay / Số kỳ trả gốc</code>; kỳ cuối tự điều chỉnh sai số làm tròn để dư nợ cuối bằng 0 VNĐ.
                          </li>
                          <li>
                            <strong>Trả góp đều (Niên kim PMT):</strong>{' '}
                            <code>PMT = P × r × (1+r)^n / [(1+r)^n − 1]</code>, tự tính lại PMT trên dư nợ còn lại mỗi khi lãi suất chuyển giai đoạn (ưu đãi → thả nổi).
                          </li>
                          <li>
                            <strong>Lãi trên dư nợ ban đầu (Flat Rate):</strong>{' '}
                            <code>Lãi kỳ = Số tiền vay ban đầu × Lãi suất năm × Tỷ lệ năm</code>, kèm tính toán lãi suất dư nợ giảm dần tương đương (IRR) để người dùng so sánh minh bạch.
                          </li>
                          <li>
                            <strong>Debt Service Ratio (DSR):</strong>{' '}
                            <code>DSR = Tổng nghĩa vụ trả nợ định kỳ / Thu nhập ròng định kỳ × 100%</code>.
                          </li>
                        </ul>
                      </div>

                      <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/25 border border-blue-200/80 dark:border-blue-800/50 space-y-2.5">
                        <h4 className="font-bold text-sm text-[#0B132B] dark:text-white">
                          Văn bản pháp lý tham chiếu (Ngân hàng Nhà nước Việt Nam)
                        </h4>
                        <div className="space-y-2">
                          {BANKING_LEGAL_REFERENCES.map((ref) => (
                            <div
                              key={ref.code}
                              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span className="font-bold text-[#0B132B] dark:text-white">
                                  {ref.code}
                                </span>
                                <a
                                  href={ref.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                                >
                                  <span>Văn bản gốc</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                Hiệu lực: {ref.effectiveDate} • {ref.summary}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Mandatory Disclaimer */}
          <div className="p-3.5 rounded-2xl bg-slate-100/90 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
            <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <span>{MANDATORY_FINANCE_DISCLAIMER}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
