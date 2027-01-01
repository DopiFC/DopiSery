import React, { useEffect, useMemo, useState } from 'react';
import {
  Library,
  Home,
  ChevronRight,
  ArrowLeft,
  FileText,
  FileSpreadsheet,
  FileCheck2,
  Sparkles,
  BookOpen,
  Landmark,
  Wrench,
  MessageSquarePlus,
  ShieldCheck,
  Download,
  Eye,
  X,
  Copy,
  Check,
  Search,
  Clock,
  ExternalLink,
  FolderOpen,
} from 'lucide-react';
import { AppLink } from '../routes/RouterContext';
import { getAssetUrl } from '../utils/assetUtils';
import { normalizeSearchText } from '../data/tools';

export interface LibraryDocumentItem {
  id: string;
  category: string;
  title: string;
  description: string;
  fileName?: string;
  externalUrl?: string;
  format: string;
  fileSizeLabel: string;
  updatedAt: string;
  isTest?: boolean;
  tags?: string[];
}

interface LibraryCatalogPayload {
  updatedAt: string;
  items: LibraryDocumentItem[];
}

const FALLBACK_CATALOG: LibraryCatalogPayload = {
  updatedAt: '2027-01-01',
  items: [
    {
      id: 'prompt-ai-viet-tieu-luan-test',
      category: 'Tài liệu prompt AI viết tiểu luận',
      title: 'Bộ Prompt AI viết tiểu luận (File Test Notepad)',
      description:
        'Tệp Notepad (.txt) thử nghiệm gồm các mẫu prompt lập dàn ý, triển khai đoạn văn học thuật, rà soát lập luận và nguyên tắc kiểm chứng nguồn khi viết tiểu luận.',
      fileName: 'tai-lieu-prompt-ai-viet-tieu-luan-test.txt',
      format: 'TXT (Notepad)',
      fileSizeLabel: '3,7 KB',
      updatedAt: '01/01/2027',
      isTest: true,
      tags: ['Prompt AI', 'Tiểu luận', 'Notepad (.txt)', 'File Test'],
    },
  ],
};

const UPCOMING_CATEGORIES = [
  {
    icon: FileText,
    title: 'Biểu mẫu Word & PDF văn phòng',
    description:
      'Mẫu đơn từ, biên bản, báo cáo và mẫu tài liệu trình bày chuẩn cho công việc hành chính – văn phòng.',
    accentBg:
      'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-800/60',
  },
  {
    icon: FileSpreadsheet,
    title: 'Tệp Excel mẫu & Bảng tính quản lý',
    description:
      'Mẫu bảng tính Excel hỗ trợ theo dõi công việc, chấm công, quản lý chi tiêu cá nhân và lập kế hoạch tài chính.',
    accentBg:
      'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800/60',
  },
  {
    icon: FileCheck2,
    title: 'Sổ tay học tập & Tra cứu nhanh',
    description:
      'Tài liệu tổng hợp kiến thức văn phòng, thủ thuật tin học và cẩm nang hỗ trợ học tập miễn phí.',
    accentBg:
      'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border-indigo-200/80 dark:border-indigo-800/60',
  },
  {
    icon: Wrench,
    title: 'Tiện ích & Tài nguyên cộng đồng',
    description:
      'Các bộ tài nguyên hữu ích được quản trị viên kiểm duyệt bản quyền và độ an toàn trước khi công bố.',
    accentBg:
      'bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 border-violet-200/80 dark:border-violet-800/60',
  },
];

interface LibraryPageProps {
  onOpenFeedback?: () => void;
}

