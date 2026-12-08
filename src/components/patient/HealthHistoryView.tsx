import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  FileText,
  Pill,
  Search,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import type { ActiveTab, DoctorSuggestion, MedicineLog, SymptomReport } from '../../types';

interface HealthHistoryViewProps {
  logs: MedicineLog[];
  reports: SymptomReport[];
  suggestions: DoctorSuggestion[];
  onSelectReport: (reportId: string) => void;
  onNavigate: (tab: ActiveTab) => void;
}

type HistoryFilter = 'all' | 'reports' | 'medicines' | 'suggestions';

export const HealthHistoryView: React.FC<HealthHistoryViewProps> = ({
  logs,
  reports,
  suggestions,
  onSelectReport,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const groupedByDate = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const datesMap = new Map<
      string,
      {
        reports: SymptomReport[];
        logs: MedicineLog[];
        suggestions: DoctorSuggestion[];
      }
    >();

    const ensureDate = (date: string) => {
      const key = date || 'Unknown Date';
      if (!datesMap.has(key)) {
        datesMap.set(key, { reports: [], logs: [], suggestions: [] });
      }
      return datesMap.get(key)!;
    };

    if (filter === 'all' || filter === 'reports') {
      reports.forEach((rep) => {
        if (
          !q ||
          rep.symptoms.toLowerCase().includes(q) ||
          rep.symptomSummary.toLowerCase().includes(q) ||
          rep.date.includes(q)
        ) {
          ensureDate(rep.date).reports.push(rep);
        }
      });
    }

    if (filter === 'all' || filter === 'medicines') {
      logs.forEach((log) => {
        if (
          !q ||
          log.medicineName.toLowerCase().includes(q) ||
          log.dosage.toLowerCase().includes(q) ||
          log.date.includes(q)
        ) {
          ensureDate(log.date).logs.push(log);
        }
      });
    }

    if (filter === 'all' || filter === 'suggestions') {
      suggestions.forEach((sug) => {
        const d = sug.updatedAt || sug.createdAt || 'Recent';
        if (
          !q ||
          sug.title.toLowerCase().includes(q) ||
          sug.suggestionText.toLowerCase().includes(q) ||
          d.includes(q)
        ) {
          ensureDate(d).suggestions.push(sug);
        }
      });
    }

    return Array.from(datesMap.entries()).sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0));
  }, [filter, logs, reports, suggestions, searchQuery]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Header & Controls */}
      <section className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">Health History</h1>
            <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
              Date-wise timeline of your symptom reports, medicine intake records, and doctor suggestions
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#58758E] dark:text-[#7B96B2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medicine, symptom, date..."
                className="pl-9 pr-3 py-2 rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6] w-full sm:w-64"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] rounded-xl max-w-full overflow-x-auto">
              {(
                [
                  ['all', 'All'],
                  ['reports', 'Symptoms'],
                  ['medicines', 'Medicines'],
                  ['suggestions', 'Doctor Notes'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    filter === key
                      ? 'bg-[#0D9488] text-white'
                      : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#F0F6FC]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Chronological Date Groups */}
      {groupedByDate.length === 0 ? (
        <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-10 text-center">
          <CalendarDays className="w-9 h-9 text-[#0F766E] dark:text-[#2DD4BF] mx-auto" />
          <h2 className="mt-3 text-base font-semibold text-[#0F2438] dark:text-[#F0F6FC]">No matching history records</h2>
          <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
            Try clearing your search or log a symptom check or medicine dose to see records here.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map(([date, bucket]) => (
            <section
              key={date}
              className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#DCEBF0] dark:border-[#16263A]">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
                  <h2 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC] font-mono tabular-nums">
                    {date}
                  </h2>
                </div>
                <span className="text-xs text-[#58758E] dark:text-[#7B96B2] tabular-nums">
                  {bucket.reports.length} {bucket.reports.length === 1 ? 'report' : 'reports'} ·{' '}
                  {bucket.logs.length} {bucket.logs.length === 1 ? 'dose' : 'doses'} ·{' '}
                  {bucket.suggestions.length}{' '}
                  {bucket.suggestions.length === 1 ? 'doctor note' : 'doctor notes'}
                </span>
              </div>

              {/* Doctor Suggestions for this date */}
              {bucket.suggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038]/80 border border-[#B8DCF7] dark:border-[#1C4B76] p-4 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                    <Stethoscope className="w-4 h-4" />
                    <span>Doctor Suggestion · {sug.doctorName}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">{sug.title}</h3>
                  <p className="text-sm text-[#1E3B54] dark:text-[#E2EDF8]">{sug.suggestionText}</p>
                  {sug.nextSteps && (
                    <p className="text-xs text-[#0284C7] dark:text-[#7DD3FC] whitespace-pre-line">
                      <strong>Next steps:</strong> {sug.nextSteps}
                    </p>
                  )}
                </div>
              ))}

              {/* Symptom Reports for this date */}
              {bucket.reports.map((rep) => (
                <div
                  key={rep.id}
                  className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#58758E] dark:text-[#7B96B2]">
                      <FileText className="w-3.5 h-3.5 text-[#0F766E] dark:text-[#2DD4BF]" />
                      <span className="font-semibold text-[#1E3B54] dark:text-[#E2EDF8]">Symptom Report</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          rep.riskLevel === 'Emergency Risk' || rep.riskLevel === 'High Risk'
                            ? 'text-rose-700 dark:text-rose-300'
                            : rep.riskLevel === 'Moderate Risk'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {rep.riskLevel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Severity: {rep.severity}</span>
                      <span aria-hidden="true">·</span>
                      <span>Duration: {rep.duration}</span>
                    </div>
                    <p className="text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">{rep.symptoms}</p>
                    <p className="text-xs text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">{rep.symptomSummary}</p>
                    <p className="text-xs text-[#0F766E] dark:text-[#2DD4BF]">
                      Suggested Care: {rep.recommendedSpecialist}
                    </p>
                    {rep.urgencyLevel === 'urgent' && (
                      <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1 pt-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Urgent warning signs highlighted
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectReport(rep.id);
                      onNavigate('doctor-prep');
                    }}
                    className="px-3.5 py-2 rounded-lg bg-[#E8F8F4] dark:bg-[#0B2528] hover:bg-[#D4F3EB] dark:hover:bg-[#15253B] text-[#0F766E] dark:text-[#2DD4BF] border border-[#A7E2D6] dark:border-[#184F52] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                  >
                    Open Visit Brief
                  </button>
                </div>
              ))}

              {/* Medicine Logs for this date */}
              {bucket.logs.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                    <Pill className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                    <span>Medicine Records</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {bucket.logs.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#0F2438] dark:text-[#F0F6FC]">{log.medicineName}</p>
                          <p className="text-xs text-[#58758E] dark:text-[#7B96B2] font-mono tabular-nums">
                            {log.dosage} · {log.slot}
                          </p>
                        </div>
                        {log.status === 'taken' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Taken
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-300 shrink-0">
                            <XCircle className="w-3.5 h-3.5" />
                            Missed
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </motion.div>
  );
};
