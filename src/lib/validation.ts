import type {
  AttendanceStatus,
  EnrollmentStatus,
  ExamGrade,
  ExamStatus,
  FacultyStatus,
  FeeCategory,
  FeeStatus,
  GradeLevel,
  UserRole,
} from '../types/edumanage.ts';

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const PATTERNS = {
  ID: /^[a-zA-Z0-9_\-]+$/,
  STUDENT_CODE: /^[A-Z0-9\-]+$/,
  EMPLOYEE_CODE: /^[A-Z0-9\-]+$/,
  COURSE_CODE: /^[A-Z0-9\-]+$/,
  INVOICE_NUMBER: /^[A-Z0-9\-]+$/,
  DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const LIMITS = {
  ID_MAX: 128,
  EMAIL_MAX: 200,
  DISPLAY_NAME_MAX: 120,
  FULL_NAME_MAX: 120,
  DEPARTMENT_MAX: 80,
  USER_DEPARTMENT_MAX: 100,
  PHONE_MAX: 32,
  SPECIALIZATION_MAX: 120,
  STUDENT_CODE_MAX: 24,
  EMPLOYEE_CODE_MAX: 24,
  COURSE_CODE_MAX: 20,
  INVOICE_NUMBER_MAX: 28,
  SECTION_MAX: 16,
  GUARDIAN_MAX: 120,
  ROOM_MAX: 40,
  SCHEDULE_MAX: 80,
  SUBJECT_MAX: 80,
  EXAM_TITLE_MAX: 100,
  TERM_MAX: 40,
  NOTE_MAX: 240,
  FEE_MAX: 250000,
  MAX_SCORE_MAX: 1000,
  CREDITS_MAX: 12,
  ASSIGNED_CLASSES_MAX: 30,
} as const;

export const GRADE_LEVELS: GradeLevel[] = [
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Year 1',
  'Year 2',
  'Year 3',
  'Year 4',
];

export const ENROLLMENT_STATUSES: EnrollmentStatus[] = [
  'active',
  'probation',
  'graduated',
  'withdrawn',
];

export const FACULTY_STATUSES: FacultyStatus[] = ['active', 'on_leave', 'inactive'];
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];
export const EXAM_STATUSES: ExamStatus[] = ['draft', 'published'];
export const EXAM_GRADES: ExamGrade[] = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D', 'F'];
export const FEE_CATEGORIES: FeeCategory[] = [
  'tuition',
  'library',
  'lab',
  'transport',
  'exam',
  'hostel',
];
export const FEE_STATUSES: FeeStatus[] = ['pending', 'paid', 'overdue', 'waived'];
export const USER_ROLES: UserRole[] = ['admin', 'teacher', 'student'];

export const BOOTSTRAPPED_ADMIN_EMAIL = 'manasakm549@gmail.com';

export function clipString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function normalizeCode(value: string, maxLength: number): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, maxLength);
}

export function isValidOptionalUid(uid: string): boolean {
  if (uid === '') return true;
  return uid.length <= LIMITS.ID_MAX && PATTERNS.ID.test(uid);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length >= 3 && trimmed.length <= LIMITS.EMAIL_MAX && trimmed.includes('@');
}

export function isValidDateIso(dateStr: string): boolean {
  return dateStr.length === 10 && PATTERNS.DATE.test(dateStr);
}

export function computeLetterGrade(score: number, maxScore: number): ExamGrade {
  if (maxScore <= 0) return 'F';
  const pct = (score / maxScore) * 100;
  if (pct >= 95) return 'A+';
  if (pct >= 90) return 'A';
  if (pct >= 85) return 'A-';
  if (pct >= 80) return 'B+';
  if (pct >= 75) return 'B';
  if (pct >= 70) return 'B-';
  if (pct >= 65) return 'C+';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    // Prevent CSV formula injection
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
