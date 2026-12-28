import {
  BookOpen,
  CalendarCheck2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Receipt,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { AvatarInitials, BrandMark } from './BrandAndAvatar.tsx';
import type { NavSection, UserProfile, UserRole } from '../types/edumanage.ts';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  role: UserRole;
  profile: UserProfile;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  group: 'Workspace' | 'Academics' | 'Administration';
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace', roles: ['admin', 'teacher', 'student'] },
  { id: 'students', label: 'Students', icon: GraduationCap, group: 'Academics', roles: ['admin', 'teacher'] },
  { id: 'teachers', label: 'Faculty', icon: Users, group: 'Academics', roles: ['admin'] },
  { id: 'courses', label: 'Courses', icon: BookOpen, group: 'Academics', roles: ['admin', 'teacher', 'student'] },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck2, group: 'Academics', roles: ['admin', 'teacher', 'student'] },
  { id: 'exams', label: 'Examinations', icon: ClipboardList, group: 'Academics', roles: ['admin', 'teacher', 'student'] },
  { id: 'fees', label: 'Fees & Ledger', icon: Receipt, group: 'Administration', roles: ['admin', 'student'] },
  { id: 'access', label: 'Roles & Access', icon: ShieldCheck, group: 'Administration', roles: ['admin'] },
];

const GROUP_ORDER: NavItem['group'][] = ['Workspace', 'Academics', 'Administration'];

export function Sidebar({
  activeSection,
  onSelect,
  role,
  profile,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const allowed = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const roleLabel =
    role === 'admin' ? 'Administrator' : role === 'teacher' ? 'Faculty Member' : 'Student';

  const content = (
    <div className="flex flex-col h-full bg-[#0C1829] text-white">
      {/* Brand header */}
      <div className="h-[72px] px-6 flex items-center justify-between border-b border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelect('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 group focus-visible:outline-none"
        >
          <BrandMark light />
          <span className="font-display text-[17px] font-bold tracking-tight text-white">
            EduManage
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#94A3B8] hover:text-white rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 px-3.5 py-6 space-y-6 overflow-y-auto" aria-label="Primary navigation">
        {GROUP_ORDER.map((group) => {
          const groupItems = allowed.filter((i) => i.group === group);
          if (groupItems.length === 0) return null;
          return (
            <div key={group}>
              <p className="px-3 mb-2 text-[11px] font-medium tracking-wider text-[#64748B]">
                {group}
              </p>
              <div className="space-y-0.5">
                {groupItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelect(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-[13.5px] rounded-lg transition-all duration-150 whitespace-nowrap text-left ${
                        active
                          ? 'bg-[#1D4ED8] text-white font-medium shadow-[0_6px_16px_-8px_rgba(29,78,216,0.75)]'
                          : 'text-[#CBD5E1] hover:text-white hover:bg-white/[0.06] font-normal'
                      }`}
                    >
                      <Icon
                        className={`w-[17px] h-[17px] shrink-0 ${
                          active ? 'text-white' : 'text-[#7C8FA6]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Account footer */}
      <div className="p-4 border-t border-white/[0.08] shrink-0">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <AvatarInitials name={profile.displayName} size="md" dark />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white truncate">{profile.displayName}</p>
            <p className="text-[11px] text-[#94A3B8] truncate">{roleLabel}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-2.5 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#CBD5E1] hover:text-white bg-white/[0.04] hover:bg-white/[0.09] rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[264px] shrink-0 h-screen sticky top-0 shadow-[4px_0_24px_-12px_rgba(12,24,41,0.28)] z-40">
        {content}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0C1829]/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[272px] max-w-[84vw] h-full shadow-2xl">{content}</aside>
        </div>
      )}
    </>
  );
}
