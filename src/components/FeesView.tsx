import React, { useMemo, useState } from 'react';
import { Pencil, Search, Trash2 } from 'lucide-react';
import {
  FEE_CATEGORIES,
  FEE_STATUSES,
  formatCurrency,
  isValidDateIso,
  LIMITS,
  normalizeCode,
  todayIso,
} from '../lib/validation.ts';
import { createFee, deleteFee, updateFee } from '../lib/dataService.ts';
import { AvatarInitials } from './BrandAndAvatar.tsx';
import { Modal } from './Modal.tsx';
import { StatusText } from './StatusText.tsx';
import type {
  FeeCategory,
  FeeInvoiceRecord,
  FeeStatus,
  StudentRecord,
  UserRole,
} from '../types/edumanage.ts';

interface FeesViewProps {
  fees: FeeInvoiceRecord[];
  students: StudentRecord[];
  role: UserRole;
  userUid: string;
  onChanged: () => Promise<void>;
  modalOpen: boolean;
  onCloseModal: () => void;
  onOpenCreate: () => void;
}

export function FeesView({
  fees,
  students,
  role,
  userUid,
  onChanged,
  modalOpen,
  onCloseModal,
  onOpenCreate,
}: FeesViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FeeStatus>('all');
  const [editing, setEditing] = useState<FeeInvoiceRecord | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('INV-2026-');
  const [studentId, setStudentId] = useState('');
  const [category, setCategory] = useState<FeeCategory>('tuition');
  const [amount, setAmount] = useState(1200);
  const [dueDate, setDueDate] = useState(todayIso());
  const [status, setStatus] = useState<FeeStatus>('pending');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = role === 'admin';
  const showModal = modalOpen || editing !== null;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...fees]
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
      .filter((f) => {
        if (statusFilter !== 'all' && f.status !== statusFilter) return false;
        if (!q) return true;
        return (
          f.invoiceNumber.toLowerCase().includes(q) ||
          f.studentName.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q)
        );
      });
  }, [fees, search, statusFilter]);

  const paidTotal = fees.filter((f) => f.status === 'paid').reduce((s, f) => s + f.amount, 0);
  const pendingTotal = fees.filter((f) => f.status === 'pending').reduce((s, f) => s + f.amount, 0);
  const overdueTotal = fees.filter((f) => f.status === 'overdue').reduce((s, f) => s + f.amount, 0);

  const openEdit = (fee: FeeInvoiceRecord) => {
    setError(null);
    setEditing(fee);
    setInvoiceNumber(fee.invoiceNumber);
    setStudentId(fee.studentId);
    setCategory(fee.category);
    setAmount(fee.amount);
    setDueDate(fee.dueDate);
    setStatus(fee.status);
    setNotes(fee.notes);
  };

  const closeAll = () => {
    setEditing(null);
    setInvoiceNumber('INV-2026-');
    setStudentId(students[0]?.id ?? '');
    setCategory('tuition');
    setAmount(1200);
    setDueDate(todayIso());
    setStatus('pending');
    setNotes('');
    setError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isValidDateIso(dueDate)) {
      setError('Use date format YYYY-MM-DD.');
      return;
    }
    if (amount <= 0 || amount > LIMITS.FEE_MAX) {
      setError('Enter a valid amount.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateFee(editing.id, { category, amount, dueDate, status, notes });
      } else {
        const stu = students.find((s) => s.id === studentId) ?? students[0];
        if (!stu) {
          setError('Enroll a student before issuing an invoice.');
          setSaving(false);
          return;
        }
        const inv = normalizeCode(invoiceNumber, LIMITS.INVOICE_NUMBER_MAX);
        if (inv.length < 3) {
          setError('Invoice number must be at least 3 characters.');
          setSaving(false);
          return;
        }
        await createFee(
          { invoiceNumber: inv, student: stu, category, amount, dueDate, status, notes },
          userUid,
        );
      }
      await onChanged();
      closeAll();
    } catch {
      setError('Could not save fee invoice.');
    } finally {
      setSaving(false);
    }
  };

  const markPaid = async (fee: FeeInvoiceRecord) => {
    await updateFee(fee.id, {
      category: fee.category,
      amount: fee.amount,
      dueDate: fee.dueDate,
      status: 'paid',
      notes: fee.notes,
    });
    await onChanged();
  };

  const totalAmount = paidTotal + pendingTotal + overdueTotal;
  const paidPct = totalAmount > 0 ? Math.round((paidTotal / totalAmount) * 100) : 0;
  const pendingPct = totalAmount > 0 ? Math.round((pendingTotal / totalAmount) * 100) : 0;
  const overduePct = totalAmount > 0 ? Math.round((overdueTotal / totalAmount) * 100) : 0;

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Ledger totals with proportional collection bar */}
      <div className="surface-card rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x divide-[#E2E8F0]">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Collected</p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-[#15803D] tabular-nums">
              {formatCurrency(paidTotal)}
            </p>
            <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">{paidPct}% of total</p>
          </div>
          <div className="sm:pl-6">
            <p className="text-xs font-medium text-[#64748B]">Pending</p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-[#B45309] tabular-nums">
              {formatCurrency(pendingTotal)}
            </p>
            <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">{pendingPct}% of total</p>
          </div>
          <div className="sm:pl-6">
            <p className="text-xs font-medium text-[#64748B]">Overdue</p>
            <p className="mt-1.5 font-display text-2xl font-semibold text-[#B91C1C] tabular-nums">
              {formatCurrency(overdueTotal)}
            </p>
            <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">{overduePct}% of total</p>
          </div>
        </div>
        {totalAmount > 0 && (
          <div className="h-2 w-full bg-[#F1F5F9] rounded-full overflow-hidden flex">
            {paidPct > 0 && (
              <div className="h-full bg-[#15803D]" style={{ width: `${paidPct}%` }} />
            )}
            {pendingPct > 0 && (
              <div className="h-full bg-[#D97706]" style={{ width: `${pendingPct}%` }} />
            )}
            {overduePct > 0 && (
              <div className="h-full bg-[#DC2626]" style={{ width: `${overduePct}%` }} />
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice or student..."
            className="pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8] w-64"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#E4E7EC]/60 rounded-md">
          {(['all', ...FEE_STATUSES] as const).map((s) => (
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
      </div>

      {/* Table */}
      <div className="surface-card rounded-xl overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]/80 text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 px-5">Invoice</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  {isAdmin && <th className="py-3.5 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {filtered.map((fee) => (
                  <tr key={fee.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-5 font-mono text-xs text-[#64748B] whitespace-nowrap">
                      {fee.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A] whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <AvatarInitials name={fee.studentName} />
                        <span>{fee.studentName}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] capitalize">
                      {fee.category}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {fee.dueDate}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatCurrency(fee.amount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText value={fee.status} />
                    </td>
                    {isAdmin && (
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {(fee.status === 'pending' || fee.status === 'overdue') && (
                          <button
                            type="button"
                            onClick={() => void markPaid(fee)}
                            className="text-xs font-medium text-[#15803D] hover:underline mr-2.5"
                          >
                            Mark paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(fee)}
                          aria-label={`Edit ${fee.invoiceNumber}`}
                          className="p-1.5 text-[#64748B] hover:text-[#1D4ED8] rounded"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteFee(fee.id);
                            await onChanged();
                          }}
                          aria-label={`Delete ${fee.invoiceNumber}`}
                          className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded ml-1"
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
            <p className="text-sm font-medium text-[#0F172A]">No fee invoices</p>
            <p className="text-xs text-[#64748B] mt-1">
              {role === 'student'
                ? 'Invoices issued to your linked student profile will appear here.'
                : 'Issue tuition and laboratory invoices to track student balances.'}
            </p>
            {isAdmin && students.length > 0 && fees.length === 0 && (
              <button
                type="button"
                onClick={onOpenCreate}
                className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md"
              >
                Issue First Invoice
              </button>
            )}
          </div>
        )}
      </div>

      <Modal
        open={showModal}
        title={editing ? 'Edit fee invoice' : 'Issue fee invoice'}
        subtitle="Tuition and institutional fee ledger"
        onClose={closeAll}
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {!editing && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-[#475569]">Invoice Number</span>
                <input
                  required
                  maxLength={LIMITS.INVOICE_NUMBER_MAX}
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="INV-2026-1002"
                  className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </label>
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
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FeeCategory)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                {FEE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c.charAt(0).toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Amount (USD)</span>
              <input
                required
                type="number"
                min="1"
                max={LIMITS.FEE_MAX}
                value={amount}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Due Date</span>
              <input
                required
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#475569]">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as FeeStatus)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8]"
              >
                {FEE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-medium text-[#475569]">Notes (optional)</span>
            <input
              maxLength={LIMITS.NOTE_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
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
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Issue invoice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
