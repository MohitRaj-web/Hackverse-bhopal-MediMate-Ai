import React from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  CalendarCheck2,
  ClipboardList,
  HeartPulse,
  HelpCircle,
  Loader2,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import type { AppLanguage, AppTheme, UserRole } from '../../types';
import { UI_COPY } from '../../i18n';
import { LanguageToggle } from '../shared/LanguageToggle';
import { ThemeToggle } from '../shared/ThemeToggle';

interface LoginPortalProps {
  onEnterDemo: (role: UserRole) => void;
  onGoogleLogin: (role: UserRole) => Promise<void>;
  authBusyRole: UserRole | null;
  authError: string | null;
  onClearError: () => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  theme: AppTheme;
  onChangeTheme: (theme: AppTheme) => void;
}

export const LoginPortal: React.FC<LoginPortalProps> = ({
  onEnterDemo,
  onGoogleLogin,
  authBusyRole,
  authError,
  onClearError,
  language,
  onChangeLanguage,
  theme,
  onChangeTheme,
}) => {
  const t = UI_COPY[language].login;
  return (
    <div className="relative min-h-screen bg-[#EFF7F9] dark:bg-[#080F18] text-[#0F2438] dark:text-[#F0F6FC] flex flex-col overflow-hidden transition-colors">
      {/* Subtle Ambient Ocean Blue & Emerald Teal Clinical Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-[#14B8A6]/15 dark:bg-[#0D9488]/20 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-32 w-[480px] h-[480px] rounded-full bg-[#0EA5E9]/15 dark:bg-[#0284C7]/20 blur-[140px]"
      />

      {/* Top Bar Contract: 3 zones */}
      <header className="relative z-10 border-b border-[#D5E6EC] dark:border-[#1C2F47] bg-white/90 dark:bg-[#0B1422]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3 sm:gap-8">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#059669] to-[#0284C7] flex items-center justify-center text-white">
              <HeartPulse className="w-4 h-4" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight text-[#0F2438] dark:text-[#F0F6FC] font-display">
              MediMate AI
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#35536D] dark:text-[#B6CBE0]">
            <a
              href="#patient-portal"
              className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navPatient}
            </a>
            <a
              href="#doctor-portal"
              className="hover:text-[#0284C7] dark:hover:text-[#38BDF8] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navDoctor}
            </a>
            <a
              href="#beginner-guide"
              className="hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navGuide}
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onEnterDemo('doctor')}
            className="px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] border border-[#38BDF8]/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {t.instantDoctorBtn}
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 py-10 md:py-14 flex flex-col justify-center">
        {/* Intro Hero + Theme & Language Switchers */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6"
        >
          <div className="max-w-3xl">
            <p className="text-sm font-semibold text-[#0F766E] dark:text-[#2DD4BF]">{t.tagline}</p>
            <h1 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight text-[#0F2438] dark:text-[#F0F6FC] leading-tight [text-wrap:balance]">
              {t.heroTitle}
            </h1>
            <p className="mt-3 text-base text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">
              {t.heroSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-end">
            <ThemeToggle theme={theme} onChange={onChangeTheme} language={language} compact />
            <LanguageToggle language={language} onChange={onChangeLanguage} compact />
          </div>
        </motion.div>

        {authError && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            role="alert"
            className="mb-8 rounded-xl border border-amber-300 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-950/50 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="text-sm text-amber-900 dark:text-amber-100">
              <span className="font-semibold">Notice: </span>
              {authError}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onEnterDemo('doctor')}
                className="px-3 py-1.5 text-xs font-semibold bg-[#0284C7] text-white rounded-lg hover:bg-[#0369A1] transition-colors whitespace-nowrap"
              >
                Open Demo Doctor Panel
              </button>
              <button
                type="button"
                onClick={onClearError}
                className="text-xs font-medium text-amber-800 dark:text-amber-200 underline hover:text-amber-950 dark:hover:text-white whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}

        {/* Dual Animated Login Cards: Emerald Teal Patient + Ocean Cyan Doctor Admin */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Card 1: Patient Login (Emerald-Teal Accent) */}
          <motion.section
            id="patient-portal"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -3 }}
            className="bg-white dark:bg-[#0F1A2B] border border-[#A7E2D6] dark:border-[#184F52] shadow-sm dark:shadow-none rounded-2xl p-7 md:p-8 flex flex-col justify-between transition-colors hover:border-[#0D9488] dark:hover:border-[#14B8A6]/70"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#E8F8F4] dark:bg-[#0B2528] border border-[#A7E2D6] dark:border-[#184F52] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
                  <UserRound className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                  {t.patientBadge}
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                {t.patientTitle}
              </h2>
              <p className="mt-2 text-sm text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">
                {t.patientDesc}
              </p>

              <div className="mt-6 rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#162D3B] p-4 space-y-2.5 text-sm text-[#1E3B54] dark:text-[#E2EDF8]">
                <div className="flex items-start gap-2.5">
                  <Activity className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
                  <span>{t.patientFeat1}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ClipboardList className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
                  <span>{t.patientFeat2}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
                  <span>{t.patientFeat3}</span>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <button
                type="button"
                onClick={() => onEnterDemo('patient')}
                disabled={authBusyRole !== null}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>{t.patientDemoBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onGoogleLogin('patient')}
                disabled={authBusyRole !== null}
                className="w-full py-3 px-4 rounded-xl bg-[#E8F8F4] dark:bg-[#0B2229] hover:bg-[#D4F2EB] dark:hover:bg-[#103039] text-[#0F2438] dark:text-[#E2EDF8] border border-[#A7E2D6] dark:border-[#184F52] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {authBusyRole === 'patient' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.patientGoogleBusy}</span>
                  </>
                ) : (
                  <span>{t.patientGoogleBtn}</span>
                )}
              </button>
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2] text-center">
                {t.patientFooter}
              </p>
            </div>
          </motion.section>

          {/* Card 2: Doctor / Admin Login Panel (Ocean Cyan-Blue Theme) */}
          <motion.section
            id="doctor-portal"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -3 }}
            className="bg-white dark:bg-[#0F1A2B] border border-[#B8DCF7] dark:border-[#1C4B76] shadow-sm dark:shadow-none rounded-2xl p-7 md:p-8 flex flex-col justify-between transition-colors hover:border-[#0284C7] dark:hover:border-[#38BDF8]/70"
          >
            <div>
              <div className="flex items-center justify-between gap-4">
                <div className="w-11 h-11 rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038] border border-[#B8DCF7] dark:border-[#1C4B76] flex items-center justify-center text-[#0369A1] dark:text-[#38BDF8]">
                  <Stethoscope className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                  {t.doctorBadge}
                </span>
              </div>

              <h2 className="mt-5 text-2xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                {t.doctorTitle}
              </h2>
              <p className="mt-2 text-sm text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">
                {t.doctorDesc}
              </p>

              <div className="mt-6 rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#17304B] p-4 space-y-2.5 text-sm text-[#1E3B54] dark:text-[#E2EDF8]">
                <div className="flex items-start gap-2.5">
                  <CalendarCheck2 className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
                  <span>{t.doctorFeat1}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <ClipboardList className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
                  <span>{t.doctorFeat2}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <HelpCircle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] mt-0.5 shrink-0" />
                  <span>{t.doctorFeat3}</span>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <button
                type="button"
                onClick={() => onEnterDemo('doctor')}
                disabled={authBusyRole !== null}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <span>{t.doctorDemoBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onGoogleLogin('doctor')}
                disabled={authBusyRole !== null}
                className="w-full py-3 px-4 rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038] hover:bg-[#D7ECFC] dark:hover:bg-[#102E4F] text-[#0F2438] dark:text-[#E0F2FE] border border-[#B8DCF7] dark:border-[#1C4B76] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {authBusyRole === 'doctor' ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.doctorGoogleBusy}</span>
                  </>
                ) : (
                  <span>{t.doctorGoogleBtn}</span>
                )}
              </button>
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2] text-center">
                {t.doctorFooter}
              </p>
            </div>
          </motion.section>
        </div>

        {/* Beginner Friendly Guide Strip */}
        <motion.section
          id="beginner-guide"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                {t.guideTitle}
              </h3>
              <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0]">{t.guideSubtitle}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-[#E1EEF3] dark:border-[#16263A]">
            <div>
              <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                {t.step1Title}
              </p>
              <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0]">{t.step1Desc}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                {t.step2Title}
              </p>
              <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0]">{t.step2Desc}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                {t.step3Title}
              </p>
              <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0]">{t.step3Desc}</p>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
};
