import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import { authApiFetch, isPostgresBackendActive } from './apiClient.ts';
import {
  clipString,
  computeLetterGrade,
  generateSafeId,
  LIMITS,
  normalizeCode,
  todayIso,
} from './validation.ts';
import type {
  AttendanceRecord,
  AttendanceStatus,
  CourseRecord,
  EnrollmentStatus,
  ExamGrade,
  ExamRecord,
  ExamStatus,
  FacultyStatus,
  FeeCategory,
  FeeInvoiceRecord,
  FeeStatus,
  GradeLevel,
  InstitutionData,
  StudentRecord,
  TeacherRecord,
  UserProfile,
  UserRole,
} from '../types/edumanage.ts';

function mapDocs<T extends { id: string }>(
  docs: { id: string; data: () => Record<string, unknown> }[],
): T[] {
  return docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) }) as T);
}

export async function loadInstitutionData(role: UserRole, uid: string): Promise<InstitutionData> {
  if (await isPostgresBackendActive()) {
    return authApiFetch<InstitutionData>('/api/dashboard');
  }

  const result: InstitutionData = {
    students: [],
    teachers: [],
    courses: [],
    attendance: [],
    exams: [],
    fees: [],
    users: [],
    isSeeded: false,
  };

  // Courses are readable by all verified users
  try {
    const snap = await getDocs(query(collection(db, 'courses'), limit(150)));
    result.courses = mapDocs<CourseRecord>(snap.docs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'courses');
  }

  if (role === 'admin') {
    try {
      const [stuSnap, teaSnap, attSnap, exSnap, feeSnap, usrSnap, metaSnap] = await Promise.all([
        getDocs(query(collection(db, 'students'), limit(200))),
        getDocs(query(collection(db, 'teachers'), limit(150))),
        getDocs(query(collection(db, 'attendance'), limit(200))),
        getDocs(query(collection(db, 'exams'), limit(200))),
        getDocs(query(collection(db, 'fees'), limit(200))),
        getDocs(query(collection(db, 'users'), limit(200))),
        getDoc(doc(db, 'meta', 'seed_v1')),
      ]);
      result.students = mapDocs<StudentRecord>(stuSnap.docs);
      result.teachers = mapDocs<TeacherRecord>(teaSnap.docs);
      result.attendance = mapDocs<AttendanceRecord>(attSnap.docs);
      result.exams = mapDocs<ExamRecord>(exSnap.docs);
      result.fees = mapDocs<FeeInvoiceRecord>(feeSnap.docs);
      result.users = mapDocs<UserProfile>(usrSnap.docs);
      result.isSeeded = metaSnap.exists();
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_dashboard');
    }
    return result;
  }

  if (role === 'teacher') {
    try {
      const [stuSnap, attSnap, exSnap, teaSnap] = await Promise.all([
        getDocs(query(collection(db, 'students'), limit(200))),
        getDocs(query(collection(db, 'attendance'), limit(200))),
        getDocs(query(collection(db, 'exams'), limit(200))),
        getDocs(query(collection(db, 'teachers'), where('userUid', '==', uid), limit(10))),
      ]);
      result.students = mapDocs<StudentRecord>(stuSnap.docs);
      result.attendance = mapDocs<AttendanceRecord>(attSnap.docs);
      result.exams = mapDocs<ExamRecord>(exSnap.docs);
      result.teachers = mapDocs<TeacherRecord>(teaSnap.docs);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'teacher_dashboard');
    }
    return result;
  }

  // Student view: strictly scoped queries matching firestore.rules
  try {
    const [stuSnap, attSnap, exSnap, feeSnap] = await Promise.all([
      getDocs(query(collection(db, 'students'), where('userUid', '==', uid), limit(10))),
      getDocs(query(collection(db, 'attendance'), where('studentUid', '==', uid), limit(150))),
      getDocs(
        query(
          collection(db, 'exams'),
          where('studentUid', '==', uid),
          where('status', '==', 'published'),
          limit(150),
        ),
      ),
      getDocs(query(collection(db, 'fees'), where('studentUid', '==', uid), limit(100))),
    ]);
    result.students = mapDocs<StudentRecord>(stuSnap.docs);
    result.attendance = mapDocs<AttendanceRecord>(attSnap.docs);
    result.exams = mapDocs<ExamRecord>(exSnap.docs);
    result.fees = mapDocs<FeeInvoiceRecord>(feeSnap.docs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'student_dashboard');
  }
  return result;
}

