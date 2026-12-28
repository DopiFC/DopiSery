import { ToolId, ToolItem } from '../types';

export type ToolCategoryId = 'convert' | 'security' | 'edit' | 'optimize' | 'office';

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  accentClass: string;
  badgeBgClass: string;
}

export interface ExtendedToolItem extends ToolItem {
  keywords: string[];
  accentColor: string;
  iconBgClass: string;
  iconColorClass: string;
  capabilities?: string[];
}

export const TOOL_CATEGORIES: ToolCategoryMeta[] = [
  {
    id: 'convert',
    label: 'Chuyển đổi tài liệu',
    shortLabel: 'Chuyển đổi',
    description: 'Chuyển đổi qua lại giữa PDF, Word (.docx), hình ảnh và văn bản thuần.',
    accentClass: 'text-blue-600 dark:text-blue-400',
    badgeBgClass: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60',
  },
  {
    id: 'security',
    label: 'Bảo mật PDF',
    shortLabel: 'Bảo mật PDF',
    description: 'Đặt mật khẩu mở tệp, mã hóa AES-256 và giới hạn quyền in ấn, sao chép.',
    accentClass: 'text-violet-600 dark:text-violet-400',
    badgeBgClass: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60',
  },
  {
    id: 'edit',
    label: 'Chỉnh sửa và bố cục',
    shortLabel: 'Chỉnh sửa PDF',
    description: 'Gộp, tách, xoay, sắp xếp, xóa trang, đánh số trang và đóng dấu bản quyền.',
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    badgeBgClass: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60',
  },
  {
    id: 'optimize',
    label: 'Tối ưu hóa',
    shortLabel: 'Tối ưu hóa',
    description: 'Nén cấu trúc và tuyến tính hóa tệp PDF để giảm dung lượng, mở nhanh hơn.',
    accentClass: 'text-sky-600 dark:text-sky-400',
    badgeBgClass: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
  },
  {
    id: 'office',
    label: 'Tiện ích văn phòng',
    shortLabel: 'Tiện ích văn phòng',
    description: 'Xử lý bảng tính Excel, đếm từ, chuẩn hóa văn bản và tạo mã QR offline.',
    accentClass: 'text-emerald-600 dark:text-emerald-400',
    badgeBgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
  },
];

