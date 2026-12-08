import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckSquare,
  ClipboardList,
  HelpCircle,
  Info,
  Plus,
  Printer,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import type {
  ActiveTab,
  DoctorSuggestion,
  Medicine,
  PatientProfile,
  RiskLevel,
  SymptomReport,
} from '../../types';

interface DoctorPrepViewProps {
  profile: PatientProfile;
  medicines: Medicine[];
  reports: SymptomReport[];
  selectedReportId: string | null;
  suggestions: DoctorSuggestion[];
  onSelectReport: (reportId: string) => void;
  onNavigate: (tab: ActiveTab) => void;
}

function riskBannerClasses(riskLevel: RiskLevel): string {
  switch (riskLevel) {
    case 'Emergency Risk':
      return 'bg-rose-50 dark:bg-rose-950/55 border-rose-300 dark:border-rose-500/70 text-rose-950 dark:text-rose-100';
    case 'High Risk':
      return 'bg-orange-50 dark:bg-orange-950/50 border-orange-300 dark:border-orange-500/60 text-orange-950 dark:text-orange-100';
    case 'Moderate Risk':
      return 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-400/50 text-amber-950 dark:text-amber-100';
    default:
      return 'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-300 dark:border-emerald-400/40 text-emerald-950 dark:text-emerald-100';
  }
}

