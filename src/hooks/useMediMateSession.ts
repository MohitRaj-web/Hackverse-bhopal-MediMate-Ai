import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { DEMO_STORAGE_KEY, LIVE_ROLE_STORAGE_KEY } from '../config/navigation';
import { createInitialDemoDataset, type DemoPatientBundle } from '../data/demoData';
import {
  auth,
  checkIsVerifiedAdmin,
  deleteMedicineFromFirestore,
  ensurePatientProfile,
  fetchAllPatientsForAdmin,
  fetchPatientData,
  saveAppointmentToFirestore,
  saveDoctorSuggestionToFirestore,
  saveMedicineToFirestore,
  saveSymptomReportToFirestore,
  seedSamplePatientsToFirestore,
  signInWithGoogle,
  signOutFirebase,
  updateAppointmentScheduleInFirestore,
  updateAppointmentStatusInFirestore,
  updatePatientProfileInFirestore,
  upsertMedicineLogInFirestore,
} from '../services';
import { formatClientErrorMessage, todayDateString } from '../utils/validation';
import type {
  ActiveTab,
  Appointment,
  AppointmentStatus,
  DoctorSuggestion,
  Medicine,
  MedicineLog,
  MedicineStatus,
  PatientProfile,
  SymptomAnalysisResult,
  SymptomReport,
  SymptomSeverity,
  TimeSlot,
  UserRole,
} from '../types';
import type { PatientRecordBundle } from '../components/doctor';

export type SessionMode = 'login' | 'demo-patient' | 'demo-doctor' | 'live-patient' | 'live-doctor';

function loadDemoDatasetFromStorage(): Record<string, DemoPatientBundle> {
  const fallback = createInitialDemoDataset();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    const record = parsed as Record<string, unknown>;
    const elena = record.demo_elena as Partial<DemoPatientBundle> | undefined;
    if (
      !elena ||
      !elena.profile?.uid ||
      !Array.isArray(elena.medicines) ||
      !Array.isArray(elena.logs) ||
      !Array.isArray(elena.reports) ||
      !Array.isArray(elena.appointments) ||
      !Array.isArray(elena.suggestions)
    ) {
      return fallback;
    }
    return record as Record<string, DemoPatientBundle>;
  } catch {
    return fallback;
  }
}

