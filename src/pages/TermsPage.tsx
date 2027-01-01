import React from 'react';
import {
  Scale,
  Home,
  ChevronRight,
  ArrowLeft,
  ShieldCheck,
  FileText,
  Landmark,
  Library,
  AlertTriangle,
  BookOpen,
  Mail,
  List,
  CheckCircle2,
  Info,
  Building2,
} from 'lucide-react';
import { AppLink } from '../routes/RouterContext';

interface TermsPageProps {
  onOpenPrivacy: () => void;
  onOpenFeedback?: () => void;
}

const TERMS_TOC = [
  { id: 'dieu-1', label: 'Điều 1. Giới thiệu và phạm vi áp dụng' },
  { id: 'dieu-2', label: 'Điều 2. Quyền và trách nhiệm của người dùng' },
  { id: 'dieu-3', label: 'Điều 3. Quy định về công cụ xử lý tài liệu' },
  { id: 'dieu-4', label: 'Điều 4. Quy định về công cụ tài chính' },
  { id: 'dieu-5', label: 'Điều 5. Quyền sở hữu trí tuệ' },
  { id: 'dieu-6', label: 'Điều 6. Kho tài liệu công cụ' },
  { id: 'dieu-7', label: 'Điều 7. Quyền riêng tư và bảo mật' },
  { id: 'dieu-8', label: 'Điều 8. Giới hạn trách nhiệm' },
  { id: 'dieu-9', label: 'Điều 9. Quyền thay đổi dịch vụ' },
  { id: 'dieu-10', label: 'Điều 10. Liên hệ và giải quyết tranh chấp' },
];

