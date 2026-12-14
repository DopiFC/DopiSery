import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { ProtectPdfTool } from '../tools/ProtectPdfTool';

export const ProtectPdfPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="protect-pdf">
      <ProtectPdfTool />
    </ToolPageLayout>
  );
};