export const TOOLS_DATA: ExtendedToolItem[] = [
  {
    id: 'pdf-to-word',
    name: 'PDF sang Word',
    tagline: 'Chuyển đổi & Chỉnh sửa trực tiếp',
    category: 'convert',
    isPopular: true,
    badge: 'Phổ biến',
    iconName: 'FileText',
    description:
      'Chuyển PDF thành Word (.docx) có thể chỉnh sửa trực tiếp, hỗ trợ nhận diện OCR.',
    keywords: ['pdf', 'word', 'docx', 'ocr', 'scan', 'chuyen doi', 'soan thao'],
    accentColor: 'blue',
    iconBgClass: 'bg-gradient-to-br from-blue-500 to-indigo-600 border-blue-500/20 shadow-sm shadow-blue-500/25',
    iconColorClass: 'text-white',
    capabilities: ['Nhận diện OCR Tiếng Việt', 'Trình soạn thảo trực tiếp', 'Xuất .DOCX & .TXT'],
  },
  {
    id: 'word-to-pdf',
    name: 'Word sang PDF',
    tagline: 'Chuyển .DOCX sang PDF chuẩn Unicode',
    category: 'convert',
    isPopular: true,
    isNew: true,
    badge: 'Mới',
    iconName: 'FileDown',
    description:
      'Chuyển tài liệu Word (.docx) thành PDF văn bản tìm kiếm được, hỗ trợ bảng, hình ảnh, Header/Footer và dấu tiếng Việt.',
    keywords: ['word', 'docx', 'pdf', 'word sang pdf', 'word to pdf', 'chuyen doi', 'van ban'],
    accentColor: 'blue',
    iconBgClass: 'bg-gradient-to-br from-blue-600 to-cyan-600 border-blue-500/20 shadow-sm shadow-blue-500/25',
    iconColorClass: 'text-white',
    capabilities: ['PDF văn bản thật', 'Hỗ trợ bảng, ảnh & tiếng Việt', 'Xem trước trực tiếp'],
  },
  {
    id: 'images-to-pdf',
    name: 'Chuyển ảnh sang PDF',
    tagline: 'Ghép JPG, PNG, WebP thành PDF',
    category: 'convert',
    iconName: 'ImageIcon',
    description:
      'Tạo PDF từ hình ảnh JPG, PNG, WebP nhanh gọn với khổ A4 và căn lề chuẩn.',
    keywords: ['anh', 'image', 'jpg', 'jpeg', 'png', 'webp', 'pdf', 'hinh anh'],
    accentColor: 'sky',
    iconBgClass: 'bg-gradient-to-br from-sky-500 to-blue-600 border-sky-500/20 shadow-sm shadow-sky-500/25',
    iconColorClass: 'text-white',
    capabilities: ['Hỗ trợ JPG/PNG/WebP', 'Tùy chỉnh khổ A4 & lề'],
  },
  {
    id: 'extract-text',
    name: 'Trích xuất văn bản từ PDF',
    tagline: 'Lấy toàn bộ chữ, tìm kiếm & tải .TXT',
    category: 'convert',
    iconName: 'AlignLeft',
    description:
      'Lấy toàn bộ nội dung chữ trong PDF, hỗ trợ tìm kiếm nội dung và xuất tệp .TXT.',
    keywords: ['trich xuat', 'van ban', 'text', 'txt', 'tim kiem', 'copy', 'pdf'],
    accentColor: 'indigo',
    iconBgClass: 'bg-gradient-to-br from-indigo-500 to-blue-600 border-indigo-500/20 shadow-sm shadow-indigo-500/25',
    iconColorClass: 'text-white',
    capabilities: ['Tìm kiếm trong văn bản', 'Sao chép nhanh', 'Xuất tệp .TXT'],
  },
  {
    id: 'protect-pdf',
    name: 'Bảo vệ PDF bằng mật khẩu',
    tagline: 'Mã hóa chuẩn AES-256 bằng QPDF WASM',
    category: 'security',
    isPopular: true,
    badge: 'AES-256',
    iconName: 'Lock',
    description:
      'Đặt mật khẩu cho file PDF, mã hóa AES-256 và giới hạn quyền in ấn, sao chép hoặc chỉnh sửa trực tiếp bằng QPDF WebAssembly.',
    keywords: ['bao ve', 'mat khau', 'password', 'aes', 'aes-256', 'ma hoa', 'khoa pdf', 'qpdf'],
    accentColor: 'emerald',
    iconBgClass: 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-500/20 shadow-sm shadow-emerald-500/25',
    iconColorClass: 'text-white',
    capabilities: ['Mã hóa AES-256 thực tế', 'Chặn in / sao chép / sửa', 'Kiểm tra xác thực ngay'],
  },
  {
    id: 'merge-pdf',
    name: 'Gộp PDF',
    tagline: 'Hợp nhất nhiều tệp theo thứ tự tùy chọn',
    category: 'edit',
    isPopular: true,
    badge: 'Phổ biến',
    iconName: 'Layers',
    description:
      'Gộp nhiều file PDF thành một tài liệu duy nhất theo đúng thứ tự mong muốn.',
    keywords: ['gop', 'ghep', 'merge', 'hop nhat', 'nhieu file', 'pdf'],
    accentColor: 'violet',
    iconBgClass: 'bg-gradient-to-br from-violet-500 to-purple-600 border-violet-500/20 shadow-sm shadow-violet-500/25',
    iconColorClass: 'text-white',
  },
  {
    id: 'split-pdf',
    name: 'Tách PDF',
    tagline: 'Trích xuất trang theo khoảng tùy chọn',
    category: 'edit',
    iconName: 'Scissors',
    description:
      'Tách file PDF theo trang mong muốn (ví dụ 1-3, 5) hoặc lọc trang chẵn, lẻ.',
    keywords: ['tach', 'cat', 'split', 'trich trang', 'phan trang', 'pdf'],
    accentColor: 'amber',
    iconBgClass: 'bg-gradient-to-br from-amber-500 to-orange-500 border-amber-500/20 shadow-sm shadow-amber-500/25',
    iconColorClass: 'text-white',
  },
  {
    id: 'organize-pdf',
    name: 'Xoay, sắp xếp & xóa trang PDF',
    tagline: 'Xem trước trang, xoay góc và xóa trang',
    category: 'edit',
    iconName: 'RotateCw',
    description:
      'Xem trước trang, xoay góc 90°/180°, sắp xếp lại hoặc xóa các trang PDF thừa.',
    keywords: ['xoay', 'sap xep', 'xoa trang', 'bo cuc', 'organize', 'rotate', 'delete'],
    accentColor: 'cyan',
    iconBgClass: 'bg-gradient-to-br from-cyan-500 to-blue-600 border-cyan-500/20 shadow-sm shadow-cyan-500/25',
    iconColorClass: 'text-white',
  },
  {
    id: 'watermark-pdf',
    name: 'Thêm Watermark',
    tagline: 'Đóng dấu bản quyền tiếng Việt có dấu',
    category: 'edit',
    iconName: 'Stamp',
    description:
      'Thêm dấu bản quyền chữ mờ ("BẢO MẬT", "NỘI BỘ"...) vào PDF với góc xoay tùy chỉnh.',
    keywords: ['watermark', 'dong dau', 'ban quyen', 'chu mo', 'noi bo', 'pdf'],
    accentColor: 'indigo',
    iconBgClass: 'bg-gradient-to-br from-indigo-500 to-violet-600 border-indigo-500/20 shadow-sm shadow-indigo-500/25',
    iconColorClass: 'text-white',
  },
  {
    id: 'page-number-pdf',
    name: 'Đánh số trang PDF',
    tagline: 'Chèn số thứ tự đầu hoặc cuối trang',
    category: 'edit',
    iconName: 'Binary',
    description:
      'Chèn số trang tự động ở đầu hoặc cuối trang với nhiều định dạng chuyên nghiệp.',
    keywords: ['danh so trang', 'so trang', 'page number', 'header', 'footer', 'pdf'],
    accentColor: 'blue',
    iconBgClass: 'bg-gradient-to-br from-blue-600 to-sky-500 border-blue-500/20 shadow-sm shadow-blue-500/25',
    iconColorClass: 'text-white',
  },
  {
    id: 'compress-pdf',
    name: 'Nén & Tối ưu PDF',
    tagline: 'Giảm dung lượng & Tuyến tính hóa (Linearize)',
    category: 'optimize',
    iconName: 'Minimize2',
    description:
      'Giảm dung lượng PDF nhanh chóng bằng Object Streams và Linearize (QPDF WASM) mà vẫn giữ nguyên độ sắc nét hiển thị.',
    keywords: ['nen', 'toi uu', 'giam dung luong', 'compress', 'optimize', 'linearize', 'pdf'],
    accentColor: 'emerald',
    iconBgClass: 'bg-gradient-to-br from-emerald-500 to-green-600 border-emerald-500/20 shadow-sm shadow-emerald-500/25',
    iconColorClass: 'text-white',
    capabilities: ['Nén Object Streams', 'Fast Web View (Linearize)', 'Giữ nguyên độ sắc nét'],
  },
  {
    id: 'merge-excel',
    name: 'Gộp các file Excel',
    tagline: 'Gộp nhiều bảng tính thành từng Sheet',
    category: 'office',
    isPopular: true,
    isNew: true,
    badge: 'Mới',
    iconName: 'FileSpreadsheet',
    description:
      'Gộp nhiều tệp .xlsx, .xls, .csv thành một file duy nhất, giữ từng sheet hoặc nối dòng.',
    keywords: ['excel', 'xlsx', 'xls', 'csv', 'bang tinh', 'gop excel', 'sheet'],
    accentColor: 'emerald',
    iconBgClass: 'bg-gradient-to-br from-emerald-500 to-teal-600 border-emerald-500/20 shadow-sm shadow-emerald-500/25',
    iconColorClass: 'text-white',
  },
  {
    id: 'text-tools',
    name: 'Đếm từ & Định dạng văn bản',
    tagline: 'Đếm từ, ký tự & Chuẩn hóa chữ',
    category: 'office',
    iconName: 'Type',
    description:
      'Đếm từ, ký tự, thời gian đọc theo thời gian thực và chuẩn hóa định dạng chữ.',
    keywords: ['dem tu', 'ky tu', 'van ban', 'text', 'viet hoa', 'chuan hoa', 'word count'],
    accentColor: 'rose',
    iconBgClass: 'bg-gradient-to-br from-rose-500 to-pink-600 border-rose-500/20 shadow-sm shadow-rose-500/25',
    iconColorClass: 'text-white',
  },
  {
    id: 'qr-code',
    name: 'Tạo mã QR',
    tagline: 'Tạo mã QR từ link, chữ & Wi-Fi offline',
    category: 'office',
    iconName: 'QrCode',
    description:
      'Tạo mã QR tùy chỉnh màu sắc từ liên kết, văn bản hoặc Wi-Fi ngay trên trình duyệt.',
    keywords: ['qr', 'qrcode', 'ma qr', 'wifi', 'link', 'offline'],
    accentColor: 'indigo',
    iconBgClass: 'bg-gradient-to-br from-blue-600 to-violet-600 border-indigo-500/20 shadow-sm shadow-indigo-500/25',
    iconColorClass: 'text-white',
  },
];

export const TOTAL_TOOLS_COUNT = TOOLS_DATA.length;

export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function filterTools(query: string, category: string): ExtendedToolItem[] {
  const rawQuery = query.trim().toLowerCase();
  const normalizedQuery = normalizeSearchText(query);

  return TOOLS_DATA.filter((tool) => {
    const matchesCategory = category === 'all' || tool.category === category;
    if (!matchesCategory) return false;

    if (!rawQuery) return true;

    const searchableFields = [
      tool.name,
      tool.tagline,
      tool.description,
      ...tool.keywords,
    ];

    return searchableFields.some((field) => {
      const lowerField = field.toLowerCase();
      return (
        lowerField.includes(rawQuery) ||
        normalizeSearchText(lowerField).includes(normalizedQuery)
      );
    });
  });
}

export function getToolTitleById(id: ToolId): string {
  const found = TOOLS_DATA.find((t) => t.id === id);
  return found ? found.name : '';
}
