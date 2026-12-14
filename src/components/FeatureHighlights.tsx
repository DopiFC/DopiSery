import React from 'react';
import { Zap, ShieldCheck, MonitorSmartphone, Heart } from 'lucide-react';

interface HighlightItem {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColorClass: string;
  iconBgClass: string;
}

const HIGHLIGHTS: HighlightItem[] = [
  {
    title: 'Dễ sử dụng',
    description: 'Giao diện gọn nhẹ, thao tác nhanh',
    icon: Zap,
    iconColorClass: 'text-[#2563EB] dark:text-blue-400 fill-current',
    iconBgClass: 'bg-blue-50 dark:bg-blue-950/60',
  },
  {
    title: 'Xử lý tài liệu thuận tiện',
    description: 'Chỉnh sửa & xuất tệp ngay lập tức',
    icon: Heart,
    iconColorClass: 'text-pink-500 dark:text-pink-400 fill-current',
    iconBgClass: 'bg-pink-50 dark:bg-pink-950/60',
  },
  {
    title: 'Bảo mật và quyền riêng tư',
    description: 'Ưu tiên xử lý trực tiếp trên trình duyệt',
    icon: ShieldCheck,
    iconColorClass: 'text-emerald-500 dark:text-emerald-400',
    iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
  },
  {
    title: 'Hỗ trợ đa thiết bị',
    description: 'Máy tính & điện thoại',
    icon: MonitorSmartphone,
    iconColorClass: 'text-indigo-600 dark:text-indigo-400',
    iconBgClass: 'bg-indigo-50 dark:bg-indigo-950/60',
  },
];

export const FeatureHighlights: React.FC = () => {
  return (
    <section aria-label="Lợi ích nổi bật">
      <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-blue-100/90 dark:border-slate-800 shadow-[0_10px_35px_-12px_rgba(37,99,235,0.1)] overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3.5 px-5 py-4 sm:py-5 hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.iconBgClass}`}
                >
                  <Icon className={`w-5 h-5 ${item.iconColorClass}`} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#0B132B] dark:text-white leading-snug">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
