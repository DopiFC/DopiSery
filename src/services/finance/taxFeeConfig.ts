/**
 * Auditable Vietnamese Banking, Tax & Fee Configuration Registry (Updated 2026-12-27).
 *
 * Principles enforced (per PHẦN VII):
 * 1. Never invents unverified tax rates or applies a single tax rate across all asset classes.
 * 2. Clearly separates Resident Individual vs Corporate / Non-resident notes.
 * 3. Every rule carries its legal citation, effective date, official source URL, and verification status.
 * 4. Every tax/fee rate is user-editable in the UI so users can match their exact contract/brokerage schedule.
 */

export type AssetCategoryKey =
  | 'banking_loan'
  | 'gold'
  | 'stocks'
  | 'real_estate'
  | 'savings'
  | 'bonds'
  | 'funds'
  | 'custom';

export type VerificationStatus = 'verified_regulation' | 'user_input_contract';

export interface TaxFeeRuleConfig {
  id: string;
  name: string;
  assetCategory: AssetCategoryKey;
  calculationBasis: string;
  defaultRatePercent?: number;
  thresholdVnd?: number;
  appliesTo: 'resident_individual' | 'contract_specific';
  effectiveDate: string;
  lastCheckedDate: string;
  legalCitation: string;
  sourceTitle: string;
  sourceUrl: string;
  status: VerificationStatus;
  notes: string;
}

export const TAX_FEE_CONFIG_LAST_UPDATED = '2026-12-27';

export const BANKING_LEGAL_REFERENCES = [
  {
    code: 'Thông tư 39/2016/TT-NHNN & VBHN 86/VBHN-NHNN (2026)',
    effectiveDate: '2017-03-15',
    summary:
      'Quy định về hoạt động cho vay của tổ chức tín dụng, chi nhánh ngân hàng nước ngoài đối với khách hàng; lãi suất cho vay, phương thức trả nợ gốc/lãi và phí theo thỏa thuận hợp đồng phù hợp quy định pháp luật.',
    url: 'https://vanban.chinhphu.vn/?docid=218709&pageid=27160',
  },
  {
    code: 'Thông tư 14/2017/TT-NHNN',
    effectiveDate: '2018-01-01',
    summary:
      'Quy định phương pháp tính lãi trong hoạt động nhận tiền gửi, cấp tín dụng: Lãi suất quy đổi %/năm với 1 năm = 365 ngày; Số tiền lãi = ∑(Số dư thực tế × Số ngày duy trì số dư × Lãi suất năm) / 365 (hoặc theo thỏa thuận hợp đồng minh bạch).',
    url: 'https://vanban.chinhphu.vn/?docid=191944&pageid=27160',
  },
  {
    code: 'Thông tư 29/2026/TT-NHNN',
    effectiveDate: '2026-08-15',
    summary:
      'Ban hành ngày 30/06/2026, hiệu lực từ 15/08/2026: Sửa đổi, bổ sung một số điều của Thông tư 39/2016/TT-NHNN về hạn mức khoản vay giá trị nhỏ, cho vay bằng phương tiện điện tử và minh bạch thông tin thỏa thuận cho vay.',
    url: 'https://vanban.chinhphu.vn/?docid=218709&pageid=27160',
  },
] as const;

