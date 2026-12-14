import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { QrCodeTool } from '../tools/QrCodeTool';

export const QrCodePage: React.FC = () => {
  return (
    <ToolPageLayout toolId="qr-code">
      <QrCodeTool />
    </ToolPageLayout>
  );
};