export const TermsPage: React.FC<TermsPageProps> = ({
  onOpenPrivacy,
  onOpenFeedback,
}) => {
  const scrollToArticle = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
      {/* Top Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-blue-100/80 dark:border-slate-800">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs sm:text-[13px] text-slate-500 dark:text-slate-400"
        >
          <AppLink
            to="home"
            className="inline-flex items-center gap-1 font-medium text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </AppLink>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-[#0B132B] dark:text-white">
            Điều khoản sử dụng
          </span>
        </nav>

        <AppLink
          to="home"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-700 hover:text-[#2563EB] dark:hover:text-blue-400 transition shadow-2xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Về trang chủ</span>
        </AppLink>
      </div>

      {/* Header Banner */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-blue-200/75 dark:border-slate-800 shadow-[0_14px_40px_-18px_rgba(37,99,235,0.14)] p-6 sm:p-8 lg:p-10 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-lg shadow-blue-600/20">
              <Scale className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
                Văn bản quy định sử dụng dịch vụ
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
                Điều khoản sử dụng DopiSery
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
                Quy định chi tiết về quyền, trách nhiệm, giới hạn kỹ thuật, xử lý dữ liệu và nguyên tắc giải quyết tranh chấp khi truy cập và sử dụng nền tảng <strong>DopiSery – Smart Document Tools</strong>.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
            Cập nhật gần nhất: 01/01/2027
          </span>
          <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-300 font-semibold border border-blue-200/70 dark:border-blue-800/60">
            Phiên bản điều khoản: v3.2
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200/70 dark:border-emerald-800/60">
            Áp dụng theo pháp luật Việt Nam
          </span>
        </div>
      </section>

      {/* Main 2-Column Layout: Sticky TOC + 10 Detailed Articles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left Sidebar TOC */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#0B132B] dark:text-white pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <List className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
              <span>Mục lục 10 Điều khoản</span>
            </div>
            <nav aria-label="Mục lục điều khoản sử dụng" className="space-y-1">
              {TERMS_TOC.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToArticle(item.id)}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs sm:text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-[#2563EB] dark:hover:text-blue-300 transition cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/70 dark:border-blue-900/50 p-4 space-y-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <p className="font-bold text-[#0B132B] dark:text-white flex items-center gap-1.5">
              <Info className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
              <span>Cơ sở pháp lý đối chiếu (31/12/2026)</span>
            </p>
            <ul className="space-y-1 list-disc pl-4 text-[11.5px]">
              <li>Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 (hiệu lực từ 01/01/2026).</li>
              <li>Luật Thương mại điện tử số 122/2025/QH15 (hiệu lực từ 01/07/2026).</li>
              <li>Luật Giao dịch điện tử số 20/2023/QH15 (hiệu lực từ 01/07/2024).</li>
              <li>Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15 (hiệu lực từ 01/07/2024).</li>
              <li>Luật Sở hữu trí tuệ (sửa đổi, bổ sung gần nhất bởi Luật số 131/2025/QH15, hiệu lực từ 01/04/2026).</li>
              <li>Bộ luật Dân sự số 91/2015/QH13.</li>
            </ul>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Trường hợp văn bản pháp luật được sửa đổi, bổ sung hoặc thay thế sau ngày cập nhật, việc áp dụng tuân theo quy định pháp luật hiện hành.
            </p>
          </div>
        </aside>

        {/* Right Main Content: Articles 1 to 10 */}
        <div className="lg:col-span-8 space-y-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {/* ĐIỀU 1 */}
          <article
            id="dieu-1"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 1
              </span>
              <span>Giới thiệu và phạm vi áp dụng</span>
            </h2>
            <p>
              <strong>1.1. Giới thiệu về DopiSery:</strong> DopiSery (<em>DopiSery – Smart Document Tools</em>, địa chỉ triển khai hiện tại: <code>https://dopifc.github.io/DopiSery/</code>) là nền tảng web cung cấp miễn phí bộ công cụ xử lý tài liệu văn phòng trực tuyến (PDF, Word, Excel, OCR, văn bản, mã QR), phân hệ tính toán mô phỏng tài chính cá nhân độc lập (<strong>DopiSery Finance</strong>) và chuyên mục <strong>Kho tài liệu công cụ – DopiSery Library</strong> (hiện đang ở trạng thái phát triển – Coming Soon).
            </p>
            <p>
              <strong>1.2. Đối tượng sử dụng:</strong> Điều khoản sử dụng này áp dụng cho tất cả cá nhân, học sinh, sinh viên, người lao động, tổ chức hoặc doanh nghiệp có năng lực hành vi dân sự đầy đủ theo quy định pháp luật truy cập, xem nội dung hoặc thao tác với bất kỳ tính năng nào trên website DopiSery (sau đây gọi là &ldquo;Người dùng&rdquo;). Trường hợp Người dùng là người chưa thành niên theo pháp luật Việt Nam, việc sử dụng phải có sự giám sát và đồng ý của người đại diện theo pháp luật.
            </p>
            <p>
              <strong>1.3. Phạm vi áp dụng:</strong> Điều khoản này điều chỉnh toàn bộ các trang, đường dẫn con, công cụ xử lý tài liệu, công cụ mô phỏng tài chính, tiện ích văn phòng, nội dung hướng dẫn và các tính năng sẽ được bổ sung trên DopiSery trong tương lai.
            </p>
            <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/50 text-xs sm:text-sm text-[#0B132B] dark:text-slate-200">
              <strong>1.4. Xác nhận chấp thuận:</strong> Bằng việc truy cập, tải trang hoặc sử dụng bất kỳ công cụ nào trên DopiSery, Người dùng xác nhận đã đọc, hiểu rõ và đồng ý bị ràng buộc bởi toàn bộ nội dung của Điều khoản sử dụng này. Nếu không đồng ý với bất kỳ điều khoản nào, Người dùng vui lòng ngừng truy cập và không sử dụng website.
            </div>
          </article>

          {/* ĐIỀU 2 */}
          <article
            id="dieu-2"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 2
              </span>
              <span>Quyền và trách nhiệm của người dùng</span>
            </h2>
            <p>
              <strong>2.1. Quyền của Người dùng:</strong> Người dùng được truy cập và sử dụng miễn phí các công cụ đang hoạt động trên DopiSery phục vụ mục đích học tập, công việc và nghiên cứu hợp pháp; được quyền xem hướng dẫn, tự quản lý/xóa các kịch bản đã lưu cục bộ trên trình duyệt của mình và gửi phản ánh, góp ý khi phát hiện lỗi hoặc hành vi vi phạm.
            </p>
            <p>
              <strong>2.2. Trách nhiệm và các hành vi bị nghiêm cấm:</strong> Khi sử dụng DopiSery, Người dùng cam kết tuân thủ pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam và không thực hiện các hành vi sau:
            </p>
            <ul className="space-y-2 list-disc pl-5">
              <li>
                <strong>Cung cấp dữ liệu phù hợp:</strong> Tự đảm bảo tính chính xác, hợp pháp và phù hợp về định dạng, dung lượng của tệp tin, văn bản hoặc thông số tài chính đưa vào công cụ.
              </li>
              <li>
                <strong>Sử dụng đúng mục đích:</strong> Chỉ sử dụng các công cụ văn phòng và mô phỏng tài chính đúng chức năng công bố; không lạm dụng hoặc sử dụng website cho bất kỳ hành vi nào vi phạm pháp luật (bao gồm nhưng không giới hạn ở làm giả giấy tờ, tài liệu, lừa đảo chiếm đoạt tài sản, phát tán thông tin sai sự thật hoặc nội dung bị cấm theo pháp luật).
              </li>
              <li>
                <strong>Không tấn công hoặc phá hoại hệ thống:</strong> Nghiêm cấm hành vi can thiệp trái phép, tấn công từ chối dịch vụ (DoS/DDoS), dò quét, khai thác lỗ hổng bảo mật, đảo ngược mã nguồn trái phép hoặc gây gián đoạn hạ tầng lưu trữ website.
              </li>
              <li>
                <strong>Không đưa vào tệp độc hại:</strong> Không cố ý tải lên hoặc xử lý các tệp tin chứa mã độc, virus, trojan, tập lệnh nguy hiểm (malicious scripts) hoặc nội dung gây nguy hại cho trình duyệt, thiết bị hay hệ thống mạng.
              </li>
              <li>
                <strong>Tôn trọng quyền của bên thứ ba:</strong> Không sử dụng DopiSery để xâm phạm quyền riêng tư, bí mật kinh doanh, dữ liệu cá nhân, danh dự, uy tín hoặc quyền sở hữu trí tuệ của bất kỳ cá nhân hay tổ chức nào khác.
              </li>
            </ul>
          </article>

          {/* ĐIỀU 3 */}
          <article
            id="dieu-3"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 3
              </span>
              <span>Quy định về công cụ xử lý tài liệu</span>
            </h2>
            <div className="space-y-3">
              <p>
                <strong>3.1. Trách nhiệm pháp lý đối với tệp tin:</strong> Người dùng hoàn toàn chịu trách nhiệm về quyền sở hữu, quyền sử dụng hợp pháp và nội dung của mọi tệp PDF, Word, Excel, hình ảnh hoặc văn bản được chọn để xử lý trên DopiSery. Nghiêm cấm sử dụng công cụ để chỉnh sửa, xóa dấu bản quyền hoặc làm sai lệch văn bản, hợp đồng, hóa đơn, giấy tờ cơ quan nhà nước trái quy định pháp luật.
              </p>
              <p>
                <strong>3.2. Giới hạn kỹ thuật của việc chuyển đổi PDF và Word:</strong> Người dùng hiểu và chấp nhận rằng công nghệ chuyển đổi trực tiếp trên trình duyệt có những giới hạn kỹ thuật khách quan:
              </p>
              <ul className="space-y-1.5 list-disc pl-5">
                <li>
                  <strong>PDF sang Word & OCR:</strong> Độ chính xác khi trích xuất chữ và nhận dạng quang học (Tesseract.js) phụ thuộc vào chất lượng bản gốc, độ phân giải bản scan, góc nghiêng, phông chữ đặc thù và độ phức tạp của bảng biểu, công thức toán học hoặc bố cục nhiều cột. Định dạng tệp Word đầu ra có thể khác một phần so với bố cục PDF gốc.
                </li>
                <li>
                  <strong>Word sang PDF:</strong> Công cụ chỉ hỗ trợ trực tiếp định dạng chuẩn hiện đại <code>.docx</code> (tối đa 50MB), không chuyển đổi trực tiếp định dạng nhị phân cũ <code>.doc</code>. Các thành phần nâng cao đặc thù của Microsoft Word (macro, SmartArt, font bản quyền chỉ có trên hệ điều hành riêng) có thể hiển thị khác nhẹ so với bản gốc.
                </li>
                <li>
                  <strong>Bảo vệ PDF bằng mật khẩu (AES-256):</strong> Do việc mã hóa diễn ra cục bộ bằng QPDF WebAssembly và mật khẩu không được lưu lại ở bất kỳ đâu, DopiSery không có khả năng khôi phục tệp nếu Người dùng quên mật khẩu.
                </li>
              </ul>
              <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/60 text-xs sm:text-sm text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
                <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>3.3. Nghĩa vụ tự kiểm tra trước khi sử dụng chính thức:</strong> Người dùng phải luôn lưu giữ bản sao lưu tài liệu gốc và tự kiểm tra, đối chiếu đầy đủ nội dung, số liệu, dấu tiếng Việt, thứ tự trang của tệp kết quả trước khi in ấn, ký kết, nộp cơ quan chức năng hoặc sử dụng trong giao dịch chính thức.
                </span>
              </div>
            </div>
          </article>

          {/* ĐIỀU 4 */}
          <article
            id="dieu-4"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-900/60 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-[#006B68] text-white text-xs font-extrabold shrink-0">
                Điều 4
              </span>
              <span>Quy định về công cụ tài chính (DopiSery Finance)</span>
            </h2>
            <p>
              Phân hệ <strong>DopiSery Finance</strong> (bao gồm Công cụ ước tính khoản vay và Công cụ ước tính lợi nhuận đầu tư trên 7 kênh tài sản) được xây dựng nhằm hỗ trợ Người dùng lập kế hoạch và mô phỏng định lượng cá nhân, tuân thủ các nguyên tắc sau:
            </p>
            <ul className="space-y-2 list-disc pl-5">
              <li>
                <strong>Kết quả khoản vay chỉ mang tính mô phỏng:</strong> Lịch trả nợ, tiền gốc, tiền lãi, tổng chi phí vay, chỉ số DSR, Stress Test và mô phỏng trả nợ trước hạn chỉ là số liệu ước tính toán học dựa trên thông số do Người dùng nhập; <strong>không phải</strong> bảng chào lãi suất, báo giá chính thức, đề nghị giao kết hợp đồng hay cam kết phê duyệt tín dụng của bất kỳ ngân hàng hoặc tổ chức tín dụng nào.
              </li>
              <li>
                <strong>Kết quả đầu tư không phải cam kết lợi nhuận:</strong> Các chỉ số ROI, CAGR, XIRR, YTM, NOI, Cap Rate, điểm hòa vốn và bảng dòng tiền đầu tư chỉ phản ánh phép tính trên giá mua, giá bán dự kiến và giả định do Người dùng tự khai báo; <strong>không phải</strong> dự báo thị trường hay cam kết sinh lời thực tế.
              </li>
              <li>
                <strong>Không phải dịch vụ tư vấn chuyên nghiệp:</strong> DopiSery không cung cấp dịch vụ tư vấn đầu tư chứng khoán, tư vấn tín dụng, môi giới tài chính, tư vấn thuế hay tư vấn pháp lý chuyên nghiệp theo pháp luật chuyên ngành.
              </li>
              <li>
                <strong>Trách nhiệm kiểm chứng dữ liệu đầu vào:</strong> Người dùng tự chịu trách nhiệm đối chiếu thực tế mức lãi suất, phương pháp tính lãi, ngày chốt kỳ, quy tắc làm tròn, biểu thuế thu nhập cá nhân và phí giao dịch với ngân hàng, công ty chứng khoán, tổ chức phát hành hoặc cơ quan thuế trước khi đưa ra quyết định tài chính.
              </li>
              <li>
                <strong>Bản chất của các kịch bản mô phỏng:</strong> Các kịch bản Stress Test (+1%/+2%/+3% lãi suất, giảm thu nhập) và kịch bản đầu tư (Thận trọng / Cơ sở / Lạc quan) chỉ nhằm minh họa mức độ nhạy cảm của dòng tiền theo giả định được nhập, không mang ý nghĩa khuyến nghị mua, bán hay vay vốn.
              </li>
            </ul>
            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/60 text-xs text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5">
              <Landmark className="w-4 h-4 text-[#006B68] dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Người dùng nên tham vấn chuyên gia tài chính, chuyên gia thuế hoặc cán bộ tín dụng được cấp phép trước khi ký kết hợp đồng vay vốn hoặc thực hiện các khoản đầu tư có giá trị lớn.
              </span>
            </div>
          </article>

          {/* ĐIỀU 5 */}
          <article
            id="dieu-5"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 5
              </span>
              <span>Quyền sở hữu trí tuệ</span>
            </h2>
            <p>
              <strong>5.1. Quyền sở hữu của DopiSery:</strong> Thương hiệu &ldquo;DopiSery&rdquo;, biểu trưng (logo), thiết kế giao diện người dùng (UI/UX), bố cục trình bày, văn bản hướng dẫn, hệ thống biểu tượng tùy chỉnh và mã nguồn phần mềm (ngoại trừ các thư viện mã nguồn mở của bên thứ ba được sử dụng theo giấy phép hợp pháp tương ứng) thuộc quyền sở hữu trí tuệ hợp pháp của đơn vị quản lý vận hành DopiSery, được bảo hộ theo <strong>Luật Sở hữu trí tuệ Việt Nam</strong> (hợp nhất năm 2026, sửa đổi, bổ sung gần nhất bởi Luật số 131/2025/QH15 có hiệu lực từ 01/04/2026) và các điều ước quốc tế có liên quan.
            </p>
            <p>
              <strong>5.2. Quyền đối với tài liệu của Người dùng:</strong> DopiSery không xác lập bất kỳ quyền sở hữu, quyền tác giả hay quyền khai thác thương mại nào đối với các tệp tin, nội dung văn bản hoặc số liệu tài chính mà Người dùng xử lý trên trình duyệt. Toàn bộ quyền sở hữu đối với tài liệu đầu vào và kết quả đầu ra tiếp tục thuộc về Người dùng hoặc chủ sở hữu hợp pháp của tài liệu đó.
            </p>
            <p>
              <strong>5.3. Quy định đối với tài liệu trong Kho tài liệu công cụ:</strong> Khi Kho tài liệu công cụ đi vào hoạt động, các biểu mẫu, tài liệu biên soạn riêng hoặc tài nguyên do DopiSery chia sẻ sẽ kèm theo phạm vi sử dụng rõ ràng (ví dụ: sử dụng cho mục đích học tập, công việc cá nhân/nội bộ, không tự ý kinh doanh bán lại trái phép). Các tài liệu trích dẫn nguồn mở hoặc đối tác sẽ ghi nhận đầy đủ tác giả theo đúng giấy phép.
            </p>
            <p>
              <strong>5.4. Hành vi nghiêm cấm:</strong> Nghiêm cấm hành vi sao chép, nhân bản giao diện nhận diện thương hiệu, phân phối lại, gắn nhãn giả mạo thương hiệu DopiSery hoặc khai thác thương mại trái phép mã nguồn, nội dung biên soạn của website mà không có sự đồng ý bằng văn bản của chủ sở hữu quyền.
            </p>
          </article>

          {/* ĐIỀU 6 */}
          <article
            id="dieu-6"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 6
              </span>
              <span>Kho tài liệu công cụ (DopiSery Library)</span>
            </h2>
            <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 text-xs sm:text-sm text-[#0B132B] dark:text-slate-200 flex items-start gap-2.5">
              <Library className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5" />
              <span>
                <strong>Trạng thái hiện tại — Mở thử nghiệm (Beta):</strong> Chuyên mục{' '}
                <AppLink to="library" className="underline font-bold">
                  Kho tài liệu công cụ (/DopiSery/library)
                </AppLink>{' '}
                hiện đã mở thử nghiệm với tệp mẫu đầu tiên (mục <em>Tài liệu prompt AI viết tiểu luận</em> dạng Notepad <code>.txt</code>) và đang tiếp tục được quản trị viên mở rộng thêm các danh mục tài liệu miễn phí khác.
              </span>
            </div>
            <ul className="space-y-2 list-disc pl-5">
              <li>
                <strong>Mục tiêu chia sẻ miễn phí:</strong> Kho tài liệu công cụ hướng tới việc tổng hợp và chia sẻ hoàn toàn miễn phí các bộ prompt AI, biểu mẫu, tệp Excel, Word, PDF và tài nguyên văn phòng hữu ích phục vụ học tập và làm việc cho cộng đồng.
              </li>
              <li>
                <strong>Quy định sử dụng tài liệu:</strong> Người dùng được xem trước, tải xuống và sử dụng các tài liệu công khai đúng mục đích hợp pháp, tôn trọng ghi chú nguồn gốc/giấy phép đi kèm và tự chịu trách nhiệm rà soát lại nội dung biểu mẫu trước khi áp dụng vào tình huống thực tế (đặc biệt với bài tiểu luận học thuật, mẫu văn bản pháp lý hoặc bảng tính).
              </li>
              <li>
                <strong>Nghiêm cấm vi phạm bản quyền:</strong> Không được sử dụng tài liệu từ Kho tài liệu công cụ để thực hiện hành vi xâm phạm bản quyền, giả mạo xuất xứ hoặc đóng gói kinh doanh trái phép khi chưa được phép của chủ sở hữu.
              </li>
              <li>
                <strong>Quyền kiểm duyệt và gỡ bỏ:</strong> DopiSery có quyền chủ động rà soát, cập nhật, chỉnh sửa hoặc gỡ bỏ ngay lập tức bất kỳ tài liệu nào bị phát hiện hoặc có phản ánh có căn cứ về vi phạm bản quyền, sai lệch nội dung nghiêm trọng, lỗi kỹ thuật hoặc không phù hợp với quy định pháp luật Việt Nam mà không cần thông báo trước.
              </li>
            </ul>
          </article>

          {/* ĐIỀU 7 */}
          <article
            id="dieu-7"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-4"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 7
              </span>
              <span>Quyền riêng tư và bảo mật</span>
            </h2>
            <p>
              DopiSery tôn trọng quyền riêng tư của Người dùng và vận hành phù hợp với tinh thần của <strong>Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15</strong> (có hiệu lực từ ngày 01/01/2026). Để bảo đảm minh bạch tuyệt đối, dưới đây là mô tả trung thực kiến trúc xử lý dữ liệu hiện tại của website:
            </p>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/80 dark:border-emerald-900/60 space-y-2">
                <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>7.1. Dữ liệu được xử lý trực tiếp trên trình duyệt (Client-Side)</span>
                </h3>
                <ul className="space-y-1.5 list-disc pl-5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  <li>
                    <strong>Tài liệu & nội dung thao tác:</strong> Tệp PDF, Word (.docx), Excel (.xlsx/.xls/.csv), hình ảnh, nội dung văn bản, mã QR, mật khẩu PDF AES-256 và thông số nhập trong DopiSery Finance được xử lý trực tiếp trong bộ nhớ RAM trình duyệt bằng JavaScript, Web Worker và WebAssembly (bao gồm gói ngôn ngữ OCR đóng gói cục bộ). DopiSery hiện <strong>không vận hành máy chủ backend riêng</strong> để tải lên, đọc trộm hoặc lưu trữ tệp tài liệu của Người dùng.
                  </li>
                  <li>
                    <strong>Lưu trữ cục bộ trên thiết bị (<code>localStorage</code> & Cache):</strong> Trình duyệt chỉ lưu các khóa cục bộ phục vụ trải nghiệm gồm: trạng thái xác nhận Điều khoản sử dụng có thời hạn 24 giờ (<code>dopisery_terms_consent_v1</code>), tùy chọn mật độ hiệu ứng hoa lá xuân rơi (<code>dopisery_spring_fx_level_v1</code>), kịch bản DopiSery Finance nếu Người dùng chủ động bấm Lưu (<code>dopisery_finance_loan_scenarios_v1</code>, <code>dopisery_finance_investment_scenarios_v1</code>), và bộ nhớ đệm mô hình nhận dạng OCR (<code>dopisery-ocr-cache-v3</code>) — không lưu nội dung tài liệu của Người dùng.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/80 space-y-2">
                <h3 className="text-sm font-bold text-[#0B132B] dark:text-white">
                  7.2. Dữ liệu kỹ thuật kết nối qua hạ tầng bên thứ ba & kênh phản hồi
                </h3>
                <ul className="space-y-1.5 list-disc pl-5 text-xs sm:text-sm">
                  <li>
                    <strong>Hạ tầng lưu trữ website tĩnh (GitHub Pages) & Phông chữ web (Google Fonts):</strong> Khi trình duyệt truy cập <code>dopifc.github.io/DopiSery/</code> để tải mã nguồn HTML/JS/CSS hoặc nạp phông chữ từ <code>fonts.googleapis.com</code> / <code>fonts.gstatic.com</code>, các nhà cung cấp hạ tầng này có thể tự động ghi nhận dữ liệu nhật ký kết nối mạng tiêu chuẩn (như địa chỉ IP, thời điểm truy cập, đường dẫn yêu cầu, loại trình duyệt/User-Agent) theo chính sách bảo mật độc lập của GitHub và Google.
                  </li>
                  <li>
                    <strong>Kênh Gửi phản hồi & Góp ý:</strong> Khi Người dùng chủ động gửi email phản hồi (mở trình gửi thư của Người dùng), các thông tin Người dùng tự nguyện cung cấp (tên, email, nội dung góp ý và thông tin trình duyệt/kích thước màn hình nếu Người dùng giữ tùy chọn đính kèm) sẽ được gửi đến hộp thư tiếp nhận nhằm mục đích duy nhất là xử lý hỗ trợ kỹ thuật và cải thiện sản phẩm.
                  </li>
                </ul>
              </div>
            </div>

            <p>
              <strong>7.3. Mục đích và thời gian lưu trữ:</strong> Dữ liệu tài liệu trong RAM chỉ tồn tại tạm thời trong phiên thao tác và được trình duyệt thu hồi khi Người dùng xóa tệp hoặc đóng tab. Kịch bản lưu trong <code>localStorage</code> tồn tại trên thiết bị Người dùng cho đến khi Người dùng chủ động bấm xóa trong công cụ hoặc xóa dữ liệu duyệt web. Email phản hồi (nếu Người dùng gửi) chỉ được lưu trữ trong thời gian cần thiết để giải quyết phản ánh hoặc theo yêu cầu của pháp luật.
            </p>
            <p>
              <strong>7.4. Hướng dẫn tự bảo vệ tài liệu cá nhân:</strong> Người dùng nên tránh sử dụng công cụ với tài liệu tuyệt mật trên máy tính công cộng hoặc thiết bị dùng chung; xóa kịch bản đã lưu trong <code>localStorage</code> và đóng hoàn toàn trình duyệt sau khi dùng trên máy lạ; thường xuyên cập nhật trình duyệt và thận trọng với các tiện ích mở rộng (extensions) không rõ nguồn gốc có quyền đọc nội dung trang web.
            </p>
            <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100/80 dark:bg-slate-800/70 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
              <strong>7.5. Không cam kết bảo mật tuyệt đối:</strong> Mặc dù kiến trúc ưu tiên xử lý trực tiếp trên trình duyệt giúp giảm thiểu đáng kể nguy cơ rò rỉ dữ liệu qua đường truyền, không có nền tảng công nghệ, thiết bị hay trình duyệt nào có thể cam kết an toàn tuyệt đối 100% trước mã độc tồn tại sẵn trên thiết bị người dùng, lỗ hổng trình duyệt/hệ điều hành hoặc sự cố bất khả kháng ngoài tầm kiểm soát của DopiSery.
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Xem thêm tóm tắt Kiến trúc Quyền riêng tư & Bảo mật</span>
              </button>
            </div>
          </article>

          {/* ĐIỀU 8 */}
          <article
            id="dieu-8"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 8
              </span>
              <span>Giới hạn trách nhiệm</span>
            </h2>
            <p>
              <strong>8.1. Các trường hợp ngoài phạm vi bảo đảm kỹ thuật:</strong> Trong phạm vi pháp luật cho phép, dịch vụ miễn phí trên DopiSery được cung cấp theo nguyên trạng (&ldquo;nguyên bản hiện có&rdquo;). DopiSery không chịu trách nhiệm bồi thường đối với các tổn thất gián tiếp hoặc thiệt hại phát sinh từ các nguyên nhân sau:
            </p>
            <ul className="space-y-1.5 list-disc pl-5">
              <li>Sự cố kỹ thuật khách quan của trình duyệt, thiết bị cá nhân thiếu bộ nhớ RAM/CPU hoặc lỗi tệp gốc bị hỏng từ trước.</li>
              <li>Gián đoạn truy cập, chậm tải hoặc sự cố đường truyền do nhà cung cấp mạng, hạ tầng lưu trữ GitHub Pages hoặc sự kiện bất khả kháng.</li>
              <li>Sự khác biệt về bố cục, căn lề, phông chữ hoặc lỗi nhận diện ký tự OCR khi chuyển đổi giữa PDF và Word so với tài liệu gốc.</li>
              <li>Sai lệch kết quả tính toán tài chính do Người dùng nhập sai thông số đầu vào, chọn nhầm phương thức trả nợ/biểu thuế hoặc diễn giải sai các giả định mô phỏng.</li>
              <li>Các quyết định ký kết, giao dịch, nộp hồ sơ, vay vốn hoặc đầu tư được Người dùng thực hiện dựa trên tệp đầu ra hay kết quả ước tính mà không tự kiểm tra, đối chiếu lại với bản gốc hoặc đơn vị có thẩm quyền.</li>
            </ul>
            <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/60 text-xs sm:text-sm text-[#0B132B] dark:text-slate-200 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0 mt-0.5" />
              <span>
                <strong>8.2. Bảo lưu trách nhiệm pháp lý bắt buộc:</strong> Không có bất kỳ quy định nào tại Điều này hoặc trong toàn bộ Điều khoản sử dụng nhằm loại trừ, miễn trừ hoặc hạn chế trách nhiệm pháp lý bắt buộc của đơn vị quản lý vận hành DopiSery trong các trường hợp pháp luật Việt Nam quy định không được phép thỏa thuận loại trừ (bao gồm các quy định bắt buộc tại <strong>Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15</strong> và Bộ luật Dân sự).
              </span>
            </div>
          </article>

          {/* ĐIỀU 9 */}
          <article
            id="dieu-9"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-3.5"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 9
              </span>
              <span>Quyền thay đổi dịch vụ và điều khoản</span>
            </h2>
            <p>
              <strong>9.1. Quyền cập nhật và điều chỉnh tính năng:</strong> DopiSery có quyền nâng cấp công nghệ, bổ sung công cụ mới (như triển khai chính thức Kho tài liệu công cụ), cải tiến giao diện, tạm ngừng để bảo trì kỹ thuật hoặc ngừng cung cấp một tính năng không còn phù hợp nhằm bảo đảm an toàn và chất lượng hệ thống.
            </p>
            <p>
              <strong>9.2. Sửa đổi Điều khoản sử dụng:</strong> Điều khoản này có thể được rà soát và điều chỉnh khi có thay đổi về tính năng sản phẩm, kiến trúc kỹ thuật hoặc quy định pháp luật mới tại Việt Nam.
            </p>
            <p>
              <strong>9.3. Cơ chế thông báo khi có thay đổi quan trọng:</strong> Mọi bản cập nhật đều được công bố công khai tại trang <code>/DopiSery/terms</code> kèm ngày hiệu lực và số phiên bản rõ ràng ở phần đầu trang. Đối với các thay đổi quan trọng ảnh hưởng đến quyền lợi Người dùng hoặc cách thức xử lý dữ liệu, DopiSery sẽ hiển thị thông báo nổi bật trên website trước hoặc tại thời điểm áp dụng để Người dùng kịp thời nắm rõ trước khi tiếp tục sử dụng.
            </p>
          </article>

          {/* ĐIỀU 10 */}
          <article
            id="dieu-10"
            className="scroll-mt-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 shadow-xs space-y-4"
          >
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-extrabold shrink-0">
                Điều 10
              </span>
              <span>Liên hệ và giải quyết tranh chấp</span>
            </h2>

            {/* Structured Admin Placeholder Table — strictly NO fabricated legal entity info */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-[#0B132B] dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
                  <span>10.1. Thông tin đơn vị quản lý vận hành DopiSery</span>
                </h3>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  Dành cho Quản trị viên bổ sung
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Đơn vị / Cá nhân vận hành
                  </dt>
                  <dd className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                    [Quản trị viên bổ sung tên đơn vị / chủ sở hữu]
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Mã số doanh nghiệp / MST (nếu có)
                  </dt>
                  <dd className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                    [Quản trị viên bổ sung mã số pháp lý nếu áp dụng]
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Địa chỉ liên hệ
                  </dt>
                  <dd className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                    [Quản trị viên bổ sung địa chỉ liên hệ tại Việt Nam]
                  </dd>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Điện thoại & Email pháp lý chính thức
                  </dt>
                  <dd className="font-semibold text-slate-700 dark:text-slate-200 mt-0.5">
                    [Quản trị viên bổ sung SĐT / Email tiếp nhận khiếu nại]
                  </dd>
                </div>
              </dl>

              {onOpenFeedback && (
                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Để báo lỗi kỹ thuật hoặc gửi góp ý nhanh ngay trên website:
                  </p>
                  <button
                    type="button"
                    onClick={onOpenFeedback}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Mở biểu mẫu Gửi phản hồi & Góp ý</span>
                  </button>
                </div>
              )}
            </div>

            <p>
              <strong>10.2. Quy trình tiếp nhận phản ánh và khiếu nại:</strong> Người dùng gửi phản ánh (lỗi công cụ, đề nghị làm rõ dữ liệu cá nhân, báo cáo nội dung nghi ngờ xâm phạm quyền sở hữu trí tuệ) cần mô tả cụ thể công cụ/đường dẫn liên quan, thời điểm phát sinh và tài liệu chứng minh (nếu là khiếu nại bản quyền). Đơn vị vận hành tiếp nhận, xác minh và phản hồi trong thời gian hợp lý phù hợp quy định pháp luật.
            </p>
            <p>
              <strong>10.3. Luật áp dụng và nguyên tắc giải quyết tranh chấp:</strong> Điều khoản sử dụng này được điều chỉnh và giải thích theo pháp luật nước Cộng hòa Xã hội Chủ nghĩa Việt Nam (bao gồm Bộ luật Dân sự, Luật Thương mại điện tử số 122/2025/QH15, Luật Giao dịch điện tử số 20/2023/QH15, Luật Bảo vệ quyền lợi người tiêu dùng số 19/2023/QH15, Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Luật Sở hữu trí tuệ hiện hành). Mọi tranh chấp phát sinh trước hết được giải quyết thông qua thương lượng, hòa giải trên tinh thần thiện chí và tôn trọng quyền lợi hợp pháp của các bên; trường hợp không đạt được thỏa thuận, một trong các bên có quyền yêu cầu cơ quan nhà nước hoặc Tòa án nhân dân có thẩm quyền tại Việt Nam giải quyết theo đúng trình tự pháp luật.
            </p>
          </article>

          {/* Related Bottom Navigation */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Xem thêm tài liệu hướng dẫn chi tiết từng công cụ hoặc kiểm tra trạng thái Kho tài liệu.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <AppLink
                to="guide"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-slate-100 hover:border-blue-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Hướng dẫn sử dụng</span>
              </AppLink>
              <AppLink
                to="library"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-slate-100 hover:border-blue-400 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
              >
                <Library className="w-3.5 h-3.5" />
                <span>Kho tài liệu công cụ</span>
              </AppLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
