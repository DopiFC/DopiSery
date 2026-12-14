import React from 'react';
import { ToolPageLayout } from '../components/ToolPageLayout';
import { TextToolsTool } from '../tools/TextToolsTool';

export const WordCounterPage: React.FC = () => {
  return (
    <ToolPageLayout toolId="text-tools">
      <TextToolsTool />
    </ToolPageLayout>
  );
};
