import type { AppointmentStatus, RiskLevel, SymptomSeverity, TimeSlot } from '../types';

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  ID_MAX: 128,
  PATIENT_NAME_MAX: 120,
  EMAIL_MAX: 160,
  GENDER_MAX: 40,
  CITY_MAX: 120,
  PHONE_MAX: 40,
  PRIMARY_DOCTOR_MAX: 120,
  CARE_SUMMARY_MAX: 500,
  MED_NAME_MAX: 120,
  MED_DOSAGE_MAX: 120,
  MED_TIME_MAX: 40,
  MED_INSTRUCTIONS_MAX: 300,
  SYMPTOMS_MIN: 2,
  SYMPTOMS_MAX: 1500,
  DURATION_MAX: 120,
  DETAILS_MAX: 1500,
  HOSPITAL_MAX: 160,
  SPECIALIST_MAX: 120,
  APPT_NOTES_MAX: 500,
  SUGGESTION_TITLE_MAX: 160,
  SUGGESTION_TEXT_MAX: 2500,
  SUGGESTION_NEXT_STEPS_MAX: 1000,
  SUGGESTION_FOLLOWUP_MAX: 120,
} as const;

export const TIME_SLOTS: TimeSlot[] = ['Morning', 'Afternoon', 'Evening', 'Bedtime'];

export const SEVERITY_LEVELS: SymptomSeverity[] = ['Mild', 'Moderate', 'Severe'];

export const RISK_LEVELS: RiskLevel[] = [
  'Low Risk',
  'Moderate Risk',
  'High Risk',
  'Emergency Risk',
];

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'Scheduled',
  'Approved',
  'Rescheduled',
  'Urgent Pending',
  'Completed',
  'Cancelled',
];

export const SLOT_DEFAULT_TIMES: Record<TimeSlot, string> = {
  Morning: '8:00 AM',
  Afternoon: '1:00 PM',
  Evening: '6:30 PM',
  Bedtime: '9:30 PM',
};

export function todayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, VALIDATION_LIMITS.ID_MAX);
  return cleaned || `id_${Date.now()}`;
}

export function sanitizeExternalHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatClientErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error) || !err.message) return fallback;
  const msg = err.message.trim();
  if (msg.startsWith('{')) {
    try {
      const parsed = JSON.parse(msg) as { error?: string; path?: string };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        if (parsed.error.toLowerCase().includes('permission')) {
          return 'Permission denied while accessing cloud records. Please make sure you are signed in with the right account.';
        }
        return parsed.error.trim();
      }
    } catch {
      // Fallback to raw message
    }
  }
  return msg;
}

export function validateProfileInput(input: {
  displayName: string;
  age: number;
  city: string;
  primaryDoctor: string;
  careSummary: string;
}): string | null {
  const name = input.displayName.trim();
  if (name.length < 1 || name.length > VALIDATION_LIMITS.PATIENT_NAME_MAX) {
    return `Full name must be between 1 and ${VALIDATION_LIMITS.PATIENT_NAME_MAX} characters.`;
  }
  if (!Number.isInteger(input.age) || input.age < 0 || input.age > 130) {
    return 'Please enter a valid age between 0 and 130.';
  }
  if (input.city.trim().length > VALIDATION_LIMITS.CITY_MAX) {
    return `City must be ${VALIDATION_LIMITS.CITY_MAX} characters or fewer.`;
  }
  if (input.primaryDoctor.trim().length > VALIDATION_LIMITS.PRIMARY_DOCTOR_MAX) {
    return `Primary doctor must be ${VALIDATION_LIMITS.PRIMARY_DOCTOR_MAX} characters or fewer.`;
  }
  if (input.careSummary.trim().length > VALIDATION_LIMITS.CARE_SUMMARY_MAX) {
    return `Personal care notes must be ${VALIDATION_LIMITS.CARE_SUMMARY_MAX} characters or fewer.`;
  }
  return null;
}

export function validateMedicineInput(input: {
  name: string;
  dosage: string;
  scheduledTime: string;
  instructions: string;
}): string | null {
  const name = input.name.trim();
  const dosage = input.dosage.trim();
  const scheduledTime = input.scheduledTime.trim();
  const instructions = input.instructions.trim();

  if (name.length < 1 || name.length > VALIDATION_LIMITS.MED_NAME_MAX) {
    return `Medicine name must be between 1 and ${VALIDATION_LIMITS.MED_NAME_MAX} characters.`;
  }
  if (dosage.length < 1 || dosage.length > VALIDATION_LIMITS.MED_DOSAGE_MAX) {
    return `Prescribed dosage must be between 1 and ${VALIDATION_LIMITS.MED_DOSAGE_MAX} characters.`;
  }
  if (scheduledTime.length < 1 || scheduledTime.length > VALIDATION_LIMITS.MED_TIME_MAX) {
    return `Scheduled time must be between 1 and ${VALIDATION_LIMITS.MED_TIME_MAX} characters.`;
  }
  if (instructions.length > VALIDATION_LIMITS.MED_INSTRUCTIONS_MAX) {
    return `Instructions must be ${VALIDATION_LIMITS.MED_INSTRUCTIONS_MAX} characters or fewer.`;
  }
  return null;
}

