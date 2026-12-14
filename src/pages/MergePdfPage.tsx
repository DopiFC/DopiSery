import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { MergePdfTool } from '../tools/MergePdfTool';

export const MergePdfPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="merge-pdf">
      <MergePdfTool />
    </ToolPageLayout>
  );
};
