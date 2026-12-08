import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { AppLanguage, AppTheme } from '../../types';
import { UI_COPY } from '../../i18n';

interface ThemeToggleProps {
  theme: AppTheme;
  onChange: (theme: AppTheme) => void;
  language: AppLanguage;
  compact?: boolean;
  iconOnly?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onChange,
  language,
  compact = false,
  iconOnly = false,
}) => {
  const copy = UI_COPY[language];

  if (iconOnly) {
    const nextTheme: AppTheme = theme === 'light' ? 'dark' : 'light';
    return (
      <button
        type="button"
        onClick={() => onChange(nextTheme)}
        aria-label={
          theme === 'light'
            ? `Switch to ${copy.darkMode} mode`
            : `Switch to ${copy.lightMode} mode`
        }
        title={
          theme === 'light'
            ? `${copy.darkMode} mode`
            : `${copy.lightMode} mode`
        }
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#D5E6EC] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#0F2438] dark:text-[#E2EDF8] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
      >
        {theme === 'light' ? (
          <>
            <Moon className="w-3.5 h-3.5 text-[#0284C7]" />
            <span className="hidden sm:inline">{copy.darkMode}</span>
          </>
        ) : (
          <>
            <Sun className="w-3.5 h-3.5 text-amber-300" />
            <span className="hidden sm:inline">{copy.lightMode}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2F8FA] dark:bg-[#09111E] border border-[#D5E6EC] dark:border-[#1C2F47] ${
        compact ? '' : 'w-full justify-between'
      }`}
      role="group"
      aria-label="Color theme selector"
    >
      <span className="px-2 text-xs text-[#58758E] dark:text-[#7B96B2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
        {theme === 'light' ? (
          <Sun className="w-3.5 h-3.5 text-[#0D9488]" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-[#38BDF8]" />
        )}
        {!compact && <span>{copy.themeLabel}</span>}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange('light')}
          aria-pressed={theme === 'light'}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
            theme === 'light'
              ? 'bg-[#0D9488] text-white shadow-xs'
              : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#F0F6FC]'
          }`}
        >
          <Sun className="w-3 h-3" />
          <span>{copy.lightMode}</span>
        </button>
        <button
          type="button"
          onClick={() => onChange('dark')}
          aria-pressed={theme === 'dark'}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
            theme === 'dark'
              ? 'bg-[#0284C7] text-white shadow-xs'
              : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#F0F6FC]'
          }`}
        >
          <Moon className="w-3 h-3" />
          <span>{copy.darkMode}</span>
        </button>
      </div>
    </div>
  );
};
