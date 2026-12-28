import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { updateUserRole } from '../lib/dataService.ts';
import { USER_ROLES } from '../lib/validation.ts';
import { AvatarInitials } from './BrandAndAvatar.tsx';
import type { UserProfile, UserRole } from '../types/edumanage.ts';

interface AccessViewProps {
  users: UserProfile[];
  currentUserUid: string;
  isBootstrappedAdmin: boolean;
  onChanged: () => Promise<void>;
}

export function AccessView({
  users,
  currentUserUid,
  isBootstrappedAdmin,
  onChanged,
}: AccessViewProps) {
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleRoleChange = async (user: UserProfile, nextRole: UserRole) => {
    if (user.role === nextRole) return;
    setNotice(null);
    setUpdatingUid(user.uid);
    try {
      await updateUserRole(user, nextRole, currentUserUid, isBootstrappedAdmin);
      await onChanged();
      setNotice(`Updated ${user.displayName} to ${nextRole}.`);
    } catch {
      setNotice('Could not update role assignment.');
    } finally {
      setUpdatingUid(null);
    }
  };

  const copyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      setCopiedUid(uid);
      setTimeout(() => setCopiedUid(null), 1600);
    } catch {
      // ignore clipboard errors in restricted frames
    }
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="max-w-2xl">
        <p className="text-sm text-[#475569] leading-relaxed">
          Assign institutional roles to signed-in accounts. New Google accounts default to{' '}
          <span className="font-medium text-[#0F172A]">Student</span> access until promoted. Copy an
          account UID to link it to a student or faculty directory record.
        </p>
        {notice && <p className="mt-2 text-xs font-medium text-[#15803D]">{notice}</p>}
      </div>

      <div className="surface-card rounded-xl overflow-hidden">
        {users.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]/80 text-xs font-medium text-[#64748B]">
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Account UID</th>
                  <th className="py-3.5 px-5 text-right">Assigned Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {users.map((u) => {
                  const isSelf = u.uid === currentUserUid;
                  return (
                    <tr key={u.uid} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-5 font-medium text-[#0F172A] whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <AvatarInitials name={u.displayName} />
                          <span>
                            {u.displayName}
                            {isSelf && (
                              <span className="ml-2 text-xs font-normal text-[#64748B]">(You)</span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#475569]">{u.email}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-[#64748B] truncate max-w-[160px]">
                            {u.uid}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyUid(u.uid)}
                            aria-label={`Copy UID for ${u.displayName}`}
                            className="p-1 text-[#64748B] hover:text-[#0F172A] rounded"
                          >
                            {copiedUid === u.uid ? (
                              <Check className="w-3.5 h-3.5 text-[#15803D]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <select
                          value={u.role}
                          disabled={updatingUid === u.uid || (isSelf && u.role === 'admin')}
                          onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                          className="px-2.5 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md focus:outline-none focus:border-[#1D4ED8] disabled:opacity-60"
                        >
                          {USER_ROLES.map((r) => (
                            <option
                              key={r}
                              value={r}
                              disabled={r === 'admin' && !isBootstrappedAdmin}
                            >
                              {r.charAt(0).toUpperCase() + r.slice(1)}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <p className="text-sm text-[#475569]">No user accounts registered yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