export const LibraryPage: React.FC<LibraryPageProps> = ({ onOpenFeedback }) => {
  const [catalog, setCatalog] = useState<LibraryCatalogPayload>(FALLBACK_CATALOG);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Notepad (.txt) quick preview state
  const [previewItem, setPreviewItem] = useState<LibraryDocumentItem | null>(null);
  const [previewText, setPreviewText] = useState<string>('');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);

  // Dynamically load catalog.json at runtime so admin can add files directly in docs/library-files/ without rebuilding React code
  useEffect(() => {
    let cancelled = false;
    const loadCatalog = async () => {
      try {
        const res = await fetch(getAssetUrl('library-files/catalog.json'), {
          cache: 'no-cache',
        });
        if (!res.ok) return;
        const data = (await res.json()) as Partial<LibraryCatalogPayload>;
        if (!cancelled && Array.isArray(data.items) && data.items.length > 0) {
          setCatalog({
            updatedAt: data.updatedAt || FALLBACK_CATALOG.updatedAt,
            items: data.items,
          });
        }
      } catch {
        // Keep fallback catalog silently
      }
    };
    loadCatalog();
    return () => {
      cancelled = true;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(catalog.items.map((item) => item.category)));
    return unique;
  }, [catalog.items]);

  const filteredItems = useMemo(() => {
    const q = normalizeSearchText(searchQuery);
    return catalog.items.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const hay = normalizeSearchText(
        `${item.title} ${item.category} ${item.description} ${item.format} ${(item.tags || []).join(' ')}`
      );
      return hay.includes(q);
    });
  }, [catalog.items, searchQuery, selectedCategory]);

  const getDownloadHref = (item: LibraryDocumentItem): string => {
    if (item.externalUrl) return item.externalUrl;
    if (item.fileName) return getAssetUrl(`library-files/${item.fileName}`);
    return '#';
  };

  const canPreviewTxt = (item: LibraryDocumentItem): boolean => {
    return Boolean(
      item.fileName && item.fileName.toLowerCase().endsWith('.txt')
    );
  };

  const handleOpenPreview = async (item: LibraryDocumentItem) => {
    setPreviewItem(item);
    setPreviewText('');
    setPreviewError(null);
    setCopiedPreview(false);
    setIsLoadingPreview(true);
    try {
      const res = await fetch(getDownloadHref(item), { cache: 'no-cache' });
      if (!res.ok) {
        throw new Error(`Không tải được tệp xem trước (HTTP ${res.status}).`);
      }
      const text = await res.text();
      setPreviewText(text);
    } catch (err) {
      setPreviewError(
        err instanceof Error ? err.message : 'Không thể đọc nội dung tệp xem trước.'
      );
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleCopyPreview = async () => {
    if (!previewText) return;
    try {
      await navigator.clipboard.writeText(previewText);
      setCopiedPreview(true);
      window.setTimeout(() => setCopiedPreview(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <>
      <div className="max-w-5xl mx-auto space-y-8 sm:space-y-10 animate-fade-in">
      {/* Top Breadcrumb & Back to Home */}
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
            Kho tài liệu công cụ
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

      {/* Hero Header */}
      <section className="relative overflow-hidden rounded-[28px] bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-800 shadow-[0_18px_50px_-20px_rgba(37,99,235,0.16)] p-6 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-br from-blue-200/45 via-indigo-200/35 to-transparent dark:from-blue-900/25 dark:via-indigo-900/20 blur-3xl"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/70 text-[#2563EB] dark:text-blue-300 text-xs font-bold uppercase tracking-wider">
                <Library className="w-3.5 h-3.5" />
                <span>KHO TÀI LIỆU CÔNG CỤ – DOPISERY LIBRARY</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-[11px] font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3 h-3" />
                <span>Mở thử nghiệm • {catalog.items.length} tệp</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight leading-tight">
              Kho tài liệu công cụ miễn phí cho học tập & văn phòng
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Nơi tổng hợp và chia sẻ miễn phí các tài liệu, bộ prompt AI, biểu mẫu, tệp Excel, Word, PDF và tài nguyên hữu ích do quản trị viên DopiSery chọn lọc và cập nhật dần.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-col gap-2.5 shrink-0">
            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>Đề xuất tài liệu mới</span>
              </button>
            )}
            <AppLink
              to="finance-overview"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-[#006B68] dark:text-emerald-300 font-semibold text-xs sm:text-sm transition cursor-pointer"
            >
              <Landmark className="w-4 h-4" />
              <span>Mở DopiSery Finance</span>
            </AppLink>
          </div>
        </div>
      </section>

      {/* Active Documents Section (Dynamically loaded from catalog.json) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-blue-400">
              Tài liệu hiện có
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0B132B] dark:text-white tracking-tight mt-0.5 flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-[#2563EB] dark:text-blue-400" />
              <span>Danh mục tài liệu chia sẻ</span>
            </h2>
          </div>

          {/* Search box */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tài liệu, prompt AI..."
              aria-label="Tìm kiếm tài liệu trong kho"
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-[#0B132B] dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300'
            }`}
          >
            Tất cả ({catalog.items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Document Cards */}
        {filteredItems.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-2">
            <p className="text-sm font-bold text-[#0B132B] dark:text-white">
              Không tìm thấy tài liệu khớp với &ldquo;{searchQuery}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
            >
              Hiển thị tất cả
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item) => {
              const downloadHref = getDownloadHref(item);
              const isExternal = Boolean(item.externalUrl);
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-blue-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs hover:border-blue-400/90 dark:hover:border-blue-700 transition space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-sm">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70">
                            {item.category}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {item.format}
                          </span>
                          {item.isTest && (
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300/80 dark:border-amber-700/70">
                              File Test
                            </span>
                          )}
                        </div>

                        <h3 className="text-base sm:text-lg font-extrabold text-[#0B132B] dark:text-white leading-snug">
                          {item.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                          <span>Dung lượng: <strong>{item.fileSizeLabel}</strong></span>
                          <span>•</span>
                          <span>Cập nhật: <strong>{item.updatedAt}</strong></span>
                          {item.fileName && (
                            <>
                              <span>•</span>
                              <code className="text-[11px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                                {item.fileName}
                              </code>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Real Action Buttons (Preview + Download) */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 pl-16 lg:pl-0">
                      {canPreviewTxt(item) && (
                        <button
                          type="button"
                          onClick={() => handleOpenPreview(item)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-[#0B132B] dark:text-slate-100 hover:text-[#2563EB] dark:hover:text-blue-300 border border-slate-200 dark:border-slate-700 text-xs font-bold transition cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          <span>Xem nhanh</span>
                        </button>
                      )}

                      <a
                        href={downloadHref}
                        download={!isExternal ? item.fileName || true : undefined}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] hover:from-[#1D4ED8] hover:to-[#4338CA] text-white text-xs font-bold shadow-sm shadow-blue-600/20 transition cursor-pointer"
                      >
                        {isExternal ? (
                          <ExternalLink className="w-4 h-4" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                        <span>{isExternal ? 'Mở & Tải tệp' : 'Tải xuống miễn phí'}</span>
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Upcoming Categories (Clearly marked as Upcoming — NO fake downloads) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Đang tiếp tục cập nhật
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B132B] dark:text-white tracking-tight mt-0.5">
              Các nhóm tài liệu dự kiến bổ sung tiếp theo
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>Quản trị viên đang chuẩn bị & kiểm duyệt nội dung</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {UPCOMING_CATEGORIES.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/85 dark:border-slate-800 p-5 shadow-xs space-y-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${pillar.accentBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                    Sắp cập nhật
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[#0B132B] dark:text-white">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Governance & Related Links Strip */}
      <section className="rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-slate-50 dark:from-slate-900 dark:via-blue-950/30 dark:to-slate-900 border border-blue-200/70 dark:border-slate-800 p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-blue-200/80 dark:border-slate-700 text-[#2563EB] dark:text-blue-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#0B132B] dark:text-white">
              Nguyên tắc chia sẻ miễn phí & tôn trọng bản quyền
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Mọi tài liệu đăng tải tại Kho tài liệu công cụ đều được quản trị viên kiểm duyệt và sử dụng theo quy định tại Điều 6 trong Điều khoản sử dụng.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <AppLink
            to="guide"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-slate-100 hover:border-blue-300 dark:hover:border-blue-600 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Hướng dẫn sử dụng</span>
          </AppLink>
          <AppLink
            to="terms"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#0B132B] dark:text-slate-100 hover:border-blue-300 dark:hover:border-blue-600 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
          >
            <span>Điều khoản sử dụng</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </AppLink>
        </div>
      </section>
      </div>

      {/* Notepad (.txt) Live Preview Modal */}
      {previewItem && (
        <div
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 dark:bg-slate-950/80 backdrop-blur-xs animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="library-preview-title"
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-[#2563EB] dark:text-blue-400 uppercase tracking-wider">
                  Xem nhanh tệp Notepad (.txt)
                </span>
                <h3
                  id="library-preview-title"
                  className="text-sm sm:text-base font-extrabold text-[#0B132B] dark:text-white truncate"
                >
                  {previewItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Đóng cửa sổ xem trước"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 bg-slate-50/60 dark:bg-slate-950/60">
              {isLoadingPreview ? (
                <p className="text-xs sm:text-sm text-slate-500 py-10 text-center">
                  Đang nạp nội dung tệp văn bản...
                </p>
              ) : previewError ? (
                <p className="text-xs sm:text-sm text-rose-600 dark:text-rose-400 py-6 text-center">
                  {previewError}
                </p>
              ) : (
                <pre className="whitespace-pre-wrap break-words font-mono text-xs sm:text-[13px] leading-relaxed text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
                  {previewText}
                </pre>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={handleCopyPreview}
                disabled={!previewText}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:border-blue-400 disabled:opacity-50 transition cursor-pointer"
              >
                {copiedPreview ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Đã sao chép</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Sao chép nội dung</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={getDownloadHref(previewItem)}
                  download={previewItem.fileName || true}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải tệp .txt</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
