import type {
  Appointment,
  DoctorSuggestion,
  Medicine,
  MedicineLog,
  PatientProfile,
  SymptomReport,
} from '../types';
import { todayDateString } from '../utils/validation';

function daysAgoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function daysAheadDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface DemoPatientBundle {
  profile: PatientProfile;
  medicines: Medicine[];
  logs: MedicineLog[];
  reports: SymptomReport[];
  appointments: Appointment[];
  suggestions: DoctorSuggestion[];
}

export function createInitialDemoDataset(): Record<string, DemoPatientBundle> {
  const today = todayDateString();
  const yesterday = daysAgoDate(1);
  const twoDaysAgo = daysAgoDate(2);
  const fourDaysAgo = daysAgoDate(4);
  const inThreeDays = daysAheadDate(3);
  const inSevenDays = daysAheadDate(7);

  return {
    demo_elena: {
      profile: {
        uid: 'demo_elena',
        displayName: 'Elena Vance',
        email: 'elena.vance@example.org',
        age: 54,
        gender: 'Female',
        city: 'San Francisco, CA',
        phone: '(415) 555-0142',
        primaryDoctor: 'Dr. Hannah Morales, MD',
        careSummary: 'Managing mild hypertension and seasonal allergies. No known penicillin allergy.',
      },
      medicines: [
        {
          id: 'med_elena_1',
          patientId: 'demo_elena',
          name: 'Lisinopril',
          dosage: '10 mg tablet (1 tablet by mouth)',
          slot: 'Morning',
          scheduledTime: '8:00 AM',
          instructions: 'Take once daily with a glass of water.',
          active: true,
        },
        {
          id: 'med_elena_2',
          patientId: 'demo_elena',
          name: 'Vitamin D3',
          dosage: '1,000 IU softgel (1 capsule)',
          slot: 'Afternoon',
          scheduledTime: '1:00 PM',
          instructions: 'Take with lunch for better absorption.',
          active: true,
        },
        {
          id: 'med_elena_3',
          patientId: 'demo_elena',
          name: 'Cetirizine',
          dosage: '10 mg tablet (1 tablet)',
          slot: 'Evening',
          scheduledTime: '6:30 PM',
          instructions: 'Take in the evening if seasonal allergy symptoms persist.',
          active: true,
        },
        {
          id: 'med_elena_4',
          patientId: 'demo_elena',
          name: 'Atorvastatin',
          dosage: '20 mg tablet (1 tablet by mouth)',
          slot: 'Bedtime',
          scheduledTime: '9:30 PM',
          instructions: 'Take nightly before sleep as prescribed.',
          active: true,
        },
      ],
      logs: [
        {
          id: `med_elena_1_${today}`,
          patientId: 'demo_elena',
          medicineId: 'med_elena_1',
          medicineName: 'Lisinopril',
          dosage: '10 mg tablet (1 tablet by mouth)',
          slot: 'Morning',
          date: today,
          status: 'taken',
        },
        {
          id: `med_elena_1_${yesterday}`,
          patientId: 'demo_elena',
          medicineId: 'med_elena_1',
          medicineName: 'Lisinopril',
          dosage: '10 mg tablet (1 tablet by mouth)',
          slot: 'Morning',
          date: yesterday,
          status: 'taken',
        },
        {
          id: `med_elena_2_${yesterday}`,
          patientId: 'demo_elena',
          medicineId: 'med_elena_2',
          medicineName: 'Vitamin D3',
          dosage: '1,000 IU softgel (1 capsule)',
          slot: 'Afternoon',
          date: yesterday,
          status: 'taken',
        },
        {
          id: `med_elena_3_${yesterday}`,
          patientId: 'demo_elena',
          medicineId: 'med_elena_3',
          medicineName: 'Cetirizine',
          dosage: '10 mg tablet (1 tablet)',
          slot: 'Evening',
          date: yesterday,
          status: 'missed',
        },
        {
          id: `med_elena_4_${yesterday}`,
          patientId: 'demo_elena',
          medicineId: 'med_elena_4',
          medicineName: 'Atorvastatin',
          dosage: '20 mg tablet (1 tablet by mouth)',
          slot: 'Bedtime',
          date: yesterday,
          status: 'taken',
        },
        {
          id: `med_elena_1_${twoDaysAgo}`,
          patientId: 'demo_elena',
          medicineId: 'med_elena_1',
          medicineName: 'Lisinopril',
          dosage: '10 mg tablet (1 tablet by mouth)',
          slot: 'Morning',
          date: twoDaysAgo,
          status: 'taken',
        },
      ],
      reports: [
        {
          id: 'rep_elena_1',
          patientId: 'demo_elena',
          symptoms: 'Mild lightheadedness when standing up quickly in the morning and dry cough at night.',
          duration: '4 days',
          severity: 'Moderate',
          additionalDetails: 'Happens mostly right after waking up. No chest pain or fever.',
          date: yesterday,
          symptomSummary:
            'Patient reports mild morning lightheadedness when standing quickly and a dry nighttime cough lasting 4 days at moderate severity, without chest pain or fever.',
          riskLevel: 'Moderate Risk',
          riskRationale:
            'Moderate severity symptoms persisting for 4 days in an adult age 54 warrant timely primary care review, though no immediate chest pain or fever was reported.',
          recommendedSpecialist: 'Primary Care Physician',
          recommendedAppointmentWindow: 'Schedule clinic visit within 2–4 days',
          referralSuggestions: [
            'Book a timely follow-up with your Primary Care Physician to review blood pressure and dry cough.',
            'Bring a 3-day morning blood pressure log if you have a home cuff.',
            'Visit an Urgent Care Clinic sooner if dizziness worsens or affects balance.',
          ],
          missingInformation: [
            'Recent home blood pressure readings (sitting vs. standing)',
            'Whether the dry cough disrupts sleep or occurs during the day',
            'Daily water and fluid intake habits',
          ],
          uncertainDetails: [
            'Exact timing of lightheadedness relative to taking morning medication',
            'Whether symptoms improved or worsened over the 4 days',
          ],
          doctorQuestions: [
            'Could my morning lightheadedness be related to blood pressure changes when standing?',
            'Should I check and log my blood pressure before and after getting out of bed?',
            'Is this persistent dry cough something we should evaluate alongside my current prescriptions?',
            'What home measurements should I bring to my follow-up visit?',
            'Are there specific warning signs that mean I should be seen sooner?',
          ],
          urgentWarningSigns: [
            'Fainting or losing consciousness even briefly',
            'Chest pain, tightness, or sudden shortness of breath',
            'Swelling of the lips, tongue, face, or throat',
            'Sudden weakness, slurred speech, or severe confusion',
          ],
          urgencyLevel: 'prompt',
          safetyDisclaimer:
            'This summary organizes your notes for your doctor visit. It is not a medical diagnosis or treatment plan.',
        },
      ],
      appointments: [
        {
          id: 'appt_elena_1',
          patientId: 'demo_elena',
          hospitalOrClinic: 'Bayview Primary Care Clinic',
          specialistType: 'Primary Care Physician (Dr. Hannah Morales)',
          riskLevel: 'Moderate Risk',
          appointmentDate: inThreeDays,
          appointmentTime: '10:30 AM',
          status: 'Scheduled',
          notes: 'Bring printed Doctor Visit Brief and morning blood pressure readings.',
          relatedReportId: 'rep_elena_1',
          createdAt: today,
          updatedAt: today,
        },
      ],
      suggestions: [
        {
          id: 'sug_elena_1',
          patientId: 'demo_elena',
          title: 'Pre-Visit Blood Pressure Log & Hydration Check',
          suggestionText:
            'Thank you for tracking your morning lightheadedness and dry cough clearly. Before our appointment this week, please keep taking your current prescriptions exactly as labeled and jot down your morning blood pressure reading while seated if you have a home cuff.',
          nextSteps:
            '1. Sit on the edge of the bed for 30 seconds before standing.\n2. Record morning blood pressure for 3 days if a cuff is available.\n3. Note whether the cough occurs mostly lying down.',
          followUpWindow: 'Review at upcoming clinic visit (within 3–5 days)',
          doctorName: 'Dr. Hannah Morales, MD',
          doctorEmail: 'dr.morales@medimate-clinic.example',
          relatedReportId: 'rep_elena_1',
          updatedAt: today,
        },
      ],
    },
    demo_marcus: {
      profile: {
        uid: 'demo_marcus',
        displayName: 'Marcus Chen',
        email: 'marcus.chen@example.org',
        age: 41,
        gender: 'Male',
        city: 'Oakland, CA',
        phone: '(510) 555-0188',
        primaryDoctor: 'Dr. Hannah Morales, MD',
        careSummary: 'Tracking type 2 diabetes daily oral medication and occasional tension headaches.',
      },
      medicines: [
        {
          id: 'med_marcus_1',
          patientId: 'demo_marcus',
          name: 'Metformin',
          dosage: '500 mg extended-release tablet (1 tablet)',
          slot: 'Morning',
          scheduledTime: '8:30 AM',
          instructions: 'Take with breakfast.',
          active: true,
        },
        {
          id: 'med_marcus_2',
          patientId: 'demo_marcus',
          name: 'Metformin',
          dosage: '500 mg extended-release tablet (1 tablet)',
          slot: 'Evening',
          scheduledTime: '7:00 PM',
          instructions: 'Take with dinner.',
          active: true,
        },
      ],
      logs: [
        {
          id: `med_marcus_1_${today}`,
          patientId: 'demo_marcus',
          medicineId: 'med_marcus_1',
          medicineName: 'Metformin',
          dosage: '500 mg extended-release tablet (1 tablet)',
          slot: 'Morning',
          date: today,
          status: 'taken',
        },
        {
          id: `med_marcus_2_${yesterday}`,
          patientId: 'demo_marcus',
          medicineId: 'med_marcus_2',
          medicineName: 'Metformin',
          dosage: '500 mg extended-release tablet (1 tablet)',
          slot: 'Evening',
          date: yesterday,
          status: 'taken',
        },
      ],
      reports: [
        {
          id: 'rep_marcus_1',
          patientId: 'demo_marcus',
          symptoms: 'Afternoon tension headache behind both eyes and mild fatigue after lunch.',
          duration: '2 days',
          severity: 'Mild',
          additionalDetails: 'Working long hours on screens; no vision loss or nausea.',
          date: twoDaysAgo,
          symptomSummary:
            'Patient reports mild afternoon headaches behind the eyes with post-lunch fatigue over 2 days during heavy screen use, without nausea or vision loss.',
          riskLevel: 'Low Risk',
          riskRationale:
            'Mild symptoms of short 2-day duration without neurological red flags suggest routine clinic follow-up.',
          recommendedSpecialist: 'Primary Care Physician',
          recommendedAppointmentWindow: 'Routine follow-up within 1–2 weeks',
          referralSuggestions: [
            'Discuss post-lunch fatigue at your routine Primary Care checkup.',
            'Consider an annual eye exam if screen-related eye strain continues.',
          ],
          missingInformation: [
            'Recent blood sugar readings during afternoon fatigue episodes',
            'Average daily sleep duration and caffeine intake',
          ],
          uncertainDetails: ['Exact onset time relative to meals'],
          doctorQuestions: [
            'Could afternoon fatigue relate to post-meal blood sugar swings?',
            'Would checking a 2-hour post-lunch glucose log help clarify this?',
            'Are there vision or ergonomic checks you recommend during annual follow-up?',
            'Should I track headache timing for a full week before our visit?',
            'What headache symptoms would mean I should contact the clinic urgently?',
          ],
          urgentWarningSigns: [
            'Sudden severe "thunderclap" headache',
            'Blurry or double vision, weakness, or numbness',
            'High fever with stiff neck or confusion',
          ],
          urgencyLevel: 'routine',
          safetyDisclaimer:
            'This summary organizes your notes for your doctor visit. It is not a medical diagnosis or treatment plan.',
        },
      ],
      appointments: [
        {
          id: 'appt_marcus_1',
          patientId: 'demo_marcus',
          hospitalOrClinic: 'East Bay Medical Associates',
          specialistType: 'Primary Care / Diabetes Follow-Up',
          riskLevel: 'Low Risk',
          appointmentDate: inSevenDays,
          appointmentTime: '2:15 PM',
          status: 'Scheduled',
          notes: 'Routine checkup; bring glucose log.',
          relatedReportId: 'rep_marcus_1',
          createdAt: today,
          updatedAt: today,
        },
      ],
      suggestions: [],
    },
    demo_priya: {
      profile: {
        uid: 'demo_priya',
        displayName: 'Priya Patel',
        email: 'priya.patel@example.org',
        age: 67,
        gender: 'Female',
        city: 'San Jose, CA',
        phone: '(408) 555-0195',
        primaryDoctor: 'Dr. Hannah Morales, MD',
        careSummary: 'Managing hypothyroidism and knee osteoarthritis. Uses pill organizer.',
      },
      medicines: [
        {
          id: 'med_priya_1',
          patientId: 'demo_priya',
          name: 'Levothyroxine',
          dosage: '50 mcg tablet (1 tablet by mouth)',
          slot: 'Morning',
          scheduledTime: '7:00 AM',
          instructions: 'Take on an empty stomach 30–60 minutes before breakfast.',
          active: true,
        },
        {
          id: 'med_priya_2',
          patientId: 'demo_priya',
          name: 'Calcium Citrate',
          dosage: '500 mg tablet (1 tablet)',
          slot: 'Afternoon',
          scheduledTime: '1:30 PM',
          instructions: 'Keep spaced at least 4 hours after morning thyroid tablet.',
          active: true,
        },
      ],
      logs: [
        {
          id: `med_priya_1_${today}`,
          patientId: 'demo_priya',
          medicineId: 'med_priya_1',
          medicineName: 'Levothyroxine',
          dosage: '50 mcg tablet (1 tablet by mouth)',
          slot: 'Morning',
          date: today,
          status: 'taken',
        },
        {
          id: `med_priya_1_${fourDaysAgo}`,
          patientId: 'demo_priya',
          medicineId: 'med_priya_1',
          medicineName: 'Levothyroxine',
          dosage: '50 mcg tablet (1 tablet by mouth)',
          slot: 'Morning',
          date: fourDaysAgo,
          status: 'missed',
        },
      ],
      reports: [],
      appointments: [],
      suggestions: [
        {
          id: 'sug_priya_1',
          patientId: 'demo_priya',
          title: 'Spacing Thyroid & Calcium Tablets',
          suggestionText:
            'Great job keeping your afternoon calcium tablet well spaced from your 7:00 AM morning schedule. Continue using your morning alarm so thyroid absorption stays consistent before your next lab check.',
          nextSteps:
            'Continue current schedule and bring your pill organizer to your next checkup.',
          followUpWindow: 'Routine 4-week lab review',
          doctorName: 'Dr. Hannah Morales, MD',
          doctorEmail: 'dr.morales@medimate-clinic.example',
          relatedReportId: '',
          updatedAt: fourDaysAgo,
        },
      ],
    },
  };
}
