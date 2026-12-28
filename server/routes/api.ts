import { Router } from 'express';
import { z } from 'zod';
import {
  getPrisma,
  getSchemaErrorCode,
  getSchemaStatus,
  isPostgresConfigured,
} from '../lib/prisma.ts';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  requireAuth,
  requirePostgres,
  requireRole,
  type AuthRequest,
} from '../middleware/auth.ts';

export const apiRouter = Router();

const CODE_RE = /^[A-Z0-9\-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UID_RE = /^[a-zA-Z0-9_\-]*$/;

const gradeLevels = [
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'Year 1',
  'Year 2',
  'Year 3',
  'Year 4',
] as const;

const studentSchema = z.object({
  studentCode: z.string().trim().min(2).max(24).regex(CODE_RE),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  gradeLevel: z.enum(gradeLevels),
  section: z.string().trim().min(1).max(16),
  enrollmentStatus: z.enum(['active', 'probation', 'graduated', 'withdrawn']),
  guardianName: z.string().trim().max(120).default(''),
  gpa: z.number().min(0).max(4),
  userUid: z.string().trim().max(128).regex(UID_RE).default(''),
});

const teacherSchema = z.object({
  employeeCode: z.string().trim().min(2).max(24).regex(CODE_RE),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  department: z.string().trim().min(2).max(80),
  specialization: z.string().trim().max(120).default(''),
  status: z.enum(['active', 'on_leave', 'inactive']),
  assignedClasses: z.number().int().min(0).max(30),
  userUid: z.string().trim().max(128).regex(UID_RE).default(''),
});

const courseSchema = z.object({
  courseCode: z.string().trim().min(2).max(20).regex(CODE_RE),
  title: z.string().trim().min(2).max(120),
  department: z.string().trim().min(2).max(80),
  gradeLevel: z.enum(gradeLevels),
  section: z.string().trim().min(1).max(16),
  teacherName: z.string().trim().min(2).max(120),
  room: z.string().trim().max(40).default(''),
  schedule: z.string().trim().max(80).default(''),
  credits: z.number().min(0.5).max(12),
});

const attendanceCreateSchema = z.object({
  studentId: z.string().trim().min(1).max(128),
  date: z.string().trim().regex(DATE_RE),
  status: z.enum(['present', 'absent', 'late', 'excused']),
  note: z.string().trim().max(240).default(''),
});

const attendanceUpdateSchema = z.object({
  date: z.string().trim().regex(DATE_RE),
  status: z.enum(['present', 'absent', 'late', 'excused']),
  note: z.string().trim().max(240).default(''),
});

const examBaseSchema = z.object({
  subject: z.string().trim().min(2).max(80),
  examTitle: z.string().trim().min(2).max(100),
  term: z.string().trim().min(2).max(40),
  score: z.number().min(0),
  maxScore: z.number().min(1).max(1000),
  grade: z.enum(['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D', 'F']).optional(),
  examDate: z.string().trim().regex(DATE_RE),
  status: z.enum(['draft', 'published']),
});

const examCreateSchema = examBaseSchema.extend({
  studentId: z.string().trim().min(1).max(128),
});

const feeCreateSchema = z.object({
  invoiceNumber: z.string().trim().min(3).max(28).regex(CODE_RE),
  studentId: z.string().trim().min(1).max(128),
  category: z.enum(['tuition', 'library', 'lab', 'transport', 'exam', 'hostel']),
  amount: z.number().positive().max(250000),
  dueDate: z.string().trim().regex(DATE_RE),
  status: z.enum(['pending', 'paid', 'overdue', 'waived']),
  notes: z.string().trim().max(240).default(''),
});

const feeUpdateSchema = z.object({
  category: z.enum(['tuition', 'library', 'lab', 'transport', 'exam', 'hostel']),
  amount: z.number().positive().max(250000),
  dueDate: z.string().trim().regex(DATE_RE),
  status: z.enum(['pending', 'paid', 'overdue', 'waived']),
  notes: z.string().trim().max(240).default(''),
});

const roleUpdateSchema = z.object({
  role: z.enum(['admin', 'teacher', 'student']),
});

function computeGrade(score: number, maxScore: number): string {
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

function handleRouteError(res: Parameters<Parameters<typeof apiRouter.get>[1]>[1], error: unknown): void {
  console.error('API route error:', error);
  const code = (error as { code?: string })?.code;
  if (code === 'P2002') {
    res.status(409).json({ error: 'A record with that unique code already exists.' });
    return;
  }
  if (code === 'P2025') {
    res.status(404).json({ error: 'Record not found.' });
    return;
  }
  res.status(500).json({ error: 'Database operation failed.' });
}

// Public health probe (no credentials or internal details exposed)
apiRouter.get('/health', (_req, res) => {
  const schemaStatus = getSchemaStatus();
  const errorCode = getSchemaErrorCode();
  res.json({
    ok: true,
    postgresConfigured: isPostgresConfigured(),
    schemaStatus,
    schemaReady: schemaStatus === 'ready',
    ...(errorCode ? { errorCode } : {}),
  });
});

// All remaining routes require PostgreSQL + verified Firebase ID token
apiRouter.use(requirePostgres, requireAuth);

apiRouter.get('/me', (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

apiRouter.get('/dashboard', async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    const { role, uid } = req.dbUser!;

    const courses = await prisma.course.findMany({ orderBy: { createdAt: 'desc' }, take: 150 });

    if (role === 'admin') {
      const [students, teachers, attendance, exams, fees, users, meta] = await Promise.all([
        prisma.student.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
        prisma.teacher.findMany({ orderBy: { createdAt: 'desc' }, take: 150 }),
        prisma.attendanceRecord.findMany({ orderBy: { date: 'desc' }, take: 200 }),
        prisma.examRecord.findMany({ orderBy: { examDate: 'desc' }, take: 200 }),
        prisma.feeInvoice.findMany({ orderBy: { dueDate: 'desc' }, take: 200 }),
        prisma.user.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
        prisma.metaFlag.findUnique({ where: { key: 'seed_v1' } }),
      ]);
      res.json({
        students,
        teachers,
        courses,
        attendance,
        exams,
        fees,
        users,
        isSeeded: Boolean(meta),
      });
      return;
    }

    if (role === 'teacher') {
      const [students, teachers, attendance, exams] = await Promise.all([
        prisma.student.findMany({ orderBy: { createdAt: 'desc' }, take: 200 }),
        prisma.teacher.findMany({ where: { userUid: uid }, take: 10 }),
        prisma.attendanceRecord.findMany({ orderBy: { date: 'desc' }, take: 200 }),
        prisma.examRecord.findMany({ orderBy: { examDate: 'desc' }, take: 200 }),
      ]);
      res.json({
        students,
        teachers,
        courses,
        attendance,
        exams,
        fees: [],
        users: [],
        isSeeded: true,
      });
      return;
    }

    // Student scope
    const [students, attendance, exams, fees] = await Promise.all([
      prisma.student.findMany({ where: { userUid: uid }, take: 10 }),
      prisma.attendanceRecord.findMany({ where: { studentUid: uid }, orderBy: { date: 'desc' }, take: 150 }),
      prisma.examRecord.findMany({
        where: { studentUid: uid, status: 'published' },
        orderBy: { examDate: 'desc' },
        take: 150,
      }),
      prisma.feeInvoice.findMany({ where: { studentUid: uid }, orderBy: { dueDate: 'desc' }, take: 100 }),
    ]);
    res.json({
      students,
      teachers: [],
      courses,
      attendance,
      exams,
      fees,
      users: [],
      isSeeded: true,
    });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- Students ----------
apiRouter.post('/students', requireRole('admin'), async (req: AuthRequest, res) => {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid student payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.student.create({
      data: { ...parsed.data, createdBy: req.dbUser!.uid },
    });
    res.status(201).json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.put('/students/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  const parsed = studentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid student payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.student.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.delete('/students/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    await prisma.student.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- Teachers ----------
apiRouter.post('/teachers', requireRole('admin'), async (req: AuthRequest, res) => {
  const parsed = teacherSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid teacher payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.teacher.create({
      data: { ...parsed.data, createdBy: req.dbUser!.uid },
    });
    res.status(201).json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.put('/teachers/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  const parsed = teacherSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid teacher payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.teacher.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.delete('/teachers/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    await prisma.teacher.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- Courses ----------
apiRouter.post('/courses', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid course payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.course.create({
      data: { ...parsed.data, createdBy: req.dbUser!.uid },
    });
    res.status(201).json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.put('/courses/:id', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid course payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.course.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.delete('/courses/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    await prisma.course.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- Attendance ----------
apiRouter.post('/attendance', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  const parsed = attendanceCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid attendance payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const student = await prisma.student.findUnique({ where: { id: parsed.data.studentId } });
    if (!student) {
      res.status(404).json({ error: 'Referenced student not found.' });
      return;
    }
    const record = await prisma.attendanceRecord.create({
      data: {
        studentId: student.id,
        studentName: student.fullName,
        studentUid: student.userUid,
        gradeLevel: student.gradeLevel,
        section: student.section,
        date: parsed.data.date,
        status: parsed.data.status,
        note: parsed.data.note,
        recordedBy: req.dbUser!.uid,
      },
    });
    res.status(201).json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.put('/attendance/:id', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  const parsed = attendanceUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid attendance update.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.attendanceRecord.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.delete('/attendance/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    await prisma.attendanceRecord.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- Exams ----------
apiRouter.post('/exams', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  const parsed = examCreateSchema.safeParse(req.body);
  if (!parsed.success || parsed.data.score > parsed.data.maxScore) {
    res.status(400).json({ error: 'Invalid exam payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const student = await prisma.student.findUnique({ where: { id: parsed.data.studentId } });
    if (!student) {
      res.status(404).json({ error: 'Referenced student not found.' });
      return;
    }
    const grade = parsed.data.grade ?? computeGrade(parsed.data.score, parsed.data.maxScore);
    const record = await prisma.examRecord.create({
      data: {
        studentId: student.id,
        studentName: student.fullName,
        studentUid: student.userUid,
        subject: parsed.data.subject,
        examTitle: parsed.data.examTitle,
        term: parsed.data.term,
        score: parsed.data.score,
        maxScore: parsed.data.maxScore,
        grade,
        examDate: parsed.data.examDate,
        status: parsed.data.status,
        recordedBy: req.dbUser!.uid,
      },
    });
    res.status(201).json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.put('/exams/:id', requireRole('admin', 'teacher'), async (req: AuthRequest, res) => {
  const parsed = examBaseSchema.safeParse(req.body);
  if (!parsed.success || parsed.data.score > parsed.data.maxScore) {
    res.status(400).json({ error: 'Invalid exam payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const existing = await prisma.examRecord.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: 'Exam record not found.' });
      return;
    }
    if (req.dbUser!.role === 'teacher' && existing.status === 'published') {
      res.status(403).json({ error: 'Published exam results can only be amended by an administrator.' });
      return;
    }
    const grade = parsed.data.grade ?? computeGrade(parsed.data.score, parsed.data.maxScore);
    const record = await prisma.examRecord.update({
      where: { id: req.params.id },
      data: {
        subject: parsed.data.subject,
        examTitle: parsed.data.examTitle,
        term: parsed.data.term,
        score: parsed.data.score,
        maxScore: parsed.data.maxScore,
        grade,
        examDate: parsed.data.examDate,
        status: parsed.data.status,
      },
    });
    res.json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.delete('/exams/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    await prisma.examRecord.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- Fees ----------
apiRouter.post('/fees', requireRole('admin'), async (req: AuthRequest, res) => {
  const parsed = feeCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid invoice payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const student = await prisma.student.findUnique({ where: { id: parsed.data.studentId } });
    if (!student) {
      res.status(404).json({ error: 'Referenced student not found.' });
      return;
    }
    const record = await prisma.feeInvoice.create({
      data: {
        invoiceNumber: parsed.data.invoiceNumber,
        studentId: student.id,
        studentName: student.fullName,
        studentUid: student.userUid,
        category: parsed.data.category,
        amount: parsed.data.amount,
        dueDate: parsed.data.dueDate,
        status: parsed.data.status,
        notes: parsed.data.notes,
        createdBy: req.dbUser!.uid,
      },
    });
    res.status(201).json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.put('/fees/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  const parsed = feeUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid invoice payload.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.feeInvoice.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

apiRouter.delete('/fees/:id', requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    await prisma.feeInvoice.delete({ where: { id: req.params.id } });
    res.status(204).end();
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- User Role Management ----------
apiRouter.patch('/users/:uid/role', requireRole('admin'), async (req: AuthRequest, res) => {
  const parsed = roleUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid role value.' });
    return;
  }
  const callerIsBootAdmin = req.dbUser!.email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
  if (parsed.data.role === 'admin' && !callerIsBootAdmin) {
    res.status(403).json({ error: 'Only the primary administrator may grant admin access.' });
    return;
  }
  try {
    const prisma = getPrisma();
    const record = await prisma.user.update({
      where: { uid: req.params.uid },
      data: { role: parsed.data.role },
    });
    res.json(record);
  } catch (error) {
    handleRouteError(res, error);
  }
});

// ---------- Guarded One-Time Sample Seed ----------
apiRouter.post('/seed', requireRole('admin'), async (req: AuthRequest, res) => {
  try {
    const prisma = getPrisma();
    const existing = await prisma.metaFlag.findUnique({ where: { key: 'seed_v1' } });
    if (existing) {
      res.json({ seeded: false });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const adminUid = req.dbUser!.uid;

    await prisma.$transaction(async (tx) => {
      const s1 = await tx.student.create({
        data: {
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
        },
      });
      const s2 = await tx.student.create({
        data: {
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
        },
      });
      await tx.teacher.create({
        data: {
          employeeCode: 'FAC-2026-001',
          fullName: 'Dr. Elena Vance',
          email: 'elena.vance@edumanage.edu',
          department: 'Mathematics',
          specialization: 'Applied Calculus & Linear Systems',
          status: 'active',
          assignedClasses: 4,
          userUid: '',
          createdBy: adminUid,
        },
      });
      await tx.course.createMany({
        data: [
          {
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
          },
          {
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
          },
        ],
      });
      await tx.attendanceRecord.createMany({
        data: [
          {
            studentId: s1.id,
            studentName: s1.fullName,
            studentUid: '',
            gradeLevel: s1.gradeLevel,
            section: s1.section,
            date: today,
            status: 'present',
            note: 'On time for morning seminar',
            recordedBy: adminUid,
          },
          {
            studentId: s2.id,
            studentName: s2.fullName,
            studentUid: '',
            gradeLevel: s2.gradeLevel,
            section: s2.section,
            date: today,
            status: 'late',
            note: 'Arrived 10 minutes after bell',
            recordedBy: adminUid,
          },
        ],
      });
      await tx.examRecord.create({
        data: {
          studentId: s1.id,
          studentName: s1.fullName,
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
        },
      });
      await tx.feeInvoice.create({
        data: {
          invoiceNumber: 'INV-2026-1001',
          studentId: s2.id,
          studentName: s2.fullName,
          studentUid: '',
          category: 'tuition',
          amount: 4200,
          dueDate: today,
          status: 'pending',
          notes: 'Fall 2026 semester tuition balance',
          createdBy: adminUid,
        },
      });
      await tx.metaFlag.create({
        data: {
          key: 'seed_v1',
          initialized: true,
          initializedBy: adminUid,
        },
      });
    });

    res.status(201).json({ seeded: true });
  } catch (error) {
    handleRouteError(res, error);
  }
});
