import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { ADMIN_EMAIL, auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  Appointment,
  AppointmentStatus,
  DoctorSuggestion,
  Medicine,
  MedicineLog,
  MedicineStatus,
  PatientProfile,
  RiskLevel,
  SymptomReport,
} from '../types';
import { sanitizeId, todayDateString, VALIDATION_LIMITS } from '../utils/validation';

function mapTimestamp(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (
    typeof val === 'object' &&
    val !== null &&
    'toDate' in val &&
    typeof (val as { toDate: () => Date }).toDate === 'function'
  ) {
    return (val as { toDate: () => Date }).toDate().toISOString().slice(0, 10);
  }
  return undefined;
}

export async function checkIsVerifiedAdmin(
  uid: string,
  email: string | null | undefined
): Promise<boolean> {
  if (
    email &&
    email.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    auth.currentUser?.emailVerified !== false
  ) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function ensurePatientProfile(profile: {
  uid: string;
  displayName: string;
  email: string;
}): Promise<PatientProfile> {
  const path = `patients/${profile.uid}`;
  try {
    const ref = doc(db, 'patients', profile.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || profile.uid),
        displayName: String(data.displayName || profile.displayName),
        email: String(data.email || profile.email),
        age: typeof data.age === 'number' ? data.age : 35,
        gender: String(data.gender || ''),
        city: String(data.city || ''),
        phone: String(data.phone || ''),
        primaryDoctor: String(data.primaryDoctor || 'Dr. Hannah Morales, MD'),
        careSummary: String(data.careSummary || ''),
        createdAt: mapTimestamp(data.createdAt),
        updatedAt: mapTimestamp(data.updatedAt),
      };
    }

    const newProfile = {
      uid: sanitizeId(profile.uid),
      displayName: (profile.displayName || 'Patient').slice(0, VALIDATION_LIMITS.PATIENT_NAME_MAX),
      email: (profile.email || '').slice(0, VALIDATION_LIMITS.EMAIL_MAX),
      age: 35,
      gender: '',
      city: '',
      phone: '',
      primaryDoctor: 'Dr. Hannah Morales, MD',
      careSummary: 'Personal cloud profile synced with MediMate AI.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    return {
      uid: newProfile.uid,
      displayName: newProfile.displayName,
      email: newProfile.email,
      age: newProfile.age,
      gender: '',
      city: '',
      phone: '',
      primaryDoctor: newProfile.primaryDoctor,
      careSummary: newProfile.careSummary,
      createdAt: todayDateString(),
      updatedAt: todayDateString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updatePatientProfileInFirestore(
  patientId: string,
  updates: {
    displayName: string;
    age: number;
    gender: string;
    city: string;
    phone: string;
    primaryDoctor: string;
    careSummary: string;
  }
): Promise<void> {
  const safePatientId = sanitizeId(patientId);
  const path = `patients/${safePatientId}`;
  try {
    await updateDoc(doc(db, 'patients', safePatientId), {
      displayName: updates.displayName.trim().slice(0, VALIDATION_LIMITS.PATIENT_NAME_MAX),
      age: Math.max(0, Math.min(130, Math.round(updates.age))),
      gender: updates.gender.trim().slice(0, VALIDATION_LIMITS.GENDER_MAX),
      city: updates.city.trim().slice(0, VALIDATION_LIMITS.CITY_MAX),
      phone: updates.phone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX),
      primaryDoctor: updates.primaryDoctor.trim().slice(0, VALIDATION_LIMITS.PRIMARY_DOCTOR_MAX),
      careSummary: updates.careSummary.trim().slice(0, VALIDATION_LIMITS.CARE_SUMMARY_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPatientData(patientId: string): Promise<{
  profile: PatientProfile | null;
  medicines: Medicine[];
  logs: MedicineLog[];
  reports: SymptomReport[];
  appointments: Appointment[];
  suggestions: DoctorSuggestion[];
}> {
  const safePatientId = sanitizeId(patientId);

  let profile: PatientProfile | null = null;
  try {
    const pSnap = await getDoc(doc(db, 'patients', safePatientId));
    if (pSnap.exists()) {
      const d = pSnap.data();
      profile = {
        uid: String(d.uid || safePatientId),
        displayName: String(d.displayName || 'Patient'),
        email: String(d.email || ''),
        age: typeof d.age === 'number' ? d.age : 35,
        gender: String(d.gender || ''),
        city: String(d.city || ''),
        phone: String(d.phone || ''),
        primaryDoctor: String(d.primaryDoctor || 'Dr. Hannah Morales, MD'),
        careSummary: String(d.careSummary || ''),
        createdAt: mapTimestamp(d.createdAt),
        updatedAt: mapTimestamp(d.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `patients/${safePatientId}`);
  }

  let medicines: Medicine[] = [];
  const medsPath = `patients/${safePatientId}/medicines`;
  try {
    const q = query(collection(db, 'patients', safePatientId, 'medicines'), limit(50));
    const snap = await getDocs(q);
    medicines = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        patientId: String(d.patientId || safePatientId),
        name: String(d.name || ''),
        dosage: String(d.dosage || ''),
        slot: d.slot,
        scheduledTime: String(d.scheduledTime || ''),
        instructions: String(d.instructions || ''),
        active: Boolean(d.active),
        createdAt: mapTimestamp(d.createdAt),
        updatedAt: mapTimestamp(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, medsPath);
  }

  let logs: MedicineLog[] = [];
  const logsPath = `patients/${safePatientId}/medicineLogs`;
  try {
    const q = query(
      collection(db, 'patients', safePatientId, 'medicineLogs'),
      orderBy('date', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    logs = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        patientId: String(d.patientId || safePatientId),
        medicineId: String(d.medicineId || ''),
        medicineName: String(d.medicineName || ''),
        dosage: String(d.dosage || ''),
        slot: d.slot,
        date: String(d.date || ''),
        status: d.status,
        loggedAt: mapTimestamp(d.loggedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, logsPath);
  }

  let reports: SymptomReport[] = [];
  const reportsPath = `patients/${safePatientId}/symptomReports`;
  try {
    const q = query(
      collection(db, 'patients', safePatientId, 'symptomReports'),
      orderBy('date', 'desc'),
      limit(50)
    );
    const snap = await getDocs(q);
    reports = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        patientId: String(d.patientId || safePatientId),
        symptoms: String(d.symptoms || ''),
        duration: String(d.duration || ''),
        severity: d.severity,
        additionalDetails: String(d.additionalDetails || ''),
        date: String(d.date || ''),
        symptomSummary: String(d.symptomSummary || ''),
        riskLevel: (d.riskLevel as RiskLevel) || 'Low Risk',
        riskRationale: String(d.riskRationale || ''),
        recommendedSpecialist: String(d.recommendedSpecialist || 'Primary Care Physician'),
        recommendedAppointmentWindow: String(d.recommendedAppointmentWindow || ''),
        referralSuggestions: Array.isArray(d.referralSuggestions) ? d.referralSuggestions : [],
        missingInformation: Array.isArray(d.missingInformation) ? d.missingInformation : [],
        uncertainDetails: Array.isArray(d.uncertainDetails) ? d.uncertainDetails : [],
        doctorQuestions: Array.isArray(d.doctorQuestions) ? d.doctorQuestions : [],
        urgentWarningSigns: Array.isArray(d.urgentWarningSigns) ? d.urgentWarningSigns : [],
        urgencyLevel: d.urgencyLevel,
        safetyDisclaimer: String(d.safetyDisclaimer || ''),
        createdAt: mapTimestamp(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, reportsPath);
  }

  let appointments: Appointment[] = [];
  const apptsPath = `patients/${safePatientId}/appointments`;
  try {
    const q = query(
      collection(db, 'patients', safePatientId, 'appointments'),
      orderBy('appointmentDate', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    appointments = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        patientId: String(d.patientId || safePatientId),
        hospitalOrClinic: String(d.hospitalOrClinic || ''),
        specialistType: String(d.specialistType || ''),
        riskLevel: (d.riskLevel as RiskLevel) || 'Low Risk',
        appointmentDate: String(d.appointmentDate || ''),
        appointmentTime: String(d.appointmentTime || ''),
        status: (d.status as AppointmentStatus) || 'Scheduled',
        notes: String(d.notes || ''),
        relatedReportId: String(d.relatedReportId || ''),
        createdAt: mapTimestamp(d.createdAt),
        updatedAt: mapTimestamp(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, apptsPath);
  }

  let suggestions: DoctorSuggestion[] = [];
  const suggestionsPath = `patients/${safePatientId}/doctorSuggestions`;
  try {
    const q = query(
      collection(db, 'patients', safePatientId, 'doctorSuggestions'),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    suggestions = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        patientId: String(d.patientId || safePatientId),
        title: String(d.title || ''),
        suggestionText: String(d.suggestionText || ''),
        nextSteps: String(d.nextSteps || ''),
        followUpWindow: String(d.followUpWindow || ''),
        doctorName: String(d.doctorName || ''),
        doctorEmail: String(d.doctorEmail || ''),
        relatedReportId: String(d.relatedReportId || ''),
        createdAt: mapTimestamp(d.createdAt),
        updatedAt: mapTimestamp(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, suggestionsPath);
  }

  return { profile, medicines, logs, reports, appointments, suggestions };
}

export async function fetchAllPatientsForAdmin(): Promise<PatientProfile[]> {
  const path = 'patients';
  try {
    const q = query(collection(db, 'patients'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        uid: String(d.uid || docSnap.id),
        displayName: String(d.displayName || 'Patient'),
        email: String(d.email || ''),
        age: typeof d.age === 'number' ? d.age : 35,
        gender: String(d.gender || ''),
        city: String(d.city || ''),
        phone: String(d.phone || ''),
        primaryDoctor: String(d.primaryDoctor || 'Dr. Hannah Morales, MD'),
        careSummary: String(d.careSummary || ''),
        createdAt: mapTimestamp(d.createdAt),
        updatedAt: mapTimestamp(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveMedicineToFirestore(
  patientId: string,
  medicine: Omit<Medicine, 'id' | 'patientId' | 'createdAt' | 'updatedAt'>
): Promise<Medicine> {
  const safePatientId = sanitizeId(patientId);
  const medId = sanitizeId(`med_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `patients/${safePatientId}/medicines/${medId}`;
  try {
    const payload = {
      patientId: safePatientId,
      name: medicine.name.trim().slice(0, VALIDATION_LIMITS.MED_NAME_MAX),
      dosage: medicine.dosage.trim().slice(0, VALIDATION_LIMITS.MED_DOSAGE_MAX),
      slot: medicine.slot,
      scheduledTime: medicine.scheduledTime.trim().slice(0, VALIDATION_LIMITS.MED_TIME_MAX),
      instructions: medicine.instructions.trim().slice(0, VALIDATION_LIMITS.MED_INSTRUCTIONS_MAX),
      active: Boolean(medicine.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'patients', safePatientId, 'medicines', medId), payload);
    return {
      ...payload,
      id: medId,
      createdAt: todayDateString(),
      updatedAt: todayDateString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMedicineFromFirestore(patientId: string, medicineId: string): Promise<void> {
  const safePatientId = sanitizeId(patientId);
  const safeMedId = sanitizeId(medicineId);
  const path = `patients/${safePatientId}/medicines/${safeMedId}`;
  try {
    await deleteDoc(doc(db, 'patients', safePatientId, 'medicines', safeMedId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertMedicineLogInFirestore(
  patientId: string,
  medicine: Medicine,
  date: string,
  status: MedicineStatus
): Promise<MedicineLog> {
  const safePatientId = sanitizeId(patientId);
  const safeMedId = sanitizeId(medicine.id);
  const logId = sanitizeId(`${safeMedId}_${date}`);
  const path = `patients/${safePatientId}/medicineLogs/${logId}`;
  try {
    const docRef = doc(db, 'patients', safePatientId, 'medicineLogs', logId);
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        status,
        loggedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        patientId: safePatientId,
        medicineId: safeMedId,
        medicineName: medicine.name.slice(0, VALIDATION_LIMITS.MED_NAME_MAX),
        dosage: medicine.dosage.slice(0, VALIDATION_LIMITS.MED_DOSAGE_MAX),
        slot: medicine.slot,
        date,
        status,
        loggedAt: serverTimestamp(),
      });
    }
    return {
      id: logId,
      patientId: safePatientId,
      medicineId: safeMedId,
      medicineName: medicine.name,
      dosage: medicine.dosage,
      slot: medicine.slot,
      date,
      status,
      loggedAt: todayDateString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSymptomReportToFirestore(
  patientId: string,
  report: Omit<SymptomReport, 'id' | 'patientId' | 'createdAt'>
): Promise<SymptomReport> {
  const safePatientId = sanitizeId(patientId);
  const reportId = sanitizeId(`rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `patients/${safePatientId}/symptomReports/${reportId}`;
  try {
    const payload = {
      patientId: safePatientId,
      symptoms: report.symptoms.trim().slice(0, VALIDATION_LIMITS.SYMPTOMS_MAX),
      duration: report.duration.trim().slice(0, VALIDATION_LIMITS.DURATION_MAX),
      severity: report.severity,
      additionalDetails: report.additionalDetails.trim().slice(0, VALIDATION_LIMITS.DETAILS_MAX),
      date: report.date,
      symptomSummary: report.symptomSummary.slice(0, 2000),
      riskLevel: report.riskLevel,
      riskRationale: report.riskRationale.slice(0, 1000),
      recommendedSpecialist: report.recommendedSpecialist.slice(0, 120),
      recommendedAppointmentWindow: report.recommendedAppointmentWindow.slice(0, 160),
      referralSuggestions: report.referralSuggestions.slice(0, 6),
      missingInformation: report.missingInformation.slice(0, 10),
      uncertainDetails: report.uncertainDetails.slice(0, 10),
      doctorQuestions: report.doctorQuestions.slice(0, 10),
      urgentWarningSigns: report.urgentWarningSigns.slice(0, 10),
      urgencyLevel: report.urgencyLevel,
      safetyDisclaimer: report.safetyDisclaimer.slice(0, 500),
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'patients', safePatientId, 'symptomReports', reportId), payload);
    return {
      ...payload,
      id: reportId,
      createdAt: todayDateString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveAppointmentToFirestore(
  patientId: string,
  input: Omit<Appointment, 'id' | 'patientId' | 'createdAt' | 'updatedAt'>
): Promise<Appointment> {
  const safePatientId = sanitizeId(patientId);
  const apptId = sanitizeId(`appt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `patients/${safePatientId}/appointments/${apptId}`;
  try {
    const payload = {
      patientId: safePatientId,
      hospitalOrClinic: input.hospitalOrClinic.trim().slice(0, VALIDATION_LIMITS.HOSPITAL_MAX),
      specialistType: input.specialistType.trim().slice(0, VALIDATION_LIMITS.SPECIALIST_MAX),
      riskLevel: input.riskLevel,
      appointmentDate: input.appointmentDate,
      appointmentTime: input.appointmentTime.trim().slice(0, VALIDATION_LIMITS.MED_TIME_MAX),
      status: input.status,
      notes: input.notes.trim().slice(0, VALIDATION_LIMITS.APPT_NOTES_MAX),
      relatedReportId: input.relatedReportId ? sanitizeId(input.relatedReportId) : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'patients', safePatientId, 'appointments', apptId), payload);
    return {
      ...payload,
      id: apptId,
      createdAt: todayDateString(),
      updatedAt: todayDateString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAppointmentStatusInFirestore(
  patientId: string,
  appointmentId: string,
  status: AppointmentStatus
): Promise<void> {
  const safePatientId = sanitizeId(patientId);
  const safeApptId = sanitizeId(appointmentId);
  const path = `patients/${safePatientId}/appointments/${safeApptId}`;
  try {
    await updateDoc(doc(db, 'patients', safePatientId, 'appointments', safeApptId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppointmentScheduleInFirestore(
  patientId: string,
  appointmentId: string,
  updates: {
    appointmentDate: string;
    appointmentTime: string;
    status: AppointmentStatus;
    notes: string;
  }
): Promise<void> {
  const safePatientId = sanitizeId(patientId);
  const safeApptId = sanitizeId(appointmentId);
  const path = `patients/${safePatientId}/appointments/${safeApptId}`;
  try {
    await updateDoc(doc(db, 'patients', safePatientId, 'appointments', safeApptId), {
      appointmentDate: updates.appointmentDate.trim(),
      appointmentTime: updates.appointmentTime.trim().slice(0, VALIDATION_LIMITS.MED_TIME_MAX),
      status: updates.status,
      notes: updates.notes.trim().slice(0, VALIDATION_LIMITS.APPT_NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveDoctorSuggestionToFirestore(
  patientId: string,
  input: {
    id?: string;
    title: string;
    suggestionText: string;
    nextSteps: string;
    followUpWindow: string;
    relatedReportId: string;
  }
): Promise<DoctorSuggestion> {
  const safePatientId = sanitizeId(patientId);
  const suggestionId = input.id
    ? sanitizeId(input.id)
    : sanitizeId(`sug_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const path = `patients/${safePatientId}/doctorSuggestions/${suggestionId}`;
  const doctorName = (auth.currentUser?.displayName || 'Dr. Clinician Admin').slice(0, 120);
  const doctorEmail = (auth.currentUser?.email || ADMIN_EMAIL).slice(0, 160);

  try {
    const ref = doc(db, 'patients', safePatientId, 'doctorSuggestions', suggestionId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        title: input.title.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_TITLE_MAX),
        suggestionText: input.suggestionText.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_TEXT_MAX),
        nextSteps: input.nextSteps.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_NEXT_STEPS_MAX),
        followUpWindow: input.followUpWindow.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_FOLLOWUP_MAX),
        relatedReportId: input.relatedReportId ? sanitizeId(input.relatedReportId) : '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        patientId: safePatientId,
        title: input.title.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_TITLE_MAX),
        suggestionText: input.suggestionText.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_TEXT_MAX),
        nextSteps: input.nextSteps.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_NEXT_STEPS_MAX),
        followUpWindow: input.followUpWindow.trim().slice(0, VALIDATION_LIMITS.SUGGESTION_FOLLOWUP_MAX),
        doctorName,
        doctorEmail,
        relatedReportId: input.relatedReportId ? sanitizeId(input.relatedReportId) : '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return {
      id: suggestionId,
      patientId: safePatientId,
      title: input.title.trim(),
      suggestionText: input.suggestionText.trim(),
      nextSteps: input.nextSteps.trim(),
      followUpWindow: input.followUpWindow.trim(),
      doctorName,
      doctorEmail,
      relatedReportId: input.relatedReportId || '',
      createdAt: todayDateString(),
      updatedAt: todayDateString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedSamplePatientsToFirestore(): Promise<void> {
  const { createInitialDemoDataset } = await import('../data/demoData');
  const sampleData = createInitialDemoDataset();
  try {
    const entries = Object.values(sampleData);
    for (const bundle of entries) {
      const pid = bundle.profile.uid;
      await setDoc(doc(db, 'patients', pid), {
        uid: pid,
        displayName: bundle.profile.displayName,
        email: bundle.profile.email,
        age: bundle.profile.age,
        gender: bundle.profile.gender,
        city: bundle.profile.city,
        phone: bundle.profile.phone,
        primaryDoctor: bundle.profile.primaryDoctor,
        careSummary: bundle.profile.careSummary,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const med of bundle.medicines.slice(0, 2)) {
        await setDoc(doc(db, 'patients', pid, 'medicines', med.id), {
          patientId: pid,
          name: med.name,
          dosage: med.dosage,
          slot: med.slot,
          scheduledTime: med.scheduledTime,
          instructions: med.instructions,
          active: med.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const rep of bundle.reports.slice(0, 1)) {
        await setDoc(doc(db, 'patients', pid, 'symptomReports', rep.id), {
          patientId: pid,
          symptoms: rep.symptoms,
          duration: rep.duration,
          severity: rep.severity,
          additionalDetails: rep.additionalDetails,
          date: rep.date,
          symptomSummary: rep.symptomSummary,
          riskLevel: rep.riskLevel,
          riskRationale: rep.riskRationale,
          recommendedSpecialist: rep.recommendedSpecialist,
          recommendedAppointmentWindow: rep.recommendedAppointmentWindow,
          referralSuggestions: rep.referralSuggestions,
          missingInformation: rep.missingInformation,
          uncertainDetails: rep.uncertainDetails,
          doctorQuestions: rep.doctorQuestions,
          urgentWarningSigns: rep.urgentWarningSigns,
          urgencyLevel: rep.urgencyLevel,
          safetyDisclaimer: rep.safetyDisclaimer,
          createdAt: serverTimestamp(),
        });
      }

      for (const appt of bundle.appointments.slice(0, 1)) {
        await setDoc(doc(db, 'patients', pid, 'appointments', appt.id), {
          patientId: pid,
          hospitalOrClinic: appt.hospitalOrClinic,
          specialistType: appt.specialistType,
          riskLevel: appt.riskLevel,
          appointmentDate: appt.appointmentDate,
          appointmentTime: appt.appointmentTime,
          status: appt.status,
          notes: appt.notes,
          relatedReportId: appt.relatedReportId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'patients');
  }
}

