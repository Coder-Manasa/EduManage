import { Menu, RefreshCw } from 'lucide-react';
import type { NavSection, UserRole } from '../types/edumanage.ts';

interface TopBarProps {
  section: NavSection;
  role: UserRole;
  onOpenMobile: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
}

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  overview: { title: 'Overview', subtitle: 'Institutional summary & live activity' },
  students: { title: 'Students', subtitle: 'Enrollment registry and standing' },
  teachers: { title: 'Faculty', subtitle: 'Departments and instructional load' },
  courses: { title: 'Courses', subtitle: 'Academic catalog and schedules' },
  attendance: { title: 'Attendance', subtitle: 'Daily presence logs and rates' },
  exams: { title: 'Examinations', subtitle: 'Assessment scores and transcripts' },
  fees: { title: 'Fees & Ledger', subtitle: 'Tuition billing and collections' },
  access: { title: 'Roles & Access', subtitle: 'Permissions and account linking' },
};

export function TopBar({
  section,
  role,
  onOpenMobile,
  onRefresh,
  refreshing,
  primaryAction,
}: TopBarProps) {
  const scopeLabel =
    role === 'admin' ? 'Administration' : role === 'teacher' ? 'Faculty' : 'Student Portal';
  const meta = SECTION_META[section];

  return (
    <header className="h-[72px] bg-white/85 backdrop-blur-md border-b border-[#E2E8F0]/80 px-5 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#64748B] whitespace-nowrap hidden sm:inline">{scopeLabel}</span>
            <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
              /
            </span>
            <h1 className="font-display font-semibold text-[#0F172A] truncate">{meta.title}</h1>
          </div>
          <p className="text-[11.5px] text-[#64748B] hidden md:block truncate mt-0.5">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh records"
          className="p-2.5 text-[#475569] hover:text-[#0F172A] bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] rounded-lg transition-colors disabled:opacity-50 shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
        </button>
        {primaryAction && (
          <button
            type="button"
            onClick={primaryAction.onClick}
            className="px-4 py-2.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg shadow-[0_6px_16px_-8px_rgba(29,78,216,0.7)] transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {primaryAction.label}
          </button>
        )}
      </div>
    </header>
  );
}
