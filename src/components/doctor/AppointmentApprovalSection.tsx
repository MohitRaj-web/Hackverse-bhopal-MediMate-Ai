import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CalendarCheck2, CalendarClock, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import type { Appointment, AppointmentStatus } from '../../types';
import { formatClientErrorMessage } from '../../utils/validation';
import { apptStatusClass, riskTextColor, type PatientRecordBundle } from './types';

const TIME_SHIFT_PRESETS = ['9:30 AM', '12:30 PM', '3:30 PM', '6:00 PM'];

function shiftDateByDays(dateStr: string, days: number): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface AppointmentApprovalSectionProps {
  patient: PatientRecordBundle;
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
}

export const AppointmentApprovalSection: React.FC<AppointmentApprovalSectionProps> = ({
  patient,
  onUpdateAppointment,
}) => {
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [shiftDate, setShiftDate] = useState('');
  const [shiftTime, setShiftTime] = useState('');
  const [shiftNotes, setShiftNotes] = useState('');
  const [busyApptId, setBusyApptId] = useState<string | null>(null);
  const [apptFeedback, setApptFeedback] = useState<string | null>(null);
  const [apptError, setApptError] = useState<string | null>(null);

  useEffect(() => {
    setReschedulingId(null);
    setApptFeedback(null);
    setApptError(null);
  }, [patient.profile.uid]);

  const handleQuickAppointmentStatus = async (
    appt: Appointment,
    nextStatus: AppointmentStatus
  ) => {
    setApptError(null);
    setApptFeedback(null);
    setBusyApptId(appt.id);
    try {
      await onUpdateAppointment(patient.profile.uid, appt.id, {
        appointmentDate: appt.appointmentDate,
        appointmentTime: appt.appointmentTime,
        status: nextStatus,
        notes: appt.notes,
      });
      setApptFeedback(
        `Updated "${appt.hospitalOrClinic}" to ${nextStatus} (${appt.appointmentDate} at ${appt.appointmentTime}).`
      );
    } catch (err) {
      setApptError(formatClientErrorMessage(err, 'Could not update appointment.'));
    } finally {
      setBusyApptId(null);
    }
  };

  const openRescheduleForm = (appt: Appointment) => {
    setReschedulingId(appt.id);
    setShiftDate(appt.appointmentDate);
    setShiftTime(appt.appointmentTime);
    setShiftNotes(appt.notes || '');
    setApptError(null);
    setApptFeedback(null);
  };

  const handleSaveReschedule = async (appt: Appointment) => {
    setApptError(null);
    setApptFeedback(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(shiftDate.trim())) {
      setApptError('Please select a valid appointment date (YYYY-MM-DD).');
      return;
    }
    if (!shiftTime.trim()) {
      setApptError('Please enter a new appointment time.');
      return;
    }

    setBusyApptId(appt.id);
    try {
      await onUpdateAppointment(patient.profile.uid, appt.id, {
        appointmentDate: shiftDate.trim(),
        appointmentTime: shiftTime.trim(),
        status: 'Rescheduled',
        notes: shiftNotes.trim(),
      });
      setReschedulingId(null);
      setApptFeedback(
        `Shifted appointment timing for ${patient.profile.displayName} to ${shiftDate.trim()} at ${shiftTime.trim()} (Rescheduled).`
      );
    } catch (err) {
      setApptError(formatClientErrorMessage(err, 'Unable to shift appointment timing.'));
    } finally {
      setBusyApptId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-5">
      <div className="pb-4 border-b border-[#DCEBF0] dark:border-[#16263A]">
        <h3 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">
          Approve Appointments or Shift Visit Timings
        </h3>
        <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
          Confirm scheduled visits in one click or shift a patient&apos;s appointment date &amp; time. Changes sync immediately to the patient&apos;s view.
        </p>
      </div>

      {apptError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-900 dark:text-rose-100"
        >
          {apptError}
        </div>
      )}
      {apptFeedback && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-2 text-sm text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
          <span>{apptFeedback}</span>
        </div>
      )}

      {patient.appointments.length === 0 ? (
        <div className="py-10 text-center">
          <CalendarClock className="w-8 h-8 text-[#0284C7] dark:text-[#38BDF8] mx-auto" />
          <p className="mt-3 text-sm font-medium text-[#0F2438] dark:text-[#F0F6FC]">
            No appointments booked by this patient yet
          </p>
          <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
            When the patient books a visit from Nearby Hospitals &amp; Visits, you can approve or shift its timing here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {patient.appointments.map((appt) => {
            const isShifting = reschedulingId === appt.id;
            const isBusy = busyApptId === appt.id;
            return (
              <div
                key={appt.id}
                className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#D0E3EA] dark:border-[#1C2F47] p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-semibold ${riskTextColor(appt.riskLevel)}`}>
                        {appt.riskLevel}
                      </span>
                      <span className="text-[#9CB0C4] dark:text-[#4B6480]">·</span>
                      <span className="font-mono text-[#35536D] dark:text-[#B6CBE0] tabular-nums flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                        {appt.appointmentDate} · {appt.appointmentTime}
                      </span>
                      <span className="text-[#9CB0C4] dark:text-[#4B6480]">·</span>
                      <span className={`font-semibold ${apptStatusClass(appt.status)}`}>
                        {appt.status}
                      </span>
                    </div>

                    <h4 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                      {appt.hospitalOrClinic}
                    </h4>
                    <p className="text-xs text-[#35536D] dark:text-[#B6CBE0]">{appt.specialistType}</p>
                    {appt.notes && (
                      <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">Notes: {appt.notes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {appt.status !== 'Approved' && appt.status !== 'Completed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleQuickAppointmentStatus(appt, 'Approved')}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CalendarCheck2 className="w-3.5 h-3.5" />
                        )}
                        <span>Approve</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => (isShifting ? setReschedulingId(null) : openRescheduleForm(appt))}
                      className="px-3.5 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0EA5E9] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{isShifting ? 'Close Shift' : 'Shift Timing'}</span>
                    </button>

                    {appt.status !== 'Completed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleQuickAppointmentStatus(appt, 'Completed')}
                        className="px-3 py-2 rounded-lg bg-white dark:bg-[#0F1A2B] hover:bg-[#EAF4FD] dark:hover:bg-[#15253B] text-[#1E3B54] dark:text-[#E2EDF8] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
                      >
                        {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Complete</span>
                      </button>
                    )}

                    {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleQuickAppointmentStatus(appt, 'Cancelled')}
                        className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-[#0F1A2B] hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-200 border border-rose-300 dark:border-rose-500/40 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 transition-colors"
                      >
                        {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>

                {isShifting && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="pt-4 border-t border-[#DCEBF0] dark:border-[#16263A] space-y-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                        Quick Shift Presets:
                      </span>
                      <button
                        type="button"
                        onClick={() => setShiftDate(shiftDateByDays(shiftDate, 1))}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0F1A2B] hover:bg-[#EAF4FD] dark:hover:bg-[#15253B] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs text-[#1E3B54] dark:text-[#E2EDF8]"
                      >
                        +1 Day
                      </button>
                      <button
                        type="button"
                        onClick={() => setShiftDate(shiftDateByDays(shiftDate, 2))}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#0F1A2B] hover:bg-[#EAF4FD] dark:hover:bg-[#15253B] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs text-[#1E3B54] dark:text-[#E2EDF8]"
                      >
                        +2 Days
                      </button>
                      {TIME_SHIFT_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setShiftTime(preset)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono border ${
                            shiftTime === preset
                              ? 'bg-[#0284C7] text-white border-[#38BDF8]'
                              : 'bg-white dark:bg-[#0F1A2B] text-[#35536D] dark:text-[#B6CBE0] border-[#D0E3EA] dark:border-[#1C2F47] hover:border-[#0284C7]/50 dark:hover:border-[#38BDF8]/50'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor={`shift-date-${appt.id}`}
                          className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
                        >
                          New Date
                        </label>
                        <input
                          id={`shift-date-${appt.id}`}
                          type="date"
                          value={shiftDate}
                          onChange={(e) => setShiftDate(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-white dark:bg-[#0F1A2B] px-3 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] font-mono focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`shift-time-${appt.id}`}
                          className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
                        >
                          New Time
                        </label>
                        <input
                          id={`shift-time-${appt.id}`}
                          type="text"
                          value={shiftTime}
                          onChange={(e) => setShiftTime(e.target.value)}
                          maxLength={40}
                          className="mt-1 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-white dark:bg-[#0F1A2B] px-3 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] font-mono focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`shift-notes-${appt.id}`}
                          className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
                        >
                          Clinician Note
                        </label>
                        <input
                          id={`shift-notes-${appt.id}`}
                          type="text"
                          value={shiftNotes}
                          onChange={(e) => setShiftNotes(e.target.value)}
                          placeholder="Reason or prep instruction"
                          maxLength={500}
                          className="mt-1 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-white dark:bg-[#0F1A2B] px-3 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReschedulingId(null)}
                        className="px-4 py-2 rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleSaveReschedule(appt)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CalendarCheck2 className="w-3.5 h-3.5" />
                        )}
                        <span>Save Shifted Timing</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
