import { ToolId } from '../types';
import { ToolCategoryId } from './tools';

export interface TroubleshootingItem {
  issue: string;
  solution: string;
}

export interface OfficeToolGuide {
  toolId: ToolId;
  category: ToolCategoryId;
  title: string;
  iconName: string;
  summary: string;
  purpose: string;
  supportedFormats: string[];
  steps: string[];
  howToDownload: string;
  notes: string[];
  troubleshooting: TroubleshootingItem[];
}

export interface FinanceToolGuide {
  toolId: ToolId;
  title: string;
  subtitle: string;
  badge: string;
  purpose: string;
  inputSections: Array<{ label: string; detail: string }>;
  metricsExplained: Array<{ metric: string; meaning: string }>;
  readingResults: string[];
  assumptionsAndLimits: string[];
}

export interface GuideFaqItem {
  question: string;
  answer: string;
  category: 'general' | 'office' | 'finance' | 'library';
}

export const OFFICE_TOOL_GUIDES: OfficeToolGuide[] = [
  // ===================== NHÓM 1: CHUYỂN ĐỔI TÀI LIỆU =====================
  {
    toolId: 'pdf-to-word',
    category: 'convert',
    title: 'PDF sang Word',
    iconName: 'FileText',
    summary: 'Chuyển PDF văn bản, PDF bản scan (OCR) hoặc PDF hỗn hợp sang tài liệu Word (.docx) chỉnh sửa trực tiếp.',
    purpose:
      'Chuyển đổi tệp PDF thành văn bản có thể biên tập ngay trong trình soạn thảo tích hợp trên trình duyệt, sau đó xuất ra tệp Microsoft Word (.docx) hoặc văn bản thuần (.txt). Hệ thống tự động phân loại từng trang để trích xuất chữ trực tiếp trên trang văn bản và chỉ chạy nhận diện quang học OCR (Tesseract.js) trên những trang là hình ảnh scan.',
    supportedFormats: [
      'Đầu vào: Tệp .PDF (application/pdf), dung lượng tối đa khuyến nghị 100MB.',
      'Hỗ trợ ngôn ngữ OCR cục bộ: Tiếng Việt (vie), Tiếng Anh (eng) hoặc kết hợp Việt + Anh (vie+eng).',
      'Đầu ra: Tệp Word chuẩn Microsoft Office (.docx) và tệp văn bản thuần (.txt).',
    ],
    steps: [
      'Truy cập trang PDF sang Word (/DopiSery/pdftoword), kéo thả hoặc bấm "Chọn tệp PDF" từ thiết bị.',
      'Kiểm tra thông tin tên tệp, dung lượng và số trang hệ thống vừa đọc được; chọn chế độ xử lý (Tự động phân loại, Ưu tiên văn bản hoặc Bắt buộc OCR) và ngôn ngữ OCR nếu là bản scan.',
      'Bấm nút bắt đầu chuyển đổi và theo dõi tiến trình thực tế từng trang (có thể bấm Hủy bất cứ lúc nào).',
      'Sau khi hoàn tất, kiểm tra và chỉnh sửa trực tiếp nội dung trong trình soạn thảo Word tích hợp (in đậm, in nghiêng, gạch chân, đổi cỡ chữ, căn lề, danh sách, hoàn tác/làm lại).',
    ],
    howToDownload:
      'Tại thanh công cụ của trình soạn thảo sau khi chuyển đổi, nhấn nút "Tải xuống Word (.docx)" để lưu tệp Word hoàn chỉnh về máy (hoặc chọn xuất .TXT nếu chỉ cần nội dung chữ thuần). Tệp tải xuống mở và chỉnh sửa trực tiếp bằng Microsoft Word, Google Docs hoặc LibreOffice.',
    notes: [
      'Toàn bộ bước đọc PDF, nhận dạng OCR và tạo tệp .docx chạy trực tiếp trên trình duyệt; không gửi tài liệu lên máy chủ bên ngoài.',
      'Với PDF văn bản số, tốc độ chuyển đổi rất nhanh vì không phải chạy OCR. Với PDF bản scan nhiều trang, thời gian phụ thuộc cấu hình CPU/RAM thiết bị và chất lượng ảnh chụp.',
      'Với tài liệu có bảng biểu phức tạp, nhiều cột lồng nhau hoặc đồ họa đặc thù, kết quả ưu tiên giữ lại nội dung văn bản chỉnh sửa được — bạn nên rà soát lại bố cục trước khi sử dụng chính thức.',
    ],
    troubleshooting: [
      {
        issue: 'Báo lỗi "Tệp PDF này đã được khóa bằng mật khẩu bảo vệ".',
        solution:
          'Hãy nhập đúng mật khẩu mở tệp nếu hệ thống yêu cầu, hoặc sử dụng bản PDF đã gỡ mật khẩu từ nguồn gốc trước khi chuyển đổi.',
      },
      {
        issue: 'Bản scan tiếng Việt nhận diện thiếu dấu hoặc sai ký tự.',
        solution:
          'Chọn đúng chế độ ngôn ngữ OCR là "Tiếng Việt" hoặc "Việt + Anh", đảm bảo trang scan rõ nét, không bị nghiêng quá nhiều hoặc chụp mờ tối.',
      },
      {
        issue: 'Tệp quá nặng khiến trình duyệt phản hồi chậm.',
        solution:
          'Dùng công cụ "Tách PDF" để chia tài liệu thành các phần nhỏ hơn (ví dụ 20–30 trang/lần) rồi chuyển đổi từng phần để tiết kiệm RAM.',
      },
    ],
  },
  {
    toolId: 'word-to-pdf',
    category: 'convert',
    title: 'Word sang PDF',
    iconName: 'FileDown',
    summary: 'Chuyển tệp Word (.docx) sang tệp PDF văn bản chuẩn Unicode tiếng Việt, giữ đoạn văn, bảng, ảnh và Header/Footer.',
    purpose:
      'Chuyển tài liệu Microsoft Word hiện đại (.docx) thành tệp PDF chứa văn bản thật (có thể bôi đen, sao chép và tìm kiếm tiếng Việt có dấu) trực tiếp trên trình duyệt mà không rasterize toàn bộ trang thành ảnh.',
    supportedFormats: [
      'Đầu vào: Tệp Word chuẩn OOXML (.docx), dung lượng tối đa 50MB.',
      'Lưu ý: Không chuyển đổi trực tiếp tệp Word nhị phân đời cũ (.doc) hoặc tệp RTF đổi đuôi.',
      'Đầu ra: Tệp .PDF văn bản chuẩn Unicode (tên tệp giữ nguyên tên gốc kèm đuôi .pdf).',
    ],
    steps: [
      'Mở trang Word sang PDF (/DopiSery/wordtopdf) và kéo thả hoặc chọn tệp .docx từ máy tính hoặc điện thoại.',
      'Xem thông tin tệp và kiểm tra phần xem trước nội dung tài liệu ngay trên màn hình.',
      'Nhấn nút "Chuyển sang PDF" và theo dõi các giai đoạn: Đọc tệp DOCX → Kết xuất PDF Vector → Đóng gói tệp PDF (có thể bấm Hủy nếu cần đổi tệp).',
      'Khi chuyển đổi hoàn tất, xem dung lượng tệp PDF đầu ra và thực hiện tải xuống.',
    ],
    howToDownload:
      'Nhấn nút "Tải xuống PDF" hiển thị kèm dung lượng tệp ở màn hình kết quả để lưu tệp .pdf về thiết bị, hoặc bấm chuyển đổi tệp khác để bắt đầu phiên mới.',
    notes: [
      'Công cụ nhúng phông chữ Unicode (Liberation Sans) để đảm bảo hiển thị đầy đủ dấu tiếng Việt trên mọi thiết bị.',
      'Các phần tử nâng cao đặc thù của Microsoft Word như SmartArt, macro, biểu đồ nhúng phức tạp hoặc font bản quyền cài riêng trên Windows có thể khác nhẹ về khoảng cách xuống dòng so với bản gốc.',
    ],
    troubleshooting: [
      {
        issue: 'Hệ thống thông báo tệp thuộc định dạng Word cũ (.doc) hoặc RTF.',
        solution:
          'Mở tệp bằng Microsoft Word, WPS Office hoặc LibreOffice, chọn "Lưu dưới dạng (Save As)" sang định dạng "Word Document (.docx)" rồi tải lại lên DopiSery.',
      },
      {
        issue: 'Báo lỗi vượt quá giới hạn 50MB hoặc lỗi giải nén OOXML.',
        solution:
          'Kiểm tra xem tệp có bị hỏng hay đang đặt mật khẩu Word không; nếu tệp chứa nhiều ảnh gốc dung lượng lớn, hãy nén ảnh trong Word trước khi xuất.',
      },
    ],
  },
  {
    toolId: 'images-to-pdf',
    category: 'convert',
    title: 'Chuyển ảnh sang PDF',
    iconName: 'ImageIcon',
    summary: 'Ghép một hoặc nhiều hình ảnh JPG, PNG, WebP thành một tệp PDF khổ A4 gọn gàng.',
    purpose:
      'Chuyển đổi các ảnh chụp giấy tờ, hóa đơn, tài liệu học tập hoặc ảnh minh họa thành một tệp PDF duy nhất, dễ lưu trữ, in ấn và gửi qua email.',
    supportedFormats: [
      'Đầu vào: Hình ảnh định dạng .JPG, .JPEG, .PNG, .WebP (hỗ trợ chọn nhiều ảnh cùng lúc).',
      'Đầu ra: Tệp .PDF (mặc định lưu với tên DopiSery_HinhAnh.pdf).',
    ],
    steps: [
      'Truy cập trang Ảnh sang PDF (/DopiSery/imagetopdf), chọn hoặc kéo thả một hay nhiều ảnh.',
      'Sử dụng nút mũi tên lên/xuống trên từng ảnh để sắp xếp đúng thứ tự trang mong muốn, hoặc xóa ảnh chọn nhầm.',
      'Chọn tùy chọn khổ giấy (A4 hoặc vừa khít ảnh), hướng trang và căn lề phù hợp.',
      'Nhấn nút tạo PDF và chờ vài giây để hệ thống đóng gói toàn bộ hình ảnh.',
    ],
    howToDownload:
      'Sau khi tạo xong, bấm nút "Tải xuống PDF" để lưu tệp DopiSery_HinhAnh.pdf về thiết bị.',
    notes: [
      'Ảnh độ phân giải quá cao (ví dụ hàng chục ảnh chụp 48MP) có thể làm tệp PDF đầu ra nặng và tốn nhiều RAM trình duyệt.',
      'Ảnh định dạng HEIC trên iPhone nên được chuyển sang JPG/PNG trước nếu trình duyệt không tự đổi khi chọn tệp.',
    ],
    troubleshooting: [
      {
        issue: 'Một số ảnh không nạp được hoặc bị báo sai định dạng.',
        solution:
          'Kiểm tra phần mở rộng thực tế của ảnh (chỉ hỗ trợ JPG, PNG, WebP); đổi định dạng các ảnh HEIC/BMP sang JPG rồi thử lại.',
      },
      {
        issue: 'Thứ tự trang trong PDF bị đảo lộn.',
        solution:
          'Kiểm tra lại danh sách ảnh trước khi bấm tạo và dùng nút "Di chuyển lên / xuống" để xếp đúng thứ tự mong muốn.',
      },
    ],
  },
  {
    toolId: 'extract-text',
    category: 'convert',
    title: 'Trích xuất văn bản từ PDF',
    iconName: 'AlignLeft',
    summary: 'Lấy nhanh toàn bộ nội dung chữ trong PDF, tìm kiếm từ khóa và tải tệp .TXT.',
    purpose:
      'Trích xuất nhanh lớp văn bản có sẵn trong tệp PDF để đọc, tìm kiếm nội dung trực tiếp ngay trên trang, sao chép vào khay nhớ tạm hoặc tải về dưới dạng tệp văn bản thuần .TXT.',
    supportedFormats: [
      'Đầu vào: Tệp .PDF có chứa lớp văn bản (Digital PDF).',
      'Đầu ra: Nội dung chữ sao chép trực tiếp hoặc tệp văn bản thuần (_TrichXuat.txt).',
    ],
    steps: [
      'Mở trang Trích xuất văn bản (/DopiSery/extracttext) và tải tệp PDF lên.',
      'Chờ hệ thống đọc và trích xuất toàn bộ nội dung chữ theo từng trang.',
      'Dùng ô tìm kiếm nhanh để lọc/tra cứu từ khóa trong văn bản vừa trích xuất.',
      'Bấm sao chép toàn bộ nội dung hoặc xuất tệp .TXT.',
    ],
    howToDownload:
      'Nhấn nút "Tải .TXT" để tải tệp có tên dạng <ten_file_goc>_TrichXuat.txt về thiết bị, hoặc bấm nút Sao chép để dán trực tiếp vào nơi cần dùng.',
    notes: [
      'Công cụ này đọc lớp văn bản trực tiếp nên rất nhanh, nhưng không chạy OCR đối với PDF bản scan chỉ chứa ảnh.',
      'Nếu tệp PDF của bạn là ảnh scan không có lớp chữ, hãy chuyển sang dùng công cụ "PDF sang Word" có tích hợp OCR tiếng Việt.',
    ],
    troubleshooting: [
      {
        issue: 'Kết quả trích xuất trống hoặc chỉ có vài ký tự.',
        solution:
          'Tệp PDF nhiều khả năng là bản scan dạng hình ảnh. Hãy mở công cụ "PDF sang Word" để chạy nhận diện OCR.',
      },
      {
        issue: 'Văn bản bị lỗi dấu tiếng Việt do font cũ (TCVN3/VNI).',
        solution:
          'Một số tệp PDF tạo từ phần mềm cũ không có bảng ánh xạ Unicode (ToUnicode map). Bạn có thể chuyển sang dùng chế độ OCR trong công cụ "PDF sang Word".',
      },
    ],
  },

  // ===================== NHÓM 2: BẢO MẬT PDF =====================
  {
    toolId: 'protect-pdf',
    category: 'security',
    title: 'Bảo vệ PDF bằng mật khẩu (AES-256)',
    iconName: 'Lock',
    summary: 'Đặt mật khẩu mở tệp, mã hóa chuẩn AES-256 và giới hạn quyền in ấn, sao chép, chỉnh sửa bằng QPDF WebAssembly.',
    purpose:
      'Mã hóa tài liệu PDF nhạy cảm (hợp đồng, bảng lương, hồ sơ cá nhân) bằng mật khẩu thực tế chuẩn AES-256 ngay trên thiết bị, kèm tùy chọn hạn chế quyền in, sao chép nội dung hoặc chỉnh sửa tệp.',
    supportedFormats: [
      'Đầu vào: Tệp .PDF chưa khóa mật khẩu (hoặc tệp PDF hợp lệ).',
      'Đầu ra: Tệp .PDF đã mã hóa AES-256 (<ten_file_goc>_BaoVe.pdf).',
    ],
    steps: [
      'Truy cập trang Bảo vệ PDF (/DopiSery/protectpdf) và tải lên tệp PDF cần khóa.',
      'Nhập mật khẩu mở tệp (User Password) và xác nhận lại mật khẩu; có thể cấu hình thêm các quyền hạn chế (chặn in ấn, chặn sao chép, chặn chỉnh sửa).',
      'Nhấn nút thực hiện mã hóa để động cơ QPDF WebAssembly xử lý cục bộ và tự kiểm tra lại tệp đã mã hóa.',
      'Khi hiển thị thông báo "Đã bảo vệ PDF thành công!", tiến hành tải tệp về.',
    ],
    howToDownload:
      'Nhấn nút "Tải xuống PDF đã bảo vệ" để lưu tệp có hậu tố _BaoVe.pdf về thiết bị và thử mở lại bằng trình đọc PDF để kiểm chứng yêu cầu nhập mật khẩu.',
    notes: [
      'Mật khẩu của bạn không bao giờ được gửi lên máy chủ hay lưu trong cơ sở dữ liệu. Do đó, DopiSery không thể khôi phục mật khẩu nếu bạn quên.',
      'Luôn lưu giữ một bản sao lưu tệp PDF gốc ở nơi an toàn trước khi mã hóa hoặc chia sẻ.',
    ],
    troubleshooting: [
      {
        issue: 'Không thể mã hóa tệp PDF đã bị khóa sẵn từ trước.',
        solution:
          'QPDF yêu cầu tệp đầu vào chưa bị khóa mật khẩu mở tệp. Hãy sử dụng bản chưa mã hóa trước khi đặt mật khẩu mới.',
      },
      {
        issue: 'Trình đọc PDF không mở được hoặc báo lỗi mật khẩu có ký tự đặc biệt.',
        solution:
          'Ưu tiên đặt mật khẩu mạnh kết hợp chữ hoa, chữ thường, chữ số và ký tự ASCII chuẩn (tránh khoảng trắng đầu/cuối hoặc ký tự tiếng Việt có dấu) để tương thích tốt nhất với mọi phần mềm đọc PDF.',
      },
    ],
  },

  // ===================== NHÓM 3: CHỈNH SỬA VÀ BỐ CỤC =====================
  {
    toolId: 'merge-pdf',
    category: 'edit',
    title: 'Gộp PDF',
    iconName: 'Layers',
    summary: 'Hợp nhất nhiều tệp PDF thành một tài liệu duy nhất theo đúng thứ tự bạn sắp xếp.',
    purpose:
      'Ghép nhiều hồ sơ, chương báo cáo hoặc phụ lục PDF rời rạc thành một tệp PDF thống nhất mà không làm giảm chất lượng chữ và hình ảnh gốc.',
    supportedFormats: [
      'Đầu vào: Từ 2 tệp .PDF trở lên.',
      'Đầu ra: 1 tệp .PDF hợp nhất (mặc định lưu tên DopiSery_HopNhat.pdf).',
    ],
    steps: [
      'Mở trang Gộp PDF (/DopiSery/mergepdf) và chọn hoặc kéo thả cùng lúc nhiều tệp PDF (có thể bấm thêm tệp nhiều đợt).',
      'Dùng nút mũi tên lên/xuống để sắp xếp thứ tự các tệp hoặc nút xóa để loại bỏ tệp thừa.',
      'Nhấn nút "Gộp PDF" để hệ thống ghép toàn bộ trang theo đúng thứ tự.',
      'Chờ thông báo hoàn tất và tải tệp hợp nhất về máy.',
    ],
    howToDownload:
      'Nhấn nút tải xuống ở khung kết quả để lưu tệp DopiSery_HopNhat.pdf về thiết bị.',
    notes: [
      'Thứ tự trang trong tệp đầu ra khớp chính xác với danh sách tệp từ trên xuống dưới.',
      'Tổng dung lượng các tệp càng lớn thì lượng RAM trình duyệt cần dùng càng nhiều; khuyến nghị gộp theo đợt vừa phải trên điện thoại.',
    ],
    troubleshooting: [
      {
        issue: 'Báo lỗi không thể gộp do một tệp trong danh sách có mật khẩu hoặc bị hỏng.',
        solution:
          'Kiểm tra xem tệp nào đang bị khóa mật khẩu hoặc không mở được trên trình đọc PDF, loại bỏ tệp đó khỏi danh sách rồi gộp lại.',
      },
    ],
  },
  {
    toolId: 'split-pdf',
    category: 'edit',
    title: 'Tách PDF',
    iconName: 'Scissors',
    summary: 'Trích xuất các trang cụ thể (ví dụ: 1-3, 5, 8-10) hoặc lọc trang chẵn/lẻ thành tệp PDF mới.',
    purpose:
      'Tách riêng một số trang cần thiết ra khỏi tệp PDF dài để gửi riêng từng phần hoặc cắt bỏ các trang không liên quan.',
    supportedFormats: [
      'Đầu vào: 1 tệp .PDF hợp lệ.',
      'Đầu ra: Tệp .PDF chỉ gồm các trang đã chọn (<ten_file_goc>_TachTrang.pdf).',
    ],
    steps: [
      'Mở trang Tách PDF (/DopiSery/splitpdf) và tải tệp PDF cần tách lên.',
      'Xem tổng số trang hệ thống đọc được, sau đó nhập khoảng trang cần trích xuất (ví dụ: 1-3, 5) hoặc chọn nhanh chế độ trang chẵn / trang lẻ.',
      'Nhấn nút "Tách PDF" để hệ thống trích xuất các trang đã chọn.',
      'Tải tệp PDF mới về máy.',
    ],
    howToDownload:
      'Bấm nút "Tải Tệp PDF Đã Tách" để lưu tệp <ten_file_goc>_TachTrang.pdf về thiết bị.',
    notes: [
      'Số trang nhập vào phải nằm trong phạm vi từ 1 đến tổng số trang của tài liệu.',
      'Tệp gốc trên thiết bị của bạn hoàn toàn không bị chỉnh sửa hay mất trang.',
    ],
    troubleshooting: [
      {
        issue: 'Báo lỗi khoảng trang không hợp lệ.',
        solution:
          'Sử dụng dấu phẩy (,) giữa các trang rời và dấu gạch ngang (-) cho khoảng liên tiếp (ví dụ: 1-4, 7, 10-12), không nhập số lớn hơn tổng số trang.',
      },
    ],
  },
  {
    toolId: 'organize-pdf',
    category: 'edit',
    title: 'Xoay, sắp xếp & xóa trang PDF',
    iconName: 'RotateCw',
    summary: 'Xem trước hình thu nhỏ từng trang, xoay góc 90°/180°, đảo vị trí hoặc xóa trang thừa.',
    purpose:
      'Chỉnh sửa lại bố cục trang trực quan cho các tài liệu PDF bị ngược chiều khi scan, sai thứ tự trang hoặc dư trang trắng.',
    supportedFormats: [
      'Đầu vào: 1 tệp .PDF hợp lệ.',
      'Đầu ra: Tệp .PDF đã cập nhật bố cục (<ten_file_goc>_SapXep.pdf).',
    ],
    steps: [
      'Mở trang Xoay & Sắp xếp PDF (/DopiSery/organizepdf) và chọn tệp PDF.',
      'Chờ hiển thị hình thu nhỏ (thumbnail) của các trang.',
      'Trên từng trang, bấm nút xoay trái/phải 90°, nút di chuyển sang trái/phải để đổi thứ tự, nút xóa để bỏ trang thừa, hoặc dùng nút "Xoay tất cả" nếu toàn bộ tài liệu bị ngược.',
      'Nhấn nút xuất tệp để lưu lại bố cục mới.',
    ],
    howToDownload:
      'Sau khi xử lý xong, nhấn nút tải xuống để lưu tệp <ten_file_goc>_SapXep.pdf về máy.',
    notes: [
      'Tài liệu phải còn ít nhất 1 trang sau khi xóa để có thể xuất thành tệp PDF hợp lệ.',
      'Với PDF có rất nhiều trang (trên 100 trang), quá trình dựng hình thu nhỏ có thể mất thêm vài giây trên thiết bị di động.',
    ],
    troubleshooting: [
      {
        issue: 'Không thấy nút xuất hoặc thao tác bị chậm khi xem trước.',
        solution:
          'Đảm bảo chưa xóa hết toàn bộ trang và chờ trình duyệt dựng xong danh sách trang trước khi bấm xuất tệp.',
      },
    ],
  },
  {
    toolId: 'watermark-pdf',
    category: 'edit',
    title: 'Thêm Watermark vào PDF',
    iconName: 'Stamp',
    summary: 'Đóng dấu chữ mờ bản quyền hỗ trợ đầy đủ tiếng Việt có dấu với góc xoay, độ mờ và vị trí tùy chỉnh.',
    purpose:
      'Chèn dấu chữ mờ như "BẢO MẬT", "NỘI BỘ", "BẢN NHÁP" hoặc tên thương hiệu lên toàn bộ hoặc một khoảng trang của tệp PDF để bảo vệ tài liệu khi chia sẻ.',
    supportedFormats: [
      'Đầu vào: 1 tệp .PDF không khóa mật khẩu.',
      'Đầu ra: Tệp .PDF đã đóng dấu (<ten_file_goc>_Watermarked.pdf).',
    ],
    steps: [
      'Mở trang Thêm Watermark (/DopiSery/watermark) và tải tệp PDF lên.',
      'Nhập nội dung chữ mờ (hỗ trợ đầy đủ tiếng Việt có dấu), chọn cỡ chữ, màu sắc, độ trong suốt (opacity), góc xoay (chéo/ngang) và phạm vi trang áp dụng.',
      'Quan sát bản xem trước trực tiếp trên trang đầu tiên để căn chỉnh thẩm mỹ.',
      'Nhấn nút áp dụng Watermark và chờ hệ thống hoàn tất.',
    ],
    howToDownload:
      'Bấm nút tải xuống sau khi xử lý xong để lưu tệp <ten_file_goc>_Watermarked.pdf về thiết bị.',
    notes: [
      'Nên chọn độ mờ (opacity) vừa phải từ 15% đến 35% để vừa bảo vệ bản quyền vừa không che khuất chữ bên dưới.',
      'Nếu tài liệu có nhiều kích thước trang khác nhau, hãy kiểm tra lại các trang sau khi tải về.',
    ],
    troubleshooting: [
      {
        issue: 'Báo lỗi tệp PDF đang có mật khẩu bảo vệ.',
        solution:
          'Công cụ đóng dấu yêu cầu tệp PDF chưa bị mã hóa khóa sửa đổi. Hãy dùng bản PDF gốc chưa khóa để thêm Watermark trước, sau đó mới dùng "Bảo vệ PDF" nếu cần đặt mật khẩu.',
      },
    ],
  },
  {
    toolId: 'page-number-pdf',
    category: 'edit',
    title: 'Đánh số trang PDF',
    iconName: 'Binary',
    summary: 'Chèn số thứ tự trang tự động ở đầu hoặc cuối trang với nhiều định dạng chuyên nghiệp.',
    purpose:
      'Tự động đánh số trang cho báo cáo, luận văn, hồ sơ thầu hoặc tài liệu vừa gộp từ nhiều nguồn mà không cần mở phần mềm chỉnh sửa phức tạp.',
    supportedFormats: [
      'Đầu vào: 1 tệp .PDF hợp lệ.',
      'Đầu ra: Tệp .PDF đã đánh số trang (<ten_file_goc>_SoTrang.pdf).',
    ],
    steps: [
      'Mở trang Đánh số trang PDF (/DopiSery/pagenumber) và tải tệp PDF lên.',
      'Chọn vị trí đặt số trang (đầu trang hoặc cuối trang, căn trái / giữa / phải).',
      'Chọn kiểu định dạng hiển thị (ví dụ: 1, Trang 1, 1 / N...), cỡ chữ và số trang bắt đầu.',
      'Nhấn nút đánh số trang và chờ hoàn tất.',
    ],
    howToDownload:
      'Nhấn nút "Tải Tệp PDF Đã Đánh Số" để lưu tệp <ten_file_goc>_SoTrang.pdf về máy.',
    notes: [
      'Nếu tài liệu đã có nội dung sát lề trên/dưới, hãy kiểm tra tệp đầu ra để tránh số trang bị chồng lên chân trang cũ.',
      'Hỗ trợ bỏ qua trang bìa hoặc đặt số bắt đầu tùy ý theo cấu hình trên giao diện.',
    ],
    troubleshooting: [
      {
        issue: 'Số trang bị che hoặc sát mép khi in.',
        solution:
          'Điều chỉnh vị trí sang góc trống hơn (ví dụ giữa dưới hoặc phải dưới) và giảm nhẹ cỡ chữ trước khi xuất lại.',
      },
    ],
  },

  // ===================== NHÓM 4: TỐI ƯU HÓA =====================
  {
    toolId: 'compress-pdf',
    category: 'optimize',
    title: 'Nén & Tối ưu PDF',
    iconName: 'Minimize2',
    summary: 'Tối ưu cấu trúc Object Streams và tuyến tính hóa (Fast Web View) bằng QPDF WebAssembly mà không làm mờ chữ/ảnh.',
    purpose:
      'Giảm dung lượng dư thừa trong cấu trúc nội bộ của tệp PDF và bật chế độ tuyến tính hóa (Linearize / Fast Web View) giúp tệp nhẹ hơn, mở trang đầu tiên nhanh hơn khi gửi email hoặc xem trực tuyến.',
    supportedFormats: [
      'Đầu vào: 1 tệp .PDF chưa khóa mật khẩu.',
      'Đầu ra: Tệp .PDF đã tối ưu (<ten_file_goc>_ToiUu.pdf).',
    ],
    steps: [
      'Mở trang Nén PDF (/DopiSery/compresspdf) và tải lên tệp PDF cần tối ưu.',
      'Nhấn nút bắt đầu nén để động cơ QPDF WebAssembly tái cấu trúc Object Streams và tuyến tính hóa tệp.',
      'Xem báo cáo dung lượng trước và sau khi tối ưu.',
      'Nhấn tải tệp kết quả về máy.',
    ],
    howToDownload:
      'Nhấn nút tải xuống ở màn hình hoàn tất để lưu tệp <ten_file_goc>_ToiUu.pdf về thiết bị.',
    notes: [
      'Phương pháp nén cấu trúc (lossless) giữ nguyên 100% độ sắc nét chữ và hình ảnh gốc, không làm vỡ nét tài liệu.',
      'Với tệp PDF vốn đã được nén chặt từ trước hoặc chứa chủ yếu ảnh JPEG đã tối ưu sẵn, mức giảm dung lượng có thể nhỏ hoặc giữ nguyên dung lượng tương đương.',
    ],
    troubleshooting: [
      {
        issue: 'Dung lượng tệp sau khi nén không giảm nhiều.',
        solution:
          'Điều này bình thường đối với tệp PDF chỉ gồm ảnh JPEG đã nén trước đó vì công cụ không nén hủy giảm độ phân giải ảnh. Tệp vẫn được tuyến tính hóa để mở nhanh hơn trên web.',
      },
      {
        issue: 'Không xử lý được tệp PDF có mật khẩu.',
        solution:
          'Hãy sử dụng bản PDF chưa đặt mật khẩu để nén trước, sau đó mới mã hóa mật khẩu nếu cần.',
      },
    ],
  },

  // ===================== NHÓM 5: TIỆN ÍCH VĂN PHÒNG =====================
  {
    toolId: 'merge-excel',
    category: 'office',
    title: 'Gộp các file Excel',
    iconName: 'FileSpreadsheet',
    summary: 'Hợp nhất nhiều tệp .xlsx, .xls, .csv thành một tệp Excel duy nhất theo từng Sheet hoặc nối dòng.',
    purpose:
      'Gộp nhanh báo cáo từ nhiều chi nhánh, nhiều tháng hoặc nhiều bảng dữ liệu rời rạc thành một tệp Excel (.xlsx) thống nhất ngay trên trình duyệt.',
    supportedFormats: [
      'Đầu vào: Nhiều tệp .XLSX, .XLS, .CSV, .XLSM, .ODS.',
      'Đầu ra: 1 tệp Excel chuẩn .XLSX (mặc định đặt tên DopiSery_Gop_Excel.xlsx, có thể đổi tên trước khi tải).',
    ],
    steps: [
      'Mở trang Gộp file Excel (/DopiSery/mergeexcel) và kéo thả hoặc chọn nhiều tệp bảng tính.',
      'Chọn chế độ gộp phù hợp: gộp mỗi tệp thành một Sheet riêng biệt (mặc định) hoặc nối dữ liệu các hàng vào chung bảng.',
      'Sắp xếp lại thứ tự tệp, đặt tên tệp kết quả mong muốn và bấm nút "Gộp Excel".',
      'Kiểm tra tóm tắt số tệp/sheet đã gộp và tải tệp .xlsx về thiết bị.',
    ],
    howToDownload:
      'Nhấn nút "Tải Xuống File Excel Đã Gộp (.xlsx)" để lưu tệp về máy và mở trực tiếp bằng Microsoft Excel hoặc Google Sheets.',
    notes: [
      'Tên sheet dài quá 31 ký tự hoặc chứa ký tự đặc biệt không hợp lệ của Excel sẽ được tự động rút gọn/chuẩn hóa để tránh lỗi khi mở tệp.',
      'Công cụ tập trung hợp nhất dữ liệu ô và bảng; các macro VBA, biểu đồ phức tạp hoặc định dạng có điều kiện nâng cao có thể không được bảo toàn hoàn toàn.',
    ],
    troubleshooting: [
      {
        issue: 'Báo lỗi không đọc được tệp .csv bị lỗi font tiếng Việt.',
        solution:
          'Đảm bảo tệp .csv được lưu theo mã hóa UTF-8 (UTF-8 with BOM nếu mở từ Excel) trước khi gộp.',
      },
      {
        issue: 'Trùng tên sheet giữa nhiều tệp đầu vào.',
        solution:
          'Hệ thống tự động gắn hậu tố phân biệt khi có tên sheet trùng nhau; bạn có thể kiểm tra lại danh sách tên sheet sau khi tải tệp về.',
      },
    ],
  },
  {
    toolId: 'text-tools',
    category: 'office',
    title: 'Đếm từ & Định dạng văn bản',
    iconName: 'Type',
    summary: 'Đếm số từ, ký tự, đoạn văn, ước lượng thời gian đọc và chuẩn hóa chữ hoa/thường theo thời gian thực.',
    purpose:
      'Hỗ trợ người viết nội dung, sinh viên và nhân sự văn phòng kiểm soát độ dài bài viết, dọn khoảng trắng thừa và chuyển đổi nhanh kiểu chữ hoa/thường trực tiếp.',
    supportedFormats: [
      'Đầu vào: Văn bản gõ hoặc dán trực tiếp vào khung soạn thảo.',
      'Đầu ra: Sao chép nhanh vào khay nhớ tạm hoặc tải tệp .TXT (DopiSery_VanBan.txt).',
    ],
    steps: [
      'Truy cập trang Đếm từ (/DopiSery/wordcounter).',
      'Nhập hoặc dán đoạn văn bản vào khung soạn thảo để xem ngay số từ, số ký tự (có/không dấu cách), số đoạn và thời gian đọc ước tính.',
      'Dùng các nút chuyển đổi định dạng (CHỮ HOA, chữ thường, Viết Hoa Đầu Từ, Viết hoa đầu câu, xóa khoảng trắng thừa) nếu cần chuẩn hóa.',
      'Sao chép văn bản đã xử lý hoặc tải xuống tệp .TXT.',
    ],
    howToDownload:
      'Nhấn nút "Tải .TXT" để tải tệp DopiSery_VanBan.txt về máy hoặc bấm "Sao chép" để dán sang tài liệu khác.',
    notes: [
      'Thời gian đọc được ước lượng dựa trên tốc độ đọc trung bình, chỉ mang tính tham khảo.',
      'Nội dung văn bản bạn dán vào chỉ tồn tại trong bộ nhớ tạm của tab trình duyệt và sẽ mất khi tải lại trang.',
    ],
    troubleshooting: [
      {
        issue: 'Chuyển đổi "Viết hoa đầu câu" chưa khớp một số tên riêng viết tắt.',
        solution:
          'Sau khi chuẩn hóa tự động, hãy rà soát lại các danh từ riêng, từ viết tắt chuyên ngành hoặc mã số đặc thù.',
      },
    ],
  },
  {
    toolId: 'qr-code',
    category: 'office',
    title: 'Tạo mã QR Offline',
    iconName: 'QrCode',
    summary: 'Tạo mã QR tức thì cho đường dẫn URL, văn bản hoặc kết nối Wi-Fi, tùy chỉnh màu sắc và tải ảnh PNG.',
    purpose:
      'Tạo mã QR sạch, không gắn liên kết trung gian theo dõi, không hết hạn để in lên tài liệu, danh thiếp, slide thuyết trình hoặc chia sẻ mật khẩu Wi-Fi nhanh chóng.',
    supportedFormats: [
      'Đầu vào: Đường dẫn liên kết (URL), văn bản tự do hoặc thông tin mạng Wi-Fi (SSID + mật khẩu chuẩn WPA).',
      'Đầu ra: Hình ảnh .PNG độ nét cao (DopiSery_QRCode.png) hoặc sao chép trực tiếp ảnh vào khay nhớ tạm.',
    ],
    steps: [
      'Truy cập trang Tạo mã QR (/DopiSery/qrcode).',
      'Chọn loại nội dung cần mã hóa: Đường dẫn (URL), Văn bản hoặc Wi-Fi.',
      'Nhập nội dung tương ứng (ví dụ link website hoặc tên Wi-Fi và mật khẩu) — mã QR tự động cập nhật ngay lập tức.',
      'Tùy chỉnh màu mã QR và màu nền nếu muốn, sau đó kiểm tra quét thử bằng camera điện thoại.',
    ],
    howToDownload:
      'Nhấn nút "Tải PNG" để lưu hình ảnh DopiSery_QRCode.png về thiết bị, hoặc dùng nút sao chép ảnh (trên các trình duyệt hỗ trợ Clipboard ảnh).',
    notes: [
      'Mã QR tạo ra là mã QR tĩnh chứa trực tiếp dữ liệu bạn nhập nên hoạt động vĩnh viễn và không đi qua máy chủ rút gọn link trung gian.',
      'Luôn giữ độ tương phản cao giữa màu mã QR (tối) và màu nền (sáng) để camera dễ quét trong điều kiện thiếu sáng.',
    ],
    troubleshooting: [
      {
        issue: 'Camera điện thoại khó quét mã QR vừa tạo.',
        solution:
          'Kiểm tra độ tương phản màu sắc (nên để mã màu đậm trên nền trắng/sáng) và rút gọn nội dung nếu chuỗi văn bản quá dài làm mật độ ô vuông quá dày.',
      },
      {
        issue: 'Nút "Sao chép ảnh" báo trình duyệt không hỗ trợ.',
        solution:
          'Một số trình duyệt di động hạn chế quyền ghi ảnh vào Clipboard; hãy dùng nút "Tải PNG" để lưu ảnh trực tiếp về máy.',
      },
    ],
  },
];

