import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import { ATTENDANCE_STATUSES, isValidDateIso, LIMITS, todayIso } from '../lib/validation.ts';
import { createAttendance, deleteAttendance, updateAttendance } from '../lib/dataService.ts';
import { AvatarInitials } from './BrandAndAvatar.tsx';
import { Modal } from './Modal.tsx';
import { StatusText } from './StatusText.tsx';
import type { AttendanceRecord, AttendanceStatus, StudentRecord, UserRole } from '../types/edumanage.ts';

interface AttendanceViewProps {
  records: AttendanceRecord[];
  students: StudentRecord[];
  role: UserRole;
  userUid: string;
  onChanged: () => Promise<void>;
  modalOpen: boolean;
  onCloseModal: () => void;
  onOpenCreate: () => void;
}

export function AttendanceView({
  records,
  students,
  role,
  userUid,
  onChanged,
  modalOpen,
  onCloseModal,
  onOpenCreate,
}: AttendanceViewProps) {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [editing, setEditing] = useState<AttendanceRecord | null>(null);
  const [studentId, setStudentId] = useState('');
  const [date, setDate] = useState(todayIso());
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canWrite = role === 'admin' || role === 'teacher';
  const isAdmin = role === 'admin';
  const showModal = modalOpen || editing !== null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...records]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((r) => {
        if (dateFilter && r.date !== dateFilter) return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (!q) return true;
        return r.studentName.toLowerCase().includes(q) || r.gradeLevel.toLowerCase().includes(q);
      });
  }, [records, search, dateFilter, statusFilter]);

  const presentCount = filtered.filter((r) => r.status === 'present').length;
  const lateCount = filtered.filter((r) => r.status === 'late').length;
  const absentCount = filtered.filter((r) => r.status === 'absent').length;
  const rate =
    filtered.length > 0 ? Math.round(((presentCount + lateCount) / filtered.length) * 100) : 0;

  const openEdit = (rec: AttendanceRecord) => {
    setError(null);
    setEditing(rec);
    setStudentId(rec.studentId);
    setDate(rec.date);
    setStatus(rec.status);
    setNote(rec.note);
  };

  const closeAll = () => {
    setEditing(null);
    setStudentId(students[0]?.id ?? '');
    setDate(todayIso());
    setStatus('present');
    setNote('');
    setError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidDateIso(date)) {
      setError('Use date format YYYY-MM-DD.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateAttendance(editing.id, { status, note, date });
      } else {
        const stu = students.find((s) => s.id === studentId) ?? students[0];
        if (!stu) {
          setError('Enroll a student before logging attendance.');
          setSaving(false);
          return;
        }
        await createAttendance({ student: stu, date, status, note }, userUid);
      }
      await onChanged();
      closeAll();
    } catch {
      setError('Could not save attendance entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Compact summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 surface-card rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0]">
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#64748B]">Attendance Rate</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#0F172A] tabular-nums">
            {filtered.length > 0 ? `${rate}%` : '—'}
          </p>
          <div className="mt-2.5 h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden">
            <div className="h-full bg-[#15803D] rounded-full" style={{ width: `${rate}%` }} />
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#64748B]">Present</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#15803D] tabular-nums">
            {presentCount}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#64748B]">Late</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#B45309] tabular-nums">
            {lateCount}
          </p>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-[#64748B]">Absent</p>
          <p className="mt-1.5 font-display text-2xl font-semibold text-[#B91C1C] tabular-nums">
            {absentCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or grade..."
            className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8] w-56"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
          className="px-3 py-2 text-sm font-mono bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
        />
        <div className="flex items-center gap-1 p-1 bg-[#E4E7EC]/60 rounded-md">
          {(['all', ...ATTENDANCE_STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                statusFilter === s
                  ? 'bg-white text-[#0F172A]'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        {dateFilter && (
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="text-xs text-[#1D4ED8] hover:text-[#1E40AF] font-medium"
          >
            Clear date
          </button>
        )}
      </div>

      {/* Table */}
      <div className="surface-card rounded-xl overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]/80 text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 px-5">Date</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Cohort</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Note</th>
                  {canWrite && <th className="py-3.5 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {rec.date}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <AvatarInitials name={rec.studentName} />
                        <span>{rec.studentName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {rec.gradeLevel} · Sec {rec.section}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText value={rec.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#64748B] max-w-[260px] truncate">
                      {rec.note || '—'}
                    </td>
                    {canWrite && (
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(rec)}
                          aria-label={`Edit attendance for ${rec.studentName}`}
                          className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteAttendance(rec.id);
                              await onChanged();
                            }}
                            aria-label={`Delete attendance for ${rec.studentName}`}
                            className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded ml-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No attendance records</p>
            <p className="text-xs text-[#64748B] mt-1">
              {role === 'student'
                ? 'Attendance entries logged for your linked student profile will appear here.'
                : 'Select a student and date to record daily attendance.'}
            </p>
            {canWrite && students.length > 0 && records.length === 0 && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md"
              >
                Log First Entry
              </button>
            )}
          </div>
        )}
      </div>

      <Modal
        open={showModal}
        title={editing ? 'Update attendance entry' : 'Record attendance'}
        subtitle="Daily student presence log"
        onClose={closeAll}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {!editing && (
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Student</span>
              <select
                required
                value={studentId || students[0]?.id || ''}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.studentCode})
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Date</span>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                {ATTENDANCE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#475569]">Note (optional)</span>
            <input
              maxLength={LIMITS.NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Medical excuse submitted"
              className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
            />
          </label>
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
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Log attendance'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
