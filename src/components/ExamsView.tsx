import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import {
  computeLetterGrade,
  EXAM_STATUSES,
  isValidDateIso,
  LIMITS,
  todayIso,
} from '../lib/validation.ts';
import { createExam, deleteExam, updateExam } from '../lib/dataService.ts';
import { AvatarInitials } from './BrandAndAvatar.tsx';
import { Modal } from './Modal.tsx';
import { StatusText } from './StatusText.tsx';
import type { ExamRecord, ExamStatus, StudentRecord, UserRole } from '../types/edumanage.ts';

interface ExamsViewProps {
  exams: ExamRecord[];
  students: StudentRecord[];
  role: UserRole;
  userUid: string;
  onChanged: () => Promise<void>;
  modalOpen: boolean;
  onCloseModal: () => void;
  onOpenCreate: () => void;
}

export function ExamsView({
  exams,
  students,
  role,
  userUid,
  onChanged,
  modalOpen,
  onCloseModal,
  onOpenCreate,
}: ExamsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ExamStatus>('all');
  const [editing, setEditing] = useState<ExamRecord | null>(null);
  const [studentId, setStudentId] = useState('');
  const [subject, setSubject] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [term, setTerm] = useState('Fall 2026');
  const [score, setScore] = useState(85);
  const [maxScore, setMaxScore] = useState(100);
  const [examDate, setExamDate] = useState(todayIso());
  const [status, setStatus] = useState<ExamStatus>('draft');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canWrite = role === 'admin' || role === 'teacher';
  const isAdmin = role === 'admin';
  const showModal = modalOpen || editing !== null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...exams]
      .sort((a, b) => b.examDate.localeCompare(a.examDate))
      .filter((e) => {
        if (statusFilter !== 'all' && e.status !== statusFilter) return false;
        if (!q) return true;
        return (
          e.studentName.toLowerCase().includes(q) ||
          e.subject.toLowerCase().includes(q) ||
          e.examTitle.toLowerCase().includes(q) ||
          e.term.toLowerCase().includes(q)
        );
      });
  }, [exams, search, statusFilter]);

  const previewGrade = computeLetterGrade(score, maxScore);

  const openEdit = (ex: ExamRecord) => {
    setError(null);
    setEditing(ex);
    setStudentId(ex.studentId);
    setSubject(ex.subject);
    setExamTitle(ex.examTitle);
    setTerm(ex.term);
    setScore(ex.score);
    setMaxScore(ex.maxScore);
    setExamDate(ex.examDate);
    setStatus(ex.status);
  };

  const closeAll = () => {
    setEditing(null);
    setStudentId(students[0]?.id ?? '');
    setSubject('');
    setExamTitle('');
    setTerm('Fall 2026');
    setScore(85);
    setMaxScore(100);
    setExamDate(todayIso());
    setStatus('draft');
    setError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidDateIso(examDate)) {
      setError('Use date format YYYY-MM-DD.');
      return;
    }
    if (score > maxScore || score < 0) {
      setError('Score must be between 0 and maximum score.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateExam(editing.id, {
          subject,
          examTitle,
          term,
          score,
          maxScore,
          examDate,
          status,
        });
      } else {
        const stu = students.find((s) => s.id === studentId) ?? students[0];
        if (!stu) {
          setError('Enroll a student before adding an exam result.');
          setSaving(false);
          return;
        }
        await createExam(
          {
            student: stu,
            subject,
            examTitle,
            term,
            score,
            maxScore,
            examDate,
            status,
          },
          userUid,
        );
      }
      await onChanged();
      closeAll();
    } catch {
      setError('Could not save examination record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, subject, or term..."
            className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8] w-64"
          />
        </div>
        {canWrite && (
          <div className="flex items-center gap-1 p-1 bg-[#E4E7EC]/60 rounded-md">
            {(['all', ...EXAM_STATUSES] as const).map((s) => (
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
        )}
      </div>

      <div className="surface-card rounded-xl overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]/80 text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-4">Subject & Exam</th>
                  <th className="py-3.5 px-4">Term</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Score</th>
                  <th className="py-3.5 px-4 text-right">Grade</th>
                  <th className="py-3.5 px-4">Status</th>
                  {canWrite && <th className="py-3.5 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((ex) => {
                  const canEditRow = isAdmin || (role === 'teacher' && ex.status === 'draft');
                  const pct = Math.min(100, Math.round((ex.score / (ex.maxScore || 1)) * 100));
                  return (
                    <tr key={ex.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-5 font-medium text-[#0F172A] whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <AvatarInitials name={ex.studentName} />
                          <span>{ex.studentName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-[#0F172A] font-medium">{ex.subject}</p>
                        <p className="text-xs text-[#64748B]">{ex.examTitle}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                        {ex.term}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                        {ex.examDate}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2.5">
                          <div className="w-12 h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden hidden md:block">
                            <div
                              className="h-full bg-[#1D4ED8] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-[#0F172A] tabular-nums">
                            {ex.score} / {ex.maxScore}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#0F172A]">
                        {ex.grade}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText value={ex.status} />
                      </td>
                      {canWrite && (
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {canEditRow ? (
                            <button
                              type="button"
                              onClick={() => openEdit(ex)}
                              aria-label={`Edit ${ex.examTitle}`}
                              className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#94A3B8] mr-1">Locked</span>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteExam(ex.id);
                                await onChanged();
                              }}
                              aria-label={`Delete ${ex.examTitle}`}
                              className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded ml-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No examination results</p>
            <p className="text-xs text-[#64748B] mt-1">
              {role === 'student'
                ? 'Published examination transcripts linked to your account will appear here.'
                : 'Enter examination scores as drafts and publish when verified.'}
            </p>
            {canWrite && students.length > 0 && exams.length === 0 && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md"
              >
                Add First Result
              </button>
            )}
          </div>
        )}
      </div>

      <Modal
        open={showModal}
        title={editing ? 'Edit examination result' : 'Record examination result'}
        subtitle="Published results lock editing for non-administrator roles"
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
              <span className="text-xs font-medium text-[#475569]">Subject</span>
              <input
                required
                maxLength={LIMITS.SUBJECT_MAX}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Mathematics"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Examination Title</span>
              <input
                required
                maxLength={LIMITS.EXAM_TITLE_MAX}
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder="Midterm Assessment"
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Score</span>
              <input
                required
                type="number"
                min="0"
                max={maxScore}
                step="0.5"
                value={score}
                onChange={(e) => setScore(parseFloat(e.target.value) || 0)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Max Score</span>
              <input
                required
                type="number"
                min="1"
                max={LIMITS.MAX_SCORE_MAX}
                value={maxScore}
                onChange={(e) => setMaxScore(parseFloat(e.target.value) || 100)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <div className="flex flex-col justify-end pb-2">
              <span className="text-xs text-[#64748B]">Computed Grade</span>
              <span className="font-mono text-lg font-semibold text-[#0F172A]">{previewGrade}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Term</span>
              <input
                required
                maxLength={LIMITS.TERM_MAX}
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Exam Date</span>
              <input
                required
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ExamStatus)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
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
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Save result'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