export const FINANCE_TOOL_GUIDES: FinanceToolGuide[] = [
  {
    toolId: 'loan-calculator',
    title: 'Ước tính khoản vay (Loan Calculator)',
    subtitle: '/DopiSery/finance/loan-calculator',
    badge: 'Actual/365 • 4 phương thức • DSR & Stress Test',
    purpose:
      'Mô phỏng chi tiết lịch trả nợ gốc, lãi, phí theo từng kỳ thanh toán; đánh giá khả năng chi trả theo thu nhập (DSR), kiểm tra sức chịu đựng lãi suất (Stress Test 6 kịch bản) và so sánh hai phương án trả nợ trước hạn.',
    inputSections: [
      {
        label: 'Nhóm A — Thông tin khoản vay',
        detail:
          'Nhập số tiền vay (VNĐ) hoặc chọn nhanh bằng các nút preset (300 tr, 500 tr, 1 tỷ, 1,5 tỷ, 2 tỷ, 3 tỷ), chọn loại khoản vay, ngày giải ngân, thời hạn vay (theo tháng hoặc năm) và giá trị tài sản bảo đảm (nếu có) để tự tính tỷ lệ LTV.',
      },
      {
        label: 'Nhóm B — Cấu trúc lãi suất (%/năm)',
        detail:
          'Chọn 1 trong 4 kiểu: (1) Lãi suất cố định toàn kỳ; (2) Lãi suất ưu đãi ban đầu rồi chuyển sang thả nổi; (3) Lãi suất thả nổi theo công thức (lãi suất tham chiếu + biên độ + chu kỳ điều chỉnh + trần/sàn nếu hợp đồng quy định); hoặc (4) Tùy chỉnh nhiều giai đoạn lãi suất.',
      },
      {
        label: 'Nhóm C & D — Phương thức trả nợ & Cơ sở tính lãi',
        detail:
          'Chọn 1 trong 4 phương thức: Trả gốc đều – lãi theo dư nợ giảm dần; Trả góp đều định kỳ (niên kim PMT); Trả lãi định kỳ – gốc cuối kỳ; hoặc Lãi trên dư nợ gốc ban đầu (Flat Rate). Chọn tần suất thanh toán (tháng/quý/năm) và cơ sở tính lãi theo số ngày thực tế/365 hoặc theo kỳ tháng cố định.',
      },
      {
        label: 'Nhóm E & F — Thời gian ân hạn & Phí khoản vay',
        detail:
          'Khai báo số tháng ân hạn gốc và cách xử lý lãi trong kỳ ân hạn (trả lãi bình thường, hoãn trả không nhập gốc, hoặc nhập lãi vào gốc). Bổ sung các khoản phí phát sinh thực tế nếu có (trả một lần hoặc định kỳ, theo % hoặc số tiền cố định).',
      },
      {
        label: 'Nhóm G — Khả năng chi trả & Trả nợ trước hạn',
        detail:
          'Nhập thu nhập ròng hàng tháng, chi phí sinh hoạt và các nghĩa vụ nợ khác để tính chỉ số DSR; tùy chọn tháng dự kiến trả trước gốc, số tiền trả trước và tỷ lệ phí phạt trả trước hạn để mô phỏng Phương án A (giảm tiền trả mỗi kỳ) và Phương án B (rút ngắn thời hạn vay).',
      },
    ],
    metricsExplained: [
      {
        metric: 'Khoản trả kỳ đầu / Trung bình / Cao nhất',
        meaning:
          'Giúp nhận diện ngay áp lực dòng tiền ở kỳ đầu, mức bình quân toàn thời gian vay và kỳ cao điểm (thường rơi vào thời điểm hết ưu đãi lãi suất hoặc hết thời gian ân hạn gốc).',
      },
      {
        metric: 'Lãi suất thực tế (XIRR / Effective APR)',
        meaning:
          'Tỷ suất chi phí vốn thực quy năm sau khi tính gộp cả dòng tiền trả gốc, lãi và các khoản phí một lần/định kỳ đã khai báo.',
      },
      {
        metric: 'Quy đổi Flat Rate sang dư nợ giảm dần',
        meaning:
          'Khi chọn tính lãi trên dư nợ gốc ban đầu (Flat Rate), hệ thống tự tính thêm mức lãi suất tương đương theo dư nợ giảm dần để bạn dễ so sánh chi phí thực tế giữa hai cách tính.',
      },
      {
        metric: 'Chỉ số DSR (Debt Service Ratio)',
        meaning:
          'Tỷ lệ phần trăm giữa tổng nghĩa vụ trả nợ định kỳ (khoản vay đang tính + khoản vay khác + nghĩa vụ định kỳ) trên thu nhập ròng hàng tháng, kèm số tiền còn lại sau chi phí sinh hoạt.',
      },
      {
        metric: 'Stress Test 6 kịch bản',
        meaning:
          'Kiểm tra độ nhạy khi lãi suất tăng +1%, +2%, +3% hoặc thu nhập giảm -10%, -20% (và kịch bản kết hợp) để đánh giá vùng an toàn tài chính cá nhân.',
      },
    ],
    readingResults: [
      'Khung màu xanh ngọc phía trên tóm tắt nhanh số tiền kỳ đầu, tổng gốc, tổng lãi, tổng phí, ngày đáo hạn và XIRR.',
      'Chuyển qua 5 tab bên dưới: "Biểu đồ" (cơ cấu gốc/lãi/phí và diễn biến dư nợ), "Lịch trả nợ" (xem chi tiết từng kỳ hoặc tổng hợp theo năm, lọc khoảng ngày), "DSR & Stress Test", "Trả nợ trước hạn" (so sánh tiền lãi tiết kiệm và số tháng rút ngắn giữa PA A và PA B) và "Cách tính & Pháp lý".',
      'Dùng thanh "Kịch bản lưu cục bộ" để đặt tên và lưu vào localStorage trình duyệt, hoặc bấm nút PDF / Excel / CSV để xuất báo cáo chi tiết.',
    ],
    assumptionsAndLimits: [
      'Mọi mức lãi suất, biểu phí và kỳ hạn trên giao diện đều là thông số do người dùng tự nhập để mô phỏng, không phải bảng lãi suất niêm yết hay cam kết cho vay của ngân hàng.',
      'Công thức tham chiếu nguyên tắc tính lãi thực tế theo số ngày (Actual/365) tại Thông tư 14/2017/TT-NHNN cùng khung quy định cho vay tại Thông tư 39/2016/TT-NHNN và Thông tư 29/2026/TT-NHNN; tuy nhiên từng ngân hàng có thể áp dụng quy ước làm tròn, ngày nghỉ lễ và điều kiện hợp đồng riêng.',
      'Chỉ số DSR và Stress Test chỉ mang tính tham khảo quản trị rủi ro cá nhân, không phải điểm tín dụng hay tiêu chuẩn phê duyệt khoản vay chính thức.',
    ],
  },
  {
    toolId: 'investment-calculator',
    title: 'Ước tính lợi nhuận đầu tư (7 kênh tài sản)',
    subtitle: '/DopiSery/finance/investment-calculator',
    badge: '7 mô hình riêng • ROI, CAGR, XIRR, YTM, NOI',
    purpose:
      'Ước tính dòng tiền, thuế/phí, điểm hòa vốn và tỷ suất sinh lời thực cho 7 loại tài sản độc lập bằng công thức riêng biệt cho từng kênh, tránh gộp chung một công thức đơn giản.',
    inputSections: [
      {
        label: '1. Vàng',
        detail:
          'Nhập loại vàng, số lượng (lượng/chỉ/gram), giá mua, giá bán dự kiến, chênh lệch mua–bán, phí lưu trữ/gia công và thời gian nắm giữ.',
      },
      {
        label: '2. Chứng khoán (Cổ phiếu)',
        detail:
          'Hỗ trợ nhập nhiều lô mua (hoặc đầu tư định kỳ DCA), giá bán mục tiêu, cổ tức tiền mặt/cổ phiếu, phí giao dịch công ty chứng khoán và thuế chuyển nhượng/cổ tức (có thể tùy chỉnh).',
      },
      {
        label: '3. Bất động sản',
        detail:
          'Nhập giá mua, chi phí sang tên/cải tạo, vốn tự có và khoản vay đòn bẩy (lãi suất, kỳ hạn), doanh thu cho thuê, tỷ lệ lấp đầy, chi phí vận hành/bảo trì, giá bán dự kiến và thuế/phí bán.',
      },
      {
        label: '4. Tiền gửi tiết kiệm',
        detail:
          'Nhập số tiền gửi, kỳ hạn, lãi suất (%/năm), hình thức nhận lãi (cuối kỳ, định kỳ hoặc tái tục gốc + lãi) và mô phỏng tổn thất lãi nếu tất toán sớm về lãi không kỳ hạn.',
      },
      {
        label: '5. Trái phiếu',
        detail:
          'Nhập loại trái phiếu (chính phủ/doanh nghiệp), mệnh giá, giá mua thực tế, số lượng, lãi suất coupon, tần suất trả lãi/năm, số năm đáo hạn và thuế lãi coupon.',
      },
      {
        label: '6. Quỹ đầu tư / ETF',
        detail:
          'Nhập vốn ban đầu, khoản góp định kỳ DCA, mức tăng trưởng NAV dự kiến, phí mua/bán, phí quản lý thường niên và đánh giá lực kéo chi phí (fee drag).',
      },
      {
        label: '7. Kinh doanh / Tài sản khác',
        detail:
          'Tự khai báo bảng dòng tiền thu – chi thực tế theo từng mốc ngày (dòng tiền ra/vào linh hoạt) để tính NPV/lợi nhuận ròng, thời gian hoàn vốn và XIRR.',
      },
    ],
    metricsExplained: [
      {
        metric: 'Tổng vốn bỏ ra / Giá trị dự kiến nhận về / Lợi nhuận ròng',
        meaning:
          'Ba chỉ số cốt lõi sau khi đã trừ toàn bộ chi phí giao dịch, phí quản lý, chi phí lãi vay (nếu có) và thuế ước tính.',
      },
      {
        metric: 'ROI & CAGR',
        meaning:
          'ROI là tổng tỷ suất sinh lời trên vốn đầu tư trong cả giai đoạn; CAGR là tốc độ tăng trưởng kép bình quân mỗi năm.',
      },
      {
        metric: 'XIRR (Lợi suất nội bộ theo ngày thực tế)',
        meaning:
          'Đo lường tỷ suất sinh lời quy năm chính xác khi bạn nạp/rút tiền hoặc nhận cổ tức/tiền thuê tại nhiều mốc thời gian khác nhau. Nếu chuỗi dòng tiền không đổi dấu hoặc không hội tụ, hệ thống thông báo trung thực thay vì bịa số.',
      },
      {
        metric: 'Current Yield & YTM (Trái phiếu) / NOI & Cap Rate (BĐS)',
        meaning:
          'Chỉ số chuyên ngành: lợi suất hiện hành và lợi suất đáo hạn (trước/sau thuế) cho trái phiếu; thu nhập hoạt động ròng và tỷ suất vốn hóa cho bất động sản.',
      },
    ],
    readingResults: [
      'Chọn 1 trong 7 kênh ở thanh trên cùng — biểu mẫu nhập liệu và bộ chỉ số chuyên sâu bên phải tự động thay đổi tương ứng theo đặc thù tài sản.',
      'Chuyển giữa các tab "Tổng quan & Biểu đồ", "Phân tích độ nhạy" (khi giá biến động tăng/giảm), "Kịch bản" (Thận trọng / Cơ sở / Lạc quan), "Dòng tiền" và "Biểu thuế & Pháp lý".',
      'Lưu lại các kịch bản để so sánh trên cùng thiết bị bằng thanh localStorage hoặc xuất báo cáo PDF / Excel / CSV.',
    ],
    assumptionsAndLimits: [
      'Mọi mức giá bán dự kiến, tỷ suất tăng trưởng NAV hay giá thuê đều là giả định do người dùng tự nhập — không phải dự báo thị trường hay cam kết lợi nhuận.',
      'Các tỷ lệ thuế/phí mặc định tham khảo quy định đối với cá nhân cư trú tại Việt Nam và luôn cho phép người dùng tự chỉnh sửa khi chính sách hoặc biểu phí đơn vị giao dịch thay đổi.',
      'Công cụ không thay thế tư vấn đầu tư tài chính, tư vấn thuế hoặc thẩm định rủi ro tín dụng trái phiếu doanh nghiệp/dự án thực tế.',
    ],
  },
];

