import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bot,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  Loader2,
  Pill,
  Plus,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import type {
  ActiveTab,
  Appointment,
  DoctorSuggestion,
  Medicine,
  MedicineLog,
  MedicineStatus,
  PatientProfile,
  SymptomReport,
} from '../../types';
import { formatClientErrorMessage, TIME_SLOTS, todayDateString } from '../../utils/validation';
import { PatientTrackChart } from '../shared/PatientTrackChart';

interface DashboardViewProps {
  profile: PatientProfile;
  medicines: Medicine[];
  logs: MedicineLog[];
  reports: SymptomReport[];
  appointments: Appointment[];
  suggestions: DoctorSuggestion[];
  onLogMedicine: (medicine: Medicine, status: MedicineStatus) => Promise<void>;
  onNavigate: (tab: ActiveTab) => void;
  onSelectReport: (reportId: string) => void;
  onEditProfile: () => void;
  isDemoMode: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  medicines,
  logs,
  reports,
  appointments,
  suggestions,
  onLogMedicine,
  onNavigate,
  onSelectReport,
  onEditProfile,
  isDemoMode,
}) => {
  const [busyMedId, setBusyMedId] = useState<string | null>(null);
  const [medActionError, setMedActionError] = useState<string | null>(null);

  const handleLogClick = async (med: Medicine, status: MedicineStatus) => {
    if (busyMedId) return;
    setMedActionError(null);
    setBusyMedId(med.id);
    try {
      await onLogMedicine(med, status);
    } catch (err) {
      setMedActionError(formatClientErrorMessage(err, 'Unable to update dose log right now.'));
    } finally {
      setBusyMedId(null);
    }
  };

  const today = todayDateString();
  const activeMeds = medicines.filter((m) => m.active);
  const todaysLogs = logs.filter((l) => l.date === today);

  const takenTodayCount = activeMeds.filter((med) =>
    todaysLogs.some((l) => l.medicineId === med.id && l.status === 'taken')
  ).length;

  const totalLogsCount = logs.length;
  const takenTotalCount = logs.filter((l) => l.status === 'taken').length;
  const adherenceRate =
    totalLogsCount > 0 ? Math.round((takenTotalCount / totalLogsCount) * 100) : 100;

  const latestSuggestion = suggestions[0] ?? null;
  const latestReport = reports[0] ?? null;
  const recentReports = reports.slice(0, 3);
  const upcomingAppointments = appointments.filter(
    (a) => a.status !== 'Completed' && a.status !== 'Cancelled'
  );

  return (
    <div className="space-y-8">
      {/* Welcome Section + Editable Personal Details */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="bg-gradient-to-br from-[#E6F6F9] via-[#F4FBFB] to-[#E6F7F2] dark:from-[#0B2038] dark:via-[#0F1A2B] dark:to-[#0B2528] border border-[#B6E3DC] dark:border-[#184F52] shadow-xs dark:shadow-none rounded-2xl p-6 md:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
              <span>{isDemoMode ? 'Demo Patient Workspace' : 'Cloud Synced Profile'}</span>
              <span aria-hidden="true">·</span>
              <span>Age {profile.age}</span>
              {profile.city && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.city}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Primary Clinician: {profile.primaryDoctor}</span>
            </div>
            <h1 className="mt-2 text-2xl md:text-3xl font-bold text-[#0F2438] dark:text-[#F0F6FC] tracking-tight [text-wrap:balance]">
              Welcome back, {profile.displayName}
            </h1>
            <p className="mt-2 text-sm md:text-base text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">
              {profile.careSummary ||
                'Add your personal details, track daily medicines, check symptom risk levels, and find nearby hospitals.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onEditProfile}
              className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#0F2438] dark:text-[#E2EDF8] border border-[#D0E3EA] dark:border-[#1C2F47] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai-chat')}
              className="px-3.5 py-2.5 rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038] hover:bg-[#D7ECFC] dark:hover:bg-[#15253B] text-[#0369A1] dark:text-[#7DD3FC] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Bot className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
              <span>Ask AI Guide</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('symptom-checker')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Check Symptoms</span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* Quick Health Overview */}
      <section
        aria-label="Quick health overview"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-xl p-5"
        >
          <p className="text-xs font-medium text-[#58758E] dark:text-[#7B96B2]">
            Today&apos;s Medicines Taken
          </p>
          <p className="mt-2 text-2xl font-bold text-[#0F2438] dark:text-[#F0F6FC] font-mono tabular-nums">
            {takenTodayCount} / {activeMeds.length}
          </p>
          <p className="mt-1 text-xs text-[#35536D] dark:text-[#B6CBE0]">
            {activeMeds.length === 0
              ? 'No active medicines added yet'
              : takenTodayCount === activeMeds.length
              ? 'All scheduled doses logged today'
              : `${activeMeds.length - takenTodayCount} remaining today`}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-xl p-5"
        >
          <p className="text-xs font-medium text-[#58758E] dark:text-[#7B96B2]">Recorded Adherence</p>
          <p className="mt-2 text-2xl font-bold text-[#0D9488] dark:text-[#2DD4BF] font-mono tabular-nums">
            {adherenceRate}%
          </p>
          <p className="mt-1 text-xs text-[#35536D] dark:text-[#B6CBE0]">
            Across {totalLogsCount} logged {totalLogsCount === 1 ? 'dose' : 'doses'}
          </p>
        </motion.div>

        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.15 }}
          whileHover={{ y: -2 }}
          onClick={() => onNavigate('doctor-prep')}
          className="text-left bg-white dark:bg-[#0F1A2B] hover:bg-[#F5FAFC] dark:hover:bg-[#15253B] border border-[#D5E6EC] dark:border-[#1C2F47] hover:border-[#0D9488]/60 dark:hover:border-[#184F52] shadow-xs dark:shadow-none rounded-xl p-5 transition-colors"
        >
          <p className="text-xs font-medium text-[#58758E] dark:text-[#7B96B2]">Latest Risk Level</p>
          <p
            className={`mt-2 text-xl font-bold ${
              latestReport?.riskLevel === 'Emergency Risk' || latestReport?.riskLevel === 'High Risk'
                ? 'text-rose-700 dark:text-rose-300'
                : latestReport?.riskLevel === 'Moderate Risk'
                ? 'text-amber-700 dark:text-amber-300'
                : 'text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {latestReport ? latestReport.riskLevel : 'Not Assessed'}
          </p>
          <p className="mt-1 text-xs text-[#35536D] dark:text-[#B6CBE0] truncate">
            {latestReport
              ? `Referral: ${latestReport.recommendedSpecialist}`
              : 'Run Symptom Checker to assess'}
          </p>
        </motion.button>

        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          whileHover={{ y: -2 }}
          onClick={() => onNavigate('hospitals-appointments')}
          className="text-left bg-white dark:bg-[#0F1A2B] hover:bg-[#F5FAFC] dark:hover:bg-[#15253B] border border-[#D5E6EC] dark:border-[#1C2F47] hover:border-[#0284C7]/60 dark:hover:border-[#1C4B76] shadow-xs dark:shadow-none rounded-xl p-5 transition-colors"
        >
          <p className="text-xs font-medium text-[#58758E] dark:text-[#7B96B2]">Tracked Visits</p>
          <p className="mt-2 text-2xl font-bold text-[#0F2438] dark:text-[#F0F6FC] font-mono tabular-nums">
            {upcomingAppointments.length}
          </p>
          <p className="mt-1 text-xs text-[#35536D] dark:text-[#B6CBE0] truncate">
            {upcomingAppointments[0]
              ? `${upcomingAppointments[0].status} · ${upcomingAppointments[0].appointmentDate} · ${upcomingAppointments[0].appointmentTime}`
              : 'Find nearby hospitals & book'}
          </p>
        </motion.button>
      </section>

      {/* Interactive Patient Track Dashboard Graph */}
      <PatientTrackChart
        medicines={medicines}
        logs={logs}
        reports={reports}
        appointments={appointments}
      />

      {/* Latest Doctor Suggestion & Upcoming Visit Status */}
      <section className="bg-[#EAF4FD] dark:bg-[#0B2038]/80 border border-[#B8DCF7] dark:border-[#1C4B76] rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#09111E] border border-[#B8DCF7] dark:border-[#1C4B76] flex items-center justify-center text-[#0369A1] dark:text-[#38BDF8] shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#0369A1] dark:text-[#38BDF8]">
                <span className="font-semibold">Doctor&apos;s Care Suggestion</span>
                {latestSuggestion && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{latestSuggestion.doctorName}</span>
                    {latestSuggestion.updatedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{latestSuggestion.updatedAt}</span>
                      </>
                    )}
                  </>
                )}
              </div>

              {latestSuggestion ? (
                <>
                  <h2 className="mt-1 text-lg font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                    {latestSuggestion.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#1E3B54] dark:text-[#E2EDF8] leading-relaxed max-w-3xl">
                    {latestSuggestion.suggestionText}
                  </p>
                  {latestSuggestion.nextSteps && (
                    <p className="mt-2.5 text-xs text-[#0369A1] dark:text-[#7DD3FC] whitespace-pre-line">
                      <strong>Next steps:</strong> {latestSuggestion.nextSteps}
                    </p>
                  )}
                  {latestSuggestion.followUpWindow && (
                    <p className="mt-1 text-xs text-[#35536D] dark:text-[#B6CBE0]">
                      Follow-up window: {latestSuggestion.followUpWindow}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <h2 className="mt-1 text-lg font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                    No doctor suggestions posted yet
                  </h2>
                  <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0]">
                    When your doctor reviews your history in the Doctor Panel, their guidance and appointment updates will appear right here.
                  </p>
                </>
              )}

              {upcomingAppointments[0] && (
                <div className="mt-3 pt-3 border-t border-[#B8DCF7] dark:border-[#1C4B76]/60 flex flex-wrap items-center gap-2 text-xs text-[#1E3B54] dark:text-[#E2EDF8]">
                  <CalendarCheck2 className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span className="font-semibold">Next Visit:</span>
                  <span>{upcomingAppointments[0].hospitalOrClinic}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {upcomingAppointments[0].appointmentDate} at{' '}
                    {upcomingAppointments[0].appointmentTime}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      upcomingAppointments[0].status === 'Approved'
                        ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                        : upcomingAppointments[0].status === 'Rescheduled'
                        ? 'text-amber-700 dark:text-amber-300 font-semibold'
                        : 'text-[#0369A1] dark:text-[#38BDF8] font-semibold'
                    }
                  >
                    {upcomingAppointments[0].status}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start">
            <button
              type="button"
              onClick={() => onNavigate('hospitals-appointments')}
              className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Hospitals &amp; Visits</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('health-history')}
              className="px-3.5 py-2 rounded-lg bg-white dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#0F2438] dark:text-[#E2EDF8] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold whitespace-nowrap transition-colors"
            >
              View History
            </button>
          </div>
        </div>
      </section>

      {/* Main Two-Column Section: Today's Schedule & Recent Symptom Reports */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Today's Medicine Schedule (2 columns wide) */}
        <section className="xl:col-span-2 bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E1EEF3] dark:border-[#16263A]">
            <div>
              <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                Today&apos;s Medicine Schedule
              </h2>
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
                Grouped by time of day · Tap Taken or Missed to update your live adherence graph
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('medicine-tracker')}
              className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:text-[#0F2438] dark:hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Full Tracker</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {medActionError && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-center gap-2 text-xs text-rose-900 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{medActionError}</span>
            </div>
          )}

          {activeMeds.length === 0 ? (
            <div className="py-10 text-center">
              <Pill className="w-8 h-8 text-[#0D9488] dark:text-[#2DD4BF] mx-auto" />
              <p className="mt-3 text-sm font-medium text-[#0F2438] dark:text-[#F0F6FC]">
                You have not added any medicines yet.
              </p>
              <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
                Add your prescribed medications with their exact label dosage to track daily slots.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('medicine-tracker')}
                className="mt-4 px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#14B8A6] text-white text-xs font-semibold transition-colors"
              >
                Add First Medicine
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#E1EEF3] dark:divide-[#16263A]">
              {TIME_SLOTS.map((slot) => {
                const slotMeds = activeMeds.filter((m) => m.slot === slot);
                if (slotMeds.length === 0) return null;

                return (
                  <div key={slot} className="py-4 first:pt-4 last:pb-0">
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                      <h3 className="text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                        {slot}
                      </h3>
                      <span className="text-xs text-[#58758E] dark:text-[#7B96B2] font-mono tabular-nums">
                        · {slotMeds.length} {slotMeds.length === 1 ? 'medicine' : 'medicines'}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {slotMeds.map((med) => {
                        const log = todaysLogs.find((l) => l.medicineId === med.id);
                        return (
                          <div
                            key={med.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] px-4 py-3"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                                  {med.name}
                                </span>
                                <span className="text-xs text-[#35536D] dark:text-[#B6CBE0] font-mono tabular-nums">
                                  · {med.dosage}
                                </span>
                                <span className="text-xs text-[#0F766E] dark:text-[#2DD4BF] font-mono tabular-nums">
                                  · {med.scheduledTime}
                                </span>
                              </div>
                              {med.instructions && (
                                <p className="mt-0.5 text-xs text-[#58758E] dark:text-[#7B96B2]">
                                  {med.instructions}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={busyMedId === med.id}
                                onClick={() => void handleLogClick(med, 'taken')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-60 ${
                                  log?.status === 'taken'
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white dark:bg-[#0F1A2B] text-[#35536D] dark:text-[#B6CBE0] border border-[#D0E3EA] dark:border-[#1C2F47] hover:border-emerald-500/60 hover:text-emerald-700 dark:hover:text-emerald-300'
                                }`}
                              >
                                {busyMedId === med.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>{log?.status === 'taken' ? 'Taken' : 'Mark Taken'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyMedId === med.id}
                                onClick={() => void handleLogClick(med, 'missed')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-60 ${
                                  log?.status === 'missed'
                                    ? 'bg-rose-700 text-white'
                                    : 'bg-white dark:bg-[#0F1A2B] text-[#35536D] dark:text-[#B6CBE0] border border-[#D0E3EA] dark:border-[#1C2F47] hover:border-rose-500/60 hover:text-rose-700 dark:hover:text-rose-300'
                                }`}
                              >
                                {busyMedId === med.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5" />
                                )}
                                <span>Missed</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Symptom Reports (1 column wide) */}
        <section className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E1EEF3] dark:border-[#16263A]">
            <div>
              <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                Recent Symptom Reports
              </h2>
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
                Click any report to view risk &amp; referrals
              </p>
            </div>
          </div>

          {recentReports.length === 0 ? (
            <div className="py-8 text-center">
              <FileText className="w-8 h-8 text-[#0D9488] dark:text-[#2DD4BF] mx-auto" />
              <p className="mt-3 text-sm font-medium text-[#0F2438] dark:text-[#F0F6FC]">
                No symptom checks yet
              </p>
              <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
                Use the Symptom Checker to get a risk level, specialist referral, and visit report.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('symptom-checker')}
                className="mt-4 px-4 py-2 rounded-lg bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-xs font-semibold transition-all"
              >
                Start Symptom Check
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {recentReports.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => {
                    onSelectReport(report.id);
                    onNavigate('doctor-prep');
                  }}
                  className="w-full text-left rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] border border-[#DCEBF0] dark:border-[#16263A] hover:border-[#0D9488]/60 dark:hover:border-[#184F52] p-4 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
                    <span className="flex items-center gap-1 font-mono tabular-nums">
                      <CalendarDays className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                      {report.date}
                    </span>
                    <span
                      className={`font-semibold ${
                        report.riskLevel === 'Emergency Risk' || report.riskLevel === 'High Risk'
                          ? 'text-rose-700 dark:text-rose-300'
                          : report.riskLevel === 'Moderate Risk'
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {report.riskLevel}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC] line-clamp-2">
                    {report.symptoms}
                  </p>
                  <p className="mt-1 text-xs text-[#35536D] dark:text-[#B6CBE0]">
                    Referral: {report.recommendedSpecialist}
                  </p>
                  {report.urgencyLevel === 'urgent' && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Urgent warning signs flagged</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
