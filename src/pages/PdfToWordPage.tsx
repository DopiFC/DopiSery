import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { PdfToWordTool } from '../tools/PdfToWordTool';

export const PdfToWordPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="pdf-to-word">
      <div className="space-y-6">
        <div className="text-center space-y-2.5 max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
            Chuyển đổi PDF sang Word
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Chuyển PDF thành tài liệu Word có thể chỉnh sửa trực tiếp. Hỗ trợ PDF chứa văn bản và PDF được quét bằng OCR.
          </p>
        </div>

        <PdfToWordTool hideHeader={true} />
      </div>
    </ToolPageLayout>
  );
};