export const TAX_FEE_CONFIG_REGISTRY: TaxFeeRuleConfig[] = [
  // 1. CHỨNG KHOÁN (CỔ PHIẾU NIÊM YẾT / ĐĂNG KÝ GIAO DỊCH)
  {
    id: 'stock_sell_pit',
    name: 'Thuế TNCN chuyển nhượng chứng khoán (cá nhân cư trú)',
    assetCategory: 'stocks',
    calculationBasis: '0,1% × Giá trị chuyển nhượng từng lần bán',
    defaultRatePercent: 0.1,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Luật Thuế TNCN số 109/2025/QH15; Khoản 2 Điều 10 & Điều 54 Nghị định 253/2026/NĐ-CP',
    sourceTitle: 'Báo Điện tử Chính phủ – Thuế TNCN đối với chuyển nhượng chứng khoán',
    sourceUrl: 'https://xaydungchinhsach.chinhphu.vn/thue-thu-nhap-ca-nhan-doi-voi-thu-nhap-tu-chuyen-nhuong-chung-khoan-119260703164200344.htm',
    status: 'verified_regulation',
    notes:
      'Áp dụng cho cá nhân chuyển nhượng cổ phiếu, quyền mua, chứng chỉ quỹ niêm yết. Tổ chức/doanh nghiệp trong nước áp dụng thuế TNDN riêng (không dùng mức 0,1% TNCN này).',
  },
  {
    id: 'stock_cash_dividend_pit',
    name: 'Thuế TNCN cổ tức bằng tiền mặt (đầu tư vốn)',
    assetCategory: 'stocks',
    calculationBasis: '5% × Tổng cổ tức tiền mặt nhận được',
    defaultRatePercent: 5.0,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Luật Thuế TNCN số 109/2025/QH15; Điều 9 Nghị định 253/2026/NĐ-CP',
    sourceTitle: 'Cổng thông tin Chính phủ – Luật Thuế TNCN & Nghị định 253/2026/NĐ-CP',
    sourceUrl: 'https://xaydungchinhsach.chinhphu.vn/van-ban-hop-nhat-so-192-2026-vbhn-lq-vpqh-luat-thue-thu-nhap-ca-nhan-119261224143324545.htm',
    status: 'verified_regulation',
    notes:
      'Khấu trừ tại nguồn khi tổ chức phát hành chi trả cổ tức tiền mặt cho cá nhân. Cổ tức bằng cổ phiếu chưa thu thuế tại thời điểm nhận cổ phiếu; kê khai khi bán số cổ phiếu đó.',
  },
  {
    id: 'stock_brokerage_fee',
    name: 'Phí giao dịch mua/bán tại Công ty Chứng khoán',
    assetCategory: 'stocks',
    calculationBasis: '% × Giá trị giao dịch (theo biểu phí CTCK của người dùng)',
    defaultRatePercent: 0.15,
    appliesTo: 'contract_specific',
    effectiveDate: '2026-01-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Biểu phí dịch vụ chứng khoán theo quy định Bộ Tài chính & từng CTCK',
    sourceTitle: 'Người dùng tự nhập theo biểu phí thực tế tại CTCK (thường 0% – 0,35%)',
    sourceUrl: 'https://ssc.gov.vn',
    status: 'user_input_contract',
    notes: 'Mức phí khác nhau giữa từng công ty chứng khoán và gói tài khoản; người dùng tự điều chỉnh.',
  },

  // 2. VÀNG
  {
    id: 'gold_transfer_pit',
    name: 'Thuế TNCN chuyển nhượng vàng của cá nhân',
    assetCategory: 'gold',
    calculationBasis: 'Chưa thu thuế TNCN chuyển nhượng vàng miếng tại thời điểm hiện hành; người dùng tự nhập nếu phát sinh',
    defaultRatePercent: 0,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Luật Thuế TNCN số 109/2025/QH15 & Thông cáo Bộ Tài chính ngày 30/06/2026',
    sourceTitle: 'Báo Chính phủ – Bộ Tài chính: Chưa thu thuế chuyển nhượng vàng miếng từ 01/07/2026',
    sourceUrl: 'https://baochinhphu.vn/chua-thu-thue-chuyen-nhuong-vang-mieng-tu-ngay-1-7-2026-102260630112726952.htm',
    status: 'verified_regulation',
    notes:
      'Luật Thuế TNCN 109/2025/QH15 giao Chính phủ quy định ngưỡng giá trị và thời điểm áp dụng theo lộ trình quản lý thị trường vàng; Bộ Tài chính xác nhận chưa thu từ 01/07/2026. Chênh lệch giá mua – giá bán đã phản ánh trực tiếp vào Giá mua và Giá bán người dùng nhập.',
  },

  // 3. BẤT ĐỘNG SẢN
  {
    id: 're_transfer_pit',
    name: 'Thuế TNCN chuyển nhượng bất động sản (cá nhân cư trú)',
    assetCategory: 'real_estate',
    calculationBasis: '2% × Giá chuyển nhượng hợp đồng (hoặc bảng giá đất/hệ số theo quy định nếu thấp hơn)',
    defaultRatePercent: 2.0,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Luật Thuế TNCN số 109/2025/QH15; Nghị định 253/2026/NĐ-CP (lưu ý miễn thuế nhà ở duy nhất đủ điều kiện Điều 19)',
    sourceTitle: 'Báo Điện tử Chính phủ – Thuế TNCN đối với thu nhập từ chuyển nhượng bất động sản',
    sourceUrl: 'https://xaydungchinhsach.chinhphu.vn/thue-thu-nhap-ca-nhan-doi-voi-thu-nhap-tu-chuyen-nhuong-bat-dong-san-119260704103908616.htm',
    status: 'verified_regulation',
    notes:
      'Trường hợp cá nhân chỉ có duy nhất một nhà ở, quyền sử dụng đất ở tại Việt Nam đáp ứng đủ điều kiện luật định có thể được miễn (người dùng có thể chỉnh về 0%).',
  },
  {
    id: 're_registration_fee',
    name: 'Lệ phí trước bạ đăng ký quyền sở hữu nhà, đất',
    assetCategory: 'real_estate',
    calculationBasis: '0,5% × Giá tính lệ phí trước bạ (tối đa theo khung quy định)',
    defaultRatePercent: 0.5,
    appliesTo: 'resident_individual',
    effectiveDate: '2022-03-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Khoản 1 Điều 8 Nghị định 10/2022/NĐ-CP (sửa đổi, bổ sung bởi Nghị định 175/2025/NĐ-CP)',
    sourceTitle: 'Cổng thông tin Chính phủ – Nghị định quy định về lệ phí trước bạ',
    sourceUrl: 'https://vanban.chinhphu.vn/',
    status: 'verified_regulation',
    notes: 'Thông thường bên mua nộp khi sang tên sổ đỏ/sổ hồng (có thể thỏa thuận khác trong hợp đồng).',
  },
  {
    id: 're_rental_tax_2026',
    name: 'Thuế cho thuê bất động sản của cá nhân (GTGT & TNCN từ 2026)',
    assetCategory: 'real_estate',
    calculationBasis:
      'Miễn nếu tổng doanh thu cho thuê năm ≤ 1 tỷ VNĐ. Khi vượt 1 tỷ VNĐ/năm: GTGT = 5% × Toàn bộ doanh thu; TNCN = 5% × (Doanh thu năm − 1 tỷ VNĐ)',
    defaultRatePercent: 5.0,
    thresholdVnd: 1_000_000_000,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-01-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Khoản 4 Điều 7 Luật Thuế TNCN 109/2025/QH15; Nghị định 68/2026/NĐ-CP & Khoản 1 Điều 1 Nghị định 141/2026/NĐ-CP',
    sourceTitle: 'Quy định thuế cho thuê bất động sản của cá nhân năm 2026',
    sourceUrl: 'https://gdt.gov.vn',
    status: 'verified_regulation',
    notes:
      'Ngưỡng 1 tỷ VNĐ/năm tính trên tổng doanh thu cho thuê tất cả BĐS của một cá nhân trong năm. Công cụ hỗ trợ cả chế độ tự tính theo ngưỡng 1 tỷ/năm lẫn chế độ tự nhập thuế suất thực tế.',
  },

  // 4. TIỀN GỬI TIẾT KIỆM
  {
    id: 'savings_interest_pit',
    name: 'Thuế TNCN lãi tiền gửi tiết kiệm cá nhân tại TCTD',
    assetCategory: 'savings',
    calculationBasis: 'Miễn thuế TNCN (0%) đối với cá nhân gửi tiết kiệm tại ngân hàng / tổ chức tín dụng',
    defaultRatePercent: 0,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Luật Thuế TNCN số 109/2025/QH15 & Điều 24 Nghị định 253/2026/NĐ-CP',
    sourceTitle: 'Cổng thông tin Chính phủ – Miễn thuế TNCN lãi tiền gửi ngân hàng của cá nhân',
    sourceUrl: 'https://xaydungchinhsach.chinhphu.vn/van-ban-hop-nhat-so-192-2026-vbhn-lq-vpqh-luat-thue-thu-nhap-ca-nhan-119261224143324545.htm',
    status: 'verified_regulation',
    notes: 'Lãi tiền gửi của doanh nghiệp hạch toán vào thu nhập tài chính chịu thuế TNDN (người dùng doanh nghiệp có thể nhập riêng).',
  },

  // 5. TRÁI PHIẾU
  {
    id: 'bond_coupon_pit',
    name: 'Thuế TNCN lãi coupon trái phiếu doanh nghiệp',
    assetCategory: 'bonds',
    calculationBasis: '5% × Tiền lãi coupon nhận được (Miễn 0% đối với Trái phiếu Chính phủ & chính quyền địa phương theo Khoản 1 Điều 24 NĐ 253/2026/NĐ-CP)',
    defaultRatePercent: 5.0,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Điều 9 & Khoản 1 Điều 24 Nghị định 253/2026/NĐ-CP',
    sourceTitle: 'Cục Thuế / Chính phủ – Quy định thuế TNCN đầu tư vốn và miễn thuế trái phiếu Chính phủ',
    sourceUrl: 'https://gdt.gov.vn',
    status: 'verified_regulation',
    notes: 'Nếu chọn Trái phiếu Chính phủ / Chính quyền địa phương, hệ thống tự chuyển thuế lãi coupon về 0%.',
  },
  {
    id: 'bond_transfer_pit',
    name: 'Thuế TNCN chuyển nhượng trái phiếu trước đáo hạn',
    assetCategory: 'bonds',
    calculationBasis: '0,1% × Giá trị chuyển nhượng (chỉ phát sinh khi bán thứ cấp; đáo hạn nhận gốc không chịu thuế chuyển nhượng)',
    defaultRatePercent: 0.1,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Khoản 2 Điều 10 & Điều 54 Nghị định 253/2026/NĐ-CP',
    sourceTitle: 'Báo Điện tử Chính phủ – Thuế TNCN chuyển nhượng chứng khoán/trái phiếu',
    sourceUrl: 'https://xaydungchinhsach.chinhphu.vn/thue-thu-nhap-ca-nhan-doi-voi-thu-nhap-tu-chuyen-nhuong-chung-khoan-119260703164200344.htm',
    status: 'verified_regulation',
    notes: 'Trái phiếu xanh mua trực tiếp từ tổ chức phát hành được miễn thuế chuyển nhượng theo Nghị định 253/2026/NĐ-CP.',
  },

  // 6. QUỸ ĐẦU TƯ (QUỸ MỞ & ETF)
  {
    id: 'fund_transfer_pit',
    name: 'Thuế TNCN bán / chuyển nhượng chứng chỉ quỹ',
    assetCategory: 'funds',
    calculationBasis:
      '0,1% × Giá trị bán (Miễn 0% đối với chứng chỉ Quỹ mở nắm giữ từ đủ 02 năm trở lên theo Điều 43 NĐ 253/2026/NĐ-CP)',
    defaultRatePercent: 0.1,
    appliesTo: 'resident_individual',
    effectiveDate: '2026-07-01',
    lastCheckedDate: TAX_FEE_CONFIG_LAST_UPDATED,
    legalCitation: 'Điều 43 & Điều 54 Nghị định 253/2026/NĐ-CP',
    sourceTitle: 'Cục Thuế – Miễn thuế TNCN chuyển nhượng chứng chỉ quỹ mở nắm giữ đủ 2 năm',
    sourceUrl: 'https://gdt.gov.vn',
    status: 'verified_regulation',
    notes:
      'Lợi tức được chia từ quỹ đầu tư chứng khoán/quỹ BĐS cho cá nhân được giảm 50% thuế TNCN (còn 2,5%) giai đoạn 01/07/2026 – 30/06/2031 theo Điều 44 Nghị định 253/2026/NĐ-CP.',
  },
];

export function getTaxRulesForAsset(category: AssetCategoryKey): TaxFeeRuleConfig[] {
  return TAX_FEE_CONFIG_REGISTRY.filter((r) => r.assetCategory === category);
}

/**
 * Gold mass unit conversions in Vietnam:
 * 1 lượng (cây) = 10 chỉ = 100 phân = 37.5 gram
 * 1 chỉ = 3.75 gram
 * 1 phân = 0.375 gram
 */
export type GoldWeightUnit = 'luong' | 'chi' | 'phan' | 'gram';

export const GOLD_GRAMS_PER_UNIT: Record<GoldWeightUnit, number> = {
  luong: 37.5,
  chi: 3.75,
  phan: 0.375,
  gram: 1.0,
};

export function convertGoldUnits(
  quantity: number,
  fromUnit: GoldWeightUnit,
  toUnit: GoldWeightUnit
): number {
  if (!Number.isFinite(quantity) || quantity < 0) return 0;
  if (fromUnit === toUnit) return quantity;
  const totalGrams = quantity * GOLD_GRAMS_PER_UNIT[fromUnit];
  return totalGrams / GOLD_GRAMS_PER_UNIT[toUnit];
}
