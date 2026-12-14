import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { SplitPdfTool } from '../tools/SplitPdfTool';

export const SplitPdfPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="split-pdf">
      <SplitPdfTool />
    </ToolPageLayout>
  );
};
