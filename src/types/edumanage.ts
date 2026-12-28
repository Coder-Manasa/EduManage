export type UserRole = 'admin' | 'teacher' | 'student';

export type GradeLevel =
  | 'Grade 9'
  | 'Grade 10'
  | 'Grade 11'
  | 'Grade 12'
  | 'Year 1'
  | 'Year 2'
  | 'Year 3'
  | 'Year 4';

export type EnrollmentStatus = 'active' | 'probation' | 'graduated' | 'withdrawn';
export type FacultyStatus = 'active' | 'on_leave' | 'inactive';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type ExamStatus = 'draft' | 'published';
export type ExamGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D' | 'F';
export type FeeCategory = 'tuition' | 'library' | 'lab' | 'transport' | 'exam' | 'hostel';
export type FeeStatus = 'pending' | 'paid' | 'overdue' | 'waived';

export type NavSection =
  | 'overview'
  | 'students'
  | 'teachers'
  | 'courses'
  | 'attendance'
  | 'exams'
  | 'fees'
  | 'access';

export interface TimestampLike {
  toDate?: () => Date;
  seconds?: number;
}

export interface UserProfile {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  department?: string;
  phone?: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface StudentRecord {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  gradeLevel: GradeLevel;
  section: string;
  enrollmentStatus: EnrollmentStatus;
  guardianName: string;
  gpa: number;
  userUid: string;
  createdBy: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface TeacherRecord {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  specialization: string;
  status: FacultyStatus;
  assignedClasses: number;
  userUid: string;
  createdBy: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface CourseRecord {
  id: string;
  courseCode: string;
  title: string;
  department: string;
  gradeLevel: GradeLevel;
  section: string;
  teacherName: string;
  room: string;
  schedule: string;
  credits: number;
  createdBy: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentUid: string;
  gradeLevel: GradeLevel;
  section: string;
  date: string;
  status: AttendanceStatus;
  note: string;
  recordedBy: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface ExamRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentUid: string;
  subject: string;
  examTitle: string;
  term: string;
  score: number;
  maxScore: number;
  grade: ExamGrade;
  examDate: string;
  status: ExamStatus;
  recordedBy: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface FeeInvoiceRecord {
  id: string;
  invoiceNumber: string;
  studentId: string;
  studentName: string;
  studentUid: string;
  category: FeeCategory;
  amount: number;
  dueDate: string;
  status: FeeStatus;
  notes: string;
  createdBy: string;
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface InstitutionData {
  students: StudentRecord[];
  teachers: TeacherRecord[];
  courses: CourseRecord[];
  attendance: AttendanceRecord[];
  exams: ExamRecord[];
  fees: FeeInvoiceRecord[];
  users: UserProfile[];
  isSeeded: boolean;
}
