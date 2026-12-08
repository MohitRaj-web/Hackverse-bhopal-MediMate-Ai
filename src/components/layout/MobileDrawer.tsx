import React, { useEffect } from 'react';
import {
  ClipboardList,
  Edit3,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { PATIENT_NAV_ITEMS } from '../../config/navigation';
import { UI_COPY } from '../../i18n';
import type { ActiveTab, AppLanguage, AppTheme } from '../../types';
import { LanguageToggle } from '../shared/LanguageToggle';
import { ThemeToggle } from '../shared/ThemeToggle';

interface MobileDrawerProps {
  open: boolean;
  isDoctorMode: boolean;
  isDemo: boolean;
  isSwitchingRole: boolean;
  activeTab: ActiveTab;
  language: AppLanguage;
  theme: AppTheme;
  profileLabel: string;
  onClose: () => void;
  onSelectTab: (tab: ActiveTab) => void;
  onQuickSwitchRole: () => void;
  onChangeLanguage: (language: AppLanguage) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onOpenProfileModal: () => void;
  onResetDemoData: () => void;
  onReturnToLogin: () => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  open,
  isDoctorMode,
  isDemo,
  isSwitchingRole,
  activeTab,
  language,
  theme,
  profileLabel,
  onClose,
  onSelectTab,
  onQuickSwitchRole,
  onChangeLanguage,
  onChangeTheme,
  onOpenProfileModal,
  onResetDemoData,
  onReturnToLogin,
}) => {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const ui = UI_COPY[language];

  return (
    <div
      className="no-print fixed inset-0 z-50 lg:hidden flex"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div
        className="fixed inset-0 bg-[#0F2438]/40 dark:bg-black/60 backdrop-blur-xs"
        onClick={onClose}
      />
      <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0B1422] h-full p-5 flex flex-col justify-between border-r border-[#D5E6EC] dark:border-[#1C2F47] overflow-y-auto">
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-[#E1EEF3] dark:border-[#16263A]">
            <span className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC] font-display">
              MediMate AI
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#35536D] dark:text-[#B6CBE0] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B]"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="mt-4 space-y-2">
            <button
              type="button"
              disabled={isSwitchingRole}
              onClick={() => {
                onClose();
                onQuickSwitchRole();
              }}
              className="w-full px-3 py-2 rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038] text-[#0369A1] dark:text-[#38BDF8] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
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
                onClick={() => {
                  onSelectTab('doctor-panel');
                  onClose();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-[#EAF4FD] dark:bg-[#0B2038] text-[#0369A1] dark:text-[#38BDF8] border border-[#B8DCF7] dark:border-[#1C4B76]"
              >
                <ClipboardList className="w-4 h-4" />
                <span>{ui.sidebar.doctorMenuLabel}</span>
              </button>
            ) : (
              PATIENT_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onClose();
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                      active
                        ? 'bg-gradient-to-r from-[#059669] to-[#0D9488] text-white font-semibold'
                        : 'text-[#48657E] dark:text-[#7B96B2]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{ui.nav[item.id]}</span>
                  </button>
                );
              })
            )}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 mt-4 border-t border-[#E1EEF3] dark:border-[#16263A]">
          <div className="px-1 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#58758E] dark:text-[#7B96B2]">
                {isDoctorMode ? ui.sidebar.clinicianProfile : ui.sidebar.patientProfile}
              </p>
              <p className="text-xs font-semibold text-[#0F2438] dark:text-[#F0F6FC] truncate">
                {profileLabel}
              </p>
            </div>
            {!isDoctorMode && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenProfileModal();
                }}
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
              onClick={() => {
                onResetDemoData();
                onClose();
              }}
              className="w-full px-3 py-1.5 rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] text-[#58758E] dark:text-[#7B96B2] text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.sidebar.resetDemoData}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onReturnToLogin();
            }}
            className="w-full px-3 py-2 rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] text-[#35536D] dark:text-[#B6CBE0] text-xs font-semibold flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{ui.sidebar.signOutLogin}</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
