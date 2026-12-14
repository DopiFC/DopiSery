import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { ExtractTextTool } from '../tools/ExtractTextTool';

export const ExtractTextPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="extract-text">
      <ExtractTextTool />
    </ToolPageLayout>
  );
};
