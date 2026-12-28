import { useState } from 'react';
import { ArrowRight, BookOpenCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { BrandMark } from './BrandAndAvatar.tsx';

const HERO_IMAGE = '/src/assets/images/campus_architecture_hero_1798464021500.jpg';

function GoogleMark() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthLanding() {
  const { login, signingIn, authError } = useAuth();
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen ambient-canvas flex flex-col lg:grid lg:grid-cols-12 lg:items-stretch">
      {/* Left column */}
      <div className="lg:col-span-6 flex flex-col justify-between px-8 py-10 sm:px-14 lg:px-20 lg:py-12">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandMark />
            <span className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
              EduManage
            </span>
          </div>
          <span className="text-xs text-[#64748B] whitespace-nowrap hidden sm:inline">
            Academic Operations Platform
          </span>
        </div>

        <main className="my-14 lg:my-0 max-w-lg animate-view-enter">
          <h1 className="font-display text-[clamp(2.15rem,3.8vw,3.35rem)] font-semibold leading-[1.09] tracking-[-0.03em] text-[#0F172A] text-balance">
            Quiet precision for every academic record.
          </h1>
          <p className="mt-5 text-[15px] leading-[1.7] text-[#475569] max-w-md">
            Replace paper registers and fragmented sheets with one unified workspace for student
            enrollment, faculty scheduling, daily attendance, examination publishing, and tuition
            ledgers.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={() => void login()}
              disabled={signingIn}
              className="inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-medium text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] hover:border-[#94A3B8] disabled:opacity-60 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.05),0_8px_20px_-12px_rgba(15,23,42,0.18)] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
            >
              <GoogleMark />
              <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4 text-[#64748B]" />
            </button>
          </div>
          {authError && (
            <p className="mt-3 text-xs text-[#B91C1C]" role="alert">
              {authError}
            </p>
          )}

          {/* Editorial numbered role list */}
          <div className="mt-12 pt-8 border-t border-[#E2E8F0] divide-y divide-[#E2E8F0]/80">
            {[
              {
                num: '01',
                title: 'Administrator Console',
                desc: 'Oversee enrollments, faculty directories, course assignments, fee billing, and role access.',
              },
              {
                num: '02',
                title: 'Faculty Workspace',
                desc: 'Track cohorts, record daily classroom attendance, and draft examination scores prior to release.',
              },
              {
                num: '03',
                title: 'Student Portal',
                desc: 'Review personal attendance logs, published examination transcripts, timetables, and invoices.',
              },
            ].map((item) => (
              <div key={item.num} className="py-4 first:pt-0 last:pb-0 flex items-baseline gap-4">
                <span className="font-mono text-xs text-[#1D4ED8] font-medium shrink-0">
                  {item.num}.
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-[#0F172A]">{item.title}</h2>
                  <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </main>

        <footer className="text-xs text-[#64748B] flex items-center gap-2">
          <span>EduManage</span>
          <span aria-hidden="true">·</span>
          <span>Centralized Academic Records</span>
        </footer>
      </div>

      {/* Right column: framed architectural campus showcase */}
      <div className="lg:col-span-6 p-4 sm:p-6 lg:p-6 flex">
        <div className="relative w-full min-h-[380px] lg:min-h-[calc(100vh-3rem)] rounded-2xl overflow-hidden bg-[#0C1829] shadow-[0_24px_60px_-24px_rgba(12,24,41,0.45)]">
          {!imgFailed ? (
            <img
              src={HERO_IMAGE}
              alt="Sunlit modern university library atrium with limestone walls and oak reading desks"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-12 text-white/80 bg-gradient-to-br from-[#0C1829] via-[#13233B] to-[#1D4ED8]">
              <BookOpenCheck className="w-12 h-12 mb-4 opacity-75" />
              <p className="text-sm font-medium">EduManage Institutional Archive</p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C1829]/90 via-[#0C1829]/25 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-11 text-white">
            <p className="text-xs text-[#BFDBFE] tracking-wide mb-2.5">
              Central Library Atrium · Fall Term 2026
            </p>
            <p className="font-display text-xl sm:text-2xl font-medium leading-snug max-w-md text-balance">
              Enrollment, attendance, examinations, and tuition — unified in one clear institutional
              record.
            </p>
            <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-3 gap-6 max-w-md">
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">3</p>
                <p className="text-[11px] text-white/70">Role portals</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">6</p>
                <p className="text-[11px] text-white/70">Core modules</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-white tabular-nums">1</p>
                <p className="text-[11px] text-white/70">Unified ledger</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
