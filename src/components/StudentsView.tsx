import React, { useMemo, useState } from 'react';
import { Download, Pencil, Search, Trash2 } from 'lucide-react';
import {
  downloadCsv,
  ENROLLMENT_STATUSES,
  GRADE_LEVELS,
  isValidEmail,
  isValidOptionalUid,
  LIMITS,
  normalizeCode,
} from '../lib/validation.ts';
import { createStudent, deleteStudent, updateStudent, type StudentInput } from '../lib/dataService.ts';
import { AvatarInitials } from './BrandAndAvatar.tsx';
import { Modal } from './Modal.tsx';
import { StatusText } from './StatusText.tsx';
import type { EnrollmentStatus, GradeLevel, StudentRecord, UserRole } from '../types/edumanage.ts';

interface StudentsViewProps {
  students: StudentRecord[];
  role: UserRole;
  userUid: string;
  onChanged: () => Promise<void>;
  modalOpen: boolean;
  onCloseModal: () => void;
  onOpenCreate: () => void;
}

const EMPTY_FORM: StudentInput = {
  studentCode: 'STU-2026-',
  fullName: '',
  email: '',
  gradeLevel: 'Grade 10',
  section: 'A',
  enrollmentStatus: 'active',
  guardianName: '',
  gpa: 3.5,
  userUid: '',
};

export function StudentsView({
  students,
  role,
  userUid,
  onChanged,
  modalOpen,
  onCloseModal,
  onOpenCreate,
}: StudentsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EnrollmentStatus>('all');
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [form, setForm] = useState<StudentInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = role === 'admin';
  const showModal = modalOpen || editing !== null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'all' && s.enrollmentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.gradeLevel.toLowerCase().includes(q)
      );
    });
  }, [students, search, statusFilter]);

  const openEdit = (record: StudentRecord) => {
    setError(null);
    setEditing(record);
    setForm({
      studentCode: record.studentCode,
      fullName: record.fullName,
      email: record.email,
      gradeLevel: record.gradeLevel,
      section: record.section,
      enrollmentStatus: record.enrollmentStatus,
      guardianName: record.guardianName,
      gpa: record.gpa,
      userUid: record.userUid,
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
    const code = normalizeCode(form.studentCode, LIMITS.STUDENT_CODE_MAX);
    if (code.length < 2) {
      setError('Student ID code must be at least 2 characters.');
      return;
    }
    if (form.fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!isValidEmail(form.email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidOptionalUid(form.userUid.trim())) {
      setError('Linked Account UID may only contain letters, numbers, hyphens, or underscores.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, studentCode: code };
      if (editing) {
        await updateStudent(editing.id, payload);
      } else {
        await createStudent(payload, userUid);
      }
      await onChanged();
      closeAll();
    } catch {
      setError('Could not save student record. Verify your inputs and permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record: StudentRecord) => {
    await deleteStudent(record.id);
    await onChanged();
  };

  const exportCsv = () => {
    downloadCsv(
      'edumanage-students.csv',
      ['Code', 'Full Name', 'Email', 'Grade Level', 'Section', 'Status', 'Guardian', 'GPA'],
      filtered.map((s) => [
        s.studentCode,
        s.fullName,
        s.email,
        s.gradeLevel,
        s.section,
        s.enrollmentStatus,
        s.guardianName,
        s.gpa.toFixed(2),
      ]),
    );
  };

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, or grade..."
              className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] w-64"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E4E7EC]/60 rounded-md">
            {(['all', ...ENROLLMENT_STATUSES] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-white text-[#0F172A]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#475569] bg-white border border-[#E4E7EC] hover:text-[#0F172A] rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Data table */}
      <div className="surface-card rounded-xl overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]/80 text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 px-5">Student ID</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Cohort</th>
                  <th className="py-3.5 px-4">Guardian</th>
                  <th className="py-3.5 px-4 text-right">GPA</th>
                  <th className="py-3.5 px-4">Status</th>
                  {isAdmin && <th className="py-3.5 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#64748B] whitespace-nowrap">
                      {s.studentCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <AvatarInitials name={s.fullName} />
                        <div className="min-w-0">
                          <p className="font-medium text-[#0F172A] whitespace-nowrap">{s.fullName}</p>
                          <p className="text-xs text-[#64748B] truncate max-w-[210px]">{s.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {s.gradeLevel} · Sec {s.section}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {s.guardianName || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        <div className="w-12 h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden hidden sm:block">
                          <div
                            className="h-full bg-[#1D4ED8] rounded-full"
                            style={{ width: `${Math.min(100, (s.gpa / 4) * 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {s.gpa.toFixed(2)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText value={s.enrollmentStatus} />
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          aria-label={`Edit ${s.fullName}`}
                          className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(s)}
                          aria-label={`Delete ${s.fullName}`}
                          className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded transition-colors ml-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No student records found</p>
            <p className="text-xs text-[#64748B] mt-1">
              {students.length === 0
                ? 'Enroll your first student to build the institutional directory.'
                : 'Adjust your search query or enrollment status filter.'}
            </p>
            {isAdmin && students.length === 0 && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors"
              >
                Enroll First Student
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create/Edit modal */}
      <Modal
        open={showModal}
        title={editing ? 'Edit student record' : 'Enroll new student'}
        subtitle="Academic profile and institutional standing"
        onClose={closeAll}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Student ID Code</span>
              <input
                required
                maxLength={LIMITS.STUDENT_CODE_MAX}
                value={form.studentCode}
                onChange={(e) => setForm({ ...form, studentCode: e.target.value })}
                placeholder="STU-2026-003"
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Full Name</span>
              <input
                required
                maxLength={LIMITS.FULL_NAME_MAX}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="Elena Rodriguez"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Email Address</span>
              <input
                required
                type="email"
                maxLength={LIMITS.EMAIL_MAX}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@institution.edu"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Guardian Name</span>
              <input
                maxLength={LIMITS.GUARDIAN_MAX}
                value={form.guardianName}
                onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                placeholder="Optional"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>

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
              <span className="text-xs font-medium text-[#475569]">GPA (0.0 – 4.0)</span>
              <input
                type="number"
                step="0.01"
                min="0"
                max="4"
                value={form.gpa}
                onChange={(e) => setForm({ ...form, gpa: parseFloat(e.target.value) || 0 })}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Enrollment Status</span>
              <select
                value={form.enrollmentStatus}
                onChange={(e) =>
                  setForm({ ...form, enrollmentStatus: e.target.value as EnrollmentStatus })
                }
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                {ENROLLMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">
                Linked Account UID (optional)
              </span>
              <input
                maxLength={LIMITS.ID_MAX}
                value={form.userUid}
                onChange={(e) => setForm({ ...form, userUid: e.target.value })}
                placeholder="Grants student portal access"
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>

          {error && <p className="text-xs text-[#B91C1C]">{error}</p>}

          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#E4E7EC]">
            <button
              type="button"
              onClick={closeAll}
              className="px-4 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-md transition-colors"
            >
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Enroll student'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
