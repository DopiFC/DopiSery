/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ToolId } from './types';
import { getToolTitleById } from './data/tools';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ToolGrid } from './components/ToolGrid';
import { PrivacyModal } from './components/PrivacyModal';
import { DonateModal } from './components/DonateModal';
import { FeedbackModal } from './components/FeedbackModal';
import { GuideModal } from './components/GuideModal';
import { TermsModal } from './components/TermsModal';
import { MenuDrawer } from './components/MenuDrawer';

// Tools (All existing business logic modules preserved untouched)
import { PdfToWordTool } from './tools/PdfToWordTool';
import { ProtectPdfTool } from './tools/ProtectPdfTool';
import { MergePdfTool } from './tools/MergePdfTool';
import { SplitPdfTool } from './tools/SplitPdfTool';
import { CompressPdfTool } from './tools/CompressPdfTool';
import { OrganizePdfTool } from './tools/OrganizePdfTool';
import { WatermarkPdfTool } from './tools/WatermarkPdfTool';
import { PageNumberPdfTool } from './tools/PageNumberPdfTool';
import { ImagesToPdfTool } from './tools/ImagesToPdfTool';
import { ExtractTextTool } from './tools/ExtractTextTool';
import { QrCodeTool } from './tools/QrCodeTool';
import { TextToolsTool } from './tools/TextToolsTool';
import { MergeExcelTool } from './tools/MergeExcelTool';

export default function App() {
  const [currentTool, setCurrentTool] = useState<ToolId>('home');
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isDonateOpen, setIsDonateOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  // Sync dark mode class on html tag
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  // Scroll to top when switching tools
  const handleSelectTool = (id: ToolId) => {
    setCurrentTool(id);
    setIsMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentToolTitle = getToolTitleById(currentTool);

  const renderActiveTool = () => {
    switch (currentTool) {
      case 'home':
        return (
          <ToolGrid
            onSelectTool={handleSelectTool}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
            onOpenGuide={() => setIsGuideOpen(true)}
          />
        );
      case 'pdf-to-word':
        return <PdfToWordTool />;
      case 'protect-pdf':
        return <ProtectPdfTool />;
      case 'merge-pdf':
        return <MergePdfTool />;
      case 'split-pdf':
        return <SplitPdfTool />;
      case 'compress-pdf':
        return <CompressPdfTool />;
      case 'organize-pdf':
        return <OrganizePdfTool />;
      case 'watermark-pdf':
        return <WatermarkPdfTool />;
      case 'page-number-pdf':
        return <PageNumberPdfTool />;
      case 'images-to-pdf':
        return <ImagesToPdfTool />;
      case 'extract-text':
        return <ExtractTextTool />;
      case 'qr-code':
        return <QrCodeTool />;
      case 'text-tools':
        return <TextToolsTool />;
      case 'merge-excel':
        return <MergeExcelTool />;
      default:
        return (
          <ToolGrid
            onSelectTool={handleSelectTool}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
            onOpenGuide={() => setIsGuideOpen(true)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#F4F8FF] via-[#F8FAFF] to-[#F3F6FF] dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 text-[#0B132B] dark:text-slate-100 font-sans transition-colors selection:bg-blue-600 selection:text-white">
      {/* Header */}
      <Header
        currentTool={currentTool}
        onSelectTool={handleSelectTool}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        isMenuOpen={isMenuOpen}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      {/* Main Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Clean Navigation Breadcrumb when inside a specific tool */}
        {currentTool !== 'home' && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-blue-100/80 dark:border-slate-800/80">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => handleSelectTool('home')}
                className="inline-flex items-center gap-1.5 text-[#2563EB] dark:text-blue-400 hover:underline transition font-semibold cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Trang chủ</span>
              </button>
              <span className="text-slate-300 dark:text-slate-700">/</span>
              <span className="font-semibold text-[#0B132B] dark:text-slate-100">
                {currentToolTitle}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#2563EB] dark:hover:text-blue-400 transition cursor-pointer"
            >
              Chuyển công cụ khác →
            </button>
          </div>
        )}

        {renderActiveTool()}
      </main>

      {/* Footer */}
      <Footer
        onSelectTool={handleSelectTool}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenTerms={() => setIsTermsOpen(true)}
        onOpenDonate={() => setIsDonateOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
      />

      {/* Modals */}
      <GuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        onSelectTool={handleSelectTool}
      />

      <PrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
      />

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
      />

      <DonateModal
        isOpen={isDonateOpen}
        onClose={() => setIsDonateOpen(false)}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        currentToolName={currentToolTitle || 'Trang chủ'}
      />

      {/* Right-Side Full Features Menu Drawer */}
      <MenuDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        currentTool={currentTool}
        onSelectTool={handleSelectTool}
        onOpenGuide={() => {
          setIsMenuOpen(false);
          setIsGuideOpen(true);
        }}
        onOpenTerms={() => {
          setIsMenuOpen(false);
          setIsTermsOpen(true);
        }}
        onOpenDonate={() => {
          setIsMenuOpen(false);
          setIsDonateOpen(true);
        }}
        onOpenFeedback={() => {
          setIsMenuOpen(false);
          setIsFeedbackOpen(true);
        }}
        onOpenPrivacy={() => {
          setIsMenuOpen(false);
          setIsPrivacyOpen(true);
        }}
      />
    </div>
  );
}
