export type UserRole = 'patient' | 'doctor';

export type TimeSlot = 'Morning' | 'Afternoon' | 'Evening' | 'Bedtime';

export type SymptomSeverity = 'Mild' | 'Moderate' | 'Severe';

export type UrgencyLevel = 'routine' | 'prompt' | 'urgent';

export type RiskLevel = 'Low Risk' | 'Moderate Risk' | 'High Risk' | 'Emergency Risk';

export type MedicineStatus = 'taken' | 'missed';

export type AppointmentStatus =
  | 'Scheduled'
  | 'Approved'
  | 'Rescheduled'
  | 'Urgent Pending'
  | 'Completed'
  | 'Cancelled';

export type AppLanguage = 'en' | 'hi';

export type AppTheme = 'light' | 'dark';

export type ActiveTab =
  | 'dashboard'
  | 'symptom-checker'
  | 'doctor-prep'
  | 'medicine-tracker'
  | 'hospitals-appointments'
  | 'video-doctor'
  | 'disease-awareness'
  | 'ai-chat'
  | 'health-history'
  | 'doctor-panel';

export interface PatientProfile {
  uid: string;
  displayName: string;
  email: string;
  age: number;
  gender: string;
  city: string;
  phone: string;
  primaryDoctor: string;
  careSummary: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Medicine {
  id: string;
  patientId: string;
  name: string;
  dosage: string;
  slot: TimeSlot;
  scheduledTime: string;
  instructions: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface MedicineLog {
  id: string;
  patientId: string;
  medicineId: string;
  medicineName: string;
  dosage: string;
  slot: TimeSlot;
  date: string; // YYYY-MM-DD
  status: MedicineStatus;
  loggedAt?: string;
}

export interface SymptomAnalysisResult {
  symptomSummary: string;
  riskLevel: RiskLevel;
  riskRationale: string;
  recommendedSpecialist: string;
  recommendedAppointmentWindow: string;
  referralSuggestions: string[];
  missingInformation: string[];
  uncertainDetails: string[];
  doctorQuestions: string[];
  urgentWarningSigns: string[];
  urgencyLevel: UrgencyLevel;
  safetyDisclaimer: string;
}

export interface SymptomReport extends SymptomAnalysisResult {
  id: string;
  patientId: string;
  symptoms: string;
  duration: string;
  severity: SymptomSeverity;
  additionalDetails: string;
  date: string; // YYYY-MM-DD
  createdAt?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  hospitalOrClinic: string;
  specialistType: string;
  riskLevel: RiskLevel;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string;
  status: AppointmentStatus;
  notes: string;
  relatedReportId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DoctorSuggestion {
  id: string;
  patientId: string;
  title: string;
  suggestionText: string;
  nextSteps: string;
  followUpWindow: string;
  doctorName: string;
  doctorEmail: string;
  relatedReportId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NearbyHospitalPlace {
  title: string;
  uri: string;
  snippet?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface DiseaseAwarenessResult {
  conditionName: string;
  overview: string;
  howItSpreadsOrCauses: string;
  commonSigns: string[];
  preventionSteps: string[];
  mythsVsFacts: { myth: string; fact: string }[];
  whenToSeeDoctor: string[];
  selfCareSupport: string[];
  safetyDisclaimer: string;
}
