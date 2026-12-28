import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthLanding } from './components/AuthLanding.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { TopBar } from './components/TopBar.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { StudentsView } from './components/StudentsView.tsx';
import { TeachersView } from './components/TeachersView.tsx';
import { CoursesView } from './components/CoursesView.tsx';
import { AttendanceView } from './components/AttendanceView.tsx';
import { ExamsView } from './components/ExamsView.tsx';
import { FeesView } from './components/FeesView.tsx';
import { AccessView } from './components/AccessView.tsx';
import { loadInstitutionData, seedSampleRecords } from './lib/dataService.ts';
import type { InstitutionData, NavSection } from './types/edumanage.ts';

const EMPTY_DATA: InstitutionData = {
  students: [],
  teachers: [],
  courses: [],
  attendance: [],
  exams: [],
  fees: [],
  users: [],
  isSeeded: false,
};

function Workspace() {
  const { firebaseUser, profile, role, isBootstrappedAdmin, authReady, logout } = useAuth();
  const [section, setSection] = useState<NavSection>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [data, setData] = useState<InstitutionData>(EMPTY_DATA);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createModalFor, setCreateModalFor] = useState<NavSection | null>(null);

  const fetchData = useCallback(async () => {
    if (!firebaseUser || !profile) return;
    setLoading(true);
    setLoadError(null);
    try {
      const next = await loadInstitutionData(role, firebaseUser.uid);
      setData(next);
    } catch (err) {
      console.error('Data load error:', err);
      setLoadError('Unable to load records right now. Check permissions or refresh to retry.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, profile, role]);

  useEffect(() => {
    if (authReady && firebaseUser && profile) {
      void fetchData();
    }
  }, [authReady, firebaseUser, profile, fetchData]);

  // Keep section valid when role changes
  useEffect(() => {
    if (role === 'student' && (section === 'students' || section === 'teachers' || section === 'access')) {
      setSection('overview');
    } else if (role === 'teacher' && (section === 'teachers' || section === 'fees' || section === 'access')) {
      setSection('overview');
    }
  }, [role, section]);

  const handleSeed = async () => {
    if (!firebaseUser || role !== 'admin') return;
    setSeeding(true);
    setLoadError(null);
    try {
      await seedSampleRecords(firebaseUser.uid);
      await fetchData();
    } catch (err) {
      console.error('Sample seed error:', err);
      setLoadError('Could not load sample records.');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center">
        <p className="text-sm text-[#64748B]">Loading EduManage...</p>
      </div>
    );
  }

  if (!firebaseUser || !profile) {
    return <AuthLanding />;
  }

  const getPrimaryAction = (): { label: string; onClick: () => void } | undefined => {
    if (section === 'students' && role === 'admin') {
      return { label: 'Enroll student', onClick: () => setCreateModalFor('students') };
    }
    if (section === 'teachers' && role === 'admin') {
      return { label: 'Add faculty', onClick: () => setCreateModalFor('teachers') };
    }
    if (section === 'courses' && (role === 'admin' || role === 'teacher')) {
      return { label: 'Add course', onClick: () => setCreateModalFor('courses') };
    }
    if (section === 'attendance' && (role === 'admin' || role === 'teacher') && data.students.length > 0) {
      return { label: 'Log attendance', onClick: () => setCreateModalFor('attendance') };
    }
    if (section === 'exams' && (role === 'admin' || role === 'teacher') && data.students.length > 0) {
      return { label: 'Add result', onClick: () => setCreateModalFor('exams') };
    }
    if (section === 'fees' && role === 'admin' && data.students.length > 0) {
      return { label: 'Issue invoice', onClick: () => setCreateModalFor('fees') };
    }
    return undefined;
  };

  return (
    <div className="min-h-screen flex ambient-canvas">
      <Sidebar
        activeSection={section}
        onSelect={setSection}
        role={role}
        profile={profile}
        onLogout={() => void logout()}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          section={section}
          role={role}
          onOpenMobile={() => setMobileOpen(true)}
          onRefresh={() => void fetchData()}
          refreshing={loading}
          primaryAction={getPrimaryAction()}
        />

        <main className="flex-1 p-5 sm:p-8 max-w-[1320px] w-full mx-auto">
          {loadError && (
            <div
              role="alert"
              className="mb-6 bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] rounded-xl px-4 py-3 text-xs font-medium"
            >
              {loadError}
            </div>
          )}

          {loading && data.students.length === 0 && data.courses.length === 0 && data.exams.length === 0 ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-44 bg-white border border-[#E4E7EC] rounded-lg" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 bg-white border border-[#E4E7EC] rounded-lg" />
                <div className="h-24 bg-white border border-[#E4E7EC] rounded-lg" />
                <div className="h-24 bg-white border border-[#E4E7EC] rounded-lg" />
                <div className="h-24 bg-white border border-[#E4E7EC] rounded-lg" />
              </div>
            </div>
          ) : (
            <>
              {section === 'overview' && (
                <OverviewView
                  data={data}
                  role={role}
                  profile={profile}
                  onNavigate={setSection}
                  onSeedSample={handleSeed}
                  seeding={seeding}
                />
              )}
              {section === 'students' && (
                <StudentsView
                  students={data.students}
                  role={role}
                  userUid={firebaseUser.uid}
                  onChanged={fetchData}
                  modalOpen={createModalFor === 'students'}
                  onCloseModal={() => setCreateModalFor(null)}
                  onOpenCreate={() => setCreateModalFor('students')}
                />
              )}
              {section === 'teachers' && role === 'admin' && (
                <TeachersView
                  teachers={data.teachers}
                  userUid={firebaseUser.uid}
                  onChanged={fetchData}
                  modalOpen={createModalFor === 'teachers'}
                  onCloseModal={() => setCreateModalFor(null)}
                  onOpenCreate={() => setCreateModalFor('teachers')}
                />
              )}
              {section === 'courses' && (
                <CoursesView
                  courses={data.courses}
                  role={role}
                  userUid={firebaseUser.uid}
                  onChanged={fetchData}
                  modalOpen={createModalFor === 'courses'}
                  onCloseModal={() => setCreateModalFor(null)}
                  onOpenCreate={() => setCreateModalFor('courses')}
                />
              )}
              {section === 'attendance' && (
                <AttendanceView
                  records={data.attendance}
                  students={data.students}
                  role={role}
                  userUid={firebaseUser.uid}
                  onChanged={fetchData}
                  modalOpen={createModalFor === 'attendance'}
                  onCloseModal={() => setCreateModalFor(null)}
                  onOpenCreate={() => setCreateModalFor('attendance')}
                />
              )}
              {section === 'exams' && (
                <ExamsView
                  exams={data.exams}
                  students={data.students}
                  role={role}
                  userUid={firebaseUser.uid}
                  onChanged={fetchData}
                  modalOpen={createModalFor === 'exams'}
                  onCloseModal={() => setCreateModalFor(null)}
                  onOpenCreate={() => setCreateModalFor('exams')}
                />
              )}
              {section === 'fees' && (
                <FeesView
                  fees={data.fees}
                  students={data.students}
                  role={role}
                  userUid={firebaseUser.uid}
                  onChanged={fetchData}
                  modalOpen={createModalFor === 'fees'}
                  onCloseModal={() => setCreateModalFor(null)}
                  onOpenCreate={() => setCreateModalFor('fees')}
                />
              )}
              {section === 'access' && role === 'admin' && (
                <AccessView
                  users={data.users}
                  currentUserUid={firebaseUser.uid}
                  isBootstrappedAdmin={isBootstrappedAdmin}
                  onChanged={fetchData}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Workspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
