import React from 'react';
import { AlertTriangle, Search } from 'lucide-react';
import { riskTextColor, type PatientRecordBundle } from './types';

interface PatientDirectorySidebarProps {
  patients: PatientRecordBundle[];
  selectedPatientId: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelectPatient: (patientId: string) => void;
}

export const PatientDirectorySidebar: React.FC<PatientDirectorySidebarProps> = ({
  patients,
  selectedPatientId,
  searchQuery,
  onSearchChange,
  onSelectPatient,
}) => {
  return (
    <aside className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">Patients</h2>
        <span className="text-xs text-[#58758E] dark:text-[#7B96B2] font-mono tabular-nums">
          {patients.length} total
        </span>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#58758E] dark:text-[#7B96B2] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Find patient by name or city..."
          className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
        />
      </div>

      <div className="space-y-2">
        {patients.map((bundle) => {
          const isSelected = selectedPatientId === bundle.profile.uid;
          const takenCount = bundle.logs.filter((l) => l.status === 'taken').length;
          const adh =
            bundle.logs.length > 0 ? Math.round((takenCount / bundle.logs.length) * 100) : 100;
          const hasUrgent = bundle.reports.some(
            (r) =>
              r.urgencyLevel === 'urgent' ||
              r.riskLevel === 'High Risk' ||
              r.riskLevel === 'Emergency Risk'
          );
          const latestRisk = bundle.reports[0]?.riskLevel;
          const pendingVisits = bundle.appointments.filter(
            (a) => a.status === 'Scheduled' || a.status === 'Urgent Pending'
          ).length;

          return (
            <button
              key={bundle.profile.uid}
              type="button"
              onClick={() => onSelectPatient(bundle.profile.uid)}
              className={`w-full text-left rounded-xl p-3.5 border transition-colors ${
                isSelected
                  ? 'bg-[#EAF4FD] dark:bg-[#0B2038] border-[#0284C7]/60 dark:border-[#38BDF8]/60'
                  : 'bg-[#F5FAFC] dark:bg-[#09111E] border-[#DCEBF0] dark:border-[#16263A] hover:bg-[#E7F3F8] dark:hover:bg-[#15253B]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">
                  {bundle.profile.displayName}
                </p>
                <span className="text-xs font-mono text-[#58758E] dark:text-[#7B96B2] tabular-nums">
                  Age {bundle.profile.age}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#35536D] dark:text-[#B6CBE0] line-clamp-1">
                {bundle.profile.city ? `${bundle.profile.city} · ` : ''}
                {bundle.profile.careSummary}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#58758E] dark:text-[#7B96B2] font-mono tabular-nums">
                <span>{adh}% adherence</span>
                <span aria-hidden="true">·</span>
                <span>{bundle.appointments.length} visits</span>
                {pendingVisits > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#0369A1] dark:text-[#38BDF8] font-semibold">
                      {pendingVisits} needs review
                    </span>
                  </>
                )}
                {latestRisk && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${riskTextColor(latestRisk)}`}>
                      {latestRisk}
                    </span>
                  </>
                )}
              </div>
              {hasUrgent && (
                <p className="mt-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  High / urgent risk flagged
                </p>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
