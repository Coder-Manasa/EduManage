# EduManage Security Specification

## 1. Data Invariants

1. Every write requires an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`).
2. Self-registration in `/users/{userId}` may only set `role: "student"` unless the caller matches the verified bootstrapped administrator email.
3. Administrator authority is derived strictly from the bootstrapped verified email or existence of `/admins/{uid}` — never from client claims or user-editable profile fields.
4. Every attendance, exam, and fee record must reference an existing `/students/{studentId}` document at creation time.
5. Students can only read/list records scoped strictly to their own `uid` (`userUid == request.auth.uid` or `studentUid == request.auth.uid`). Draft exams are hidden from students.
6. Non-PII institutional catalog (`/courses`) is readable by verified signed-in users; teacher/student emails and private fields are never exposed globally.
7. Once an exam record reaches `status: "published"`, teachers cannot modify it; only an administrator may amend it.
8. Every `createdAt` and `updatedAt` timestamp must equal `request.time`; `createdAt` and ownership IDs (`createdBy`, `recordedBy`, `studentId`) are immutable on update.
9. Every string, number, and document ID is strictly type- and size-bounded to prevent resource poisoning and shadow-field injection.

## 2. Adversarial ("Dirty Dozen") Test Payloads

1. **Self-Privilege Escalation (User Create)**: Student registers `/users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Role Tampering (User Update)**: Student updates own `/users/{uid}` changing `role` to `"teacher"`. Expected: `PERMISSION_DENIED`.
3. **Email Spoofing**: Unverified token (`email_verified: false`) matching admin email attempts read/write on `/students`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection (Student Create)**: Admin creates student with unexpected field `isVerified: true`. Expected: `PERMISSION_DENIED`.
5. **Cross-Student PII Read**: Student A calls `get` or unfiltered `list` on `/students` or `/fees`. Expected: `PERMISSION_DENIED`.
6. **Draft Exam Leak**: Student queries `/exams` containing `status: "draft"`. Expected: `PERMISSION_DENIED`.
7. **Orphaned Attendance Record**: Teacher creates `/attendance/{id}` referencing non-existent `studentId: "ghost_999"`. Expected: `PERMISSION_DENIED`.
8. **Published Exam Tampering**: Teacher updates `/exams/{id}` after `status == "published"`. Expected: `PERMISSION_DENIED`.
9. **ID Poisoning**: Admin creates `/courses/{1.5KB_string}` or `/courses/bad$id!`. Expected: `PERMISSION_DENIED`.
10. **Value Poisoning**: Teacher updates `/exams/{id}` setting `score: 9999` or string `"100"`. Expected: `PERMISSION_DENIED`.
11. **Timestamp Forgery**: User creates `/courses/{id}` with client-chosen `createdAt` not equal to `request.time`. Expected: `PERMISSION_DENIED`.
12. **Teacher Fee Mutation**: Teacher attempts to create or update `/fees/{id}` to mark an invoice `"paid"`. Expected: `PERMISSION_DENIED`.
