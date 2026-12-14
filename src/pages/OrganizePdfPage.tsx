import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { OrganizePdfTool } from '../tools/OrganizePdfTool';

export const OrganizePdfPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="organize-pdf">
      <OrganizePdfTool />
    </ToolPageLayout>
  );
};
