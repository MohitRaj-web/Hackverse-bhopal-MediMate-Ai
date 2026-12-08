export { postJsonApi } from './apiClient';
export {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutFirebase,
} from './firebase';
export {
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
  updateAppointmentScheduleInFirestore,
  updateAppointmentStatusInFirestore,
  updatePatientProfileInFirestore,
  upsertMedicineLogInFirestore,
} from './firestoreService';