export const GUIDE_FAQS: GuideFaqItem[] = [
  {
    category: 'general',
    question: 'Tài liệu tôi chọn trên DopiSery có bị tải lên máy chủ bên ngoài không?',
    answer:
      'Không. Toàn bộ các công cụ xử lý PDF, Word, Excel, OCR, tạo mã QR và tính toán DopiSery Finance được thiết kế để chạy trực tiếp trong bộ nhớ RAM trình duyệt trên thiết bị của bạn thông qua JavaScript, Web Worker và WebAssembly. Khi bạn đóng tab hoặc xóa tệp, dữ liệu tạm sẽ được trình duyệt thu hồi.',
  },
  {
    category: 'general',
    question: 'Sử dụng DopiSery có mất phí hoặc cần đăng ký tài khoản không?',
    answer:
      'Hiện tại toàn bộ công cụ văn phòng và DopiSery Finance đều cung cấp miễn phí và không yêu cầu đăng ký tài khoản hay đăng nhập.',
  },
  {
    category: 'office',
    question: 'Tại sao chuyển PDF bản scan sang Word lâu hơn PDF văn bản thông thường?',
    answer:
      'Với PDF văn bản số, hệ thống đọc trực tiếp lớp ký tự có sẵn chỉ trong vài trăm mili-giây. Với PDF bản scan (ảnh chụp), trình duyệt phải kết xuất từng trang thành ảnh và chạy nhận diện ký tự quang học (OCR Tesseract.js) trực tiếp trên CPU thiết bị của bạn. Với PDF hỗn hợp, DopiSery chỉ chạy OCR trên đúng những trang là ảnh scan để tiết kiệm thời gian.',
  },
  {
    category: 'office',
    question: 'Vì sao công cụ Word sang PDF không chuyển trực tiếp được file đuôi .doc cũ?',
    answer:
      'Định dạng .doc (Word 97–2003) sử dụng cấu trúc nhị phân OLE2 cũ, khác hoàn toàn với chuẩn XML hiện đại của .docx. Để đảm bảo an toàn và giữ đúng văn bản Unicode tiếng Việt ngay trên trình duyệt, bạn chỉ cần mở tệp bằng Microsoft Word hoặc LibreOffice, chọn "Lưu dưới dạng (.docx)" rồi chuyển đổi.',
  },
  {
    category: 'office',
    question: 'Nếu quên mật khẩu sau khi dùng "Bảo vệ PDF (AES-256)", DopiSery có lấy lại được không?',
    answer:
      'Không thể. Vì quá trình mã hóa AES-256 diễn ra hoàn toàn cục bộ trên thiết bị và mật khẩu không bao giờ được lưu trên máy chủ hay cookies, DopiSery không nắm giữ bất kỳ thông tin mật khẩu nào. Bạn nên ghi chú mật khẩu cẩn thận và luôn giữ bản sao lưu tệp gốc.',
  },
  {
    category: 'finance',
    question: 'Các kịch bản tôi bấm "Lưu" trong DopiSery Finance được lưu ở đâu?',
    answer:
      'Các kịch bản khoản vay và đầu tư bạn chủ động nhấn "Lưu" chỉ được lưu trong localStorage của chính trình duyệt trên thiết bị hiện tại (không đồng bộ lên đám mây). Nếu bạn xóa dữ liệu web của trình duyệt hoặc đổi sang thiết bị khác, danh sách kịch bản đã lưu sẽ không đi theo.',
  },
  {
    category: 'finance',
    question: 'Con số từ Loan Calculator có giống hệt lịch trả nợ ngân hàng gửi tôi không?',
    answer:
      'Kết quả là bản mô phỏng sát theo công thức ngân hàng (bao gồm Actual/365, PMT, lãi ưu đãi → thả nổi, ân hạn và phí). Tuy nhiên, thực tế ngân hàng có thể có quy ước riêng về ngày trả nợ rơi vào cuối tuần/ngày lễ, quy tắc làm tròn từng kỳ hoặc phí bảo hiểm/định giá cụ thể. Bạn cần đối chiếu trực tiếp với hợp đồng tín dụng chính thức.',
  },
  {
    category: 'library',
    question: 'Kho tài liệu công cụ (DopiSery Library) hiện đã tải được tài liệu chưa?',
    answer:
      'Kho tài liệu công cụ (/DopiSery/library) đã bắt đầu mở thử nghiệm với tệp Notepad (.txt) đầu tiên thuộc mục "Tài liệu prompt AI viết tiểu luận", hỗ trợ xem nhanh và tải xuống miễn phí. Các danh mục biểu mẫu Word, Excel, PDF khác sẽ tiếp tục được quản trị viên cập nhật thêm.',
  },
  {
    category: 'general',
    question: 'Tôi có thể sử dụng DopiSery trên điện thoại di động không?',
    answer:
      'Có. Toàn bộ giao diện, menu ba gạch, công cụ xử lý tệp và bảng tính DopiSery Finance đều tối ưu responsive cho điện thoại, máy tính bảng và máy tính. Tuy nhiên, với tệp PDF scan nặng nhiều chục trang hoặc nhiều tệp Excel lớn, sử dụng máy tính có dung lượng RAM cao hơn sẽ cho tốc độ mượt mà hơn.',
  },
  {
    category: 'general',
    question: 'Gặp lỗi khi xử lý tệp hoặc muốn góp ý tính năng thì liên hệ ở đâu?',
    answer:
      'Bạn có thể mở mục "Gửi phản hồi & Góp ý" trong Menu ba gạch hoặc ở chân trang (Footer), mô tả công cụ đang dùng và thông báo lỗi gặp phải để quản trị viên tiếp nhận và khắc phục.',
  },
];
