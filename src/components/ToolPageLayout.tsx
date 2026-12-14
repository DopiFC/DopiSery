import React from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Home } from 'lucide-react';
import { ToolId } from '../types';
import { AppLink } from '../routes/RouterContext';
import { getRouteByToolId } from '../routes/routes';
import { TOOLS_DATA } from '../data/tools';
import { ToolIcon } from './ToolIcon';

interface ToolPageLayoutProps {
  toolId: ToolId;
  children: React.ReactNode;
  hideDefaultTitle?: boolean;
}

export const ToolPageLayout: React.FC<ToolPageLayoutProps> = ({
  toolId,
  children,
}) => {
  const routeMeta = getRouteByToolId(toolId);
  const relatedTools = TOOLS_DATA.filter((t) =>
    routeMeta.relatedToolIds.includes(t.id)
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Breadcrumb & Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-blue-100/80 dark:border-slate-800/80">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center flex-wrap gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400"
        >
          <AppLink
            to="home"
            className="inline-flex items-center gap-1.5 text-[#2563EB] dark:text-blue-400 hover:underline font-semibold"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </AppLink>

          {routeMeta.breadcrumbCategory && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
              <span className="text-slate-500 dark:text-slate-400 font-medium">
                {routeMeta.breadcrumbCategory}
              </span>
            </>
          )}

          <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
          <span className="font-semibold text-[#0B132B] dark:text-slate-100">
            {routeMeta.breadcrumbLabel}
          </span>
        </nav>

        <AppLink
          to="home"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Về trang chủ</span>
        </AppLink>
      </div>

      {/* Active Tool Page Content */}
      <div>{children}</div>

      {/* Related Tools Switcher */}
      {relatedTools.length > 0 && (
        <section
          aria-label="Công cụ liên quan"
          className="pt-8 border-t border-blue-100/80 dark:border-slate-800/80 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0B132B] dark:text-white">
                Công cụ liên quan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tiếp tục xử lý tài liệu của bạn với các công cụ khác
              </p>
            </div>
            <AppLink
              to="home"
              className="text-xs font-semibold text-[#2563EB] dark:text-blue-400 hover:underline shrink-0"
            >
              Xem tất cả →
            </AppLink>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {relatedTools.map((tool) => (
              <AppLink
                key={tool.id}
                to={tool.id}
                className="group flex items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-600 shadow-2xs hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${tool.iconBgClass} ${tool.iconColorClass}`}
                  >
                    <ToolIcon iconName={tool.iconName} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#0B132B] dark:text-white group-hover:text-[#2563EB] dark:group-hover:text-blue-400 truncate">
                      {tool.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {tool.tagline}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#2563EB] group-hover:translate-x-0.5 transition-all shrink-0" />
              </AppLink>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
