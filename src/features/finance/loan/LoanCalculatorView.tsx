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
      ? 'bg-[#0D9488]'
      : affordabilityResult.riskBand === 'moderate'
      ? 'bg-[#006B68]'
      : affordabilityResult.riskBand === 'stretched'
      ? 'bg-[#D97706]'
      : 'bg-[#DC2626]';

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
          <section className="fin-card p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between fin-section-divider pb-3">
              <h2 className="text-sm font-extrabold fin-text flex items-center gap-2.5">
                <span className="fin-section-badge w-6 h-6 text-xs font-bold flex items-center justify-center shrink-0">
                  A
                </span>
                Thông tin khoản vay
              </h2>
              <span className="text-[11px] fin-muted">Thông số do bạn nhập</span>
            </div>

            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold fin-text">
                    Số tiền vay (VNĐ)
                  </label>
                  <span className="text-xs font-bold fin-primary-text tabular-nums">
                    {formatCompactVnd(input.principalVnd)}
                  </span>
                </div>
                <input
                  type="number"
                  min={1_000_000}
                  step={10_000_000}
                  value={input.principalVnd}
                  onChange={(e) => updateField('principalVnd', Math.max(0, Number(e.target.value)))}
                  className="fin-input text-sm font-bold"
                />
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {[300_000_000, 500_000_000, 1_000_000_000, 1_500_000_000, 2_000_000_000, 3_000_000_000].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => updateField('principalVnd', preset)}
                        className={`px-2.5 py-1 text-[11px] font-semibold tabular-nums cursor-pointer ${
                          input.principalVnd === preset
                            ? 'fin-quick-pill-active'
                            : 'fin-quick-pill'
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
                  <label className="block text-xs font-semibold fin-text mb-1.5">
                    Loại khoản vay
                  </label>
                  <select
                    value={input.loanType}
                    onChange={(e) => updateField('loanType', e.target.value as LoanPurposeType)}
                    className="fin-select text-xs font-medium"
                  >
                    {LOAN_PURPOSE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold fin-text mb-1.5">
                    Ngày giải ngân
                  </label>
                  <input
                    type="date"
                    value={input.disbursementDate}
                    onChange={(e) => updateField('disbursementDate', e.target.value)}
                    className="fin-input text-xs font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold fin-text mb-1.5">
                    Thời hạn vay ({input.termMonths} tháng)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={input.termUnit === 'years' ? 40 : 480}
                      value={termDisplayValue}
                      onChange={(e) => handleTermDisplayChange(Number(e.target.value))}
                      className="fin-input text-sm font-bold"
                    />
                    <select
                      value={input.termUnit}
                      onChange={(e) => updateField('termUnit', e.target.value as 'months' | 'years')}
                      className="fin-select !w-auto px-3 text-xs font-semibold shrink-0"
                    >
                      <option value="years">Năm</option>
                      <option value="months">Tháng</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold fin-text">
                      Giá trị TSBĐ (nếu có)
                    </label>
                    {result.ltvPercent !== null && (
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                          result.ltvPercent > 80
                            ? 'fin-badge-gold'
                            : 'fin-badge-soft'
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
                    className="fin-input text-xs font-bold"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Group B: Interest Rate Structure */}
          <section className="fin-card p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-extrabold fin-text flex items-center gap-2.5 fin-section-divider pb-3">
              <span className="fin-section-badge w-6 h-6 text-xs font-bold flex items-center justify-center shrink-0">
                B
              </span>
              Cấu trúc lãi suất (%/năm)
            </h2>

            <div className="grid grid-cols-2 gap-2">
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
                  className={`px-3 py-2.5 text-xs font-bold cursor-pointer text-left ${
                    input.interestStructure === mode.id
                      ? 'fin-choice-active fin-primary-text'
                      : 'fin-choice fin-muted'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {input.interestStructure === 'fixed' && (
              <div>
                <label className="block text-xs font-semibold fin-text mb-1.5">
                  Lãi suất cố định suốt thời gian vay (%/năm)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.1}
                  value={input.fixedRatePercent}
                  onChange={(e) => updateField('fixedRatePercent', Math.max(0, Number(e.target.value)))}
                  className="fin-input text-sm font-bold"
                />
              </div>
            )}

            {input.interestStructure === 'preferential_floating' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                    className="fin-input text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                    className="fin-input text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                    className="fin-input text-sm font-bold"
                  />
                </div>
              </div>
            )}

            {input.interestStructure === 'floating_formula' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                      className="fin-input text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold fin-muted mb-1.5">
                      Biên độ cộng thêm (%)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      value={input.marginPercent}
                      onChange={(e) => updateField('marginPercent', Number(e.target.value))}
                      className="fin-input text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                      className="fin-input text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                      className="fin-input text-xs font-bold"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold fin-muted mb-1.5">
                      Chu kỳ điều chỉnh (tháng)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={input.adjustmentCycleMonths}
                      onChange={(e) =>
                        updateField('adjustmentCycleMonths', Math.max(1, Math.floor(Number(e.target.value))))
                      }
                      className="fin-input text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold fin-muted mb-1.5">
                      Ngày ĐC đầu tiên (tùy chọn)
                    </label>
                    <input
                      type="date"
                      value={input.firstAdjustmentDate || ''}
                      onChange={(e) => updateField('firstAdjustmentDate', e.target.value || undefined)}
                      className="fin-input text-xs"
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
                      className="fin-input-sm col-span-3 text-xs"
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
                      className="fin-input-sm col-span-4 text-xs"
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
                      className="fin-input-sm col-span-3 text-xs font-bold"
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
                      className="col-span-2 p-2 rounded-lg text-[#DC2626] hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 cursor-pointer flex justify-center"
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
                  className="inline-flex items-center gap-1 text-xs font-bold fin-primary-text hover:underline cursor-pointer pt-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm giai đoạn lãi suất</span>
                </button>
              </div>
            )}
          </section>

          {/* Group C & D: Repayment Method, Frequency & Day-Count */}
          <section className="fin-card p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-extrabold fin-text flex items-center gap-2.5 fin-section-divider pb-3">
              <span className="fin-section-badge px-2 h-6 text-[11px] font-bold flex items-center justify-center shrink-0">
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
                  className={`w-full text-left p-3 cursor-pointer ${
                    input.repaymentMethod === m.value
                      ? 'fin-choice-active'
                      : 'fin-choice'
                  }`}
                >
                  <div className="text-xs font-bold fin-text">{m.title}</div>
                  <div className="text-[11px] fin-muted mt-0.5">
                    {m.subtitle}
                  </div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold fin-text mb-1.5">
                  Tần suất thanh toán
                </label>
                <select
                  value={input.paymentFrequency}
                  onChange={(e) => updateField('paymentFrequency', e.target.value as PaymentFrequency)}
                  className="fin-select text-xs font-semibold"
                >
                  <option value="monthly">Hàng tháng (12 kỳ/năm)</option>
                  <option value="quarterly">Hàng quý (4 kỳ/năm)</option>
                  <option value="yearly">Hàng năm (1 kỳ/năm)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold fin-text mb-1.5">
                  Cơ sở tính lãi
                </label>
                <select
                  value={input.dayCountBasis}
                  onChange={(e) => updateField('dayCountBasis', e.target.value as DayCountBasis)}
                  className="fin-select text-xs font-semibold"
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
          <section className="fin-card p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-extrabold fin-text flex items-center gap-2.5 fin-section-divider pb-3">
              <span className="fin-section-badge px-2 h-6 text-[11px] font-bold flex items-center justify-center shrink-0">
                E–F
              </span>
              Ân hạn gốc & Phí khoản vay
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold fin-text mb-1.5">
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
                  className="fin-input text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold fin-text mb-1.5">
                  Lãi trong thời gian ân hạn
                </label>
                <select
                  value={input.graceInterestMode}
                  disabled={input.graceMonths === 0}
                  onChange={(e) => updateField('graceInterestMode', e.target.value as GraceInterestMode)}
                  className="fin-select text-xs font-semibold disabled:opacity-50"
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
                className="fin-btn-outline w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-bold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Sliders className="w-3.5 h-3.5 text-[var(--fin-primary)]" />
                  Cấu hình các khoản phí (đang bật {input.fees.filter((f) => f.enabled).length}/{input.fees.length})
                </span>
                <span className="fin-primary-text">{showFeesPanel ? 'Thu gọn' : 'Tùy chỉnh'}</span>
              </button>

              {showFeesPanel && (
                <div className="mt-3 space-y-2">
                  <p className="text-[11px] fin-muted">
                    Chỉ bật các khoản phí thực sự có trong hợp đồng của bạn. Mặc định tất cả đều tắt (0 đ).
                  </p>
                  {input.fees.map((fee, idx) => (
                    <div
                      key={fee.id}
                      className="fin-subcard p-3 space-y-2"
                    >
                      <label className="flex items-center gap-2 text-xs font-semibold fin-text cursor-pointer">
                        <input
                          type="checkbox"
                          checked={fee.enabled}
                          onChange={(e) => {
                            const next = [...input.fees];
                            next[idx] = { ...fee, enabled: e.target.checked };
                            updateField('fees', next);
                          }}
                          className="rounded"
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
                            className="fin-select-sm text-[11px]"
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
                            className="fin-select-sm text-[11px]"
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
                            className="fin-input-sm text-[11px] font-bold"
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
          <section className="fin-card p-4 sm:p-5 space-y-3.5">
            <h2 className="text-sm font-extrabold fin-text flex items-center gap-2.5 fin-section-divider pb-3">
              <span className="fin-section-badge w-6 h-6 text-xs font-bold flex items-center justify-center shrink-0">
                G
              </span>
              Thu nhập & Nghĩa vụ tài chính (tính DSR)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                  className="fin-input text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                  className="fin-input text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                  className="fin-input text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                  className="fin-input text-xs font-bold"
                />
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Results, KPIs, Export & Analysis Tabs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Validation Errors */}
          {!result.valid && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-[#DC2626] dark:text-[#F87171] text-xs space-y-1">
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
            <div className="p-3.5 rounded-2xl fin-badge-gold text-xs space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* Top Hero Summary KPIs + Export Actions */}
          {result.valid && (
            <>
              <div className="fin-result-hero p-5 sm:p-6 space-y-5">
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-bold text-[#FFC62F]">
                      Kết quả ước tính khoản vay ({result.totalPeriods} kỳ thanh toán)
                    </span>
                    <div className="text-2xl sm:text-3xl font-extrabold tabular-nums mt-1 text-white">
                      {formatVnd(result.firstPeriodPaymentVnd)}
                      <span className="text-xs font-medium text-white/80 ml-2">kỳ đầu tiên</span>
                    </div>
                  </div>

                  {/* Export Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isExportingPdf}
                      onClick={handleExportPdf}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{isExportingPdf ? 'Đang xuất...' : 'PDF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportExcel}
                      className="fin-btn-gold inline-flex items-center gap-1.5 px-3.5 py-2 !min-h-0 text-xs cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  </div>
                </div>

                {exportMessage && (
                  <div className="relative z-10 text-xs bg-black/20 border border-[#FFC62F]/40 rounded-xl px-3.5 py-2 text-[#FFC62F] flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{exportMessage}</span>
                  </div>
                )}

                {/* 10 Overview KPI Grid */}
                <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                    <div className="text-[10px] text-white/75">Số tiền vay</div>
                    <div className="font-bold text-white mt-0.5 tabular-nums">
                      {formatCompactVnd(result.principalVnd)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                    <div className="text-[10px] text-white/75">Trung bình / kỳ</div>
                    <div className="font-bold text-white mt-0.5 tabular-nums">
                      {formatCompactVnd(result.averagePeriodPaymentVnd)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                    <div className="text-[10px] text-white/75">
                      Cao nhất (Kỳ {result.maxPaymentPeriodNumber})
                    </div>
                    <div className="font-bold text-[#FFC62F] mt-0.5 tabular-nums">
                      {formatCompactVnd(result.maxPeriodPaymentVnd)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                    <div className="text-[10px] text-white/75">Tổng tiền lãi</div>
                    <div className="font-bold text-[#FFC62F] mt-0.5 tabular-nums">
                      {formatCompactVnd(result.totalInterestPaidVnd)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/12 border border-[#FFC62F]/35 backdrop-blur-xs col-span-2 sm:col-span-1">
                    <div className="text-[10px] text-white/80">Tổng thanh toán</div>
                    <div className="font-extrabold text-white mt-0.5 tabular-nums">
                      {formatCompactVnd(result.totalAmountPayableVnd)}
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/80 pt-2.5 border-t border-white/15 tabular-nums">
                  <span>Tổng gốc: <strong className="text-white">{formatVnd(result.totalPrincipalPaidVnd)}</strong></span>
                  <span>Tổng phí: <strong className="text-white">{formatVnd(result.totalFeesVnd)}</strong></span>
                  <span>Đáo hạn: <strong className="text-white">{formatViDate(result.finalPaymentDate)}</strong></span>
                  {result.effectiveAprXirrPercent !== null && (
                    <span>
                      LS thực (XIRR):{' '}
                      <strong className="text-[#FFC62F]">{result.effectiveAprXirrPercent}%/năm</strong>
                    </span>
                  )}
                  {result.flatToDecliningEquivalentRatePercent !== null && (
                    <span>
                      Quy đổi dư nợ giảm dần:{' '}
                      <strong className="text-[#FFC62F]">
                        ~{result.flatToDecliningEquivalentRatePercent}%/năm
                      </strong>
                    </span>
                  )}
                </div>
              </div>

              {/* Analysis Tabs */}
              <div className="fin-card overflow-hidden">
                <div className="fin-subtab-bar flex items-center gap-1 p-2 overflow-x-auto">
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
                        className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                          activeTab === t.id
                            ? 'fin-subtab-btn-active'
                            : 'fin-subtab-btn'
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
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="inline-flex rounded-xl bg-[var(--fin-surface-alt)] border border-[var(--fin-border)] p-1 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => setScheduleMode('periodic')}
                            className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                              scheduleMode === 'periodic'
                                ? 'bg-[#006B68] text-white shadow-xs'
                                : 'fin-muted hover:text-[var(--fin-primary)]'
                            }`}
                          >
                            Theo từng kỳ ({result.schedule.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setScheduleMode('annual')}
                            className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                              scheduleMode === 'annual'
                                ? 'bg-[#006B68] text-white shadow-xs'
                                : 'fin-muted hover:text-[var(--fin-primary)]'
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
                              className="fin-input-sm text-xs"
                            />
                            <span className="fin-muted">→</span>
                            <input
                              type="date"
                              value={filterToDate}
                              onChange={(e) => {
                                setFilterToDate(e.target.value);
                                setSchedulePage(1);
                              }}
                              aria-label="Lọc đến ngày"
                              className="fin-input-sm text-xs"
                            />
                            {(filterFromDate || filterToDate) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFilterFromDate('');
                                  setFilterToDate('');
                                }}
                                className="fin-primary-text font-semibold hover:underline cursor-pointer"
                              >
                                Xóa lọc
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="fin-table-wrap">
                        {scheduleMode === 'periodic' ? (
                          <table className="fin-table text-xs text-right min-w-[740px]">
                            <thead>
                              <tr className="font-bold">
                                <th className="py-3 px-2.5 text-center">Kỳ</th>
                                <th className="py-3 px-2.5 text-left">Ngày TT</th>
                                <th className="py-3 px-2.5">Dư nợ đầu kỳ</th>
                                <th className="py-3 px-2.5">Tiền gốc</th>
                                <th className="py-3 px-2.5">Tiền lãi</th>
                                <th className="py-3 px-2.5">Phí</th>
                                <th className="py-3 px-2.5">Tổng thanh toán</th>
                                <th className="py-3 px-2.5">Dư nợ cuối kỳ</th>
                              </tr>
                            </thead>
                            <tbody>
                              {visibleScheduleRows.map((row) => (
                                <tr key={row.period}>
                                  <td className="py-2.5 px-2.5 text-center font-bold fin-text">
                                    {row.period}
                                    {row.isGracePeriod && (
                                      <span className="ml-1 text-[9px] px-1.5 py-0.5 rounded fin-badge-gold">
                                        ÂH
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-left fin-muted whitespace-nowrap">
                                    <div className="fin-text font-medium">{formatViDate(row.paymentDate)}</div>
                                    <div className="text-[10px] fin-muted">
                                      {row.annualRatePercent}% • {row.daysInPeriod}d
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-2.5 fin-text">{formatVnd(row.openingBalanceVnd)}</td>
                                  <td className="py-2.5 px-2.5 font-semibold fin-primary-text">
                                    {formatVnd(row.principalPaidVnd)}
                                  </td>
                                  <td className="py-2.5 px-2.5 font-medium fin-accent-text">
                                    {formatVnd(row.interestPaidVnd)}
                                  </td>
                                  <td className="py-2.5 px-2.5 fin-muted">
                                    {formatVnd(row.feePaidVnd)}
                                  </td>
                                  <td className="py-2.5 px-2.5 font-bold fin-text">
                                    {formatVnd(row.totalPaymentVnd)}
                                  </td>
                                  <td className="py-2.5 px-2.5 font-semibold text-[#0D9488] dark:text-[#14B8A6]">
                                    {formatVnd(row.endingBalanceVnd)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <table className="fin-table text-xs text-right min-w-[680px]">
                            <thead>
                              <tr className="font-bold">
                                <th className="py-3 px-3 text-center">Năm</th>
                                <th className="py-3 px-3 text-center">Số kỳ</th>
                                <th className="py-3 px-3">Dư nợ đầu năm</th>
                                <th className="py-3 px-3">Tiền gốc</th>
                                <th className="py-3 px-3">Tiền lãi</th>
                                <th className="py-3 px-3">Phí</th>
                                <th className="py-3 px-3">Tổng thanh toán</th>
                                <th className="py-3 px-3">Dư nợ cuối năm</th>
                              </tr>
                            </thead>
                            <tbody>
                              {result.annualSummary.map((a) => (
                                <tr key={a.year}>
                                  <td className="py-2.5 px-3 text-center font-bold fin-text">{a.year}</td>
                                  <td className="py-2.5 px-3 text-center fin-muted">{a.periodsCount}</td>
                                  <td className="py-2.5 px-3 fin-text">{formatVnd(a.openingBalanceVnd)}</td>
                                  <td className="py-2.5 px-3 font-semibold fin-primary-text">
                                    {formatVnd(a.principalPaidVnd)}
                                  </td>
                                  <td className="py-2.5 px-3 font-medium fin-accent-text">
                                    {formatVnd(a.interestPaidVnd)}
                                  </td>
                                  <td className="py-2.5 px-3 fin-muted">{formatVnd(a.feePaidVnd)}</td>
                                  <td className="py-2.5 px-3 font-bold fin-text">
                                    {formatVnd(a.totalPaymentVnd)}
                                  </td>
                                  <td className="py-2.5 px-3 font-semibold text-[#0D9488] dark:text-[#14B8A6]">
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
                          <div className="fin-muted tabular-nums">
                            Hiển thị {visibleScheduleRows.length} / {filteredSchedule.length} kỳ
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowAllScheduleRows((v) => !v)}
                              className="fin-btn-outline !min-h-[34px] px-3 py-1 text-xs cursor-pointer"
                            >
                              {showAllScheduleRows ? 'Phân trang gọn' : 'Xem toàn bộ lịch'}
                            </button>
                            {!showAllScheduleRows && (
                              <>
                                <button
                                  type="button"
                                  disabled={safeSchedulePage <= 1}
                                  onClick={() => setSchedulePage((p) => Math.max(1, p - 1))}
                                  className="fin-btn-outline !min-h-[34px] px-2.5 py-1 text-xs disabled:opacity-40 cursor-pointer"
                                >
                                  Trước
                                </button>
                                <span className="font-bold fin-text tabular-nums">
                                  {safeSchedulePage} / {totalSchedulePages}
                                </span>
                                <button
                                  type="button"
                                  disabled={safeSchedulePage >= totalSchedulePages}
                                  onClick={() => setSchedulePage((p) => Math.min(totalSchedulePages, p + 1))}
                                  className="fin-btn-outline !min-h-[34px] px-2.5 py-1 text-xs disabled:opacity-40 cursor-pointer"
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
                      <div className="fin-subcard p-4 space-y-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-bold fin-text">
                              Đánh giá khả năng chi trả — Debt Service Ratio (DSR)
                            </h4>
                            <p className="text-[11px] fin-muted">
                              Chỉ mang tính tham khảo cá nhân, không phải phê duyệt tín dụng của ngân hàng.
                            </p>
                          </div>
                          {affordabilityResult.dsrPeakPercent !== null && (
                            <span className="text-lg font-extrabold fin-primary-text tabular-nums">
                              DSR đỉnh: {formatPercent(affordabilityResult.dsrPeakPercent)}
                            </span>
                          )}
                        </div>

                        {affordabilityResult.dsrPeakPercent !== null && (
                          <div className="w-full h-3 rounded-full bg-[var(--fin-border)] overflow-hidden">
                            <div
                              className={`h-full transition-all ${dsrColorClass}`}
                              style={{ width: `${Math.min(100, affordabilityResult.dsrPeakPercent)}%` }}
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div className="p-3 rounded-xl bg-[var(--fin-surface)] border border-[var(--fin-border)]">
                            <div className="fin-muted">Nghĩa vụ nợ TB / tháng</div>
                            <div className="font-bold text-sm fin-text mt-0.5 tabular-nums">
                              {formatVnd(affordabilityResult.totalMonthlyDebtServiceVnd)}
                            </div>
                            {affordabilityResult.dsrAveragePercent !== null && (
                              <div className="text-[11px] fin-muted tabular-nums">
                                DSR TB: {formatPercent(affordabilityResult.dsrAveragePercent)}
                              </div>
                            )}
                          </div>
                          <div className="p-3 rounded-xl bg-[var(--fin-surface)] border border-[var(--fin-border)]">
                            <div className="fin-muted">Nghĩa vụ nợ đỉnh / tháng</div>
                            <div className="font-bold text-sm fin-accent-text mt-0.5 tabular-nums">
                              {formatVnd(affordabilityResult.peakMonthlyDebtServiceVnd)}
                            </div>
                          </div>
                          <div className="p-3 rounded-xl bg-[var(--fin-surface)] border border-[var(--fin-border)]">
                            <div className="fin-muted">Còn lại sau nợ đỉnh & sinh hoạt</div>
                            <div
                              className={`font-bold text-sm mt-0.5 tabular-nums ${
                                affordabilityResult.remainingDisposablePeakVnd < 0
                                  ? 'text-[#DC2626] dark:text-[#F87171]'
                                  : 'text-[#0D9488] dark:text-[#14B8A6]'
                              }`}
                            >
                              {formatVnd(affordabilityResult.remainingDisposablePeakVnd)}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs fin-text bg-[var(--fin-surface)] p-3 rounded-xl border border-[var(--fin-border)]">
                          {affordabilityResult.assessmentNote}
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <div>
                          <h4 className="text-sm font-bold fin-text">
                            Kiểm tra sức chịu đựng (Stress Test — 6 kịch bản giả định)
                          </h4>
                          <p className="text-[11px] fin-muted">
                            Mô phỏng độ nhạy khi lãi suất tăng (+1%, +2%, +3%) hoặc thu nhập giảm (-10%, -20%). Không phải dự báo thị trường.
                          </p>
                        </div>

                        <div className="fin-table-wrap">
                          <table className="fin-table text-xs text-right min-w-[600px]">
                            <thead>
                              <tr className="font-bold">
                                <th className="py-2.5 px-3 text-left">Kịch bản kiểm tra</th>
                                <th className="py-2.5 px-3">Trả TB/tháng</th>
                                <th className="py-2.5 px-3">Chênh lệch/tháng</th>
                                <th className="py-2.5 px-3">Tổng lãi tăng thêm</th>
                                <th className="py-2.5 px-3">DSR đỉnh</th>
                              </tr>
                            </thead>
                            <tbody>
                              {stressRows.map((sc) => (
                                <tr key={sc.id}>
                                  <td className="py-2.5 px-3 text-left font-semibold fin-text">
                                    {sc.label}
                                  </td>
                                  <td className="py-2.5 px-3 fin-text">{formatVnd(sc.averageMonthlyPaymentVnd)}</td>
                                  <td
                                    className={`py-2.5 px-3 font-semibold ${
                                      sc.paymentDiffMonthlyVnd > 0
                                        ? 'text-[#DC2626] dark:text-[#F87171]'
                                        : 'fin-muted'
                                    }`}
                                  >
                                    {sc.paymentDiffMonthlyVnd > 0 ? '+' : ''}
                                    {formatVnd(sc.paymentDiffMonthlyVnd)}
                                  </td>
                                  <td
                                    className={`py-2.5 px-3 font-semibold ${
                                      sc.interestDiffVnd > 0
                                        ? 'fin-accent-text'
                                        : 'fin-muted'
                                    }`}
                                  >
                                    {sc.interestDiffVnd > 0 ? '+' : ''}
                                    {formatCompactVnd(sc.interestDiffVnd)}
                                  </td>
                                  <td
                                    className={`py-2.5 px-3 font-bold ${
                                      (sc.dsrPeakPercent || 0) > 65
                                        ? 'text-[#DC2626] dark:text-[#F87171]'
                                        : (sc.dsrPeakPercent || 0) > 50
                                        ? 'text-[#D97706] dark:text-[#F59E0B]'
                                        : 'text-[#0D9488] dark:text-[#14B8A6]'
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
                      <div className="fin-subcard grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4">
                        <div>
                          <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                            className="fin-select-sm w-full text-xs font-semibold"
                          >
                            <option value="partial">Trả trước một phần gốc</option>
                            <option value="full">Tất toán toàn bộ dư nợ</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                            className="fin-input-sm w-full text-xs font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold fin-muted mb-1.5">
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
                            className="fin-input-sm w-full text-xs font-bold disabled:opacity-50"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold fin-muted mb-1.5">
                            Phí trả trước hạn
                          </label>
                          <div className="flex gap-1.5">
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
                              className="fin-input-sm w-full text-xs font-bold"
                            />
                            <select
                              value={prepayment.feeType}
                              onChange={(e) =>
                                setPrepayment((p) => ({
                                  ...p,
                                  feeType: e.target.value as 'percent' | 'fixed_vnd',
                                }))
                              }
                              className="fin-select-sm text-[11px] font-semibold shrink-0"
                            >
                              <option value="percent">%</option>
                              <option value="fixed_vnd">VNĐ</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {!activePrepay.valid ? (
                        <div className="p-4 rounded-xl fin-badge-gold text-xs">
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
                                className={`p-4 cursor-pointer space-y-2.5 ${
                                  prepayment.strategy === opt.key
                                    ? 'fin-choice-active'
                                    : 'fin-choice'
                                }`}
                              >
                                <div className="text-xs font-extrabold fin-text">
                                  {opt.title}
                                </div>
                                <div className="space-y-1.5 text-xs tabular-nums">
                                  <div className="flex justify-between">
                                    <span className="fin-muted">Tiền lãi tiết kiệm được:</span>
                                    <strong className="text-[#0D9488] dark:text-[#14B8A6]">
                                      {formatVnd(opt.data.interestSavedVnd)}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="fin-muted">Phí trả trước hạn:</span>
                                    <strong className="text-[#DC2626] dark:text-[#F87171]">
                                      {formatVnd(opt.data.prepaymentFeeVnd)}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between border-t border-[var(--fin-border)] pt-1.5">
                                    <span className="font-semibold fin-text">
                                      Tiết kiệm ròng sau phí:
                                    </span>
                                    <strong
                                      className={
                                        opt.data.netSavingsAfterFeeVnd >= 0
                                          ? 'fin-primary-text'
                                          : 'text-[#DC2626] dark:text-[#F87171]'
                                      }
                                    >
                                      {formatVnd(opt.data.netSavingsAfterFeeVnd)}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="fin-muted">Thời gian rút ngắn:</span>
                                    <strong className="fin-text">
                                      {opt.data.monthsShortened > 0
                                        ? `${opt.data.monthsShortened} tháng (${opt.data.periodsShortened} kỳ)`
                                        : '0 tháng (giữ nguyên kỳ)'}
                                    </strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="fin-muted">Kỳ kế tiếp phải trả:</span>
                                    <strong className="fin-text">{formatVnd(opt.data.newNextPeriodPaymentVnd)}</strong>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="fin-subcard p-3.5 text-xs flex flex-wrap items-center justify-between gap-2 tabular-nums">
                            <span className="fin-muted">
                              Tổng cần thanh toán ngày{' '}
                              <strong className="fin-text">{formatViDate(activePrepay.prepaymentDate)}</strong> (Kỳ định kỳ + Trả trước gốc + Phí):
                            </span>
                            <strong className="text-base fin-primary-text">
                              {formatVnd(activePrepay.totalPayableOnPrepaymentDateVnd)}
                            </strong>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* TAB 5: METHODOLOGY & LEGAL REFERENCES */}
                  {activeTab === 'methodology' && (
                    <div className="space-y-4 text-xs fin-text leading-relaxed">
                      <div className="fin-subcard p-4 space-y-2">
                        <h4 className="font-bold text-sm fin-text flex items-center gap-1.5">
                          <Calculator className="w-4 h-4 text-[var(--fin-primary)]" />
                          Công thức tính toán áp dụng
                        </h4>
                        <ul className="list-disc pl-5 space-y-1.5 fin-muted">
                          <li>
                            <strong className="fin-text">Tính lãi ngày thực tế (Thông tư 14/2017/TT-NHNN):</strong>{' '}
                            <code>Lãi kỳ = Dư nợ gốc thực tế × Lãi suất năm × Số ngày duy trì dư nợ / 365</code>.
                          </li>
                          <li>
                            <strong className="fin-text">Trả gốc đều, dư nợ giảm dần:</strong>{' '}
                            <code>Gốc kỳ = Số tiền vay / Số kỳ trả gốc</code>; kỳ cuối tự điều chỉnh sai số làm tròn để dư nợ cuối bằng 0 VNĐ.
                          </li>
                          <li>
                            <strong className="fin-text">Trả góp đều (Niên kim PMT):</strong>{' '}
                            <code>PMT = P × r × (1+r)^n / [(1+r)^n − 1]</code>, tự tính lại PMT trên dư nợ còn lại mỗi khi lãi suất chuyển giai đoạn (ưu đãi → thả nổi).
                          </li>
                          <li>
                            <strong className="fin-text">Lãi trên dư nợ ban đầu (Flat Rate):</strong>{' '}
                            <code>Lãi kỳ = Số tiền vay ban đầu × Lãi suất năm × Tỷ lệ năm</code>, kèm tính toán lãi suất dư nợ giảm dần tương đương (IRR) để người dùng so sánh minh bạch.
                          </li>
                          <li>
                            <strong className="fin-text">Debt Service Ratio (DSR):</strong>{' '}
                            <code>DSR = Tổng nghĩa vụ trả nợ định kỳ / Thu nhập ròng định kỳ × 100%</code>.
                          </li>
                        </ul>
                      </div>

                      <div className="p-4 rounded-2xl bg-[var(--fin-primary-soft)] border border-[var(--fin-border)] space-y-2.5">
                        <h4 className="font-bold text-sm fin-text">
                          Văn bản pháp lý tham chiếu (Ngân hàng Nhà nước Việt Nam)
                        </h4>
                        <div className="space-y-2">
                          {BANKING_LEGAL_REFERENCES.map((ref) => (
                            <div
                              key={ref.code}
                              className="p-3 rounded-xl bg-[var(--fin-surface)] border border-[var(--fin-border)]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-1">
                                <span className="font-bold fin-text">
                                  {ref.code}
                                </span>
                                <a
                                  href={ref.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold fin-primary-text hover:underline"
                                >
                                  <span>Văn bản gốc</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                              <p className="text-[11px] fin-muted mt-1">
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
          <div className="fin-disclaimer p-3.5 text-[11px] flex items-start gap-2">
            <Info className="w-4 h-4 text-[var(--fin-accent-text)] shrink-0 mt-0.5" />
            <span>{MANDATORY_FINANCE_DISCLAIMER}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
