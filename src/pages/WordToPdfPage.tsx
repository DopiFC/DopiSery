import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { WordToPdfTool } from '../tools/WordToPdfTool';

export const WordToPdfPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="word-to-pdf">
      <div className="space-y-6">
        <div className="text-center space-y-2.5 max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0B132B] dark:text-white tracking-tight">
            Chuyển đổi Word sang PDF
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Chuyển tài liệu Word thành PDF nhanh chóng, thuận tiện và dễ chia sẻ.
          </p>
        </div>

        <WordToPdfTool hideHeader={true} />
      </div>
    </ToolPageLayout>
  );
};
