import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Pill,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { Medicine, MedicineLog, MedicineStatus, TimeSlot } from '../../types';
import {
  formatClientErrorMessage,
  SLOT_DEFAULT_TIMES,
  TIME_SLOTS,
  todayDateString,
  validateMedicineInput,
} from '../../utils/validation';

interface MedicineTrackerViewProps {
  medicines: Medicine[];
  logs: MedicineLog[];
  onAddMedicine: (input: {
    name: string;
    dosage: string;
    slot: TimeSlot;
    scheduledTime: string;
    instructions: string;
  }) => Promise<void>;
  onDeleteMedicine: (medicineId: string) => Promise<void>;
  onLogMedicine: (medicine: Medicine, status: MedicineStatus) => Promise<void>;
}

export const MedicineTrackerView: React.FC<MedicineTrackerViewProps> = ({
  medicines,
  logs,
  onAddMedicine,
  onDeleteMedicine,
  onLogMedicine,
}) => {
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [slot, setSlot] = useState<TimeSlot>('Morning');
  const [scheduledTime, setScheduledTime] = useState(SLOT_DEFAULT_TIMES.Morning);
  const [instructions, setInstructions] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [busyMedId, setBusyMedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleLogClick = async (med: Medicine, status: MedicineStatus) => {
    if (busyMedId) return;
    setActionError(null);
    setBusyMedId(med.id);
    try {
      await onLogMedicine(med, status);
    } catch (err) {
      setActionError(formatClientErrorMessage(err, 'Unable to update dose log.'));
    } finally {
      setBusyMedId(null);
    }
  };

  const handleDeleteClick = async (med: Medicine) => {
    if (busyMedId) return;
    setActionError(null);
    setBusyMedId(med.id);
    try {
      await onDeleteMedicine(med.id);
    } catch (err) {
      setActionError(formatClientErrorMessage(err, `Unable to remove ${med.name}.`));
    } finally {
      setBusyMedId(null);
    }
  };

  const today = todayDateString();
  const activeMeds = medicines.filter((m) => m.active);
  const todaysLogs = logs.filter((l) => l.date === today);

  const handleSlotChange = (newSlot: TimeSlot) => {
    setSlot(newSlot);
    setScheduledTime(SLOT_DEFAULT_TIMES[newSlot]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setError(null);
    setSuccessMsg(null);

    const validationError = validateMedicineInput({
      name,
      dosage,
      scheduledTime,
      instructions,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    try {
      await onAddMedicine({
        name: name.trim(),
        dosage: dosage.trim(),
        slot,
        scheduledTime: scheduledTime.trim(),
        instructions: instructions.trim(),
      });
      setSuccessMsg(`Added ${name.trim()} (${dosage.trim()}) to your ${slot} schedule.`);
      setName('');
      setDosage('');
      setInstructions('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save medicine.');
    } finally {
      setIsSaving(false);
    }
  };

  const sortedLogs = [...logs].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Add Prescribed Medicine Card */}
      <section className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 md:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DCEBF0] dark:border-[#16263A]">
          <div>
            <h1 className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">Medicine Tracker</h1>
            <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
              Enter your medicines exactly as printed on your prescription label
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#0F766E] dark:text-[#2DD4BF] bg-[#E8F8F4] dark:bg-[#0B2528] border border-[#A7E2D6] dark:border-[#184F52] rounded-lg px-3 py-1.5 shrink-0">
            <Info className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
            <span>MediMate AI never changes your prescribed dosage</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-center gap-2 text-sm text-rose-900 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-2 text-sm text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="med-name" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                Medicine Name
              </label>
              <input
                id="med-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Example: Lisinopril"
                maxLength={120}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label htmlFor="med-dosage" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                Exact Prescribed Dosage (from bottle label)
              </label>
              <input
                id="med-dosage"
                type="text"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="Example: 10 mg tablet (1 tablet by mouth)"
                maxLength={120}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <span className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">Time-of-Day Slot</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {TIME_SLOTS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleSlotChange(item)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      slot === item
                        ? 'bg-[#0D9488] text-white border-[#14B8A6]'
                        : 'bg-[#F5FAFC] dark:bg-[#09111E] text-[#35536D] dark:text-[#B6CBE0] border-[#D0E3EA] dark:border-[#1C2F47] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="med-time" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                Scheduled Time
              </label>
              <input
                id="med-time"
                type="text"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                placeholder="e.g., 8:00 AM"
                maxLength={40}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] font-mono placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label
                htmlFor="med-instructions"
                className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
              >
                Label Instructions (optional)
              </label>
              <input
                id="med-instructions"
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Example: Take with food"
                maxLength={300}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Add Medicine</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Time-of-Day Schedule Blocks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">Daily Schedule by Time Slot</h2>
            <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">
              Today&apos;s date: <span className="font-mono tabular-nums">{today}</span>
            </p>
          </div>
        </div>

        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-center gap-2 text-xs text-rose-900 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {activeMeds.length === 0 ? (
          <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-8 text-center">
            <Pill className="w-8 h-8 text-[#0F766E] dark:text-[#2DD4BF] mx-auto" />
            <p className="mt-3 text-sm font-medium text-[#0F2438] dark:text-[#F0F6FC]">No medicines scheduled yet</p>
            <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
              Use the form above to add your prescribed medications.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {TIME_SLOTS.map((timeSlot) => {
              const slotMeds = activeMeds.filter((m) => m.slot === timeSlot);
              return (
                <div
                  key={timeSlot}
                  className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-[#DCEBF0] dark:border-[#16263A]">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                        <h3 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">{timeSlot}</h3>
                      </div>
                      <span className="text-xs text-[#58758E] dark:text-[#7B96B2] font-mono tabular-nums">
                        {slotMeds.length} {slotMeds.length === 1 ? 'dose' : 'doses'}
                      </span>
                    </div>

                    {slotMeds.length === 0 ? (
                      <p className="py-6 text-xs text-[#58758E] dark:text-[#7B96B2] text-center">
                        No medicines scheduled for {timeSlot.toLowerCase()}.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {slotMeds.map((med) => {
                          const log = todaysLogs.find((l) => l.medicineId === med.id);
                          return (
                            <div
                              key={med.id}
                              className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                                    {med.name}
                                  </p>
                                  <p className="text-xs text-[#35536D] dark:text-[#B6CBE0] font-mono tabular-nums mt-0.5">
                                    {med.dosage} · {med.scheduledTime}
                                  </p>
                                  {med.instructions && (
                                    <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
                                      {med.instructions}
                                    </p>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  disabled={busyMedId === med.id}
                                  onClick={() => void handleDeleteClick(med)}
                                  aria-label={`Remove ${med.name}`}
                                  className="p-1.5 rounded-lg text-[#58758E] dark:text-[#7B96B2] hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors disabled:opacity-50"
                                >
                                  {busyMedId === med.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-4 h-4" />
                                  )}
                                </button>
                              </div>

                              <div className="mt-3 flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyMedId === med.id}
                                  onClick={() => void handleLogClick(med, 'taken')}
                                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 ${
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
                                  <span>{log?.status === 'taken' ? 'Taken Today' : 'Mark Taken'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={busyMedId === med.id}
                                  onClick={() => void handleLogClick(med, 'missed')}
                                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 ${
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
                                  <span>{log?.status === 'missed' ? 'Missed Today' : 'Mark Missed'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Daily Medicine History Table */}
      <section className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">Daily Medicine History</h2>
        <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
          Recent taken and missed dose records across dates
        </p>

        {sortedLogs.length === 0 ? (
          <p className="py-6 text-sm text-[#58758E] dark:text-[#7B96B2]">
            No doses have been logged yet. Mark any scheduled medicine above to start your log.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCEBF0] dark:border-[#16263A] text-xs text-[#58758E] dark:text-[#7B96B2]">
                  <th className="py-2.5 pr-4 font-semibold">Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Time Slot</th>
                  <th className="py-2.5 pr-4 font-semibold">Medicine</th>
                  <th className="py-2.5 pr-4 font-semibold">Prescribed Dosage</th>
                  <th className="py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEBF0] dark:divide-[#16263A]">
                {sortedLogs.slice(0, 30).map((log) => (
                  <tr key={log.id} className="hover:bg-[#F5FAFC] dark:hover:bg-[#09111E]">
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#35536D] dark:text-[#B6CBE0] tabular-nums whitespace-nowrap">
                      {log.date}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#35536D] dark:text-[#B6CBE0] whitespace-nowrap">
                      {log.slot}
                    </td>
                    <td className="py-2.5 pr-4 font-medium text-[#0F2438] dark:text-[#F0F6FC]">{log.medicineName}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#58758E] dark:text-[#7B96B2] tabular-nums">
                      {log.dosage}
                    </td>
                    <td className="py-2.5 whitespace-nowrap">
                      {log.status === 'taken' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Taken
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                          <XCircle className="w-3.5 h-3.5" />
                          Missed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </motion.div>
  );
};
