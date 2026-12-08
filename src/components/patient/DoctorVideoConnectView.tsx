import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CalendarPlus, CheckCircle2, Loader2, Stethoscope, Video } from 'lucide-react';
import type {
  Appointment,
  AppLanguage,
  PatientProfile,
  SymptomReport,
} from '../../types';
import { UI_COPY } from '../../i18n';
import { formatClientErrorMessage, todayDateString } from '../../utils/validation';
import { VideoConsultRoom } from '../shared/VideoConsultRoom';

interface DoctorVideoConnectViewProps {
  profile: PatientProfile;
  reports: SymptomReport[];
  language: AppLanguage;
  onCreateAppointment: (
    input: Omit<Appointment, 'id' | 'patientId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
}

export const DoctorVideoConnectView: React.FC<DoctorVideoConnectViewProps> = ({
  profile,
  reports,
  language,
  onCreateAppointment,
}) => {
  const copy = UI_COPY[language].video;
  const latestReport = reports[0] ?? null;
  const roomId = `medimate_${profile.uid.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

  const [isBooking, setIsBooking] = useState(false);
  const [bookedMsg, setBookedMsg] = useState<string | null>(null);
  const [bookError, setBookError] = useState<string | null>(null);

  const handleBookVideoAppointment = async () => {
    if (isBooking) return;
    setBookError(null);
    setBookedMsg(null);
    setIsBooking(true);
    try {
      await onCreateAppointment({
        hospitalOrClinic: `Video Consult · ${profile.primaryDoctor || 'Personal Doctor'}`,
        specialistType: latestReport?.recommendedSpecialist || 'Primary Care Video Consult',
        riskLevel: latestReport?.riskLevel || 'Low Risk',
        appointmentDate: todayDateString(),
        appointmentTime: '4:00 PM',
        status:
          latestReport?.riskLevel === 'Emergency Risk' || latestReport?.riskLevel === 'High Risk'
            ? 'Urgent Pending'
            : 'Scheduled',
        notes: `Online video consult room: ${roomId}`,
        relatedReportId: latestReport?.id || '',
      });
      setBookedMsg(copy.bookingSuccess);
    } catch (err) {
      setBookError(formatClientErrorMessage(err, 'Unable to schedule video consultation.'));
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header Banner */}
      <section className="bg-gradient-to-br from-[#E6F6F9] via-[#F4FBFB] to-[#E6F7F2] dark:from-[#0B2038] dark:via-[#0F1A2B] dark:to-[#0B2528] border border-[#B6E3DC] dark:border-[#184F52] shadow-xs dark:shadow-none rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#09111E] border border-[#B6E3DC] dark:border-[#184F52] flex items-center justify-center text-[#0D9488] dark:text-[#2DD4BF] shrink-0">
            <Video className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">{copy.title}</h1>
            <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">
              {copy.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isBooking}
          onClick={() => void handleBookVideoAppointment()}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-2 transition-all disabled:opacity-60 whitespace-nowrap shrink-0 self-start md:self-center"
        >
          {isBooking ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CalendarPlus className="w-4 h-4" />
          )}
          <span>{copy.bookVideoVisitBtn}</span>
        </button>
      </section>

      {/* Personal Doctor Details Strip */}
      <section className="bg-[#EAF4FD] dark:bg-[#0B2038]/80 border border-[#B8DCF7] dark:border-[#1C4B76] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#09111E] border border-[#B8DCF7] dark:border-[#1C4B76] flex items-center justify-center text-[#0369A1] dark:text-[#38BDF8] shrink-0">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">
              {copy.personalDoctorLabel}
            </p>
            <p className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              {profile.primaryDoctor || 'Dr. Hannah Morales, MD'}
            </p>
          </div>
        </div>

        <div className="text-xs text-[#35536D] dark:text-[#B6CBE0]">
          {profile.displayName} · {profile.city || 'Clinic Telehealth'}
        </div>
      </section>

      {bookedMsg && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-300 shrink-0" />
          <span>{bookedMsg}</span>
        </div>
      )}

      {bookError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-900 dark:text-rose-200"
        >
          {bookError}
        </div>
      )}

      <VideoConsultRoom
        roomId={roomId}
        userRole="patient"
        userName={profile.displayName}
        peerLabel={profile.primaryDoctor || copy.remoteVideoLabel}
        language={language}
      />
    </motion.div>
  );
};
