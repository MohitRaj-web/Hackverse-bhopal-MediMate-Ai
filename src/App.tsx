import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { LoginPortal } from './components/auth';
import { DoctorAdminPanel } from './components/doctor';
import { MobileDrawer, Sidebar, TopBar } from './components/layout';
import {
  AiChatbotView,
  DashboardView,
  DiseaseAwarenessView,
  DoctorPrepView,
  DoctorVideoConnectView,
  HealthHistoryView,
  HospitalsAppointmentsView,
  MedicineTrackerView,
  ProfileModal,
  SymptomCheckerView,
} from './components/patient';
import { useMediMateSession, usePreferences } from './hooks';
import { UI_COPY } from './i18n';

export default function App() {
  const { language, setLanguage, theme, setTheme } = usePreferences();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const session = useMediMateSession();

  if (session.sessionMode === 'login') {
    if (session.isRestoringAuth) {
      return (
        <div className="min-h-screen bg-[#EFF7F9] dark:bg-[#080F18] text-[#0F2438] dark:text-[#F0F6FC] flex flex-col items-center justify-center p-6">
          <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-sm dark:shadow-none rounded-2xl px-8 py-7 flex flex-col items-center gap-3 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#0D9488] dark:text-[#2DD4BF]" />
            <p className="text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
              {language === 'hi' ? 'आपका सत्र लोड हो रहा है...' : 'Restoring your care workspace...'}
            </p>
          </div>
        </div>
      );
    }

    return (
      <LoginPortal
        onEnterDemo={session.handleEnterDemo}
        onGoogleLogin={session.handleGoogleLogin}
        authBusyRole={session.authBusyRole}
        authError={session.authError}
        onClearError={() => session.setAuthError(null)}
        language={language}
        onChangeLanguage={setLanguage}
        theme={theme}
        onChangeTheme={setTheme}
      />
    );
  }

  const ui = UI_COPY[language];
  const currentTabLabel = session.isDoctorMode
    ? ui.nav['doctor-panel']
    : ui.nav[session.activeTab];
  const profileLabel = session.isDoctorMode
    ? session.doctorDisplayName
    : session.currentPatientProfile.displayName;

  return (
    <div className="min-h-screen bg-[#EFF7F9] dark:bg-[#080F18] text-[#0F2438] dark:text-[#F0F6FC] flex transition-colors">
      <Sidebar
        isDoctorMode={session.isDoctorMode}
        isDemo={session.isDemo}
        isSwitchingRole={session.isSwitchingRole}
        activeTab={session.activeTab}
        language={language}
        theme={theme}
        profileLabel={profileLabel}
        onSelectTab={session.setActiveTab}
        onQuickSwitchRole={() => void session.handleQuickSwitchRole()}
        onChangeLanguage={setLanguage}
        onChangeTheme={setTheme}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onResetDemoData={session.handleResetDemoData}
        onReturnToLogin={() => void session.handleReturnToLogin()}
      />

      <MobileDrawer
        open={mobileMenuOpen}
        isDoctorMode={session.isDoctorMode}
        isDemo={session.isDemo}
        isSwitchingRole={session.isSwitchingRole}
        activeTab={session.activeTab}
        language={language}
        theme={theme}
        profileLabel={profileLabel}
        onClose={() => setMobileMenuOpen(false)}
        onSelectTab={session.setActiveTab}
        onQuickSwitchRole={() => void session.handleQuickSwitchRole()}
        onChangeLanguage={setLanguage}
        onChangeTheme={setTheme}
        onOpenProfileModal={() => setIsProfileModalOpen(true)}
        onResetDemoData={session.handleResetDemoData}
        onReturnToLogin={() => void session.handleReturnToLogin()}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          currentTabLabel={currentTabLabel}
          isDoctorMode={session.isDoctorMode}
          language={language}
          theme={theme}
          onChangeTheme={setTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onReturnToLogin={() => void session.handleReturnToLogin()}
          onStartSymptomCheck={() => session.setActiveTab('symptom-checker')}
        />

        <main className="flex-1 p-5 md:p-8 max-w-6xl w-full mx-auto">
          {session.globalError && (
            <div
              role="alert"
              className="no-print mb-6 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-900 dark:text-rose-100 flex items-center justify-between gap-4"
            >
              <span>{session.globalError}</span>
              <button
                type="button"
                onClick={() => session.setGlobalError(null)}
                className="text-xs font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {session.isDoctorMode ? (
            <DoctorAdminPanel
              patients={session.doctorPatients}
              selectedPatientId={session.selectedDoctorPatientId}
              onSelectPatient={session.setSelectedDoctorPatientId}
              onSaveSuggestion={session.handleSaveDoctorSuggestion}
              onUpdateAppointment={session.handleDoctorUpdateAppointment}
              isDemoMode={session.sessionMode === 'demo-doctor'}
              isLoadingPatients={session.isLoadingAdminPatients}
              isSeedingPatients={session.isSeedingPatients}
              onSeedSamplePatients={
                session.sessionMode === 'live-doctor'
                  ? session.handleSeedSamplePatientsToFirestore
                  : undefined
              }
              language={language}
            />
          ) : session.isLoadingLive ? (
            <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] rounded-2xl p-8 space-y-4">
              <div className="h-6 bg-[#DCEBF0] dark:bg-[#15253B] rounded w-1/3" />
              <div className="h-4 bg-[#E7F3F7] dark:bg-[#122033] rounded w-2/3" />
              <div className="h-28 bg-[#F5FAFC] dark:bg-[#09111E] rounded-xl w-full" />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={session.activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {session.activeTab === 'dashboard' && (
                  <DashboardView
                    profile={session.currentPatientProfile}
                    medicines={session.currentMedicines}
                    logs={session.currentLogs}
                    reports={session.currentReports}
                    appointments={session.currentAppointments}
                    suggestions={session.currentSuggestions}
                    onLogMedicine={session.handleLogMedicine}
                    onNavigate={session.setActiveTab}
                    onSelectReport={session.setSelectedReportId}
                    onEditProfile={() => setIsProfileModalOpen(true)}
                    isDemoMode={session.sessionMode === 'demo-patient'}
                  />
                )}

                {session.activeTab === 'symptom-checker' && (
                  <SymptomCheckerView
                    profile={session.currentPatientProfile}
                    activeMedicines={session.currentMedicines.filter((m) => m.active)}
                    language={language}
                    onEditProfile={() => setIsProfileModalOpen(true)}
                    onAnalyzeComplete={session.handleAnalyzeComplete}
                  />
                )}

                {session.activeTab === 'doctor-prep' && (
                  <DoctorPrepView
                    profile={session.currentPatientProfile}
                    medicines={session.currentMedicines}
                    reports={session.currentReports}
                    selectedReportId={session.selectedReportId}
                    suggestions={session.currentSuggestions}
                    onSelectReport={session.setSelectedReportId}
                    onNavigate={session.setActiveTab}
                  />
                )}

                {session.activeTab === 'hospitals-appointments' && (
                  <HospitalsAppointmentsView
                    profile={session.currentPatientProfile}
                    reports={session.currentReports}
                    appointments={session.currentAppointments}
                    language={language}
                    onCreateAppointment={session.handleCreateAppointment}
                    onUpdateAppointmentStatus={session.handleUpdateAppointmentStatus}
                  />
                )}

                {session.activeTab === 'video-doctor' && (
                  <DoctorVideoConnectView
                    profile={session.currentPatientProfile}
                    reports={session.currentReports}
                    language={language}
                    onCreateAppointment={session.handleCreateAppointment}
                  />
                )}

                {session.activeTab === 'disease-awareness' && (
                  <DiseaseAwarenessView language={language} />
                )}

                {session.activeTab === 'ai-chat' && (
                  <AiChatbotView
                    profile={session.currentPatientProfile}
                    medicines={session.currentMedicines}
                    reports={session.currentReports}
                    language={language}
                  />
                )}

                {session.activeTab === 'medicine-tracker' && (
                  <MedicineTrackerView
                    medicines={session.currentMedicines}
                    logs={session.currentLogs}
                    onAddMedicine={session.handleAddMedicine}
                    onDeleteMedicine={session.handleDeleteMedicine}
                    onLogMedicine={session.handleLogMedicine}
                  />
                )}

                {session.activeTab === 'health-history' && (
                  <HealthHistoryView
                    logs={session.currentLogs}
                    reports={session.currentReports}
                    suggestions={session.currentSuggestions}
                    onSelectReport={session.setSelectedReportId}
                    onNavigate={session.setActiveTab}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {isProfileModalOpen && !session.isDoctorMode && (
        <ProfileModal
          profile={session.currentPatientProfile}
          onSave={session.handleSaveProfile}
          onClose={() => setIsProfileModalOpen(false)}
        />
      )}
    </div>
  );
}
