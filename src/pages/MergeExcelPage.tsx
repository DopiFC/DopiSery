import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { MergeExcelTool } from '../tools/MergeExcelTool';

export const MergeExcelPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="merge-excel">
      <MergeExcelTool />
    </ToolPageLayout>
  );
};
