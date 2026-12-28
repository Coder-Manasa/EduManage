import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarCheck2,
  ClipboardList,
  GraduationCap,
  Receipt,
  Users,
} from 'lucide-react';
import { formatCurrency } from '../lib/validation.ts';
import { AvatarInitials } from './BrandAndAvatar.tsx';
import { StatusText } from './StatusText.tsx';
import type { InstitutionData, NavSection, UserProfile, UserRole } from '../types/edumanage.ts';

const BANNER_IMAGE = '/src/assets/images/academic_hall_banner_1798464021658.jpg';
const COURTYARD_IMAGE = '/src/assets/images/institution_emblem_photo_1798464019563.jpg';

interface OverviewViewProps {
  data: InstitutionData;
  role: UserRole;
  profile: UserProfile;
  onNavigate: (section: NavSection) => void;
  onSeedSample: () => Promise<void>;
  seeding: boolean;
}

export function OverviewView({
  data,
  role,
  profile,
  onNavigate,
  onSeedSample,
  seeding,
}: OverviewViewProps) {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [courtyardFailed, setCourtyardFailed] = useState(false);

  const activeStudents = data.students.filter((s) => s.enrollmentStatus === 'active').length;
  const activeRatio =
    data.students.length > 0 ? Math.round((activeStudents / data.students.length) * 100) : 0;

  const presentCount = data.attendance.filter((a) => a.status === 'present').length;
  const lateCount = data.attendance.filter((a) => a.status === 'late').length;
  const absentCount = data.attendance.filter((a) => a.status === 'absent').length;
  const excusedCount = data.attendance.filter((a) => a.status === 'excused').length;
  const attendanceRate =
    data.attendance.length > 0
      ? Math.round(((presentCount + lateCount) / data.attendance.length) * 100)
      : 0;

  const collectedFees = data.fees
    .filter((f) => f.status === 'paid')
    .reduce((sum, f) => sum + f.amount, 0);
  const outstandingFees = data.fees
    .filter((f) => f.status === 'pending' || f.status === 'overdue')
    .reduce((sum, f) => sum + f.amount, 0);
  const totalBilled = collectedFees + outstandingFees;
  const collectionPct = totalBilled > 0 ? Math.round((collectedFees / totalBilled) * 100) : 0;

  const avgExamPct =
    data.exams.length > 0
      ? Math.round(
          (data.exams.reduce((sum, e) => sum + e.score / (e.maxScore || 1), 0) /
            data.exams.length) *
            100,
        )
      : 0;

  const attendanceChartData = [
    { name: 'Present', count: presentCount, color: '#15803D' },
    { name: 'Late', count: lateCount, color: '#D97706' },
    { name: 'Excused', count: excusedCount, color: '#64748B' },
    { name: 'Absent', count: absentCount, color: '#DC2626' },
  ];

  const isEmpty =
    data.students.length === 0 &&
    data.courses.length === 0 &&
    data.attendance.length === 0 &&
    data.exams.length === 0;

  const rawQuickLinks: { section: NavSection; label: string; detail: string; show: boolean }[] = [
    {
      section: 'students',
      label: 'Student Registry',
      detail: `${data.students.length} enrolled`,
      show: role === 'admin' || role === 'teacher',
    },
    {
      section: 'teachers',
      label: 'Faculty Directory',
      detail: `${data.teachers.length} members`,
      show: role === 'admin',
    },
    {
      section: 'courses',
      label: 'Course Catalog',
      detail: `${data.courses.length} active`,
      show: true,
    },
    {
      section: 'attendance',
      label: 'Daily Attendance',
      detail: data.attendance.length > 0 ? `${attendanceRate}% rate` : 'Not logged',
      show: true,
    },
    {
      section: 'exams',
      label: 'Examinations',
      detail: `${data.exams.length} results`,
      show: true,
    },
    {
      section: 'fees',
      label: 'Fees & Ledger',
      detail: `${formatCurrency(outstandingFees)} due`,
      show: role === 'admin' || role === 'student',
    },
  ];
  const quickLinks = rawQuickLinks.filter((l) => l.show);

  return (
    <div className="space-y-7 animate-view-enter">
      {/* Full-bleed photographic editorial hero card */}
      <section className="relative rounded-2xl overflow-hidden bg-[#0C1829] shadow-[0_20px_48px_-24px_rgba(12,24,41,0.42)]">
        {!bannerFailed ? (
          <img
            src={BANNER_IMAGE}
            alt="Minimalist modern university seminar room with natural north light"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-end pr-16 bg-gradient-to-br from-[#0C1829] via-[#13233B] to-[#1D4ED8]/80 text-white/15">
            <Building2 className="w-40 h-40" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0C1829]/95 via-[#0C1829]/78 to-[#0C1829]/28" />

        <div className="relative z-10 p-8 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#BFDBFE] tracking-wide mb-3">
              {role === 'admin'
                ? 'Institutional Command'
                : role === 'teacher'
                  ? 'Faculty Workspace'
                  : 'Student Academic Portal'}
              <span className="mx-2 text-white/40" aria-hidden="true">
                ·
              </span>
              Fall Term 2026
            </p>
            <h2 className="font-display text-2xl sm:text-[34px] font-semibold tracking-[-0.02em] text-white leading-[1.15] text-balance">
              Good to see you, {profile.displayName.split(' ')[0]}
            </h2>
            <p className="mt-3 text-sm text-white/80 leading-relaxed max-w-lg">
              {role === 'admin'
                ? 'Track student standing, faculty assignments, daily attendance health, published exam transcripts, and tuition collections from one unified record.'
                : role === 'teacher'
                  ? 'Manage enrolled cohorts, record daily classroom attendance, and prepare examination grades prior to publication.'
                  : 'Access your linked academic standing, attendance history, published exam transcripts, course timetable, and tuition balance.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {role === 'admin' && !data.isSeeded && isEmpty && (
                <button
                  type="button"
                  onClick={() => void onSeedSample()}
                  disabled={seeding}
                  className="px-5 py-2.5 text-xs font-medium text-[#0C1829] bg-white hover:bg-[#F1F5F9] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shadow-sm"
                >
                  {seeding ? 'Loading sample records...' : 'Load Sample Records'}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    role === 'student' ? 'exams' : role === 'teacher' ? 'attendance' : 'students',
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#2563EB] rounded-lg transition-colors whitespace-nowrap shadow-[0_10px_24px_-12px_rgba(29,78,216,0.9)]"
              >
                <span>
                  {role === 'student'
                    ? 'Open examinations'
                    : role === 'teacher'
                      ? 'Record attendance'
                      : 'Manage students'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 sm:gap-8 pt-6 lg:pt-0 border-t lg:border-t-0 lg:border-l border-white/15 lg:pl-8 shrink-0">
            <div>
              <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">
                {data.students.length}
              </p>
              <p className="text-[11px] text-white/70 mt-0.5 whitespace-nowrap">Students</p>
            </div>
            <div>
              <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">
                {data.courses.length}
              </p>
              <p className="text-[11px] text-white/70 mt-0.5 whitespace-nowrap">Courses</p>
            </div>
            <div>
              <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums">
                {data.attendance.length > 0 ? `${attendanceRate}%` : '—'}
              </p>
              <p className="text-[11px] text-white/70 mt-0.5 whitespace-nowrap">Attendance</p>
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI cards with tonal icon plates and inline progress bars */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="surface-card rounded-xl p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                {role === 'student' ? 'Current GPA' : 'Active Students'}
              </p>
              <p className="mt-2 font-display text-[30px] font-semibold leading-none tracking-tight text-[#0F172A] tabular-nums">
                {role === 'student'
                  ? data.students[0]?.gpa?.toFixed(2) ?? '—'
                  : activeStudents}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] inline-flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-5">
            <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1D4ED8] rounded-full transition-all duration-300"
                style={{
                  width: `${
                    role === 'student'
                      ? Math.min(100, ((data.students[0]?.gpa ?? 0) / 4) * 100)
                      : activeRatio
                  }%`,
                }}
              />
            </div>
            <p className="mt-2 text-xs text-[#64748B] tabular-nums">
              {role === 'student'
                ? data.students[0]?.gradeLevel ?? 'Profile pending link'
                : `${activeRatio}% of ${data.students.length} enrolled active`}
            </p>
          </div>
        </div>

        <div className="surface-card rounded-xl p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                {role === 'admin' ? 'Courses Offered' : 'Active Courses'}
              </p>
              <p className="mt-2 font-display text-[30px] font-semibold leading-none tracking-tight text-[#0F172A] tabular-nums">
                {data.courses.length}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#0F172A] inline-flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-5">
            <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#0F172A] rounded-full transition-all duration-300"
                style={{ width: `${data.courses.length > 0 ? Math.min(100, data.courses.length * 16) : 0}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#64748B] tabular-nums">
              {role === 'admin'
                ? `${data.teachers.length} faculty members assigned`
                : 'Fall Term 2026 catalog'}
            </p>
          </div>
        </div>

        <div className="surface-card rounded-xl p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Attendance Rate</p>
              <p className="mt-2 font-display text-[30px] font-semibold leading-none tracking-tight text-[#0F172A] tabular-nums">
                {data.attendance.length > 0 ? `${attendanceRate}%` : '—'}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#15803D] inline-flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-5 h-5" />
            </span>
          </div>
          <div className="mt-5">
            <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#15803D] rounded-full transition-all duration-300"
                style={{ width: `${attendanceRate}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#64748B] tabular-nums">
              {data.attendance.length} total attendance entries
            </p>
          </div>
        </div>

        <div className="surface-card rounded-xl p-6 flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                {role === 'teacher' ? 'Exam Average' : 'Outstanding Fees'}
              </p>
              <p className="mt-2 font-display text-[30px] font-semibold leading-none tracking-tight text-[#0F172A] tabular-nums">
                {role === 'teacher'
                  ? data.exams.length > 0
                    ? `${avgExamPct}%`
                    : '—'
                  : formatCurrency(outstandingFees)}
              </p>
            </div>
            <span className="w-10 h-10 rounded-xl bg-[#FFFBEB] text-[#B45309] inline-flex items-center justify-center shrink-0">
              {role === 'teacher' ? (
                <ClipboardList className="w-5 h-5" />
              ) : (
                <Receipt className="w-5 h-5" />
              )}
            </span>
          </div>
          <div className="mt-5">
            <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  role === 'teacher' ? 'bg-[#1D4ED8]' : 'bg-[#D97706]'
                }`}
                style={{ width: `${role === 'teacher' ? avgExamPct : collectionPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-[#64748B] tabular-nums">
              {role === 'teacher'
                ? `${data.exams.length} assessments graded`
                : `${formatCurrency(collectedFees)} collected (${collectionPct}%)`}
            </p>
          </div>
        </div>
      </section>

      {/* Analytical grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 surface-card rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Attendance Breakdown
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">Distribution across logged sessions</p>
            </div>
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {data.attendance.length} logs
            </span>
          </div>

          {data.attendance.length > 0 ? (
            <>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={attendanceChartData}
                    margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748B', fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{ fill: '#F8FAFC' }}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        boxShadow: '0 8px 24px -12px rgba(15,23,42,0.18)',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={46}>
                      {attendanceChartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 pt-4 border-t border-[#F1F5F9] grid grid-cols-4 gap-2 text-center">
                {attendanceChartData.map((item) => (
                  <div key={item.name}>
                    <p
                      className="font-mono text-sm font-semibold tabular-nums"
                      style={{ color: item.color }}
                    >
                      {item.count}
                    </p>
                    <p className="text-[11px] text-[#64748B]">{item.name}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <span className="w-11 h-11 rounded-full bg-[#F1F5F9] text-[#64748B] inline-flex items-center justify-center mb-3">
                <CalendarCheck2 className="w-5 h-5" />
              </span>
              <p className="text-sm font-medium text-[#0F172A]">No attendance logs yet</p>
              <p className="text-xs text-[#64748B] mt-1 max-w-[240px]">
                {role === 'student'
                  ? 'Daily attendance recorded by faculty will appear here.'
                  : 'Record daily attendance to inspect cohort distribution.'}
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 surface-card rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Recent Examinations
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Latest assessment scores and publication state
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {data.exams.length > 0 ? (
            <div className="divide-y divide-[#F1F5F9]">
              {data.exams.slice(0, 5).map((exam) => {
                const pct = Math.min(100, Math.round((exam.score / (exam.maxScore || 1)) * 100));
                return (
                  <div
                    key={exam.id}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] -mx-3 px-3 rounded-lg transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarInitials name={exam.studentName} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#0F172A] truncate">
                          {exam.studentName}
                        </p>
                        <p className="text-xs text-[#64748B] truncate">
                          {exam.subject} · {exam.examTitle}
                        </p>
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center gap-3 shrink-0 w-32">
                      <div className="flex-1 h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1D4ED8] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs text-[#475569] tabular-nums w-9 text-right">
                        {pct}%
                      </span>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-mono text-sm font-semibold text-[#0F172A] w-7 text-right">
                        {exam.grade}
                      </span>
                      <StatusText value={exam.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <span className="w-11 h-11 rounded-full bg-[#F1F5F9] text-[#64748B] inline-flex items-center justify-center mb-3">
                <ClipboardList className="w-5 h-5" />
              </span>
              <p className="text-sm font-medium text-[#0F172A]">No examination results available</p>
              <p className="text-xs text-[#64748B] mt-1 max-w-[260px]">
                {role === 'student'
                  ? 'Published examination scores assigned to your account will appear here.'
                  : 'Create an examination record to populate the academic ledger.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Campus Spotlight & Quick Directory Jump */}
      <section className="surface-card rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-4 relative min-h-[200px] bg-[#0C1829]">
          {!courtyardFailed ? (
            <img
              src={COURTYARD_IMAGE}
              alt="Modern university limestone colonnade reflecting in a calm courtyard pool"
              referrerPolicy="no-referrer"
              onError={() => setCourtyardFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#13233B] text-white/40">
              <Users className="w-10 h-10" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C1829]/80 via-transparent to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
            <p className="text-xs font-medium text-white/90">Campus Directory</p>
            <p className="text-[11px] text-white/70 mt-0.5">Direct access to institutional modules</p>
          </div>
        </div>

        <div className="lg:col-span-8 p-6 sm:p-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 items-center">
          {quickLinks.map((link) => (
            <button
              key={link.section}
              type="button"
              onClick={() => onNavigate(link.section)}
              className="group flex items-center justify-between gap-3 py-3.5 px-3 -mx-3 rounded-lg hover:bg-[#F8FAFC] transition-colors text-left"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-[#0F172A] group-hover:text-[#1D4ED8] transition-colors truncate">
                  {link.label}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5 tabular-nums truncate">{link.detail}</p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#1D4ED8] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
            </button>
          ))}
        </div>
      </section>

      {role === 'student' && data.students.length === 0 && (
        <section className="surface-card rounded-xl p-6">
          <h3 className="font-display text-sm font-semibold text-[#0F172A]">
            Account not yet linked to a student record
          </h3>
          <p className="text-xs text-[#475569] mt-1.5 leading-relaxed">
            Share the account UID below with your administrator so they can link it to your enrolled
            student profile.
          </p>
          <p className="mt-3 font-mono text-xs text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3.5 py-2 inline-block">
            {profile.uid}
          </p>
        </section>
      )}
    </div>
  );
}
