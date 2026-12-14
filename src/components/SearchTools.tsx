import React, { useRef } from 'react';
import { Search, X } from 'lucide-react';
import { TOOL_CATEGORIES, TOOLS_DATA } from '../data/tools';

interface SearchToolsProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: string;
  onSelectCategory: (catId: string) => void;
  resultCount: number;
}

export const SearchTools: React.FC<SearchToolsProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  resultCount,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onSearchChange('');
    inputRef.current?.focus();
  };

  return (
    <div className="space-y-5">
      {/* Prominent Search Input */}
      <div className="max-w-2xl mx-auto">
        <div className="relative flex items-center group">
          <Search className="w-5 h-5 text-slate-400 group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400 absolute left-4 pointer-events-none transition-colors" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm công cụ bạn cần: PDF sang Word, gộp PDF, nén PDF..."
            aria-label="Tìm kiếm công cụ DopiSery"
            className="w-full pl-12 pr-24 sm:pr-28 py-3.5 sm:py-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm sm:text-[15px] text-[#0F172A] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm focus:border-blue-500 dark:focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
          />

          {/* Live result badge & clear button */}
          <div className="absolute right-3 flex items-center gap-1.5">
            {searchQuery.trim().length > 0 && (
              <>
                <span className="hidden sm:inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60">
                  {resultCount} kết quả
                </span>
                <button
                  type="button"
                  onClick={handleClear}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  aria-label="Xóa nội dung tìm kiếm"
                  title="Xóa tìm kiếm"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none justify-start lg:justify-center">
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition shrink-0 cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20'
              : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800'
          }`}
        >
          <span>Tất cả công cụ</span>
          <span
            className={`text-[11px] px-1.5 py-0.2 rounded-md ${
              selectedCategory === 'all'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {TOOLS_DATA.length}
          </span>
        </button>

        {TOOL_CATEGORIES.map((cat) => {
          const count = TOOLS_DATA.filter((t) => t.category === cat.id).length;
          const isSelected = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/20'
                  : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-200 dark:hover:border-blue-800'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-[11px] px-1.5 py-0.2 rounded-md ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
