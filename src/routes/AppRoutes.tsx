import React from 'react';
import { useRouter } from './RouterContext';
import { HomePage } from '../pages/HomePage';
import { PdfToWordPage } from '../pages/PdfToWordPage';
import { ProtectPdfPage } from '../pages/ProtectPdfPage';
import { MergePdfPage } from '../pages/MergePdfPage';
import { SplitPdfPage } from '../pages/SplitPdfPage';
import { CompressPdfPage } from '../pages/CompressPdfPage';
import { OrganizePdfPage } from '../pages/OrganizePdfPage';
import { WatermarkPage } from '../pages/WatermarkPage';
import { PageNumberPage } from '../pages/PageNumberPage';
import { ImageToPdfPage } from '../pages/ImageToPdfPage';
import { ExtractTextPage } from '../pages/ExtractTextPage';
import { WordCounterPage } from '../pages/WordCounterPage';
import { QrCodePage } from '../pages/QrCodePage';
import { MergeExcelPage } from '../pages/MergeExcelPage';
import { WordToPdfPage } from '../pages/WordToPdfPage';
import { FinanceOverviewPage } from '../pages/FinanceOverviewPage';
import { FinanceLoanPage } from '../pages/FinanceLoanPage';
import { FinanceInvestmentPage } from '../pages/FinanceInvestmentPage';
import { LibraryPage } from '../pages/LibraryPage';
import { GuidePage } from '../pages/GuidePage';
import { TermsPage } from '../pages/TermsPage';
import { NotFoundPage } from '../pages/NotFoundPage';

interface AppRoutesProps {
  onOpenPrivacy: () => void;
  onOpenGuide: () => void;
  onOpenFeedback: () => void;
}

export const AppRoutes: React.FC<AppRoutesProps> = ({
  onOpenPrivacy,
  onOpenGuide,
  onOpenFeedback,
}) => {
  const { currentRoute } = useRouter();

  if (!currentRoute) {
    return <NotFoundPage />;
  }

  switch (currentRoute.toolId) {
    case 'home':
      return <HomePage onOpenPrivacy={onOpenPrivacy} onOpenGuide={onOpenGuide} />;
    case 'pdf-to-word':
      return <PdfToWordPage />;
    case 'word-to-pdf':
      return <WordToPdfPage />;
    case 'protect-pdf':
      return <ProtectPdfPage />;
    case 'merge-pdf':
      return <MergePdfPage />;
    case 'split-pdf':
      return <SplitPdfPage />;
    case 'compress-pdf':
      return <CompressPdfPage />;
    case 'organize-pdf':
      return <OrganizePdfPage />;
    case 'watermark-pdf':
      return <WatermarkPage />;
    case 'page-number-pdf':
      return <PageNumberPage />;
    case 'images-to-pdf':
      return <ImageToPdfPage />;
    case 'extract-text':
      return <ExtractTextPage />;
    case 'text-tools':
      return <WordCounterPage />;
    case 'qr-code':
      return <QrCodePage />;
    case 'merge-excel':
      return <MergeExcelPage />;
    case 'finance-overview':
      return <FinanceOverviewPage />;
    case 'loan-calculator':
      return <FinanceLoanPage />;
    case 'investment-calculator':
      return <FinanceInvestmentPage />;
    case 'library':
      return <LibraryPage onOpenFeedback={onOpenFeedback} />;
    case 'guide':
      return <GuidePage onOpenPrivacy={onOpenPrivacy} onOpenFeedback={onOpenFeedback} />;
    case 'terms':
      return <TermsPage onOpenPrivacy={onOpenPrivacy} onOpenFeedback={onOpenFeedback} />;
    default:
      return <HomePage onOpenPrivacy={onOpenPrivacy} onOpenGuide={onOpenGuide} />;
  }
};
