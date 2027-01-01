/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { RouterProvider, useRouter } from './routes/RouterContext';
import { AppRoutes } from './routes/AppRoutes';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { PrivacyModal } from './components/PrivacyModal';
import { DonateModal } from './components/DonateModal';
import { FeedbackModal } from './components/FeedbackModal';
import { MenuDrawer } from './components/MenuDrawer';
import { TermsConsentModal } from './components/TermsConsentModal';
import { SpringBlossomProvider } from './components/SpringBlossomContext';
import { SpringBlossomOverlay } from './components/SpringBlossomOverlay';

const FINANCE_TOOL_IDS = ['finance-overview', 'loan-calculator', 'investment-calculator'];

const AppShell: React.FC = () => {
  const { currentRoute, currentTool, navigate } = useRouter();
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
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

  const currentPageLabel = currentRoute ? currentRoute.breadcrumbLabel : 'Trang 404';
  const isFinanceArea = FINANCE_TOOL_IDS.includes(currentTool);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#F4F8FF] via-[#F8FAFF] to-[#F3F6FF] dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 text-[#0B132B] dark:text-slate-100 font-sans transition-colors selection:bg-blue-600 selection:text-white">
      {/* Global Falling Spring Blossoms & Corner Mai/Dao Accents */}
      <SpringBlossomOverlay showCornerBranches={!isFinanceArea} />

      {/* Global Header */}
      <Header
        currentTool={currentTool}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        isMenuOpen={isMenuOpen}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      {/* Main Routed Page Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <AppRoutes
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
          onOpenGuide={() => navigate('guide')}
          onOpenFeedback={() => setIsFeedbackOpen(true)}
        />
      </main>

      {/* Global Footer */}
      <Footer
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onOpenDonate={() => setIsDonateOpen(true)}
        onOpenFeedback={() => setIsFeedbackOpen(true)}
      />

      {/* Global Modals */}
      <TermsConsentModal />

      <PrivacyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
      />

      <DonateModal
        isOpen={isDonateOpen}
        onClose={() => setIsDonateOpen(false)}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        currentToolName={currentPageLabel}
      />

      {/* Right-Side Complete Features Menu Drawer */}
      <MenuDrawer
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        currentTool={currentTool}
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
};

export default function App() {
  return (
    <RouterProvider>
      <SpringBlossomProvider>
        <AppShell />
      </SpringBlossomProvider>
    </RouterProvider>
  );
}
