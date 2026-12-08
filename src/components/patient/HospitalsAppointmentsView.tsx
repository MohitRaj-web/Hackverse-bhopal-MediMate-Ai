import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import type {
  Appointment,
  AppointmentStatus,
  AppLanguage,
  NearbyHospitalPlace,
  PatientProfile,
  RiskLevel,
  SymptomReport,
} from '../../types';
import { postJsonApi } from '../../services/apiClient';
import {
  APPOINTMENT_STATUSES,
  formatClientErrorMessage,
  RISK_LEVELS,
  sanitizeExternalHttpUrl,
  todayDateString,
  validateAppointmentInput,
} from '../../utils/validation';

interface HospitalsAppointmentsViewProps {
  profile: PatientProfile;
  reports: SymptomReport[];
  appointments: Appointment[];
  language: AppLanguage;
  onCreateAppointment: (
    input: Omit<Appointment, 'id' | 'patientId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onUpdateAppointmentStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
}

const CARE_TYPES = [
  'Hospitals & Emergency Rooms',
  'Urgent Care Clinics',
  'Primary Care & Family Doctors',
  'Cardiology & Chest Clinics',
  'Neurology & Headache Clinics',
];

function riskBadgeStyle(risk: RiskLevel): string {
  switch (risk) {
    case 'Emergency Risk':
      return 'bg-rose-50 dark:bg-rose-950/55 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-500/70';
    case 'High Risk':
      return 'bg-orange-50 dark:bg-orange-950/50 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-500/60';
    case 'Moderate Risk':
      return 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-400/50';
    default:
      return 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-800 dark:text-emerald-200 border-emerald-300 dark:border-emerald-400/40';
  }
}

function statusHighlightClass(status: AppointmentStatus): string {
  switch (status) {
    case 'Approved':
      return 'text-emerald-700 dark:text-emerald-300 font-semibold';
    case 'Rescheduled':
      return 'text-amber-700 dark:text-amber-300 font-semibold';
    case 'Urgent Pending':
      return 'text-rose-700 dark:text-rose-300 font-semibold';
    case 'Completed':
      return 'text-[#0F766E] dark:text-[#2DD4BF] font-semibold';
    case 'Cancelled':
      return 'text-[#58758E] dark:text-[#7B96B2] line-through';
    default:
      return 'text-[#0369A1] dark:text-[#38BDF8] font-medium';
  }
}

export const HospitalsAppointmentsView: React.FC<HospitalsAppointmentsViewProps> = ({
  profile,
  reports,
  appointments,
  language,
  onCreateAppointment,
  onUpdateAppointmentStatus,
}) => {
  const latestReport = reports[0] ?? null;

  // Nearby hospital finder state
  const [locationInput, setLocationInput] = useState(profile.city || '');
  const [careType, setCareType] = useState(
    latestReport?.riskLevel === 'Emergency Risk'
      ? 'Hospitals & Emergency Rooms'
      : latestReport?.riskLevel === 'High Risk' || latestReport?.riskLevel === 'Moderate Risk'
      ? 'Urgent Care Clinics'
      : 'Hospitals & Emergency Rooms'
  );
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [isSearchingHospitals, setIsSearchingHospitals] = useState(false);
  const [hospitalError, setHospitalError] = useState<string | null>(null);
  const [hospitalSummary, setHospitalSummary] = useState<string | null>(null);
  const [groundingNote, setGroundingNote] = useState<string | null>(null);
  const [places, setPlaces] = useState<NearbyHospitalPlace[]>([]);

  // Appointment tracker form state
  const [hospitalOrClinic, setHospitalOrClinic] = useState('');
  const [specialistType, setSpecialistType] = useState(
    latestReport?.recommendedSpecialist || 'Primary Care Physician'
  );
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(latestReport?.riskLevel || 'Low Risk');
  const [appointmentDate, setAppointmentDate] = useState(todayDateString());
  const [appointmentTime, setAppointmentTime] = useState('10:00 AM');
  const [status, setStatus] = useState<AppointmentStatus>(
    latestReport?.riskLevel === 'Emergency Risk' || latestReport?.riskLevel === 'High Risk'
      ? 'Urgent Pending'
      : 'Scheduled'
  );
  const [notes, setNotes] = useState('');
  const [isSavingAppt, setIsSavingAppt] = useState(false);
  const [apptError, setApptError] = useState<string | null>(null);
  const [apptSuccess, setApptSuccess] = useState<string | null>(null);
  const [riskFilter, setRiskFilter] = useState<'all' | 'priority' | 'completed'>('all');
  const [busyApptId, setBusyApptId] = useState<string | null>(null);
  const [apptActionError, setApptActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!latestReport) return;
    setSpecialistType(latestReport.recommendedSpecialist || 'Primary Care Physician');
    setRiskLevel(latestReport.riskLevel || 'Low Risk');
    setStatus(
      latestReport.riskLevel === 'Emergency Risk' || latestReport.riskLevel === 'High Risk'
        ? 'Urgent Pending'
        : 'Scheduled'
    );
  }, [latestReport?.id]);

  const handleStatusChange = async (appointmentId: string, nextStatus: AppointmentStatus) => {
    if (busyApptId) return;
    setApptActionError(null);
    setBusyApptId(appointmentId);
    try {
      await onUpdateAppointmentStatus(appointmentId, nextStatus);
    } catch (err) {
      setApptActionError(
        formatClientErrorMessage(err, 'Unable to update appointment status right now.')
      );
    } finally {
      setBusyApptId(null);
    }
  };

  const isHi = language === 'hi';

  const handleUseBrowserLocation = () => {
    if (!navigator.geolocation) {
      setHospitalError(
        isHi
          ? 'ब्राउज़र लोकेशन उपलब्ध नहीं है। कृपया अपना शहर या पिन कोड लिखें।'
          : 'Browser geolocation is unavailable. Please type your city or zip code.'
      );
      return;
    }
    setHospitalError(null);
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setIsLocating(false);
        void runHospitalSearch({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setIsLocating(false);
        setHospitalError(
          isHi
            ? 'लोकेशन अनुमति अस्वीकृत हुई। आप कोई भी शहर या क्षेत्र लिख सकते हैं।'
            : 'Location permission was declined. You can type any city or neighborhood instead.'
        );
      },
      { timeout: 8000 }
    );
  };

  const runHospitalSearch = async (overrideCoords?: { lat: number; lng: number }) => {
    if (isSearchingHospitals) return;
    setHospitalError(null);
    const activeCoords = overrideCoords ?? coords;
    if (!locationInput.trim() && !activeCoords) {
      setHospitalError(
        isHi
          ? 'कृपया अपना शहर/क्षेत्र लिखें या "वर्तमान लोकेशन उपयोग करें" दबाएं।'
          : 'Please enter your city/area or click "Use My Current Location".'
      );
      return;
    }

    setIsSearchingHospitals(true);
    setGroundingNote(null);
    try {
      const result = await postJsonApi<{
        summaryText: string;
        places: NearbyHospitalPlace[];
        groundingNote?: string | null;
      }>('/api/hospitals/nearby', {
        location: locationInput.trim(),
        lat: activeCoords?.lat,
        lng: activeCoords?.lng,
        careType,
        riskLevel: latestReport?.riskLevel || '',
        language,
      });
      setHospitalSummary(result.summaryText);
      setGroundingNote(result.groundingNote ?? null);
      setPlaces(result.places || []);
    } catch (err) {
      setHospitalError(
        formatClientErrorMessage(err, 'Could not find nearby hospitals right now.')
      );
    } finally {
      setIsSearchingHospitals(false);
    }
  };

  const handleSelectPlaceForAppointment = (place: NearbyHospitalPlace) => {
    setHospitalOrClinic(place.title);
    setSpecialistType(latestReport?.recommendedSpecialist || careType);
    if (latestReport) {
      setRiskLevel(latestReport.riskLevel);
      setStatus(
        latestReport.riskLevel === 'Emergency Risk' || latestReport.riskLevel === 'High Risk'
          ? 'Urgent Pending'
          : 'Scheduled'
      );
      setNotes(`Visit planned for: ${latestReport.symptoms.slice(0, 120)}`);
    }
    setApptSuccess(null);
    setApptError(null);
    document.getElementById('appointment-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmitAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingAppt) return;
    setApptError(null);
    setApptSuccess(null);

    const err = validateAppointmentInput({
      hospitalOrClinic,
      specialistType,
      appointmentDate,
      appointmentTime,
      notes,
    });
    if (err) {
      setApptError(err);
      return;
    }

    setIsSavingAppt(true);
    try {
      await onCreateAppointment({
        hospitalOrClinic: hospitalOrClinic.trim(),
        specialistType: specialistType.trim(),
        riskLevel,
        appointmentDate: appointmentDate.trim(),
        appointmentTime: appointmentTime.trim(),
        status,
        notes: notes.trim(),
        relatedReportId: latestReport?.id || '',
      });
      setApptSuccess(`Appointment tracked at ${hospitalOrClinic.trim()} (${riskLevel}).`);
      setHospitalOrClinic('');
      setNotes('');
    } catch (error) {
      setApptError(error instanceof Error ? error.message : 'Unable to save appointment.');
    } finally {
      setIsSavingAppt(false);
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    if (riskFilter === 'priority') {
      return appt.riskLevel === 'Emergency Risk' || appt.riskLevel === 'High Risk';
    }
    if (riskFilter === 'completed') {
      return appt.status === 'Completed';
    }
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Risk Context Banner */}
      {latestReport && (
        <section className={`rounded-2xl border p-5 ${riskBadgeStyle(latestReport.riskLevel)}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {latestReport.riskLevel === 'Emergency Risk' ||
              latestReport.riskLevel === 'High Risk' ? (
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              ) : (
                <Stethoscope className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-xs font-semibold">
                  Latest Symptom Risk Assessment: {latestReport.riskLevel} · Recommended:{' '}
                  {latestReport.recommendedSpecialist}
                </p>
                <p className="mt-1 text-sm font-medium">{latestReport.recommendedAppointmentWindow}</p>
                <p className="mt-0.5 text-xs opacity-90">{latestReport.riskRationale}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Section 1: Nearby Hospitals & Clinic Visits */}
      <section className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E1EEF3] dark:border-[#16263A]">
          <div>
            <h1 className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              {isHi
                ? 'नज़दीकी अस्पताल और विशेषज्ञ परामर्श'
                : 'Nearby Hospitals & Specialist Referrals'}
            </h1>
            <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
              {isHi
                ? 'अपने शहर या वर्तमान लोकेशन से अस्पताल खोजें और सीधे अपॉइंटमेंट ट्रैकर में जोड़ें।'
                : 'Search verified hospitals and urgent care clinics near you via Google Maps grounding, then add a visit straight to your appointment tracker.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseBrowserLocation}
            disabled={isLocating || isSearchingHospitals}
            className="px-4 py-2 rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038] hover:bg-[#D7ECFC] dark:hover:bg-[#15253B] text-[#0369A1] dark:text-[#7DD3FC] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#0284C7] dark:text-[#38BDF8]" />
            ) : (
              <Navigation className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
            )}
            <span>{isHi ? 'मेरी वर्तमान लोकेशन उपयोग करें' : 'Use My Current Location'}</span>
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runHospitalSearch();
          }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <div>
            <label htmlFor="hosp-city" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              {isHi ? 'शहर, पिन कोड या क्षेत्र' : 'City, Zip Code, or Area'}
            </label>
            <div className="mt-1.5 relative">
              <MapPin className="w-4 h-4 text-[#58758E] dark:text-[#7B96B2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="hosp-city"
                type="text"
                value={locationInput}
                onChange={(e) => {
                  setLocationInput(e.target.value);
                  if (coords) setCoords(null);
                }}
                placeholder={isHi ? 'उदाहरण: जयपुर, दिल्ली, मुंबई' : 'Example: San Francisco, CA'}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="hosp-type" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              {isHi ? 'देखभाल / विशेषज्ञ प्रकार' : 'Care Setting / Referral Type'}
            </label>
            <select
              id="hosp-type"
              value={careType}
              onChange={(e) => setCareType(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            >
              {CARE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isSearchingHospitals}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-60"
            >
              {isSearchingHospitals ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isHi ? 'अस्पताल खोजे जा रहे हैं...' : 'Finding Nearby Care...'}</span>
                </>
              ) : (
                <>
                  <Building2 className="w-4 h-4" />
                  <span>{isHi ? 'नज़दीकी अस्पताल खोजें' : 'Find Nearby Hospitals'}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {coords && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#0F766E] dark:text-[#2DD4BF]">
            <span>
              Using GPS coordinates ({coords.lat.toFixed(3)}, {coords.lng.toFixed(3)}) for nearby search.
            </span>
            <button
              type="button"
              onClick={() => setCoords(null)}
              className="underline hover:text-[#0F2438] dark:hover:text-white"
            >
              {isHi ? 'GPS हटाएं' : 'Clear GPS'}
            </button>
          </div>
        )}

        {hospitalError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-center gap-2 text-sm text-rose-900 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{hospitalError}</span>
          </div>
        )}

        {hospitalSummary && (
          <div className="space-y-4 pt-2">
            {groundingNote && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-300 mt-0.5 shrink-0" />
                <span>{groundingNote}</span>
              </div>
            )}
            <div className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-4 text-sm text-[#1E3B54] dark:text-[#E2EDF8] leading-relaxed whitespace-pre-line">
              {hospitalSummary}
            </div>

            {places.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {places.map((place, idx) => {
                  const safeUri = sanitizeExternalHttpUrl(place.uri);
                  return (
                    <div
                      key={`${place.uri}_${idx}`}
                      className="rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                            {place.title}
                          </h3>
                          {safeUri && (
                            <a
                              href={safeUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:text-[#0F2438] dark:hover:text-white inline-flex items-center gap-1 shrink-0"
                            >
                              <span>Maps</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        {place.snippet && (
                          <p className="mt-1.5 text-xs text-[#58758E] dark:text-[#7B96B2] line-clamp-2">
                            {place.snippet}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectPlaceForAppointment(place)}
                        className="w-full py-2 px-3 rounded-lg bg-[#E8F8F4] dark:bg-[#0B2528] hover:bg-[#D4F2EB] dark:hover:bg-[#15253B] text-[#0F766E] dark:text-[#2DD4BF] border border-[#A7E2D6] dark:border-[#184F52] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                        <span>Track Appointment Here</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Section 2: Medical Appointment Tracker */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Track New Appointment Form */}
        <form
          id="appointment-form"
          onSubmit={handleSubmitAppointment}
          className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-4"
        >
          <div className="pb-3 border-b border-[#E1EEF3] dark:border-[#16263A]">
            <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              Track Medical Appointment
            </h2>
            <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
              Schedule visits and see doctor approvals or shifted appointment times
            </p>
          </div>

          {apptError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-900 dark:text-rose-200"
            >
              {apptError}
            </div>
          )}
          {apptSuccess && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{apptSuccess}</span>
            </div>
          )}

          <div>
            <label htmlFor="appt-hosp" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              Hospital or Clinic Name
            </label>
            <input
              id="appt-hosp"
              type="text"
              value={hospitalOrClinic}
              onChange={(e) => setHospitalOrClinic(e.target.value)}
              placeholder="Example: UCSF Medical Center"
              maxLength={160}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            />
          </div>

          <div>
            <label htmlFor="appt-spec" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              Doctor / Specialist Referral
            </label>
            <input
              id="appt-spec"
              type="text"
              value={specialistType}
              onChange={(e) => setSpecialistType(e.target.value)}
              placeholder="Example: Primary Care Physician"
              maxLength={120}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              Priority Risk Level (from Symptom Check)
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {RISK_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setRiskLevel(lvl)}
                  className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                    riskLevel === lvl
                      ? riskBadgeStyle(lvl)
                      : 'bg-[#F5FAFC] dark:bg-[#09111E] text-[#35536D] dark:text-[#B6CBE0] border-[#D0E3EA] dark:border-[#1C2F47] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="appt-date" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                Date
              </label>
              <input
                id="appt-date"
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] font-mono focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label htmlFor="appt-time" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                Time
              </label>
              <input
                id="appt-time"
                type="text"
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
                placeholder="10:30 AM"
                maxLength={40}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] font-mono focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="appt-status" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              Status
            </label>
            <select
              id="appt-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as AppointmentStatus)}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            >
              {APPOINTMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="appt-notes" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              Visit Notes (optional)
            </label>
            <textarea
              id="appt-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bring printed Doctor Visit Brief and pill bottles."
              maxLength={500}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            />
          </div>

          <button
            type="submit"
            disabled={isSavingAppt}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-60"
          >
            {isSavingAppt ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <CalendarPlus className="w-4 h-4" />
                <span>Save Appointment</span>
              </>
            )}
          </button>
        </form>

        {/* Tracked Appointments List */}
        <section className="xl:col-span-2 bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E1EEF3] dark:border-[#16263A]">
            <div>
              <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                Tracked Medical Appointments ({filteredAppointments.length})
              </h2>
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
                Includes doctor approvals, shifted clinic times, and symptom priority levels
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F2F8FA] dark:bg-[#09111E] border border-[#D5E6EC] dark:border-[#16263A] rounded-xl self-start max-w-full overflow-x-auto">
              {(
                [
                  ['all', 'All'],
                  ['priority', 'High / Emergency'],
                  ['completed', 'Completed'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRiskFilter(key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    riskFilter === key
                      ? 'bg-[#0D9488] text-white'
                      : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#F0F6FC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {apptActionError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-center gap-2 text-xs text-rose-900 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{apptActionError}</span>
            </div>
          )}

          {filteredAppointments.length === 0 ? (
            <div className="py-10 text-center">
              <ShieldAlert className="w-8 h-8 text-[#0D9488] dark:text-[#2DD4BF] mx-auto" />
              <p className="mt-3 text-sm font-medium text-[#0F2438] dark:text-[#F0F6FC]">
                No appointments match this filter yet
              </p>
              <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
                Search nearby hospitals above or add an upcoming doctor visit on the left.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAppointments.map((appt) => (
                <div
                  key={appt.id}
                  className={`rounded-xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    appt.status === 'Approved'
                      ? 'border-emerald-300 dark:border-emerald-400/40 bg-emerald-50/70 dark:bg-emerald-950/20'
                      : appt.status === 'Rescheduled'
                      ? 'border-amber-300 dark:border-amber-400/40 bg-amber-50/70 dark:bg-amber-950/20'
                      : 'border-[#DCEBF0] dark:border-[#16263A] bg-[#F5FAFC] dark:bg-[#09111E]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-md border font-semibold ${riskBadgeStyle(
                          appt.riskLevel
                        )}`}
                      >
                        {appt.riskLevel}
                      </span>
                      <span className="text-[#35536D] dark:text-[#B6CBE0] font-mono tabular-nums flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                        {appt.appointmentDate} · {appt.appointmentTime}
                      </span>
                      <span className={statusHighlightClass(appt.status)}>· Status: {appt.status}</span>
                    </div>

                    <h3 className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                      {appt.hospitalOrClinic}
                    </h3>
                    <p className="text-xs text-[#35536D] dark:text-[#B6CBE0]">
                      {appt.specialistType}
                    </p>
                    {appt.notes && (
                      <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">{appt.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {appt.status !== 'Completed' && (
                      <button
                        type="button"
                        disabled={busyApptId === appt.id}
                        onClick={() => void handleStatusChange(appt.id, 'Completed')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 disabled:opacity-60"
                      >
                        {busyApptId === appt.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Mark Visited</span>
                      </button>
                    )}
                    {appt.status !== 'Urgent Pending' &&
                      appt.status !== 'Completed' &&
                      appt.status !== 'Approved' && (
                        <button
                          type="button"
                          disabled={busyApptId === appt.id}
                          onClick={() => void handleStatusChange(appt.id, 'Urgent Pending')}
                          className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F1A2B] hover:bg-amber-50 dark:hover:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-400/40 text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {busyApptId === appt.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Flag Urgent</span>
                        </button>
                      )}
                    {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                      <button
                        type="button"
                        disabled={busyApptId === appt.id}
                        onClick={() => void handleStatusChange(appt.id, 'Cancelled')}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#0F1A2B] hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-500/40 text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 disabled:opacity-60"
                      >
                        {busyApptId === appt.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
};
