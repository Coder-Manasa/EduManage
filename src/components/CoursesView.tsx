import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { GRADE_LEVELS, LIMITS, normalizeCode } from '../lib/validation.ts';
import { createCourse, deleteCourse, updateCourse, type CourseInput } from '../lib/dataService.ts';
import { Modal } from './Modal.tsx';
import type { CourseRecord, GradeLevel, UserRole } from '../types/edumanage.ts';

interface CoursesViewProps {
  courses: CourseRecord[];
  role: UserRole;
  userUid: string;
  onChanged: () => Promise<void>;
  modalOpen: boolean;
  onCloseModal: () => void;
  onOpenCreate: () => void;
}

const EMPTY_FORM: CourseInput = {
  courseCode: '',
  title: '',
  department: '',
  gradeLevel: 'Grade 10',
  section: 'A',
  teacherName: '',
  room: '',
  schedule: '',
  credits: 3,
};

export function CoursesView({
  courses,
  role,
  userUid,
  onChanged,
  modalOpen,
  onCloseModal,
  onOpenCreate,
}: CoursesViewProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<CourseRecord | null>(null);
  const [form, setForm] = useState<CourseInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canWrite = role === 'admin' || role === 'teacher';
  const isAdmin = role === 'admin';
  const showModal = modalOpen || editing !== null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.courseCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        c.teacherName.toLowerCase().includes(q),
    );
  }, [courses, search]);

  const openEdit = (course: CourseRecord) => {
    setError(null);
    setEditing(course);
    setForm({
      courseCode: course.courseCode,
      title: course.title,
      department: course.department,
      gradeLevel: course.gradeLevel,
      section: course.section,
      teacherName: course.teacherName,
      room: course.room,
      schedule: course.schedule,
      credits: course.credits,
    });
  };

  const closeAll = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = normalizeCode(form.courseCode, LIMITS.COURSE_CODE_MAX);
    if (code.length < 2) {
      setError('Course code must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, courseCode: code };
      if (editing) {
        await updateCourse(editing.id, payload);
      } else {
        await createCourse(payload, userUid);
      }
      await onChanged();
      closeAll();
    } catch {
      setError('Could not save course record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (course: CourseRecord) => {
    await deleteCourse(course.id);
    await onChanged();
  };

  const deptAccent = (dept: string): string => {
    const d = dept.toLowerCase();
    if (d.includes('math')) return 'bg-[#1D4ED8]';
    if (d.includes('comp') || d.includes('tech')) return 'bg-[#0F172A]';
    if (d.includes('sci') || d.includes('phys') || d.includes('chem')) return 'bg-[#15803D]';
    if (d.includes('art') || d.includes('lit') || d.includes('hist')) return 'bg-[#B45309]';
    return 'bg-[#334155]';
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="relative w-72 max-w-full">
        <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search courses or instructors..."
          className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] w-full shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        />
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((course) => (
            <article
              key={course.id}
              className="surface-card rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div>
                <div className={`h-[3px] w-full ${deptAccent(course.department)}`} />
                <div className="p-6 pb-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-mono text-xs text-[#1D4ED8] font-medium">
                      {course.courseCode}
                    </p>
                    <span className="font-mono text-xs text-[#64748B] tabular-nums">
                      {course.credits} cr
                    </span>
                  </div>
                  <h3 className="mt-2.5 font-display text-[17px] font-semibold text-[#0F172A] leading-snug">
                    {course.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#64748B]">
                    {course.department} · {course.gradeLevel} · Sec {course.section}
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 bg-[#F8FAFC]/70 border-t border-[#F1F5F9] flex items-center justify-between gap-3">
                <div className="text-xs text-[#475569] space-y-0.5 min-w-0">
                  <p className="font-medium text-[#0F172A] truncate">{course.teacherName}</p>
                  <p className="text-[#64748B] truncate">
                    {course.room || 'TBD'} · {course.schedule || 'Schedule pending'}
                  </p>
                </div>
                {canWrite && (
                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(course)}
                      aria-label={`Edit ${course.courseCode}`}
                      className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded-md hover:bg-white transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(course)}
                        aria-label={`Delete ${course.courseCode}`}
                        className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded-md hover:bg-white transition-colors ml-0.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="surface-card rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No courses in catalog</p>
          <p className="text-xs text-[#64748B] mt-1">
            Add courses, assigned rooms, and weekly schedules to organize academic terms.
          </p>
          {canWrite && courses.length === 0 && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md"
            >
              Add First Course
            </button>
          )}
        </div>
      )}

      <Modal
        open={showModal}
        title={editing ? 'Edit course' : 'Add course'}
        subtitle="Catalog metadata, room, and weekly schedule"
        onClose={closeAll}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Course Code</span>
              <input
                required
                maxLength={LIMITS.COURSE_CODE_MAX}
                value={form.courseCode}
                onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
                placeholder="MATH-301"
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Department</span>
              <input
                required
                maxLength={LIMITS.DEPARTMENT_MAX}
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="Mathematics"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#475569]">Course Title</span>
            <input
              required
              maxLength={LIMITS.FULL_NAME_MAX}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Calculus & Linear Systems"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Grade Level</span>
              <select
                value={form.gradeLevel}
                onChange={(e) => setForm({ ...form, gradeLevel: e.target.value as GradeLevel })}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                {GRADE_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Section</span>
              <input
                required
                maxLength={LIMITS.SECTION_MAX}
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Credits</span>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max={LIMITS.CREDITS_MAX}
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: parseFloat(e.target.value) || 1 })}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#475569]">Instructor Name</span>
            <input
              required
              maxLength={LIMITS.FULL_NAME_MAX}
              value={form.teacherName}
              onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
              placeholder="Dr. Elena Vance"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Room</span>
              <input
                maxLength={LIMITS.ROOM_MAX}
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                placeholder="Hall 204"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Schedule</span>
              <input
                maxLength={LIMITS.SCHEDULE_MAX}
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                placeholder="Mon / Wed · 09:00"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>
          {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#E4E7EC]">
            <button
              type="button"
              onClick={closeAll}
              className="px-4 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-md"
            >
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add course'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
