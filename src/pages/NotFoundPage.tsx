import React from 'react';
import { Home, FileSearch, ArrowRight } from 'lucide-react';
import { AppLink } from '../routes/RouterContext';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="max-w-xl mx-auto py-16 px-4 text-center space-y-6 animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/60 text-[#2563EB] dark:text-blue-400 flex items-center justify-center mx-auto">
        <FileSearch className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <span className="inline-block text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          Lỗi 404
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B132B] dark:text-white">
          Không tìm thấy trang bạn yêu cầu
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Đường dẫn này không tồn tại hoặc đã được chuyển sang địa chỉ mới. Hãy quay lại trang chủ hoặc chọn nhanh công cụ phổ biến bên dưới.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <AppLink
          to="home"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white font-semibold text-sm shadow-md shadow-blue-600/20"
        >
          <Home className="w-4 h-4" />
          <span>Về trang chủ DopiSery</span>
        </AppLink>

        <AppLink
          to="pdf-to-word"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm hover:border-blue-300 transition"
        >
          <span>Mở PDF sang Word</span>
          <ArrowRight className="w-4 h-4" />
        </AppLink>
      </div>
    </div>
  );
};