// ---------- Students ----------
export interface StudentInput {
  studentCode: string;
  fullName: string;
  email: string;
  gradeLevel: GradeLevel;
  section: string;
  enrollmentStatus: EnrollmentStatus;
  guardianName: string;
  gpa: number;
  userUid: string;
}

export async function createStudent(input: StudentInput, adminUid: string): Promise<string> {
  const payload = {
    studentCode: normalizeCode(input.studentCode, LIMITS.STUDENT_CODE_MAX),
    fullName: clipString(input.fullName, LIMITS.FULL_NAME_MAX),
    email: clipString(input.email, LIMITS.EMAIL_MAX),
    gradeLevel: input.gradeLevel,
    section: clipString(input.section, LIMITS.SECTION_MAX),
    enrollmentStatus: input.enrollmentStatus,
    guardianName: clipString(input.guardianName, LIMITS.GUARDIAN_MAX),
    gpa: Math.min(4, Math.max(0, Number(input.gpa) || 0)),
    userUid: clipString(input.userUid, LIMITS.ID_MAX),
  };
  if (await isPostgresBackendActive()) {
    const created = await authApiFetch<{ id: string }>('/api/students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return created.id;
  }

  const id = generateSafeId('stu');
  const path = `students/${id}`;
  try {
    await setDoc(doc(db, 'students', id), {
      ...payload,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateStudent(id: string, input: StudentInput): Promise<void> {
  const payload = {
    studentCode: normalizeCode(input.studentCode, LIMITS.STUDENT_CODE_MAX),
    fullName: clipString(input.fullName, LIMITS.FULL_NAME_MAX),
    email: clipString(input.email, LIMITS.EMAIL_MAX),
    gradeLevel: input.gradeLevel,
    section: clipString(input.section, LIMITS.SECTION_MAX),
    enrollmentStatus: input.enrollmentStatus,
    guardianName: clipString(input.guardianName, LIMITS.GUARDIAN_MAX),
    gpa: Math.min(4, Math.max(0, Number(input.gpa) || 0)),
    userUid: clipString(input.userUid, LIMITS.ID_MAX),
  };
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/students/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return;
  }

  const path = `students/${id}`;
  try {
    await updateDoc(doc(db, 'students', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteStudent(id: string): Promise<void> {
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/students/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return;
  }

  const path = `students/${id}`;
  try {
    await deleteDoc(doc(db, 'students', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------- Teachers ----------
export interface TeacherInput {
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  specialization: string;
  status: FacultyStatus;
  assignedClasses: number;
  userUid: string;
}

export async function createTeacher(input: TeacherInput, adminUid: string): Promise<string> {
  const payload = {
    employeeCode: normalizeCode(input.employeeCode, LIMITS.EMPLOYEE_CODE_MAX),
    fullName: clipString(input.fullName, LIMITS.FULL_NAME_MAX),
    email: clipString(input.email, LIMITS.EMAIL_MAX),
    department: clipString(input.department, LIMITS.DEPARTMENT_MAX),
    specialization: clipString(input.specialization, LIMITS.SPECIALIZATION_MAX),
    status: input.status,
    assignedClasses: Math.min(
      LIMITS.ASSIGNED_CLASSES_MAX,
      Math.max(0, Math.round(Number(input.assignedClasses) || 0)),
    ),
    userUid: clipString(input.userUid, LIMITS.ID_MAX),
  };
  if (await isPostgresBackendActive()) {
    const created = await authApiFetch<{ id: string }>('/api/teachers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return created.id;
  }

  const id = generateSafeId('tea');
  const path = `teachers/${id}`;
  try {
    await setDoc(doc(db, 'teachers', id), {
      ...payload,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateTeacher(id: string, input: TeacherInput): Promise<void> {
  const payload = {
    employeeCode: normalizeCode(input.employeeCode, LIMITS.EMPLOYEE_CODE_MAX),
    fullName: clipString(input.fullName, LIMITS.FULL_NAME_MAX),
    email: clipString(input.email, LIMITS.EMAIL_MAX),
    department: clipString(input.department, LIMITS.DEPARTMENT_MAX),
    specialization: clipString(input.specialization, LIMITS.SPECIALIZATION_MAX),
    status: input.status,
    assignedClasses: Math.min(
      LIMITS.ASSIGNED_CLASSES_MAX,
      Math.max(0, Math.round(Number(input.assignedClasses) || 0)),
    ),
    userUid: clipString(input.userUid, LIMITS.ID_MAX),
  };
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/teachers/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return;
  }

  const path = `teachers/${id}`;
  try {
    await updateDoc(doc(db, 'teachers', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTeacher(id: string): Promise<void> {
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/teachers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return;
  }

  const path = `teachers/${id}`;
  try {
    await deleteDoc(doc(db, 'teachers', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------- Courses ----------
export interface CourseInput {
  courseCode: string;
  title: string;
  department: string;
  gradeLevel: GradeLevel;
  section: string;
  teacherName: string;
  room: string;
  schedule: string;
  credits: number;
}

export async function createCourse(input: CourseInput, staffUid: string): Promise<string> {
  const payload = {
    courseCode: normalizeCode(input.courseCode, LIMITS.COURSE_CODE_MAX),
    title: clipString(input.title, LIMITS.FULL_NAME_MAX),
    department: clipString(input.department, LIMITS.DEPARTMENT_MAX),
    gradeLevel: input.gradeLevel,
    section: clipString(input.section, LIMITS.SECTION_MAX),
    teacherName: clipString(input.teacherName, LIMITS.FULL_NAME_MAX),
    room: clipString(input.room, LIMITS.ROOM_MAX),
    schedule: clipString(input.schedule, LIMITS.SCHEDULE_MAX),
    credits: Math.min(LIMITS.CREDITS_MAX, Math.max(0.5, Number(input.credits) || 1)),
  };
  if (await isPostgresBackendActive()) {
    const created = await authApiFetch<{ id: string }>('/api/courses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return created.id;
  }

  const id = generateSafeId('crs');
  const path = `courses/${id}`;
  try {
    await setDoc(doc(db, 'courses', id), {
      ...payload,
      createdBy: staffUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCourse(id: string, input: CourseInput): Promise<void> {
  const payload = {
    courseCode: normalizeCode(input.courseCode, LIMITS.COURSE_CODE_MAX),
    title: clipString(input.title, LIMITS.FULL_NAME_MAX),
    department: clipString(input.department, LIMITS.DEPARTMENT_MAX),
    gradeLevel: input.gradeLevel,
    section: clipString(input.section, LIMITS.SECTION_MAX),
    teacherName: clipString(input.teacherName, LIMITS.FULL_NAME_MAX),
    room: clipString(input.room, LIMITS.ROOM_MAX),
    schedule: clipString(input.schedule, LIMITS.SCHEDULE_MAX),
    credits: Math.min(LIMITS.CREDITS_MAX, Math.max(0.5, Number(input.credits) || 1)),
  };
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/courses/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return;
  }

  const path = `courses/${id}`;
  try {
    await updateDoc(doc(db, 'courses', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCourse(id: string): Promise<void> {
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/courses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return;
  }

  const path = `courses/${id}`;
  try {
    await deleteDoc(doc(db, 'courses', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------- Attendance ----------
export interface AttendanceInput {
  student: StudentRecord;
  date: string;
  status: AttendanceStatus;
  note: string;
}

export async function createAttendance(input: AttendanceInput, staffUid: string): Promise<string> {
  const note = clipString(input.note, LIMITS.NOTE_MAX);
  if (await isPostgresBackendActive()) {
    const created = await authApiFetch<{ id: string }>('/api/attendance', {
      method: 'POST',
      body: JSON.stringify({
        studentId: input.student.id,
        date: input.date,
        status: input.status,
        note,
      }),
    });
    return created.id;
  }

  const id = generateSafeId('att');
  const path = `attendance/${id}`;
  try {
    await setDoc(doc(db, 'attendance', id), {
      studentId: input.student.id,
      studentName: clipString(input.student.fullName, LIMITS.FULL_NAME_MAX),
      studentUid: clipString(input.student.userUid, LIMITS.ID_MAX),
      gradeLevel: input.student.gradeLevel,
      section: clipString(input.student.section, LIMITS.SECTION_MAX),
      date: input.date,
      status: input.status,
      note,
      recordedBy: staffUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAttendance(
  id: string,
  updates: { status: AttendanceStatus; note: string; date: string },
): Promise<void> {
  const payload = {
    status: updates.status,
    note: clipString(updates.note, LIMITS.NOTE_MAX),
    date: updates.date,
  };
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/attendance/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return;
  }

  const path = `attendance/${id}`;
  try {
    await updateDoc(doc(db, 'attendance', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAttendance(id: string): Promise<void> {
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/attendance/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return;
  }

  const path = `attendance/${id}`;
  try {
    await deleteDoc(doc(db, 'attendance', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------- Exams ----------
export interface ExamInput {
  student: StudentRecord;
  subject: string;
  examTitle: string;
  term: string;
  score: number;
  maxScore: number;
  grade?: ExamGrade;
  examDate: string;
  status: ExamStatus;
}

export async function createExam(input: ExamInput, staffUid: string): Promise<string> {
  const maxScore = Math.min(LIMITS.MAX_SCORE_MAX, Math.max(1, Number(input.maxScore) || 100));
  const score = Math.min(maxScore, Math.max(0, Number(input.score) || 0));
  const grade = input.grade ?? computeLetterGrade(score, maxScore);
  const payload = {
    subject: clipString(input.subject, LIMITS.SUBJECT_MAX),
    examTitle: clipString(input.examTitle, LIMITS.EXAM_TITLE_MAX),
    term: clipString(input.term, LIMITS.TERM_MAX),
    score,
    maxScore,
    grade,
    examDate: input.examDate,
    status: input.status,
  };
  if (await isPostgresBackendActive()) {
    const created = await authApiFetch<{ id: string }>('/api/exams', {
      method: 'POST',
      body: JSON.stringify({ studentId: input.student.id, ...payload }),
    });
    return created.id;
  }

  const id = generateSafeId('exm');
  const path = `exams/${id}`;
  try {
    await setDoc(doc(db, 'exams', id), {
      studentId: input.student.id,
      studentName: clipString(input.student.fullName, LIMITS.FULL_NAME_MAX),
      studentUid: clipString(input.student.userUid, LIMITS.ID_MAX),
      ...payload,
      recordedBy: staffUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateExam(
  id: string,
  input: {
    subject: string;
    examTitle: string;
    term: string;
    score: number;
    maxScore: number;
    grade?: ExamGrade;
    examDate: string;
    status: ExamStatus;
  },
): Promise<void> {
  const maxScore = Math.min(LIMITS.MAX_SCORE_MAX, Math.max(1, Number(input.maxScore) || 100));
  const score = Math.min(maxScore, Math.max(0, Number(input.score) || 0));
  const grade = input.grade ?? computeLetterGrade(score, maxScore);
  const payload = {
    subject: clipString(input.subject, LIMITS.SUBJECT_MAX),
    examTitle: clipString(input.examTitle, LIMITS.EXAM_TITLE_MAX),
    term: clipString(input.term, LIMITS.TERM_MAX),
    score,
    maxScore,
    grade,
    examDate: input.examDate,
    status: input.status,
  };
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/exams/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return;
  }

  const path = `exams/${id}`;
  try {
    await updateDoc(doc(db, 'exams', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteExam(id: string): Promise<void> {
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/exams/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return;
  }

  const path = `exams/${id}`;
  try {
    await deleteDoc(doc(db, 'exams', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------- Fees ----------
export interface FeeInput {
  invoiceNumber: string;
  student: StudentRecord;
  category: FeeCategory;
  amount: number;
  dueDate: string;
  status: FeeStatus;
  notes: string;
}

export async function createFee(input: FeeInput, adminUid: string): Promise<string> {
  const invoiceNumber = normalizeCode(input.invoiceNumber, LIMITS.INVOICE_NUMBER_MAX);
  const payload = {
    category: input.category,
    amount: Math.min(LIMITS.FEE_MAX, Math.max(1, Number(input.amount) || 1)),
    dueDate: input.dueDate,
    status: input.status,
    notes: clipString(input.notes, LIMITS.NOTE_MAX),
  };
  if (await isPostgresBackendActive()) {
    const created = await authApiFetch<{ id: string }>('/api/fees', {
      method: 'POST',
      body: JSON.stringify({
        invoiceNumber,
        studentId: input.student.id,
        ...payload,
      }),
    });
    return created.id;
  }

  const id = generateSafeId('fee');
  const path = `fees/${id}`;
  try {
    await setDoc(doc(db, 'fees', id), {
      invoiceNumber,
      studentId: input.student.id,
      studentName: clipString(input.student.fullName, LIMITS.FULL_NAME_MAX),
      studentUid: clipString(input.student.userUid, LIMITS.ID_MAX),
      ...payload,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateFee(
  id: string,
  input: {
    category: FeeCategory;
    amount: number;
    dueDate: string;
    status: FeeStatus;
    notes: string;
  },
): Promise<void> {
  const payload = {
    category: input.category,
    amount: Math.min(LIMITS.FEE_MAX, Math.max(1, Number(input.amount) || 1)),
    dueDate: input.dueDate,
    status: input.status,
    notes: clipString(input.notes, LIMITS.NOTE_MAX),
  };
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/fees/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return;
  }

  const path = `fees/${id}`;
  try {
    await updateDoc(doc(db, 'fees', id), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteFee(id: string): Promise<void> {
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/fees/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return;
  }

  const path = `fees/${id}`;
  try {
    await deleteDoc(doc(db, 'fees', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------- User Role Management ----------
export async function updateUserRole(
  targetUser: UserProfile,
  newRole: UserRole,
  granterUid: string,
  isBootstrappedAdminUser: boolean,
): Promise<void> {
  if (await isPostgresBackendActive()) {
    await authApiFetch(`/api/users/${encodeURIComponent(targetUser.uid)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: newRole }),
    });
    return;
  }

  const path = `users/${targetUser.uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', targetUser.uid), {
      role: newRole,
      updatedAt: serverTimestamp(),
    });
    if (newRole === 'admin' && isBootstrappedAdminUser) {
      batch.set(doc(db, 'admins', targetUser.uid), {
        uid: targetUser.uid,
        email: targetUser.email,
        grantedBy: granterUid,
        createdAt: serverTimestamp(),
      });
    } else if (newRole !== 'admin' && targetUser.role === 'admin' && isBootstrappedAdminUser && targetUser.uid !== granterUid) {
      batch.delete(doc(db, 'admins', targetUser.uid));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------- Guarded One-Time Sample Seed (<= 10 documents total) ----------
export async function seedSampleRecords(adminUid: string): Promise<boolean> {
  if (await isPostgresBackendActive()) {
    const res = await authApiFetch<{ seeded: boolean }>('/api/seed', {
      method: 'POST',
    });
    return Boolean(res.seeded);
  }

  const sentinelRef = doc(db, 'meta', 'seed_v1');
  try {
    const existing = await getDoc(sentinelRef);
    if (existing.exists()) return false;

    const today = todayIso();
    const stu1Id = 'stu_seed_maya_lin';
    const stu2Id = 'stu_seed_daniel_okafor';

    // Batch 1 (5 docs): 2 students, 1 teacher, 2 courses
    const batch1 = writeBatch(db);
    batch1.set(doc(db, 'students', stu1Id), {
      studentCode: 'STU-2026-001',
      fullName: 'Maya Lin',
      email: 'maya.lin@edumanage.edu',
      gradeLevel: 'Grade 11',
      section: 'A',
      enrollmentStatus: 'active',
      guardianName: 'David Lin',
      gpa: 3.84,
      userUid: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'students', stu2Id), {
      studentCode: 'STU-2026-002',
      fullName: 'Daniel Okafor',
      email: 'daniel.okafor@edumanage.edu',
      gradeLevel: 'Grade 12',
      section: 'B',
      enrollmentStatus: 'active',
      guardianName: 'Grace Okafor',
      gpa: 3.52,
      userUid: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'teachers', 'tea_seed_elena_vance'), {
      employeeCode: 'FAC-2026-001',
      fullName: 'Dr. Elena Vance',
      email: 'elena.vance@edumanage.edu',
      department: 'Mathematics',
      specialization: 'Applied Calculus & Linear Systems',
      status: 'active',
      assignedClasses: 4,
      userUid: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'courses', 'crs_seed_math_301'), {
      courseCode: 'MATH-301',
      title: 'Calculus & Linear Systems',
      department: 'Mathematics',
      gradeLevel: 'Grade 11',
      section: 'A',
      teacherName: 'Dr. Elena Vance',
      room: 'Hall 204',
      schedule: 'Mon / Wed / Fri · 09:00',
      credits: 4,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'courses', 'crs_seed_cs_204'), {
      courseCode: 'CS-204',
      title: 'Data Structures & Algorithms',
      department: 'Computer Science',
      gradeLevel: 'Grade 12',
      section: 'B',
      teacherName: 'Dr. Elena Vance',
      room: 'Lab 112',
      schedule: 'Tue / Thu · 10:30',
      credits: 4,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();

    // Batch 2 (5 docs): 2 attendance, 1 exam, 1 fee, 1 sentinel (10 docs total)
    const batch2 = writeBatch(db);
    batch2.set(doc(db, 'attendance', 'att_seed_1'), {
      studentId: stu1Id,
      studentName: 'Maya Lin',
      studentUid: '',
      gradeLevel: 'Grade 11',
      section: 'A',
      date: today,
      status: 'present',
      note: 'On time for morning seminar',
      recordedBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch2.set(doc(db, 'attendance', 'att_seed_2'), {
      studentId: stu2Id,
      studentName: 'Daniel Okafor',
      studentUid: '',
      gradeLevel: 'Grade 12',
      section: 'B',
      date: today,
      status: 'late',
      note: 'Arrived 10 minutes after bell',
      recordedBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch2.set(doc(db, 'exams', 'exm_seed_1'), {
      studentId: stu1Id,
      studentName: 'Maya Lin',
      studentUid: '',
      subject: 'Calculus & Linear Systems',
      examTitle: 'Midterm Assessment',
      term: 'Fall 2026',
      score: 91,
      maxScore: 100,
      grade: 'A',
      examDate: today,
      status: 'published',
      recordedBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch2.set(doc(db, 'fees', 'fee_seed_1'), {
      invoiceNumber: 'INV-2026-1001',
      studentId: stu2Id,
      studentName: 'Daniel Okafor',
      studentUid: '',
      category: 'tuition',
      amount: 4200,
      dueDate: today,
      status: 'pending',
      notes: 'Fall 2026 semester tuition balance',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch2.set(sentinelRef, {
      initialized: true,
      initializedBy: adminUid,
      createdAt: serverTimestamp(),
    });
    await batch2.commit();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'meta/seed_v1');
  }
}
