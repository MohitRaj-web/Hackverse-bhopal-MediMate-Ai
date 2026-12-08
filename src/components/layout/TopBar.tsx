import React from 'react';
import { Menu, Plus } from 'lucide-react';
import { UI_COPY } from '../../i18n';
import type { AppLanguage, AppTheme } from '../../types';
import { ThemeToggle } from '../shared/ThemeToggle';

interface TopBarProps {
  currentTabLabel: string;
  isDoctorMode: boolean;
  language: AppLanguage;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
  onOpenMobileMenu: () => void;
  onReturnToLogin: () => void;
  onStartSymptomCheck: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentTabLabel,
  isDoctorMode,
  language,
  theme,
  onChangeTheme,
  onOpenMobileMenu,
  onReturnToLogin,
  onStartSymptomCheck,
}) => {
  const ui = UI_COPY[language];

  return (
    <header className="no-print bg-white/90 dark:bg-[#0B1422]/90 backdrop-blur-md border-b border-[#D5E6EC] dark:border-[#1C2F47] px-4 md:px-8 py-3.5 flex items-center justify-between gap-2.5 sm:gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg border border-[#D5E6EC] dark:border-[#1C2F47] text-[#35536D] dark:text-[#B6CBE0] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-2 text-sm truncate">
          <span className="text-[#58758E] dark:text-[#7B96B2] hidden sm:inline">MediMate AI</span>
          <span className="text-[#B8D0DC] dark:text-[#274666] hidden sm:inline">/</span>
          <span className="font-semibold text-[#0F2438] dark:text-[#F0F6FC] truncate">
            {currentTabLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <ThemeToggle theme={theme} onChange={onChangeTheme} language={language} iconOnly />
        {isDoctorMode ? (
          <button
            type="button"
            onClick={onReturnToLogin}
            className="px-3 sm:px-4 py-2 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {ui.sidebar.switchAccount}
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartSymptomCheck}
            className="px-3 sm:px-4 py-2 rounded-lg bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{ui.sidebar.newSymptomCheck}</span>
          </button>
        )}
      </div>
    </header>
  );
};
