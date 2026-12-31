import { ToolId } from '../types';

export interface RouteMeta {
  path: string; // Path relative to BASE_URL ('/DopiSery/'), e.g. '/', '/pdftoword'
  toolId: ToolId;
  title: string;
  breadcrumbCategory?: string;
  breadcrumbLabel: string;
  description: string;
  relatedToolIds: ToolId[];
}

export const APP_ROUTES: RouteMeta[] = [
  {
    path: '/',
    toolId: 'home',
    title: 'DopiSery - Bộ công cụ văn phòng & xử lý tài liệu trực tuyến',
    breadcrumbLabel: 'Trang chủ',
    description:
      'Chuyển đổi, chỉnh sửa, bảo mật và tối ưu tài liệu ngay trên trình duyệt. Đơn giản, nhanh chóng và thuận tiện cho công việc hằng ngày.',
    relatedToolIds: ['pdf-to-word', 'protect-pdf', 'merge-pdf'],
  },
  {
    path: '/pdftoword',
    toolId: 'pdf-to-word',
    title: 'Chuyển đổi PDF sang Word | DopiSery',
    breadcrumbCategory: 'Chuyển đổi tài liệu',
    breadcrumbLabel: 'PDF sang Word',
    description:
      'Chuyển PDF thành tài liệu Word có thể chỉnh sửa trực tiếp. Hỗ trợ PDF chứa văn bản và PDF được quét bằng OCR.',
    relatedToolIds: ['word-to-pdf', 'extract-text', 'protect-pdf'],
  },
  {
    path: '/wordtopdf',
    toolId: 'word-to-pdf',
    title: 'Chuyển đổi Word sang PDF | DopiSery',
    breadcrumbCategory: 'Chuyển đổi tài liệu',
    breadcrumbLabel: 'Word sang PDF',
    description:
      'Chuyển tài liệu Word (.docx) thành PDF văn bản chuẩn Unicode tiếng Việt trực tiếp trên trình duyệt.',
    relatedToolIds: ['pdf-to-word', 'merge-pdf', 'protect-pdf'],
  },
  {
    path: '/protectpdf',
    toolId: 'protect-pdf',
    title: 'Bảo vệ PDF bằng mật khẩu (AES-256) | DopiSery',
    breadcrumbCategory: 'Bảo mật PDF',
    breadcrumbLabel: 'Bảo vệ PDF',
    description:
      'Đặt mật khẩu mở tệp và mã hóa chuẩn AES-256 cho tài liệu PDF trực tiếp trên trình duyệt.',
    relatedToolIds: ['watermark-pdf', 'compress-pdf', 'pdf-to-word'],
  },
  {
    path: '/mergepdf',
    toolId: 'merge-pdf',
    title: 'Gộp nhiều file PDF | DopiSery',
    breadcrumbCategory: 'Chỉnh sửa và bố cục',
    breadcrumbLabel: 'Gộp PDF',
    description:
      'Hợp nhất nhiều tập tin PDF thành một tài liệu duy nhất theo thứ tự tùy chọn.',
    relatedToolIds: ['split-pdf', 'organize-pdf', 'compress-pdf'],
  },
  {
    path: '/splitpdf',
    toolId: 'split-pdf',
    title: 'Tách trang PDF | DopiSery',
    breadcrumbCategory: 'Chỉnh sửa và bố cục',
    breadcrumbLabel: 'Tách PDF',
    description:
      'Trích xuất các trang cụ thể hoặc chia nhỏ tài liệu PDF theo khoảng trang mong muốn.',
    relatedToolIds: ['merge-pdf', 'organize-pdf', 'page-number-pdf'],
  },
  {
    path: '/compresspdf',
    toolId: 'compress-pdf',
    title: 'Nén & Tối ưu PDF | DopiSery',
    breadcrumbCategory: 'Tối ưu hóa',
    breadcrumbLabel: 'Nén PDF',
    description:
      'Giảm dung lượng và tuyến tính hóa cấu trúc PDF bằng QPDF WebAssembly ngay trên trình duyệt.',
    relatedToolIds: ['merge-pdf', 'split-pdf', 'protect-pdf'],
  },
  {
    path: '/organizepdf',
    toolId: 'organize-pdf',
    title: 'Xoay, sắp xếp & xóa trang PDF | DopiSery',
    breadcrumbCategory: 'Chỉnh sửa và bố cục',
    breadcrumbLabel: 'Xoay & Sắp xếp PDF',
    description:
      'Xem trước từng trang PDF, xoay góc 90°/180°, đảo thứ tự hoặc xóa trang không cần thiết.',
    relatedToolIds: ['split-pdf', 'merge-pdf', 'page-number-pdf'],
  },
  {
    path: '/watermark',
    toolId: 'watermark-pdf',
    title: 'Thêm Watermark vào PDF | DopiSery',
    breadcrumbCategory: 'Chỉnh sửa và bố cục',
    breadcrumbLabel: 'Thêm Watermark',
    description:
      'Đóng dấu bản quyền chữ mờ hỗ trợ đầy đủ tiếng Việt có dấu lên các trang PDF.',
    relatedToolIds: ['protect-pdf', 'page-number-pdf', 'organize-pdf'],
  },
  {
    path: '/pagenumber',
    toolId: 'page-number-pdf',
    title: 'Đánh số trang PDF | DopiSery',
    breadcrumbCategory: 'Chỉnh sửa và bố cục',
    breadcrumbLabel: 'Đánh số trang PDF',
    description:
      'Chèn số thứ tự trang tự động ở đầu hoặc cuối trang với nhiều định dạng chuyên nghiệp.',
    relatedToolIds: ['watermark-pdf', 'merge-pdf', 'organize-pdf'],
  },
  {
    path: '/imagetopdf',
    toolId: 'images-to-pdf',
    title: 'Chuyển ảnh sang PDF | DopiSery',
    breadcrumbCategory: 'Chuyển đổi tài liệu',
    breadcrumbLabel: 'Ảnh sang PDF',
    description:
      'Ghép nhiều hình ảnh JPG, PNG, WebP thành một tài liệu PDF khổ A4 gọn gàng.',
    relatedToolIds: ['pdf-to-word', 'word-to-pdf', 'merge-pdf'],
  },
  {
    path: '/extracttext',
    toolId: 'extract-text',
    title: 'Trích xuất văn bản từ PDF | DopiSery',
    breadcrumbCategory: 'Chuyển đổi tài liệu',
    breadcrumbLabel: 'Trích xuất văn bản',
    description:
      'Lấy toàn bộ nội dung chữ trong file PDF, tìm kiếm nhanh và tải tệp .TXT.',
    relatedToolIds: ['pdf-to-word', 'text-tools', 'merge-pdf'],
  },
  {
    path: '/wordcounter',
    toolId: 'text-tools',
    title: 'Đếm từ & Định dạng văn bản | DopiSery',
    breadcrumbCategory: 'Tiện ích văn phòng',
    breadcrumbLabel: 'Đếm từ',
    description:
      'Đếm từ, ký tự, thời gian đọc theo thời gian thực và chuẩn hóa định dạng văn bản.',
    relatedToolIds: ['extract-text', 'pdf-to-word', 'qr-code'],
  },
  {
    path: '/qrcode',
    toolId: 'qr-code',
    title: 'Tạo mã QR Offline | DopiSery',
    breadcrumbCategory: 'Tiện ích văn phòng',
    breadcrumbLabel: 'Tạo mã QR',
    description:
      'Tạo và tùy chỉnh mã QR từ đường dẫn, văn bản hoặc Wi-Fi trực tiếp trên trình duyệt.',
    relatedToolIds: ['text-tools', 'merge-excel', 'pdf-to-word'],
  },
  {
    path: '/mergeexcel',
    toolId: 'merge-excel',
    title: 'Gộp các file Excel | DopiSery',
    breadcrumbCategory: 'Tiện ích văn phòng',
    breadcrumbLabel: 'Gộp file Excel',
    description:
      'Gộp nhiều file .xlsx, .xls, .csv thành một tệp duy nhất theo từng Sheet hoặc nối dòng.',
    relatedToolIds: ['pdf-to-word', 'text-tools', 'qr-code'],
  },
  {
    path: '/finance',
    toolId: 'finance-overview',
    title: 'DopiSery Finance – Công cụ Tài chính Cá nhân',
    breadcrumbCategory: 'Tài chính',
    breadcrumbLabel: 'DopiSery Finance',
    description:
      'Công cụ hỗ trợ bạn mô phỏng khoản vay, đánh giá dòng tiền và ước tính hiệu quả đầu tư.',
    relatedToolIds: ['loan-calculator', 'investment-calculator'],
  },
  {
    path: '/finance/loan-calculator',
    toolId: 'loan-calculator',
    title: 'Ước tính khoản vay (Loan Calculator) | DopiSery Finance',
    breadcrumbCategory: 'Tài chính',
    breadcrumbLabel: 'Ước tính khoản vay',
    description:
      'Tính lịch trả nợ theo từng kỳ, Actual/365, PMT, lãi ưu đãi thả nổi, DSR, Stress Test và trả nợ trước hạn.',
    relatedToolIds: ['investment-calculator', 'finance-overview'],
  },
  {
    path: '/finance/investment-calculator',
    toolId: 'investment-calculator',
    title: 'Ước tính lợi nhuận đầu tư (7 kênh tài sản) | DopiSery Finance',
    breadcrumbCategory: 'Tài chính',
    breadcrumbLabel: 'Ước tính lợi nhuận đầu tư',
    description:
      'Ước tính lợi nhuận cho Vàng, Chứng khoán, Bất động sản, Tiết kiệm, Trái phiếu, Quỹ đầu tư và Dự án kinh doanh với ROI, CAGR, XIRR.',
    relatedToolIds: ['loan-calculator', 'finance-overview'],
  },
  {
    path: '/library',
    toolId: 'library',
    title: 'Kho tài liệu công cụ – DopiSery Library (Coming Soon) | DopiSery',
    breadcrumbCategory: 'Kho tài liệu công cụ',
    breadcrumbLabel: 'Kho tài liệu công cụ',
    description:
      'Kho tài liệu công cụ đang được phát triển. Nơi tổng hợp và chia sẻ miễn phí các tài liệu, biểu mẫu, công cụ văn phòng và tài nguyên hữu ích.',
    relatedToolIds: ['pdf-to-word', 'word-to-pdf', 'finance-overview'],
  },
  {
    path: '/guide',
    toolId: 'guide',
    title: 'Hướng dẫn sử dụng | DopiSery',
    breadcrumbCategory: 'Hỗ trợ',
    breadcrumbLabel: 'Hướng dẫn sử dụng',
    description:
      'Hướng dẫn chi tiết cách sử dụng toàn bộ công cụ văn phòng PDF, Word, Excel, DopiSery Finance và giải đáp câu hỏi thường gặp.',
    relatedToolIds: ['pdf-to-word', 'word-to-pdf', 'loan-calculator'],
  },
  {
    path: '/terms',
    toolId: 'terms',
    title: 'Điều khoản sử dụng | DopiSery',
    breadcrumbCategory: 'Pháp lý',
    breadcrumbLabel: 'Điều khoản sử dụng',
    description:
      'Điều khoản sử dụng chi tiết cho nền tảng DopiSery bao gồm công cụ xử lý tài liệu, DopiSery Finance, Kho tài liệu công cụ và quyền riêng tư.',
    relatedToolIds: ['guide', 'library', 'home'],
  },
];

export function getRouteByToolId(toolId: ToolId): RouteMeta {
  return APP_ROUTES.find((r) => r.toolId === toolId) || APP_ROUTES[0];
}

export function normalizeRoutePath(rawSubPath: string): string {
  let cleaned = rawSubPath.trim().toLowerCase();
  cleaned = cleaned.replace(/\/index\.html$/i, '').replace(/\.html$/i, '').replace(/\/+$/, '');
  if (!cleaned) return '/';
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

export function getRouteBySubPath(subPath: string): RouteMeta | null {
  const normalized = normalizeRoutePath(subPath);
  return APP_ROUTES.find((r) => r.path === normalized) || null;
}

export const STATIC_ROUTE_SLUGS = APP_ROUTES.filter((r) => r.path !== '/').map((r) =>
  r.path.replace(/^\//, '')
);
