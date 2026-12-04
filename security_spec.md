# Security Specification — PKBM Muzakki Kotabaru

## 1. Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}`.
2. All writes and PII reads require authenticated, email-verified Firebase users (`request.auth != null && request.auth.token.email_verified == true`).
3. Role-Based Access Control (RBAC) is resolved exclusively via server-verified `users/{uid}` documents or bootstrapped admin email (`yysnthm@gmail.com`), never from client claims.
4. Users cannot self-assign `admin` or `kepala_pkbm` roles during profile creation or updates.
5. Students (`students/{studentId}`) contain PII (NIS, NISN, birthPlace, birthDate, parentPhone, address); access is strictly restricted to verified staff (`admin`, `kepala_pkbm`, `guru`, `wali_kelas`), never unauthenticated or arbitrary public reads.
6. Finalized and locked `report_cards` (`resource.data.locked == true`) cannot be overwritten by `guru` or `wali_kelas`; unlocking requires explicit `admin` or `kepala_pkbm` action with an audit log entry.
7. All document IDs must match `^[a-zA-Z0-9_-]+$` and max length 128; every string field enforces explicit `.size()` boundaries.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/students/stu_1`.
2. Unauthenticated write on `/grades/grd_1`.
3. Email-unverified user (`email_verified: false`) attempting to write `/students/stu_2`.
4. User creating `/users/{ownUid}` with `role: "admin"` (self-privilege escalation).
5. Non-admin (`guru`) updating `/users/{otherUid}` `role` field to `"kepala_pkbm"`.
6. Non-admin (`guru`) updating `/institution_settings/main` (shadow institutional edit).
7. `guru` adding a shadow field `{ isApproved: true }` to `/grades/grd_1`.
8. `guru` attempting to modify a locked report card (`/report_cards/rc_1` where `locked == true`).
9. `wali_kelas` attempting to set `status: "final"` on `/report_cards/rc_1` without `kepala_pkbm` or `admin` role.
10. Oversized ID injection (`id.size() > 128`) on `/students/{oversizedId}`.
11. Oversized string injection (`fullName.size() > 140`) on `/students/stu_3`.
12. `guru` attempting to delete `/audit_logs/log_1` to erase grade modification history.