export function useMediMateSession() {
  const [sessionMode, setSessionMode] = useState<SessionMode>('login');
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isRestoringAuth, setIsRestoringAuth] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return Boolean(window.sessionStorage.getItem(LIVE_ROLE_STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [authBusyRole, setAuthBusyRole] = useState<UserRole | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [demoDataset, setDemoDataset] = useState<Record<string, DemoPatientBundle>>(() =>
    loadDemoDatasetFromStorage()
  );
  const [demoPatientId] = useState<string>('demo_elena');
  const [selectedDoctorPatientId, setSelectedDoctorPatientId] = useState<string>('demo_elena');

  const [liveProfile, setLiveProfile] = useState<PatientProfile | null>(null);
  const [liveMedicines, setLiveMedicines] = useState<Medicine[]>([]);
  const [liveLogs, setLiveLogs] = useState<MedicineLog[]>([]);
  const [liveReports, setLiveReports] = useState<SymptomReport[]>([]);
  const [liveAppointments, setLiveAppointments] = useState<Appointment[]>([]);
  const [liveSuggestions, setLiveSuggestions] = useState<DoctorSuggestion[]>([]);
  const [isLoadingLive, setIsLoadingLive] = useState(false);

  const [liveAdminPatients, setLiveAdminPatients] = useState<PatientRecordBundle[]>([]);
  const [isLoadingAdminPatients, setIsLoadingAdminPatients] = useState(false);
  const [isSeedingPatients, setIsSeedingPatients] = useState(false);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [globalError, setGlobalError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoDataset));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [demoDataset]);

  const loadLivePatient = useCallback(async (user: User) => {
    setIsLoadingLive(true);
    setGlobalError(null);
    try {
      const profile = await ensurePatientProfile({
        uid: user.uid,
        displayName: user.displayName || 'Patient',
        email: user.email || '',
      });
      const data = await fetchPatientData(user.uid);
      setLiveProfile(data.profile || profile);
      setLiveMedicines(data.medicines);
      setLiveLogs(data.logs);
      setLiveReports(data.reports);
      setLiveAppointments(data.appointments);
      setLiveSuggestions(data.suggestions);
      if (data.reports.length > 0) {
        setSelectedReportId(data.reports[0].id);
      }
    } catch (err) {
      setGlobalError(formatClientErrorMessage(err, 'Unable to load your patient records.'));
    } finally {
      setIsLoadingLive(false);
    }
  }, []);

  const loadLiveAdminPatients = useCallback(async () => {
    setIsLoadingAdminPatients(true);
    setGlobalError(null);
    try {
      const profiles = await fetchAllPatientsForAdmin();
      const bundles = await Promise.all(
        profiles.map(async (p) => {
          const data = await fetchPatientData(p.uid);
          return {
            profile: data.profile || p,
            medicines: data.medicines,
            logs: data.logs,
            reports: data.reports,
            appointments: data.appointments,
            suggestions: data.suggestions,
          };
        })
      );
      setLiveAdminPatients(bundles);
      if (bundles.length > 0) {
        setSelectedDoctorPatientId(bundles[0].profile.uid);
      }
    } catch (err) {
      setGlobalError(formatClientErrorMessage(err, 'Unable to load patients from Firestore.'));
    } finally {
      setIsLoadingAdminPatients(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsRestoringAuth(false);
        return;
      }
      try {
        const savedRole = window.sessionStorage.getItem(LIVE_ROLE_STORAGE_KEY);
        if (savedRole === 'doctor') {
          void (async () => {
            try {
              const isAdmin = await checkIsVerifiedAdmin(user.uid, user.email);
              if (isAdmin) {
                setSessionMode('live-doctor');
                setActiveTab('doctor-panel');
                await loadLiveAdminPatients();
              } else {
                setSessionMode('live-patient');
                setActiveTab('dashboard');
                await loadLivePatient(user);
              }
            } finally {
              setIsRestoringAuth(false);
            }
          })();
        } else if (savedRole === 'patient') {
          setSessionMode('live-patient');
          setActiveTab('dashboard');
          void loadLivePatient(user).finally(() => setIsRestoringAuth(false));
        } else {
          setIsRestoringAuth(false);
        }
      } catch {
        setIsRestoringAuth(false);
      }
    });
    return unsubscribe;
  }, [loadLiveAdminPatients, loadLivePatient]);

  const handleResetDemoData = () => {
    const fresh = createInitialDemoDataset();
    setDemoDataset(fresh);
    setSelectedDoctorPatientId(demoPatientId);
    setSelectedReportId(fresh[demoPatientId]?.reports[0]?.id ?? null);
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage error
    }
  };

  const handleEnterDemo = (role: UserRole) => {
    setAuthError(null);
    setGlobalError(null);
    try {
      window.sessionStorage.removeItem(LIVE_ROLE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (role === 'patient') {
      setSessionMode('demo-patient');
      setActiveTab('dashboard');
      const reports = demoDataset[demoPatientId]?.reports ?? [];
      setSelectedReportId(reports[0]?.id ?? null);
    } else {
      setSessionMode('demo-doctor');
      setActiveTab('doctor-panel');
      setSelectedDoctorPatientId(demoPatientId);
    }
  };

  const handleGoogleLogin = async (role: UserRole) => {
    setAuthError(null);
    setGlobalError(null);
    setAuthBusyRole(role);
    try {
      const cred = await signInWithGoogle();
      const user = cred.user;
      if (role === 'doctor') {
        const isAdmin = await checkIsVerifiedAdmin(user.uid, user.email);
        if (!isAdmin) {
          await signOutFirebase();
          setAuthError(
            `Signed in as ${user.email || 'user'}, which does not have Live Doctor/Admin permissions. You can use the Demo Doctor Panel right away or sign in with the authorized clinician account.`
          );
          return;
        }
        try {
          window.sessionStorage.setItem(LIVE_ROLE_STORAGE_KEY, 'doctor');
        } catch {
          // Ignore
        }
        setSessionMode('live-doctor');
        setActiveTab('doctor-panel');
        await loadLiveAdminPatients();
      } else {
        try {
          window.sessionStorage.setItem(LIVE_ROLE_STORAGE_KEY, 'patient');
        } catch {
          // Ignore
        }
        setSessionMode('live-patient');
        setActiveTab('dashboard');
        await loadLivePatient(user);
      }
    } catch (err) {
      setAuthError(
        formatClientErrorMessage(err, 'Google sign-in was cancelled or could not complete.')
      );
    } finally {
      setAuthBusyRole(null);
    }
  };

  const handleQuickSwitchRole = async () => {
    if (isSwitchingRole) return;
    setGlobalError(null);
    const currentlyDoctor = sessionMode === 'demo-doctor' || sessionMode === 'live-doctor';

    if (currentlyDoctor) {
      if (sessionMode === 'live-doctor' && firebaseUser) {
        setIsSwitchingRole(true);
        try {
          window.sessionStorage.setItem(LIVE_ROLE_STORAGE_KEY, 'patient');
        } catch {
          // Ignore
        }
        setSessionMode('live-patient');
        setActiveTab('dashboard');
        await loadLivePatient(firebaseUser);
        setIsSwitchingRole(false);
        return;
      }
      handleEnterDemo('patient');
      return;
    }

    if (sessionMode === 'demo-patient') {
      handleEnterDemo('doctor');
      return;
    }

    if (sessionMode === 'live-patient' && firebaseUser) {
      setIsSwitchingRole(true);
      try {
        const isAdmin = await checkIsVerifiedAdmin(firebaseUser.uid, firebaseUser.email);
        if (isAdmin) {
          try {
            window.sessionStorage.setItem(LIVE_ROLE_STORAGE_KEY, 'doctor');
          } catch {
            // Ignore
          }
          setSessionMode('live-doctor');
          setActiveTab('doctor-panel');
          await loadLiveAdminPatients();
          return;
        }
      } catch (err) {
        setGlobalError(formatClientErrorMessage(err, 'Could not verify clinician permissions.'));
        return;
      } finally {
        setIsSwitchingRole(false);
      }
    }

    handleEnterDemo('doctor');
  };

  const handleReturnToLogin = async () => {
    setGlobalError(null);
    try {
      window.sessionStorage.removeItem(LIVE_ROLE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (sessionMode === 'live-patient' || sessionMode === 'live-doctor') {
      try {
        await signOutFirebase();
      } catch {
        // Ignore signOut error
      }
    }
    setSessionMode('login');
  };

  const handleSeedSamplePatientsToFirestore = async () => {
    if (isSeedingPatients) return;
    setGlobalError(null);
    setIsSeedingPatients(true);
    try {
      await seedSamplePatientsToFirestore();
      await loadLiveAdminPatients();
    } catch (err) {
      setGlobalError(
        formatClientErrorMessage(err, 'Unable to load sample patients into Firestore.')
      );
    } finally {
      setIsSeedingPatients(false);
    }
  };

  const isDemo = sessionMode === 'demo-patient' || sessionMode === 'demo-doctor';
  const isDoctorMode = sessionMode === 'demo-doctor' || sessionMode === 'live-doctor';
  const activeDemoBundle = demoDataset[demoPatientId];

  const currentPatientProfile: PatientProfile = isDemo
    ? activeDemoBundle.profile
    : liveProfile ?? {
        uid: firebaseUser?.uid || 'patient',
        displayName: firebaseUser?.displayName || 'Patient',
        email: firebaseUser?.email || '',
        age: 35,
        gender: '',
        city: '',
        phone: '',
        primaryDoctor: 'Dr. Hannah Morales, MD',
        careSummary: 'Personal cloud profile synced with MediMate AI.',
      };

  const currentMedicines = isDemo ? activeDemoBundle.medicines : liveMedicines;
  const currentLogs = isDemo ? activeDemoBundle.logs : liveLogs;
  const currentReports = isDemo ? activeDemoBundle.reports : liveReports;
  const currentAppointments = isDemo ? activeDemoBundle.appointments : liveAppointments;
  const currentSuggestions = isDemo ? activeDemoBundle.suggestions : liveSuggestions;

  const handleAddMedicine = async (input: {
    name: string;
    dosage: string;
    slot: TimeSlot;
    scheduledTime: string;
    instructions: string;
  }) => {
    if (sessionMode === 'demo-patient') {
      const newMed: Medicine = {
        id: `med_${Date.now()}`,
        patientId: demoPatientId,
        name: input.name,
        dosage: input.dosage,
        slot: input.slot,
        scheduledTime: input.scheduledTime,
        instructions: input.instructions,
        active: true,
        createdAt: todayDateString(),
      };
      setDemoDataset((prev) => ({
        ...prev,
        [demoPatientId]: {
          ...prev[demoPatientId],
          medicines: [...prev[demoPatientId].medicines, newMed],
        },
      }));
      return;
    }

    if (firebaseUser) {
      const saved = await saveMedicineToFirestore(firebaseUser.uid, {
        ...input,
        active: true,
      });
      setLiveMedicines((prev) => [...prev, saved]);
    }
  };

  const handleDeleteMedicine = async (medicineId: string) => {
    if (sessionMode === 'demo-patient') {
      setDemoDataset((prev) => ({
        ...prev,
        [demoPatientId]: {
          ...prev[demoPatientId],
          medicines: prev[demoPatientId].medicines.filter((m) => m.id !== medicineId),
        },
      }));
      return;
    }

    if (firebaseUser) {
      await deleteMedicineFromFirestore(firebaseUser.uid, medicineId);
      setLiveMedicines((prev) => prev.filter((m) => m.id !== medicineId));
    }
  };

  const handleLogMedicine = async (medicine: Medicine, status: MedicineStatus) => {
    const today = todayDateString();
    if (sessionMode === 'demo-patient') {
      const logId = `${medicine.id}_${today}`;
      const newLog: MedicineLog = {
        id: logId,
        patientId: demoPatientId,
        medicineId: medicine.id,
        medicineName: medicine.name,
        dosage: medicine.dosage,
        slot: medicine.slot,
        date: today,
        status,
        loggedAt: today,
      };
      setDemoDataset((prev) => {
        const existingLogs = prev[demoPatientId].logs.filter((l) => l.id !== logId);
        return {
          ...prev,
          [demoPatientId]: {
            ...prev[demoPatientId],
            logs: [newLog, ...existingLogs],
          },
        };
      });
      return;
    }

    if (firebaseUser) {
      const savedLog = await upsertMedicineLogInFirestore(
        firebaseUser.uid,
        medicine,
        today,
        status
      );
      setLiveLogs((prev) => [savedLog, ...prev.filter((l) => l.id !== savedLog.id)]);
    }
  };

  const handleAnalyzeComplete = async (input: {
    symptoms: string;
    duration: string;
    severity: SymptomSeverity;
    additionalDetails: string;
    analysis: SymptomAnalysisResult;
  }) => {
    const today = todayDateString();
    if (sessionMode === 'demo-patient') {
      const newReport: SymptomReport = {
        id: `rep_${Date.now()}`,
        patientId: demoPatientId,
        symptoms: input.symptoms,
        duration: input.duration,
        severity: input.severity,
        additionalDetails: input.additionalDetails,
        date: today,
        ...input.analysis,
        createdAt: today,
      };
      setDemoDataset((prev) => ({
        ...prev,
        [demoPatientId]: {
          ...prev[demoPatientId],
          reports: [newReport, ...prev[demoPatientId].reports],
        },
      }));
      setSelectedReportId(newReport.id);
      setActiveTab('doctor-prep');
      return;
    }

    if (firebaseUser) {
      const saved = await saveSymptomReportToFirestore(firebaseUser.uid, {
        symptoms: input.symptoms,
        duration: input.duration,
        severity: input.severity,
        additionalDetails: input.additionalDetails,
        date: today,
        ...input.analysis,
      });
      setLiveReports((prev) => [saved, ...prev]);
      setSelectedReportId(saved.id);
      setActiveTab('doctor-prep');
    }
  };

  const handleSaveDoctorSuggestion = async (
    patientId: string,
    input: {
      id?: string;
      title: string;
      suggestionText: string;
      nextSteps: string;
      followUpWindow: string;
      relatedReportId: string;
    }
  ) => {
    const today = todayDateString();
    if (sessionMode === 'demo-doctor') {
      setDemoDataset((prev) => {
        const target = prev[patientId];
        if (!target) return prev;
        const sugId = input.id || `sug_${Date.now()}`;
        const existing = target.suggestions.find((s) => s.id === sugId);
        const updatedSuggestion: DoctorSuggestion = {
          id: sugId,
          patientId,
          title: input.title,
          suggestionText: input.suggestionText,
          nextSteps: input.nextSteps,
          followUpWindow: input.followUpWindow,
          doctorName: 'Dr. Hannah Morales, MD',
          doctorEmail: 'dr.morales@medimate-clinic.example',
          relatedReportId: input.relatedReportId,
          createdAt: existing?.createdAt || today,
          updatedAt: today,
        };
        const nextSuggestions = existing
          ? target.suggestions.map((s) => (s.id === sugId ? updatedSuggestion : s))
          : [updatedSuggestion, ...target.suggestions];
        return {
          ...prev,
          [patientId]: {
            ...target,
            suggestions: nextSuggestions,
          },
        };
      });
      return;
    }

    const saved = await saveDoctorSuggestionToFirestore(patientId, input);
    setLiveAdminPatients((prev) =>
      prev.map((bundle) => {
        if (bundle.profile.uid !== patientId) return bundle;
        const exists = bundle.suggestions.some((s) => s.id === saved.id);
        return {
          ...bundle,
          suggestions: exists
            ? bundle.suggestions.map((s) => (s.id === saved.id ? saved : s))
            : [saved, ...bundle.suggestions],
        };
      })
    );
  };

  const handleDoctorUpdateAppointment = async (
    patientId: string,
    appointmentId: string,
    updates: {
      appointmentDate: string;
      appointmentTime: string;
      status: AppointmentStatus;
      notes: string;
    }
  ) => {
    const today = todayDateString();
    if (sessionMode === 'demo-doctor') {
      setDemoDataset((prev) => {
        const target = prev[patientId];
        if (!target) return prev;
        return {
          ...prev,
          [patientId]: {
            ...target,
            appointments: target.appointments.map((a) =>
              a.id === appointmentId
                ? {
                    ...a,
                    appointmentDate: updates.appointmentDate,
                    appointmentTime: updates.appointmentTime,
                    status: updates.status,
                    notes: updates.notes,
                    updatedAt: today,
                  }
                : a
            ),
          },
        };
      });
      return;
    }

    await updateAppointmentScheduleInFirestore(patientId, appointmentId, updates);
    setLiveAdminPatients((prev) =>
      prev.map((bundle) => {
        if (bundle.profile.uid !== patientId) return bundle;
        return {
          ...bundle,
          appointments: bundle.appointments.map((a) =>
            a.id === appointmentId
              ? {
                  ...a,
                  appointmentDate: updates.appointmentDate,
                  appointmentTime: updates.appointmentTime,
                  status: updates.status,
                  notes: updates.notes,
                  updatedAt: today,
                }
              : a
          ),
        };
      })
    );
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    age: number;
    gender: string;
    city: string;
    phone: string;
    primaryDoctor: string;
    careSummary: string;
  }) => {
    if (sessionMode === 'demo-patient') {
      setDemoDataset((prev) => ({
        ...prev,
        [demoPatientId]: {
          ...prev[demoPatientId],
          profile: {
            ...prev[demoPatientId].profile,
            ...updates,
          },
        },
      }));
      return;
    }

    if (firebaseUser) {
      await updatePatientProfileInFirestore(firebaseUser.uid, updates);
      setLiveProfile((prev) =>
        prev
          ? { ...prev, ...updates }
          : {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              ...updates,
            }
      );
    }
  };

  const handleCreateAppointment = async (
    input: Omit<Appointment, 'id' | 'patientId' | 'createdAt' | 'updatedAt'>
  ) => {
    const today = todayDateString();
    if (sessionMode === 'demo-patient') {
      const newAppt: Appointment = {
        ...input,
        id: `appt_${Date.now()}`,
        patientId: demoPatientId,
        createdAt: today,
        updatedAt: today,
      };
      setDemoDataset((prev) => ({
        ...prev,
        [demoPatientId]: {
          ...prev[demoPatientId],
          appointments: [newAppt, ...prev[demoPatientId].appointments],
        },
      }));
      return;
    }

    if (firebaseUser) {
      const saved = await saveAppointmentToFirestore(firebaseUser.uid, input);
      setLiveAppointments((prev) => [saved, ...prev]);
    }
  };

  const handleUpdateAppointmentStatus = async (
    appointmentId: string,
    status: AppointmentStatus
  ) => {
    const today = todayDateString();
    if (sessionMode === 'demo-patient') {
      setDemoDataset((prev) => ({
        ...prev,
        [demoPatientId]: {
          ...prev[demoPatientId],
          appointments: prev[demoPatientId].appointments.map((a) =>
            a.id === appointmentId ? { ...a, status, updatedAt: today } : a
          ),
        },
      }));
      return;
    }

    if (firebaseUser) {
      await updateAppointmentStatusInFirestore(firebaseUser.uid, appointmentId, status);
      setLiveAppointments((prev) =>
        prev.map((a) => (a.id === appointmentId ? { ...a, status, updatedAt: today } : a))
      );
    }
  };

  const doctorDisplayName =
    sessionMode === 'demo-doctor'
      ? 'Dr. Hannah Morales (Demo)'
      : firebaseUser?.displayName || firebaseUser?.email || 'Doctor Admin';

  const doctorPatients =
    sessionMode === 'demo-doctor' ? Object.values(demoDataset) : liveAdminPatients;

  return {
    sessionMode,
    activeTab,
    setActiveTab,
    isRestoringAuth,
    authBusyRole,
    authError,
    setAuthError,
    isDemo,
    isDoctorMode,
    isLoadingLive,
    isLoadingAdminPatients,
    isSeedingPatients,
    isSwitchingRole,
    selectedReportId,
    setSelectedReportId,
    selectedDoctorPatientId,
    setSelectedDoctorPatientId,
    globalError,
    setGlobalError,
    doctorDisplayName,
    doctorPatients,
    currentPatientProfile,
    currentMedicines,
    currentLogs,
    currentReports,
    currentAppointments,
    currentSuggestions,
    handleResetDemoData,
    handleEnterDemo,
    handleGoogleLogin,
    handleQuickSwitchRole,
    handleReturnToLogin,
    handleSeedSamplePatientsToFirestore,
    handleAddMedicine,
    handleDeleteMedicine,
    handleLogMedicine,
    handleAnalyzeComplete,
    handleSaveDoctorSuggestion,
    handleDoctorUpdateAppointment,
    handleSaveProfile,
    handleCreateAppointment,
    handleUpdateAppointmentStatus,
  };
}
