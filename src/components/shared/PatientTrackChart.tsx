import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, BarChart3, Clock } from 'lucide-react';
import type { Appointment, Medicine, MedicineLog, SymptomReport, TimeSlot } from '../../types';
import { TIME_SLOTS } from '../../utils/validation';

interface PatientTrackChartProps {
  medicines: Medicine[];
  logs: MedicineLog[];
  reports: SymptomReport[];
  appointments: Appointment[];
  title?: string;
}

type ChartMode = 'daily' | 'slots' | 'risk';

function buildPastDays(count: number): { date: string; shortLabel: string }[] {
  const result: { date: string; shortLabel: string }[] = [];
  const base = new Date();
  for (let offset = count - 1; offset >= 0; offset--) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const shortLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
    result.push({
      date: `${year}-${month}-${day}`,
      shortLabel,
    });
  }
  return result;
}

export const PatientTrackChart: React.FC<PatientTrackChartProps> = ({
  medicines,
  logs,
  reports,
  appointments,
  title = 'Patient Health Track & Adherence Graph',
}) => {
  const [mode, setMode] = useState<ChartMode>('daily');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(6);

  const days = useMemo(() => buildPastDays(7), []);
  const activeMeds = medicines.filter((m) => m.active);

  const dailySeries = useMemo(() => {
    return days.map((d) => {
      const dayLogs = logs.filter((l) => l.date === d.date);
      const taken = dayLogs.filter((l) => l.status === 'taken').length;
      const missed = dayLogs.filter((l) => l.status === 'missed').length;
      const expected = Math.max(activeMeds.length, taken + missed, 1);
      const rate = taken + missed > 0 ? Math.round((taken / (taken + missed)) * 100) : 0;
      const hasLog = taken + missed > 0;
      return {
        ...d,
        taken,
        missed,
        expected,
        rate,
        hasLog,
      };
    });
  }, [days, logs, activeMeds.length]);

  const slotBreakdown = useMemo(() => {
    return TIME_SLOTS.map((slot: TimeSlot) => {
      const slotMedsCount = activeMeds.filter((m) => m.slot === slot).length;
      const slotLogs = logs.filter((l) => l.slot === slot);
      const taken = slotLogs.filter((l) => l.status === 'taken').length;
      const total = slotLogs.length;
      const rate = total > 0 ? Math.round((taken / total) * 100) : slotMedsCount > 0 ? 100 : 0;
      return {
        slot,
        medsCount: slotMedsCount,
        taken,
        total,
        rate,
      };
    });
  }, [activeMeds, logs]);

  const overallTaken = logs.filter((l) => l.status === 'taken').length;
  const overallTotal = logs.length;
  const overallAdherence = overallTotal > 0 ? Math.round((overallTaken / overallTotal) * 100) : 100;

  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - overallAdherence / 100);

  const activeDay = dailySeries[selectedDayIdx] ?? dailySeries[dailySeries.length - 1];
  const maxBarUnits = Math.max(...dailySeries.map((d) => Math.max(d.taken + d.missed, d.expected)), 2);

  // Build smooth SVG trend path across the 7 days
  const trendPoints = dailySeries.map((d, i) => {
    const x = 24 + i * 52;
    const pct = d.hasLog ? d.rate : 50;
    const y = 112 - (pct / 100) * 86;
    return { x, y, pct, hasLog: d.hasLog };
  });
  const linePath = trendPoints
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <section className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E1EEF3] dark:border-[#16263A]">
        <div>
          <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#0D9488] dark:text-[#2DD4BF]" />
            <span>{title}</span>
          </h2>
          <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
            Interactive 7-day dose graph, time-of-day completion, and risk &amp; visit tracking
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2F8FA] dark:bg-[#09111E] border border-[#D5E6EC] dark:border-[#16263A] rounded-xl self-start max-w-full overflow-x-auto">
          {(
            [
              ['daily', '7-Day Graph'],
              ['slots', 'Time Slots'],
              ['risk', 'Risk & Visits'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                mode === key
                  ? 'text-white'
                  : 'text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#CFE0F2]'
              }`}
            >
              {mode === key && (
                <motion.span
                  layoutId="patient-track-tab"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#059669] to-[#0284C7] border border-[#38BDF8]/30"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
        {/* Left Gauge: Animated Circular Adherence Score */}
        <div className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-5 flex items-center gap-4">
          <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
            <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                className="stroke-[#DCEBF0] dark:stroke-[#16283D]"
                strokeWidth="9"
              />
              <motion.circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="url(#oceanEmeraldGrad)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={{ strokeDashoffset: ringCircumference }}
                animate={{ strokeDashoffset: ringOffset }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
              <defs>
                <linearGradient id="oceanEmeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#0284C7" />
                  <stop offset="55%" stopColor="#0D9488" />
                  <stop offset="100%" stopColor="#10B981" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC] font-mono tabular-nums">
                {overallAdherence}%
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
              Overall Adherence
            </p>
            <p className="mt-1 text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC] font-mono tabular-nums">
              {overallTaken} / {overallTotal} doses
            </p>
            <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2]">
              {activeMeds.length} active prescriptions
            </p>
          </div>
        </div>

        {/* Right Interactive Visualization (3 columns wide) */}
        <div className="lg:col-span-3">
          {mode === 'daily' && (
            <div className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-[#0369A1] dark:text-[#38BDF8] font-semibold font-mono tabular-nums">
                    {activeDay.date} ({activeDay.shortLabel})
                  </span>
                  <span className="text-[#9BB5C7] dark:text-[#3A5675]">·</span>
                  <span className="text-emerald-700 dark:text-emerald-300 font-semibold font-mono tabular-nums">
                    {activeDay.taken} taken
                  </span>
                  <span className="text-[#9BB5C7] dark:text-[#3A5675]">·</span>
                  <span className="text-amber-700 dark:text-amber-300 font-semibold font-mono tabular-nums">
                    {activeDay.missed} missed
                  </span>
                </div>
                <span className="text-xs text-[#58758E] dark:text-[#7B96B2]">
                  Hover or tap any day bar to inspect
                </span>
              </div>

              {/* Interactive SVG Chart + Animated Bars */}
              <div className="relative">
                <svg
                  viewBox="0 0 380 130"
                  className="w-full h-40 overflow-visible"
                  role="img"
                  aria-label="7-day patient medication adherence graph"
                >
                  {/* Horizontal Gridlines */}
                  {[25, 65, 105].map((yPos) => (
                    <line
                      key={yPos}
                      x1="10"
                      y1={yPos}
                      x2="370"
                      y2={yPos}
                      className="stroke-[#D5E6EC] dark:stroke-[#16283D]"
                      strokeDasharray="3 4"
                    />
                  ))}

                  {/* Trend Line */}
                  <motion.path
                    d={linePath}
                    fill="none"
                    className="stroke-[#0284C7] dark:stroke-[#38BDF8]"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.9 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                  />

                  {/* Bars + Nodes per Day */}
                  {dailySeries.map((day, idx) => {
                    const x = 14 + idx * 52;
                    const barW = 20;
                    const maxH = 82;
                    const takenH = Math.max(4, (day.taken / maxBarUnits) * maxH);
                    const missedH = (day.missed / maxBarUnits) * maxH;
                    const isSelected = selectedDayIdx === idx;
                    const pt = trendPoints[idx];

                    return (
                      <g
                        key={day.date}
                        className="cursor-pointer"
                        onMouseEnter={() => setSelectedDayIdx(idx)}
                        onClick={() => setSelectedDayIdx(idx)}
                      >
                        {/* Selection backdrop */}
                        <rect
                          x={x - 6}
                          y={14}
                          width={barW + 12}
                          height={102}
                          rx={8}
                          className={
                            isSelected ? 'fill-[#0D9488]/12 dark:fill-[#2DD4BF]/12' : 'fill-transparent'
                          }
                        />

                        {/* Taken bar (Teal-Emerald) */}
                        <motion.rect
                          x={x}
                          y={112 - takenH}
                          width={barW}
                          height={day.taken > 0 ? takenH : 4}
                          rx={5}
                          className={
                            day.taken > 0
                              ? 'fill-[#0D9488] dark:fill-[#14B8A6]'
                              : 'fill-[#CFE2E9] dark:fill-[#16283D]'
                          }
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          style={{ transformOrigin: `${x + barW / 2}px 112px` }}
                          transition={{ duration: 0.45, delay: idx * 0.05 }}
                        />

                        {/* Missed stack (Amber Coral) */}
                        {day.missed > 0 && (
                          <motion.rect
                            x={x}
                            y={112 - takenH - missedH - 2}
                            width={barW}
                            height={missedH}
                            rx={4}
                            fill="#F59E0B"
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            style={{ transformOrigin: `${x + barW / 2}px ${112 - takenH}px` }}
                            transition={{ duration: 0.45, delay: idx * 0.05 + 0.08 }}
                          />
                        )}

                        {/* Trend node */}
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isSelected ? 5 : 3.5}
                          className={`stroke-[#F5FAFC] dark:stroke-[#09111E] ${
                            isSelected
                              ? 'fill-[#059669] dark:fill-[#34D399]'
                              : 'fill-[#0284C7] dark:fill-[#7DD3FC]'
                          }`}
                          strokeWidth="2"
                        />

                        {/* Day label */}
                        <text
                          x={x + barW / 2}
                          y={127}
                          textAnchor="middle"
                          fontSize="10"
                          className={
                            isSelected
                              ? 'fill-[#0F2438] dark:fill-[#F0F6FC]'
                              : 'fill-[#58758E] dark:fill-[#7B96B2]'
                          }
                          fontWeight={isSelected ? '700' : '500'}
                        >
                          {day.shortLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {mode === 'slots' && (
            <div className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {slotBreakdown.map((item, idx) => (
                <div key={item.slot} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F2438] dark:text-[#F0F6FC] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                      {item.slot}
                    </span>
                    <span className="font-mono text-[#35536D] dark:text-[#B6CBE0] tabular-nums">
                      {item.rate}% · {item.medsCount} active
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#DCEBF0] dark:bg-[#16283D] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#10B981]"
                      initial={{ width: 0 }}
                      animate={{ width: `${item.rate}%` }}
                      transition={{ duration: 0.55, delay: idx * 0.07 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {mode === 'risk' && (
            <div className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#58758E] dark:text-[#7B96B2] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span>Symptom Reports</span>
                </p>
                <p className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC] font-mono tabular-nums">
                  {reports.length}
                </p>
                <p className="text-xs text-[#35536D] dark:text-[#B6CBE0]">
                  Latest: {reports[0]?.riskLevel || 'Not assessed'}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">Doctor Approved Visits</p>
                <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                  {appointments.filter((a) => a.status === 'Approved').length}
                </p>
                <p className="text-xs text-[#35536D] dark:text-[#B6CBE0]">
                  {appointments.filter((a) => a.status === 'Rescheduled').length} shifted timing
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">Pending / Urgent Visits</p>
                <p className="text-xl font-bold text-[#0284C7] dark:text-[#38BDF8] font-mono tabular-nums">
                  {
                    appointments.filter(
                      (a) => a.status === 'Scheduled' || a.status === 'Urgent Pending'
                    ).length
                  }
                </p>
                <p className="text-xs text-[#35536D] dark:text-[#B6CBE0]">
                  {appointments.filter((a) => a.status === 'Completed').length} completed
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
