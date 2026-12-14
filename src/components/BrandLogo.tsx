import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md';
  showSubtitle?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showSubtitle = true,
}) => {
  const iconBoxSize =
    size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : 'w-8 h-8 min-[380px]:w-9 min-[380px]:h-9 sm:w-10 sm:h-10 rounded-xl';
  const titleSize =
    size === 'sm'
      ? 'text-base sm:text-lg'
      : 'text-[15px] min-[380px]:text-lg sm:text-xl';

  return (
    <div className="flex items-center gap-2 sm:gap-2.5 select-none">
      {/* Stylized "D" SaaS Logo Mark matching reference design */}
      <div
        className={`relative flex items-center justify-center shrink-0 ${iconBoxSize} bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#6366F1] text-white shadow-md shadow-blue-600/20`}
      >
        <svg
          viewBox="0 0 28 28"
          fill="none"
          className={size === 'sm' ? 'w-5 h-5' : 'w-5 h-5 sm:w-6 sm:h-6'}
          aria-hidden="true"
        >
          <path
            d="M8.5 6.5H14.2C18.6183 6.5 22 9.75 22 14C22 18.25 18.6183 21.5 14.2 21.5H8.5C7.94772 21.5 7.5 21.0523 7.5 20.5V7.5C7.5 6.94772 7.94772 6.5 8.5 6.5Z"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M11.5 11.2H14C15.6569 11.2 17 12.45 17 14C17 15.55 15.6569 16.8 14 16.8H11.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="min-w-0">
        <div
          className={`font-extrabold ${titleSize} tracking-tight leading-none text-[#0B132B] dark:text-white`}
        >
          Dopi<span className="text-[#2563EB] dark:text-blue-400">Sery</span>
        </div>
        {showSubtitle && (
          <p className="hidden min-[420px]:block text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 leading-tight truncate">
            Smart Document Tools
          </p>
        )}
      </div>
    </div>
  );
};
