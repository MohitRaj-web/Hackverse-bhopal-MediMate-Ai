import React from 'react';
import { CheckCircle2, ClipboardList, FileText, Pill, XCircle } from 'lucide-react';
import { riskTextColor, type PatientRecordBundle } from './types';

interface PatientHistorySectionProps {
  patient: PatientRecordBundle;
}

export const PatientHistorySection: React.FC<PatientHistorySectionProps> = ({ patient }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-3">
          <Pill className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <h3 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
            Prescribed Medications ({patient.medicines.length})
          </h3>
        </div>
        {patient.medicines.length === 0 ? (
          <p className="text-sm text-[#58758E] dark:text-[#7B96B2]">No medications recorded.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCEBF0] dark:border-[#16263A] text-xs text-[#58758E] dark:text-[#7B96B2]">
                  <th className="py-2 pr-4 font-semibold">Medicine</th>
                  <th className="py-2 pr-4 font-semibold">Dosage</th>
                  <th className="py-2 pr-4 font-semibold">Slot</th>
                  <th className="py-2 font-semibold">Instructions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEBF0] dark:divide-[#16263A]">
                {patient.medicines.map((med) => (
                  <tr key={med.id}>
                    <td className="py-2.5 pr-4 font-medium text-[#0F2438] dark:text-[#F0F6FC]">
                      {med.name}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-[#35536D] dark:text-[#B6CBE0] tabular-nums">
                      {med.dosage}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                      {med.slot} · {med.scheduledTime}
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
      </div>

      <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
          <h3 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
            Patient Symptom Reports ({patient.reports.length})
          </h3>
        </div>
        {patient.reports.length === 0 ? (
          <p className="text-sm text-[#58758E] dark:text-[#7B96B2]">No symptom reports submitted yet.</p>
        ) : (
          <div className="space-y-4">
            {patient.reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
                  <span className="font-mono tabular-nums">{rep.date}</span>
                  <span className={`font-semibold ${riskTextColor(rep.riskLevel)}`}>
                    {rep.riskLevel} · {rep.severity} · {rep.duration}
                  </span>
                </div>
                <p className="text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
                  {rep.symptoms}
                </p>
                <p className="text-xs text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">
                  <strong>AI Prep Summary:</strong> {rep.symptomSummary}
                </p>
                <p className="text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                  <strong>Suggested Referral:</strong> {rep.recommendedSpecialist}
                  {rep.recommendedAppointmentWindow ? ` · ${rep.recommendedAppointmentWindow}` : ''}
                </p>
                {rep.missingInformation.length > 0 && (
                  <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">
                    <strong>Missing info flagged:</strong> {rep.missingInformation.join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <h3 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
            Recent Medication Logs ({patient.logs.length})
          </h3>
        </div>
        {patient.logs.length === 0 ? (
          <p className="text-sm text-[#58758E] dark:text-[#7B96B2]">No dose logs recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {patient.logs.slice(0, 12).map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#DCEBF0] dark:border-[#16263A] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium text-[#0F2438] dark:text-[#F0F6FC]">
                    {log.medicineName}
                  </p>
                  <p className="text-xs text-[#58758E] dark:text-[#7B96B2] font-mono tabular-nums">
                    {log.date} · {log.slot}
                  </p>
                </div>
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
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
