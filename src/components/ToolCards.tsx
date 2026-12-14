import React from 'react';
import { ArrowRight, CheckCircle2, SearchX } from 'lucide-react';
import { ToolId } from '../types';
import {
  ExtendedToolItem,
  TOOL_CATEGORIES,
  ToolCategoryMeta,
} from '../data/tools';
import { ToolIcon } from './ToolIcon';

interface ToolCardProps {
  tool: ExtendedToolItem;
  onSelectTool: (id: ToolId) => void;
  featuredWide?: boolean;
}

export const ToolCard: React.FC<ToolCardProps> = ({
  tool,
  onSelectTool,
  featuredWide = false,
}) => {
  if (featuredWide) {
    return (
      <button
        type="button"
        onClick={() => onSelectTool(tool.id)}
        className="w-full text-left group relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-lg hover:shadow-blue-950/5 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${tool.iconBgClass} ${tool.iconColorClass}`}
          >
            <ToolIcon iconName={tool.iconName} className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-[15px] sm:text-base font-bold text-[#0B132B] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                {tool.name}
              </h4>
              {tool.badge && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70">
                  {tool.badge}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              {tool.description}
            </p>

            {tool.capabilities && tool.capabilities.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {tool.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70"
                  >
                    <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                    {cap}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 flex items-center justify-end gap-2.5 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
            Sử dụng ngay
          </span>
          <span className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/60 group-hover:bg-[#2563EB] text-[#2563EB] dark:text-blue-300 group-hover:text-white flex items-center justify-center transition-colors">
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelectTool(tool.id)}
      className="w-full text-left group relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-lg hover:shadow-blue-950/5 hover:-translate-y-0.5 hover:border-blue-300 dark:hover:border-blue-500/60 transition-all duration-200 cursor-pointer flex items-center justify-between gap-3.5 h-full"
    >
      <div className="flex items-start gap-3.5 min-w-0 flex-1">
        <div
          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${tool.iconBgClass} ${tool.iconColorClass}`}
        >
          <ToolIcon iconName={tool.iconName} className="w-5 h-5" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="text-[15px] font-bold text-[#0B132B] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors leading-snug">
              {tool.name}
            </h4>
            {tool.badge && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/70 text-[#2563EB] dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70 shrink-0">
                {tool.badge}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mt-1">
            {tool.description}
          </p>
        </div>
      </div>

      {/* Circular Right Arrow matching reference UI */}
      <span className="w-8 h-8 rounded-full bg-slate-50 dark:bg-slate-800 group-hover:bg-[#2563EB] text-[#2563EB] dark:text-blue-400 group-hover:text-white border border-slate-200/70 dark:border-slate-700 group-hover:border-[#2563EB] flex items-center justify-center shrink-0 transition-colors">
        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
      </span>
    </button>
  );
};

interface ToolCardsProps {
  tools: ExtendedToolItem[];
  selectedCategory: string;
  searchQuery: string;
  onSelectTool: (id: ToolId) => void;
  onResetFilters: () => void;
}

export const ToolCards: React.FC<ToolCardsProps> = ({
  tools,
  selectedCategory,
  searchQuery,
  onSelectTool,
  onResetFilters,
}) => {
  const isFilteredView = searchQuery.trim().length > 0 || selectedCategory !== 'all';

  if (tools.length === 0) {
    return (
      <div className="py-12 px-6 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto">
          <SearchX className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#0B132B] dark:text-white">
            Không tìm thấy công cụ phù hợp
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Không có công cụ nào khớp với từ khóa &ldquo;{searchQuery}&rdquo;. Bạn hãy thử tìm với từ khóa khác như Word, mật khẩu, gộp, tách hoặc QR.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold transition cursor-pointer"
        >
          Hiển thị tất cả công cụ
        </button>
      </div>
    );
  }

  // Filtered view (search active or single category tab selected)
  if (isFilteredView) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((tool) => (
          <ToolCard
            key={tool.id}
            tool={tool}
            onSelectTool={onSelectTool}
            featuredWide={tools.length === 1}
          />
        ))}
      </div>
    );
  }

  // Grouped View across all 5 categories
  const renderCategoryGroup = (category: ToolCategoryMeta, groupIndex: number) => {
    const groupTools = tools.filter((t) => t.category === category.id);
    if (groupTools.length === 0) return null;

    return (
      <div key={category.id} className="space-y-3.5">
        {/* Category Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-blue-100/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`inline-flex items-center text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${category.badgeBgClass}`}
            >
              Nhóm {groupIndex + 1}
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#0B132B] dark:text-white">
              {category.label}
            </h3>
            <span className="hidden md:inline text-xs text-slate-400 dark:text-slate-500">
              • {category.description}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 shrink-0">
            {groupTools.length} công cụ
          </span>
        </div>

        {/* Horizontal Tool Cards */}
        {groupTools.length === 1 ? (
          <ToolCard
            tool={groupTools[0]}
            onSelectTool={onSelectTool}
            featuredWide={true}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupTools.map((tool) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                onSelectTool={onSelectTool}
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {TOOL_CATEGORIES.map((category, idx) => renderCategoryGroup(category, idx))}
    </div>
  );
};
