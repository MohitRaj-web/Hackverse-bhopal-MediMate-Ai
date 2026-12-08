import React from 'react';
import { motion } from 'motion/react';
import {
  ClipboardList,
  Edit3,
  HeartPulse,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Stethoscope,
} from 'lucide-react';
import { PATIENT_NAV_ITEMS } from '../../config/navigation';
import { UI_COPY } from '../../i18n';
import type { ActiveTab, AppLanguage, AppTheme } from '../../types';
import { LanguageToggle } from '../shared/LanguageToggle';
import { ThemeToggle } from '../shared/ThemeToggle';

interface SidebarProps {
  isDoctorMode: boolean;
  isDemo: boolean;
  isSwitchingRole: boolean;
  activeTab: ActiveTab;
  language: AppLanguage;
  theme: AppTheme;
  profileLabel: string;
  onSelectTab: (tab: ActiveTab) => void;
  onQuickSwitchRole: () => void;
  onChangeLanguage: (language: AppLanguage) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onOpenProfileModal: () => void;
  onResetDemoData: () => void;
  onReturnToLogin: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isDoctorMode,
  isDemo,
  isSwitchingRole,
  activeTab,
  language,
  theme,
  profileLabel,
  onSelectTab,
  onQuickSwitchRole,
  onChangeLanguage,
  onChangeTheme,
  onOpenProfileModal,
  onResetDemoData,
  onReturnToLogin,
}) => {
  const ui = UI_COPY[language];

  return (
    <aside className="no-print hidden lg:flex lg:flex-col lg:w-[260px] lg:shrink-0 bg-white dark:bg-[#0B1422] border-r border-[#D5E6EC] dark:border-[#1C2F47] justify-between p-5 sticky top-0 h-screen overflow-y-auto">
      <div>
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center text-white ${
              isDoctorMode
                ? 'bg-gradient-to-br from-[#0284C7] to-[#0D9488]'
                : 'bg-gradient-to-br from-[#059669] to-[#0284C7]'
            }`}
          >
            {isDoctorMode ? (
              <Stethoscope className="w-4 h-4" />
            ) : (
              <HeartPulse className="w-4 h-4" />
            )}
          </div>
          <span className="text-lg font-bold tracking-tight text-[#0F2438] dark:text-[#F0F6FC] font-display whitespace-nowrap">
            MediMate AI
          </span>
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            disabled={isSwitchingRole}
            onClick={onQuickSwitchRole}
            className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${
              isDoctorMode
                ? 'bg-[#E8F8F4] dark:bg-[#0B2528] hover:bg-[#D4F2EB] dark:hover:bg-[#103438] text-[#0F766E] dark:text-[#2DD4BF] border-[#A7E2D6] dark:border-[#184F52]'
                : 'bg-[#EAF4FD] dark:bg-[#0B2038] hover:bg-[#D7ECFC] dark:hover:bg-[#102E4F] text-[#0369A1] dark:text-[#38BDF8] border-[#B8DCF7] dark:border-[#1C4B76]'
            }`}
          >
            {isSwitchingRole ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>
              {isSwitchingRole
                ? ui.sidebar.switching
                : isDoctorMode
                ? ui.sidebar.openPatientView
                : ui.sidebar.openDoctorPanel}
            </span>
          </button>

          <ThemeToggle theme={theme} onChange={onChangeTheme} language={language} />
          <LanguageToggle language={language} onChange={onChangeLanguage} />
        </div>

        <nav className="mt-4 space-y-1">
          {isDoctorMode ? (
            <button
              type="button"
              onClick={() => onSelectTab('doctor-panel')}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[#EAF4FD] dark:bg-gradient-to-r dark:from-[#0284C7]/25 dark:to-[#0D9488]/20 text-[#0369A1] dark:text-[#38BDF8] border border-[#B8DCF7] dark:border-[#1C4B76]"
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span className="truncate">{ui.sidebar.doctorMenuLabel}</span>
            </button>
          ) : (
            PATIENT_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'text-white font-semibold'
                      : 'text-[#48657E] dark:text-[#7B96B2] hover:bg-[#EBF5F8] dark:hover:bg-[#112034] hover:text-[#0F2438] dark:hover:text-[#F0F6FC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] border border-[#14B8A6]/40 shadow-xs"
                    />
                  )}
                  <Icon
                    className={`relative z-10 w-4 h-4 shrink-0 ${
                      active ? 'text-white' : 'text-[#5C7A94] dark:text-[#6481A0]'
                    }`}
                  />
                  <span className="relative z-10 truncate">{ui.nav[item.id]}</span>
                </button>
              );
            })
          )}
        </nav>
      </div>

      <div className="pt-4 mt-4 border-t border-[#E1EEF3] dark:border-[#16263A] space-y-2.5">
        <div className="px-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#58758E] dark:text-[#7B96B2]">
              {isDoctorMode ? ui.sidebar.clinicianProfile : ui.sidebar.patientProfile}
            </p>
            <p className="text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC] truncate">
              {profileLabel}
            </p>
          </div>
          {!isDoctorMode && (
            <button
              type="button"
              onClick={onOpenProfileModal}
              title="Edit your name, age, and personal details"
              className="p-1.5 rounded-lg border border-[#D5E6EC] dark:border-[#1C2F47] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#0D9488] dark:text-[#2DD4BF] shrink-0"
              aria-label="Edit personal profile"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {isDemo && (
          <button
            type="button"
            onClick={onResetDemoData}
            className="w-full px-3 py-1.5 rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#58758E] dark:text-[#7B96B2] hover:text-[#0284C7] dark:hover:text-[#38BDF8] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{ui.sidebar.resetDemoData}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReturnToLogin}
          className="w-full px-3 py-2 rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#35536D] dark:text-[#B6CBE0] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{ui.sidebar.signOutLogin}</span>
        </button>
      </div>
    </aside>
  );
};
