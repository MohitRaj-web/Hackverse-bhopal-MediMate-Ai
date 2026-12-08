import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Database, Loader2, Stethoscope, UserRound } from 'lucide-react';
import type { AppointmentStatus, AppLanguage } from '../../types';
import { PatientTrackChart, VideoConsultRoom } from '../shared';
import { AppointmentApprovalSection } from './AppointmentApprovalSection';
import { CareSuggestionsSection } from './CareSuggestionsSection';
import { PatientDirectorySidebar } from './PatientDirectorySidebar';
import { PatientHistorySection } from './PatientHistorySection';
import type { PatientRecordBundle } from './types';

interface DoctorAdminPanelProps {
  patients: PatientRecordBundle[];
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onSaveSuggestion: (
    patientId: string,
    input: {
      id?: string;
      title: string;
      suggestionText: string;
      nextSteps: string;
      followUpWindow: string;
      relatedReportId: string;
    }
  ) => Promise<void>;
  onUpdateAppointment: (
    patientId: string,
    appointmentId: string,
    updates: {
      appointmentDate: string;
      appointmentTime: string;
      status: AppointmentStatus;
      notes: string;
    }
  ) => Promise<void>;
  isDemoMode: boolean;
  isLoadingPatients: boolean;
  isSeedingPatients?: boolean;
  onSeedSamplePatients?: () => Promise<void>;
  language: AppLanguage;
}

