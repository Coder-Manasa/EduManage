import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import {
  FACULTY_STATUSES,
  isValidEmail,
  isValidOptionalUid,
  LIMITS,
  normalizeCode,
} from '../lib/validation.ts';
import {
  createTeacher,
  deleteTeacher,
  updateTeacher,
  type TeacherInput,
} from '../lib/dataService.ts';
import { AvatarInitials } from './BrandAndAvatar.tsx';
import { Modal } from './Modal.tsx';
import { StatusText } from './StatusText.tsx';
import type { FacultyStatus, TeacherRecord } from '../types/edumanage.ts';

interface TeachersViewProps {
  teachers: TeacherRecord[];
  userUid: string;
  onChanged: () => Promise<void>;
  modalOpen: boolean;
  onCloseModal: () => void;
  onOpenCreate: () => void;
}

const EMPTY_FORM: TeacherInput = {
  employeeCode: 'FAC-2026-',
  fullName: '',
  email: '',
  department: '',
  specialization: '',
  status: 'active',
  assignedClasses: 3,
  userUid: '',
};

export function TeachersView({
  teachers,
  userUid,
  onChanged,
  modalOpen,
  onCloseModal,
  onOpenCreate,
}: TeachersViewProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<TeacherRecord | null>(null);
  const [form, setForm] = useState<TeacherInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showModal = modalOpen || editing !== null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        t.employeeCode.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q),
    );
  }, [teachers, search]);

  const openEdit = (record: TeacherRecord) => {
    setError(null);
    setEditing(record);
    setForm({
      employeeCode: record.employeeCode,
      fullName: record.fullName,
      email: record.email,
      department: record.department,
      specialization: record.specialization,
      status: record.status,
      assignedClasses: record.assignedClasses,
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
    const code = normalizeCode(form.employeeCode, LIMITS.EMPLOYEE_CODE_MAX);
    if (code.length < 2) {
      setError('Employee code must be at least 2 characters.');
      return;
    }
    if (!isValidEmail(form.email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidOptionalUid(form.userUid.trim())) {
      setError('Linked Account UID contains invalid characters.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, employeeCode: code };
      if (editing) {
        await updateTeacher(editing.id, payload);
      } else {
        await createTeacher(payload, userUid);
      }
      await onChanged();
      closeAll();
    } catch {
      setError('Could not save faculty record.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record: TeacherRecord) => {
    await deleteTeacher(record.id);
    await onChanged();
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="relative w-72 max-w-full">
        <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search faculty or department..."
          className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] w-full shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
        />
      </div>

      <div className="surface-card rounded-xl overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]/80 text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 px-5">Code</th>
                  <th className="py-3.5 px-4">Faculty Member</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">Specialization</th>
                  <th className="py-3.5 px-4 text-right">Classes</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#64748B] whitespace-nowrap">
                      {t.employeeCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <AvatarInitials name={t.fullName} />
                        <div className="min-w-0">
                          <p className="font-medium text-[#0F172A] whitespace-nowrap">{t.fullName}</p>
                          <p className="text-xs text-[#64748B]">{t.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {t.department}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] max-w-[220px] truncate">
                      {t.specialization || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#0F172A] tabular-nums">
                      {t.assignedClasses}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText value={t.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        aria-label={`Edit ${t.fullName}`}
                        className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(t)}
                        aria-label={`Delete ${t.fullName}`}
                        className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded transition-colors ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No faculty records found</p>
            <p className="text-xs text-[#64748B] mt-1">
              Add instructors and department leads to manage teaching assignments.
            </p>
            {teachers.length === 0 && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors"
              >
                Add First Faculty Member
              </button>
            )}
          </div>
        )}
      </div>

      <Modal
        open={showModal}
        title={editing ? 'Edit faculty record' : 'Add faculty member'}
        subtitle="Department assignment and teaching load"
        onClose={closeAll}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Employee Code</span>
              <input
                required
                maxLength={LIMITS.EMPLOYEE_CODE_MAX}
                value={form.employeeCode}
                onChange={(e) => setForm({ ...form, employeeCode: e.target.value })}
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
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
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
            <span className="text-xs font-medium text-[#475569]">Specialization</span>
            <input
              maxLength={LIMITS.SPECIALIZATION_MAX}
              value={form.specialization}
              onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as FacultyStatus })}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                {FACULTY_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === 'on_leave' ? 'On leave' : s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Assigned Classes</span>
              <input
                type="number"
                min="0"
                max={LIMITS.ASSIGNED_CLASSES_MAX}
                value={form.assignedClasses}
                onChange={(e) =>
                  setForm({ ...form, assignedClasses: parseInt(e.target.value, 10) || 0 })
                }
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Account UID (optional)</span>
              <input
                maxLength={LIMITS.ID_MAX}
                value={form.userUid}
                onChange={(e) => setForm({ ...form, userUid: e.target.value })}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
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
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add faculty'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
