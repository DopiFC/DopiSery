import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { CompressPdfTool } from '../tools/CompressPdfTool';

export const CompressPdfPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="compress-pdf">
      <CompressPdfTool />
    </ToolPageLayout>
  );
};
