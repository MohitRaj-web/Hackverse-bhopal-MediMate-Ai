# MediMate AI Security Specification

## 1. Data Invariants
- Patients can only read and list their own `/patients/{patientId}` document and subcollections (`medicines`, `medicineLogs`, `symptomReports`, `doctorSuggestions`, `appointments`).
- Only verified Admins/Doctors (`isAdmin()`) can list all patients, inspect other patients' subcollections, create/update/delete `doctorSuggestions`, or approve/reschedule/update `appointments`.
- Every subcollection document (`medicines`, `medicineLogs`, `symptomReports`, `doctorSuggestions`, `appointments`) requires the parent `/patients/{patientId}` document to exist and binds `patientId == path patientId`.
- All timestamps (`createdAt`, `updatedAt`, `loggedAt`) must equal `request.time`, and `createdAt` / `uid` / `patientId` are immutable on updates.
- Every string field has strict `.size()` bounds and IDs match `^[a-zA-Z0-9_\\-]+$`.
- Unverified email tokens (`email_verified != true`) are denied write access.

## 2. The Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Patient Create**: Authenticated user `alice` tries to create `/patients/bob` with `uid: "bob"`.
2. **Shadow Ghost Field on Medicine Create**: Authenticated user adds `"isVerified": true` or `"adminOverride": true` to `/patients/{uid}/medicines/{id}`.
3. **Patient Writing Doctor Suggestion**: Authenticated patient tries to create `/patients/{uid}/doctorSuggestions/{id}` to forge doctor advice.
4. **Cross-Patient Medicine Read**: Patient `alice` calls `get` or `list` on `/patients/bob/medicines`.
5. **Unverified Email Write**: Signed-in user with `email_verified: false` tries to create a symptom report.
6. **Spoofed Admin Email without Verification**: User with `email: "rajm152005@gmail.com"` and `email_verified: false` tries to list `/patients`.
7. **ID Poisoning**: Payload uses document ID `../../etc/passwd` or 500-char random string in `/patients/{uid}/medicines/{id}`.
8. **Value Poisoning (Dosage Oversize)**: Patient updates `dosage` with a 5KB string.
9. **Immutable Field Tampering**: Patient updates `createdAt` or `patientId` on an existing medicine record.
10. **Client Timestamp Forgery**: Client submits `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
11. **Unbounded Array Injection**: Patient creates a symptom report with 50 strings or non-string/oversized elements beyond index 0 in `doctorQuestions` (blocked by `isBoundedStringList`).
12. **Privilege Escalation on Admins**: Regular patient tries to write `/admins/{uid}` to grant themselves doctor privileges.