export function validateSymptomInput(input: {
  symptoms: string;
  duration: string;
  additionalDetails: string;
}): string | null {
  const symptoms = input.symptoms.trim();
  const duration = input.duration.trim();
  const details = input.additionalDetails.trim();

  if (symptoms.length < VALIDATION_LIMITS.SYMPTOMS_MIN || symptoms.length > VALIDATION_LIMITS.SYMPTOMS_MAX) {
    return `Please describe your symptoms (${VALIDATION_LIMITS.SYMPTOMS_MIN}–${VALIDATION_LIMITS.SYMPTOMS_MAX} characters).`;
  }
  if (duration.length < 1 || duration.length > VALIDATION_LIMITS.DURATION_MAX) {
    return `Please enter how long symptoms have lasted (1–${VALIDATION_LIMITS.DURATION_MAX} characters).`;
  }
  if (details.length > VALIDATION_LIMITS.DETAILS_MAX) {
    return `Additional details must be ${VALIDATION_LIMITS.DETAILS_MAX} characters or fewer.`;
  }
  return null;
}

export function validateAppointmentInput(input: {
  hospitalOrClinic: string;
  specialistType: string;
  appointmentDate: string;
  appointmentTime: string;
  notes: string;
}): string | null {
  if (input.hospitalOrClinic.trim().length < 1 || input.hospitalOrClinic.trim().length > VALIDATION_LIMITS.HOSPITAL_MAX) {
    return `Hospital or clinic name must be 1–${VALIDATION_LIMITS.HOSPITAL_MAX} characters.`;
  }
  if (input.specialistType.trim().length < 1 || input.specialistType.trim().length > VALIDATION_LIMITS.SPECIALIST_MAX) {
    return `Doctor or specialist type must be 1–${VALIDATION_LIMITS.SPECIALIST_MAX} characters.`;
  }
  if (!VALIDATION_LIMITS.DATE_PATTERN.test(input.appointmentDate.trim())) {
    return 'Please select a valid appointment date (YYYY-MM-DD).';
  }
  if (input.appointmentTime.trim().length < 1 || input.appointmentTime.trim().length > VALIDATION_LIMITS.MED_TIME_MAX) {
    return `Appointment time must be 1–${VALIDATION_LIMITS.MED_TIME_MAX} characters.`;
  }
  if (input.notes.trim().length > VALIDATION_LIMITS.APPT_NOTES_MAX) {
    return `Notes must be ${VALIDATION_LIMITS.APPT_NOTES_MAX} characters or fewer.`;
  }
  return null;
}

export function validateSuggestionInput(input: {
  title: string;
  suggestionText: string;
  nextSteps: string;
  followUpWindow: string;
}): string | null {
  const title = input.title.trim();
  const text = input.suggestionText.trim();
  const nextSteps = input.nextSteps.trim();
  const followUp = input.followUpWindow.trim();

  if (title.length < 1 || title.length > VALIDATION_LIMITS.SUGGESTION_TITLE_MAX) {
    return `Suggestion title must be between 1 and ${VALIDATION_LIMITS.SUGGESTION_TITLE_MAX} characters.`;
  }
  if (text.length < 1 || text.length > VALIDATION_LIMITS.SUGGESTION_TEXT_MAX) {
    return `Suggestion guidance must be between 1 and ${VALIDATION_LIMITS.SUGGESTION_TEXT_MAX} characters.`;
  }
  if (nextSteps.length > VALIDATION_LIMITS.SUGGESTION_NEXT_STEPS_MAX) {
    return `Next steps must be ${VALIDATION_LIMITS.SUGGESTION_NEXT_STEPS_MAX} characters or fewer.`;
  }
  if (followUp.length > VALIDATION_LIMITS.SUGGESTION_FOLLOWUP_MAX) {
    return `Follow-up timing must be ${VALIDATION_LIMITS.SUGGESTION_FOLLOWUP_MAX} characters or fewer.`;
  }
  return null;
}