export const DoctorPrepView: React.FC<DoctorPrepViewProps> = ({
  profile,
  medicines,
  reports,
  selectedReportId,
  suggestions,
  onSelectReport,
  onNavigate,
}) => {
  const report = reports.find((r) => r.id === selectedReportId) ?? reports[0] ?? null;
  const activeMeds = medicines.filter((m) => m.active);
  const latestSuggestion = suggestions[0] ?? null;

  const [checkedQuestions, setCheckedQuestions] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem('medimate_checked_questions_v1');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const toggleQuestion = (key: string) => {
    setCheckedQuestions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem('medimate_checked_questions_v1', JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handlePrint = () => {
    window.print();
  };

  if (!report) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-10 text-center max-w-2xl"
      >
        <ClipboardList className="w-10 h-10 text-[#0D9488] dark:text-[#2DD4BF] mx-auto" />
        <h1 className="mt-4 text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
          No Doctor Preparation Report Yet
        </h1>
        <p className="mt-2 text-sm text-[#35536D] dark:text-[#B6CBE0]">
          Enter your symptoms in the Symptom Checker first, and MediMate AI will generate your Risk Level, Specialist Referrals, missing information list, warning signs, and 5–7 questions for your doctor.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('symptom-checker')}
          className="mt-5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-sm font-semibold inline-flex items-center gap-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Go to Symptom Checker</span>
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Toolbar (hidden on print) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-5">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="report-selector"
            className="text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
          >
            Viewing Report:
          </label>
          <select
            id="report-selector"
            value={report.id}
            onChange={(e) => onSelectReport(e.target.value)}
            className="rounded-lg border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3 py-1.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40"
          >
            {reports.map((item) => (
              <option key={item.id} value={item.id}>
                {item.date} ({item.riskLevel}) — {item.symptoms.slice(0, 40)}
                {item.symptoms.length > 40 ? '...' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('hospitals-appointments')}
            className="px-3.5 py-2 rounded-lg bg-[#EAF4FD] dark:bg-[#0B2038] hover:bg-[#D7ECFC] dark:hover:bg-[#15253B] text-[#0369A1] dark:text-[#7DD3FC] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
            <span>Nearby Hospitals &amp; Appointments</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('symptom-checker')}
            className="px-3.5 py-2 rounded-lg border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-xs font-semibold text-[#0F2438] dark:text-[#E2EDF8] whitespace-nowrap transition-colors"
          >
            New Symptom Check
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Print Doctor Visit Report</span>
          </button>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <article className="print-container bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 md:p-8 space-y-7">
        {/* Clinical Sheet Header */}
        <header className="pb-5 border-b border-[#E1EEF3] dark:border-[#16263A] flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
              MediMate AI · Doctor Visit Preparation Summary
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              Patient Visit Brief — {profile.displayName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
              <span>Age: {profile.age}</span>
              {profile.gender && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.gender}</span>
                </>
              )}
              {profile.city && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{profile.city}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Primary Clinician: {profile.primaryDoctor}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Report Date: {report.date}</span>
            </div>
          </div>

          <div className="text-left md:text-right">
            <span
              className={`inline-block px-3 py-1 rounded-lg border text-xs font-bold ${riskBannerClasses(
                report.riskLevel
              )}`}
            >
              {report.riskLevel}
            </span>
            <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
              Severity: {report.severity} · Duration: {report.duration}
            </p>
          </div>
        </header>

        {/* Risk Assessment & Specialist Referrals */}
        <section className={`rounded-xl border p-5 space-y-3 ${riskBannerClasses(report.riskLevel)}`}>
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Stethoscope className="w-4 h-4 shrink-0" />
                <span>
                  Risk Assessment: {report.riskLevel} · Recommended Care:{' '}
                  {report.recommendedSpecialist}
                </span>
              </div>
              <p className="text-sm font-medium">{report.recommendedAppointmentWindow}</p>
              <p className="text-xs leading-relaxed opacity-90">{report.riskRationale}</p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('hospitals-appointments')}
              className="no-print px-4 py-2 rounded-xl bg-white dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#0F2438] dark:text-[#F0F6FC] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold whitespace-nowrap shrink-0 self-start transition-colors"
            >
              Find Nearby Hospitals &amp; Book
            </button>
          </div>

          {report.referralSuggestions && report.referralSuggestions.length > 0 && (
            <div className="pt-3 border-t border-black/10 dark:border-white/15">
              <p className="text-xs font-bold">Referral &amp; Visit Preparation Guidance:</p>
              <ul className="mt-1.5 space-y-1 text-xs">
                {report.referralSuggestions.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span>•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Urgent Warning Signs Callout */}
        <section
          className={`rounded-xl border p-5 ${
            report.urgencyLevel === 'urgent'
              ? 'bg-rose-50 dark:bg-rose-950/55 border-rose-300 dark:border-rose-500/70 text-rose-950 dark:text-rose-100'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-400/40 text-amber-950 dark:text-amber-100'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`w-5 h-5 mt-0.5 shrink-0 ${
                report.urgencyLevel === 'urgent'
                  ? 'text-rose-600 dark:text-rose-300'
                  : 'text-amber-600 dark:text-amber-300'
              }`}
            />
            <div>
              <h2 className="text-base font-bold">
                Urgent Warning Signs — When to Seek Immediate Care
              </h2>
              <p className="mt-1 text-xs leading-relaxed opacity-90">
                {report.urgencyLevel === 'urgent'
                  ? 'Your notes indicate symptoms that may need urgent evaluation right away. Please contact emergency services or go to the nearest urgent care/ER if you experience any of the following:'
                  : 'Seek urgent or emergency medical care right away if you develop any of these warning signs:'}
              </p>
              <ul className="mt-2.5 space-y-1.5 text-sm">
                {report.urgentWarningSigns.map((sign, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-xs mt-1">•</span>
                    <span>{sign}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Simple Symptom Summary */}
        <section>
          <h2 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
            Simple Symptom Summary
          </h2>
          <p className="mt-2 text-sm text-[#1E3B54] dark:text-[#E2EDF8] leading-relaxed bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] rounded-xl p-4">
            {report.symptomSummary}
          </p>
          <p className="mt-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
            <strong className="text-[#35536D] dark:text-[#B6CBE0]">
              Patient&apos;s Original Notes:
            </strong>{' '}
            {report.symptoms}
            {report.additionalDetails ? ` (${report.additionalDetails})` : ''}
          </p>
        </section>

        {/* Missing Information & Uncertain Details */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              <HelpCircle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
              <h2>Missing Information to Share</h2>
            </div>
            <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
              Helpful details not yet recorded that your doctor may ask about:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[#35536D] dark:text-[#B6CBE0]">
              {report.missingInformation.length > 0 ? (
                report.missingInformation.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#0284C7] dark:text-[#38BDF8] font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#58758E] dark:text-[#7B96B2]">
                  No major missing context noted.
                </li>
              )}
            </ul>
          </div>

          <div className="rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-300" />
              <h2>Uncertain or Unclear Details</h2>
            </div>
            <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
              Items flagged for clarification so nothing is assumed:
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[#35536D] dark:text-[#B6CBE0]">
              {report.uncertainDetails.length > 0 ? (
                report.uncertainDetails.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-600 dark:text-amber-300 font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))
              ) : (
                <li className="text-xs text-[#58758E] dark:text-[#7B96B2]">
                  No ambiguous items flagged.
                </li>
              )}
            </ul>
          </div>
        </section>

        {/* 5-7 Interactive Questions for the Doctor */}
        <section>
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF]" />
            <h2 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              Questions to Ask Your Doctor ({report.doctorQuestions.length})
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
            Click any question to check it off as you cover it during your appointment.
          </p>

          <ol className="mt-3 space-y-2.5">
            {report.doctorQuestions.map((question, idx) => {
              const qKey = `${report.id}_${idx}`;
              const isChecked = Boolean(checkedQuestions[qKey]);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => toggleQuestion(qKey)}
                    className={`w-full text-left flex items-start gap-3 rounded-xl border px-4 py-3 text-sm transition-colors ${
                      isChecked
                        ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-400/40 text-[#58758E] dark:text-[#7B96B2] line-through'
                        : 'bg-[#F5FAFC] dark:bg-[#09111E] border-[#DCEBF0] dark:border-[#16263A] text-[#0F2438] dark:text-[#E2EDF8] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] hover:border-[#0D9488]/60 dark:hover:border-[#184F52]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isChecked
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-white dark:bg-[#0F1A2B] border-[#A7E2D6] dark:border-[#184F52]'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3" />}
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{question}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Active Prescribed Medicines Snapshot for the Visit */}
        <section className="pt-4 border-t border-[#E1EEF3] dark:border-[#16263A]">
          <h2 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
            Current Prescribed Medications (As Entered)
          </h2>
          {activeMeds.length === 0 ? (
            <p className="mt-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
              No active medications recorded.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E1EEF3] dark:border-[#16263A] text-xs text-[#58758E] dark:text-[#7B96B2]">
                    <th className="py-2 pr-4 font-semibold">Medicine</th>
                    <th className="py-2 pr-4 font-semibold">Prescribed Dosage</th>
                    <th className="py-2 pr-4 font-semibold">Schedule</th>
                    <th className="py-2 font-semibold">Instructions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E1EEF3] dark:divide-[#16263A]">
                  {activeMeds.map((med) => (
                    <tr key={med.id}>
                      <td className="py-2.5 pr-4 font-medium text-[#0F2438] dark:text-[#F0F6FC]">
                        {med.name}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-[#35536D] dark:text-[#B6CBE0] tabular-nums">
                        {med.dosage}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-[#35536D] dark:text-[#B6CBE0]">
                        {med.slot} · <span className="font-mono tabular-nums">{med.scheduledTime}</span>
                      </td>
                      <td className="py-2.5 text-xs text-[#58758E] dark:text-[#7B96B2]">
                        {med.instructions || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {latestSuggestion && (
          <section className="rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038]/80 border border-[#B8DCF7] dark:border-[#1C4B76] p-4">
            <p className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              Latest Clinician Suggestion ({latestSuggestion.doctorName})
            </p>
            <p className="mt-1 text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
              {latestSuggestion.title}
            </p>
            <p className="mt-1 text-sm text-[#1E3B54] dark:text-[#E2EDF8]">
              {latestSuggestion.suggestionText}
            </p>
          </section>
        )}

        {/* Safety Footer */}
        <footer className="pt-4 border-t border-[#E1EEF3] dark:border-[#16263A] flex items-start gap-2.5 text-xs text-[#58758E] dark:text-[#7B96B2]">
          <ShieldCheck className="w-4 h-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0 mt-0.5" />
          <p>{report.safetyDisclaimer}</p>
        </footer>
      </article>
    </motion.div>
  );
};
