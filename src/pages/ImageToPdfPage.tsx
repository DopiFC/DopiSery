import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { ImagesToPdfTool } from '../tools/ImagesToPdfTool';

export const ImageToPdfPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="images-to-pdf">
      <ImagesToPdfTool />
    </ToolPageLayout>
  );
};
