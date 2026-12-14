import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { PageNumberPdfTool } from '../tools/PageNumberPdfTool';

export const PageNumberPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="page-number-pdf">
      <PageNumberPdfTool />
    </ToolPageLayout>
  );
};
