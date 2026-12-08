import type {
  Appointment,
  AppointmentStatus,
  DoctorSuggestion,
  Medicine,
  MedicineLog,
  PatientProfile,
  RiskLevel,
  SymptomReport,
} from '../../types';

export interface PatientRecordBundle {
  profile: PatientProfile;
  medicines: Medicine[];
  logs: MedicineLog[];
  reports: SymptomReport[];
  appointments: Appointment[];
  suggestions: DoctorSuggestion[];
}

export function apptStatusClass(status: AppointmentStatus): string {
  switch (status) {
    case 'Approved':
      return 'text-emerald-700 dark:text-emerald-300';
    case 'Rescheduled':
      return 'text-amber-700 dark:text-amber-300';
    case 'Urgent Pending':
      return 'text-rose-700 dark:text-rose-300';
    case 'Completed':
      return 'text-[#0F766E] dark:text-[#2DD4BF]';
    case 'Cancelled':
      return 'text-[#58758E] dark:text-[#7B96B2]';
    default:
      return 'text-sky-700 dark:text-sky-300';
  }
}

export function riskTextColor(risk: RiskLevel): string {
  if (risk === 'Emergency Risk' || risk === 'High Risk') return 'text-rose-700 dark:text-rose-300';
  if (risk === 'Moderate Risk') return 'text-amber-700 dark:text-amber-300';
  return 'text-emerald-700 dark:text-emerald-300';
}
