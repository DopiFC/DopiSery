import React, { useState, useMemo } from 'react';
import { ToolId } from '../types';
import { filterTools } from '../data/tools';
import { HeroSection } from './HeroSection';
import { FeatureHighlights } from './FeatureHighlights';
import { SearchTools } from './SearchTools';
import { ToolCards } from './ToolCards';

export { TOOLS_DATA } from '../data/tools';

interface ToolGridProps {
  onSelectTool: (id: ToolId) => void;
  onOpenPrivacy: () => void;
  onOpenGuide: () => void;
}

export const ToolGrid: React.FC<ToolGridProps> = ({
  onSelectTool,
  onOpenGuide,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredTools = useMemo(
    () => filterTools(searchQuery, selectedCategory),
    [searchQuery, selectedCategory]
  );

  const handleExploreTools = () => {
    const el = document.getElementById('tools-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  return (
    <div className="space-y-10 sm:space-y-12 animate-fade-in">
      {/* 1. Hero Section */}
      <HeroSection
        onExploreTools={handleExploreTools}
        onOpenGuide={onOpenGuide}
      />

      {/* 2. Unified 4-Column Feature Highlights Bar */}
      <FeatureHighlights />

      {/* 3. Tools Directory Section */}
      <section
        id="tools-section"
        className="scroll-mt-24 space-y-6 pt-1"
      >
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <div className="w-12 h-1 rounded-full bg-gradient-to-r from-[#2563EB] to-[#6366F1] mx-auto" />
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B132B] dark:text-white tracking-tight pt-1">
            Danh sách công cụ nổi bật
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Đầy đủ công cụ xử lý tài liệu, đáp ứng mọi nhu cầu của bạn.
          </p>
        </div>

        {/* Search & Category Filter */}
        <SearchTools
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          resultCount={filteredTools.length}
        />

        {/* Categorized Horizontal Tool Cards */}
        <ToolCards
          tools={filteredTools}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          onSelectTool={onSelectTool}
          onResetFilters={handleResetFilters}
        />
      </section>
    </div>
  );
};
