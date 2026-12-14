import React from 'react';
import { ToolGrid } from '../components/ToolGrid';
import { Tet2027Widget } from '../components/Tet2027Widget';
import { useRouter } from '../routes/RouterContext';

interface HomePageProps {
  onOpenPrivacy: () => void;
  onOpenGuide: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onOpenPrivacy,
  onOpenGuide,
}) => {
  const { navigate } = useRouter();

  return (
    <div className="space-y-12 sm:space-y-16">
      <ToolGrid
        onSelectTool={(id) => navigate(id)}
        onOpenPrivacy={onOpenPrivacy}
        onOpenGuide={onOpenGuide}
      />
      <Tet2027Widget />
    </div>
  );
};