export const DoctorAdminPanel: React.FC<DoctorAdminPanelProps> = ({
  patients,
  selectedPatientId,
  onSelectPatient,
  onSaveSuggestion,
  onUpdateAppointment,
  isDemoMode,
  isLoadingPatients,
  isSeedingPatients = false,
  onSeedSamplePatients,
  language,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [detailTab, setDetailTab] = useState<
    'appointments' | 'video' | 'suggestions' | 'history'
  >('appointments');

  const selectedBundle =
    patients.find((p) => p.profile.uid === selectedPatientId) ?? patients[0] ?? null;

  const filteredPatients = patients.filter((bundle) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      bundle.profile.displayName.toLowerCase().includes(q) ||
      bundle.profile.email.toLowerCase().includes(q) ||
      (bundle.profile.city || '').toLowerCase().includes(q) ||
      bundle.profile.careSummary.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-br from-[#E7F3FE] via-[#F2F9FC] to-[#E8F8F5] dark:from-[#0B2038] dark:via-[#0F1A2B] dark:to-[#0B2528] border border-[#B8DCF7] dark:border-[#1C4B76] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#09111E] border border-[#B8DCF7] dark:border-[#1C4B76] flex items-center justify-center text-[#0284C7] dark:text-[#38BDF8] shrink-0 shadow-xs dark:shadow-none">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#0369A1] dark:text-[#38BDF8] font-medium">
              <span>Doctor &amp; Admin Workspace</span>
              <span aria-hidden="true">·</span>
              <span>{isDemoMode ? 'Instant Demo Clinician Mode' : 'Live Cloud Firestore'}</span>
            </div>
            <h1 className="mt-1 text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              Patient Tracking, Visit Approvals &amp; Care Suggestions
            </h1>
            <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0]">
              Approve patient appointments, shift visit timings, inspect adherence graphs, and update plain-language care guidance.
            </p>
          </div>
        </div>

        {!isDemoMode && onSeedSamplePatients && (
          <button
            type="button"
            disabled={isSeedingPatients}
            onClick={() => void onSeedSamplePatients()}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 transition-all"
          >
            {isSeedingPatients ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4" />
            )}
            <span>{isSeedingPatients ? 'Loading Samples...' : 'Load Sample Patients'}</span>
          </button>
        )}
      </motion.section>

      {isLoadingPatients ? (
        <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-10 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#0284C7] dark:text-[#38BDF8] mx-auto" />
          <p className="mt-3 text-sm text-[#35536D] dark:text-[#B6CBE0]">Loading patient records...</p>
        </div>
      ) : patients.length === 0 ? (
        <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-10 text-center">
          <UserRound className="w-9 h-9 text-[#0284C7] dark:text-[#38BDF8] mx-auto" />
          <h2 className="mt-3 text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
            No patient records in Firestore yet
          </h2>
          <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0] max-w-md mx-auto">
            Patients appear here once they sign in via the Patient Portal, or you can load sample demonstration patients into Firestore right away.
          </p>
          {onSeedSamplePatients && (
            <button
              type="button"
              disabled={isSeedingPatients}
              onClick={() => void onSeedSamplePatients()}
              className="mt-5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 transition-all"
            >
              {isSeedingPatients ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              <span>{isSeedingPatients ? 'Loading Samples...' : 'Load Sample Patients'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <PatientDirectorySidebar
            patients={filteredPatients}
            selectedPatientId={selectedBundle?.profile.uid ?? ''}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelectPatient={onSelectPatient}
          />

          {selectedBundle && (
            <section className="xl:col-span-2 space-y-6">
              <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
                      <span>Patient Record</span>
                      <span aria-hidden="true">·</span>
                      <span>Age {selectedBundle.profile.age}</span>
                      {selectedBundle.profile.gender && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{selectedBundle.profile.gender}</span>
                        </>
                      )}
                      {selectedBundle.profile.city && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{selectedBundle.profile.city}</span>
                        </>
                      )}
                      {selectedBundle.profile.email && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{selectedBundle.profile.email}</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 text-2xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                      {selectedBundle.profile.displayName}
                    </h2>
                    <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0]">
                      {selectedBundle.profile.careSummary}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] rounded-xl self-start max-w-full overflow-x-auto">
                    {(
                      [
                        [
                          'appointments',
                          language === 'hi'
                            ? `अपॉइंटमेंट (${selectedBundle.appointments.length})`
                            : `Visits & Approvals (${selectedBundle.appointments.length})`,
                        ],
                        ['video', language === 'hi' ? 'वीडियो कॉल' : 'Video Consult'],
                        ['suggestions', language === 'hi' ? 'डॉक्टर सलाह' : 'Care Suggestions'],
                        ['history', language === 'hi' ? 'पूरा इतिहास' : 'Full History'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setDetailTab(key)}
                        className={`relative px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          detailTab === key
                            ? 'text-white'
                            : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#E2EDF8]'
                        }`}
                      >
                        {detailTab === key && (
                          <motion.span
                            layoutId="doctor-detail-tab"
                            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                            className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#0284C7] to-[#0D9488] border border-[#38BDF8]/30"
                          />
                        )}
                        <span className="relative z-10">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <PatientTrackChart
                medicines={selectedBundle.medicines}
                logs={selectedBundle.logs}
                reports={selectedBundle.reports}
                appointments={selectedBundle.appointments}
                title={`${selectedBundle.profile.displayName}'s Health & Adherence Track`}
              />

              {detailTab === 'appointments' && (
                <AppointmentApprovalSection
                  patient={selectedBundle}
                  onUpdateAppointment={onUpdateAppointment}
                />
              )}

              {detailTab === 'video' && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-[#0F1A2B] border border-[#B8DCF7] dark:border-[#1C4B76] shadow-xs dark:shadow-none rounded-2xl p-5">
                    <h3 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                      {language === 'hi'
                        ? `${selectedBundle.profile.displayName} के साथ लाइव वीडियो परामर्श`
                        : `Live Video Consult with ${selectedBundle.profile.displayName}`}
                    </h3>
                    <p className="text-xs text-[#35536D] dark:text-[#B6CBE0] mt-1">
                      {language === 'hi'
                        ? 'मरीज़ के साथ सीधे वेबआरटीसी वीडियो और लाइव चैट से जुड़ने के लिए कॉल जॉइन करें।'
                        : 'Join this patient’s dedicated consultation room to connect live over WebRTC video, audio, and in-call chat.'}
                    </p>
                  </div>
                  <VideoConsultRoom
                    roomId={`medimate_${selectedBundle.profile.uid.replace(/[^a-zA-Z0-9_-]/g, '_')}`}
                    userRole="doctor"
                    userName={
                      isDemoMode
                        ? 'Dr. Hannah Morales (Demo)'
                        : selectedBundle.profile.primaryDoctor || 'Clinician Admin'
                    }
                    peerLabel={selectedBundle.profile.displayName}
                    language={language}
                  />
                </div>
              )}

              {detailTab === 'suggestions' && (
                <CareSuggestionsSection
                  patient={selectedBundle}
                  onSaveSuggestion={onSaveSuggestion}
                />
              )}

              {detailTab === 'history' && <PatientHistorySection patient={selectedBundle} />}
            </section>
          )}
        </div>
      )}
    </div>
  );
};
