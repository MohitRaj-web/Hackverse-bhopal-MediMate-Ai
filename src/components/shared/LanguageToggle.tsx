import React from 'react';
import { Languages } from 'lucide-react';
import type { AppLanguage } from '../../types';

interface LanguageToggleProps {
  language: AppLanguage;
  onChange: (lang: AppLanguage) => void;
  compact?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  language,
  onChange,
  compact = false,
}) => {
  return (
    <div
      className={`inline-flex items-center gap-1 p-1 rounded-xl bg-[#F2F8FA] dark:bg-[#09111E] border border-[#D5E6EC] dark:border-[#1C2F47] ${
        compact ? '' : 'w-full justify-between'
      }`}
      role="group"
      aria-label="Language selector"
    >
      <span className="px-2 text-xs text-[#58758E] dark:text-[#7B96B2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
        <Languages className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
        {!compact && <span>{language === 'hi' ? 'भाषा' : 'Language'}</span>}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange('en')}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            language === 'en'
              ? 'bg-[#0284C7] text-white'
              : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#F0F6FC]'
          }`}
        >
          English
        </button>
        <button
          type="button"
          onClick={() => onChange('hi')}
          className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            language === 'hi'
              ? 'bg-[#0D9488] text-white'
              : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#F0F6FC]'
          }`}
        >
          हिन्दी
        </button>
      </div>
    </div>
  );
};
