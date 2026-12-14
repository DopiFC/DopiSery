import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { WatermarkPdfTool } from '../tools/WatermarkPdfTool';

export const WatermarkPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="watermark-pdf">
      <WatermarkPdfTool />
    </ToolPageLayout>
  );
};
