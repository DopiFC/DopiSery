import React from 'react';
import {
  FileText,
  FileDown,
  Lock,
  Layers,
  Scissors,
  Minimize2,
  RotateCw,
  Stamp,
  Binary,
  Image as ImageIcon,
  AlignLeft,
  QrCode,
  Type,
  FileSpreadsheet,
} from 'lucide-react';

interface ToolIconProps {
  iconName: string;
  className?: string;
}

export const ToolIcon: React.FC<ToolIconProps> = ({ iconName, className = 'w-5 h-5' }) => {
  switch (iconName) {
    case 'FileText':
      return <FileText className={className} />;
    case 'FileDown':
      return <FileDown className={className} />;
    case 'Lock':
      return <Lock className={className} />;
    case 'Layers':
      return <Layers className={className} />;
    case 'Scissors':
      return <Scissors className={className} />;
    case 'Minimize2':
      return <Minimize2 className={className} />;
    case 'RotateCw':
      return <RotateCw className={className} />;
    case 'Stamp':
      return <Stamp className={className} />;
    case 'Binary':
      return <Binary className={className} />;
    case 'ImageIcon':
      return <ImageIcon className={className} />;
    case 'AlignLeft':
      return <AlignLeft className={className} />;
    case 'QrCode':
      return <QrCode className={className} />;
    case 'Type':
      return <Type className={className} />;
    case 'FileSpreadsheet':
      return <FileSpreadsheet className={className} />;
    default:
      return <FileText className={className} />;
  }
};
