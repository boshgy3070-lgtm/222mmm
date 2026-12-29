import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { CertificateView } from './components/CertificateView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeView } from './components/HomeView';
import { LeaderboardView } from './components/LeaderboardView';
import { QuizStageView } from './components/QuizStageView';
import { StagesMapView } from './components/StagesMapView';
import { StudentEntryModal } from './components/StudentEntryModal';
import { TeacherDashboardView } from './components/TeacherDashboardView';
import { TopBar } from './components/TopBar';
import { getStageById } from './data/questions';
import {
  fetchStudentById,
  fetchStudentStageAnswers,
  findOrCreateStudent,
  submitStageAnswersAtomic,
  subscribeAllStudents,
} from './lib/store';
import {
  ActiveStudentSession,
  AppView,
  ClassName,
  EntryType,
  Stage,
  StageAnswerRecord,
  StudentRecord,
  TeacherSession,
} from './types';

const STORAGE_STUDENT_KEY = 'digital_skills_student_session_v1';
const STORAGE_TEACHER_KEY = 'digital_skills_teacher_session_v1';

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [activeStageId, setActiveStageId] = useState<string | null>(null);

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [studentSession, setStudentSession] = useState<ActiveStudentSession | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_STUDENT_KEY);
      return raw ? (JSON.parse(raw) as ActiveStudentSession) : null;
    } catch {
      return null;
    }
  });
  const [studentRecord, setStudentRecord] = useState<StudentRecord | null>(null);
  const [submittedStages, setSubmittedStages] = useState<Record<string, StageAnswerRecord>>({});

  const [teacherSession, setTeacherSession] = useState<TeacherSession | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_TEACHER_KEY);
      return raw ? (JSON.parse(raw) as TeacherSession) : null;
    } catch {
      return null;
    }
  });

  const [toast, setToast] = useState<{ msg: string; tone: 'success' | 'error' } | null>(null);

  const notify = (msg: string, tone: 'success' | 'error' = 'success') => {
    setToast({ msg, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  };

  // Real-time leaderboard & teacher student list subscription
  useEffect(() => {
    const unsub = subscribeAllStudents(
      (list) => {
        setStudents(list);
      },
      (err) => {
        console.error('Failed to subscribe to students list:', err);
      }
    );
    return unsub;
  }, []);

  // Keep active studentRecord synced when teacher transfers class or deletes record
  useEffect(() => {
    if (!studentSession) {
      setStudentRecord(null);
      setSubmittedStages({});
      return;
    }
    const live = students.find((s) => s.studentId === studentSession.studentId);
    if (live) {
      setStudentRecord(live);
      if (live.className !== studentSession.className) {
        const updatedSession: ActiveStudentSession = {
          ...studentSession,
          className: live.className,
        };
        setStudentSession(updatedSession);
        try {
          localStorage.setItem(STORAGE_STUDENT_KEY, JSON.stringify(updatedSession));
        } catch {
          // ignore storage quota errors
        }
      }
    }
  }, [students, studentSession]);

  // Load saved student record and submitted stages on boot/login
  useEffect(() => {
    if (!studentSession) return;
    let cancelled = false;
    (async () => {
      try {
        const [rec, ans] = await Promise.all([
          fetchStudentById(studentSession.studentId),
          fetchStudentStageAnswers(studentSession.studentId),
        ]);
        if (cancelled) return;
        if (!rec) {
          // Teacher deleted this student
          setStudentSession(null);
          setStudentRecord(null);
          setSubmittedStages({});
          localStorage.removeItem(STORAGE_STUDENT_KEY);
          return;
        }
        setStudentRecord(rec);
        setSubmittedStages(ans);
      } catch (err) {
        console.error('Failed to restore student session:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [studentSession?.studentId]);

  const handleStudentLogin = async (
    name: string,
    className: ClassName,
    entryType: EntryType
  ) => {
    const { student, resumed } = await findOrCreateStudent(name, className, entryType);
    const session: ActiveStudentSession = {
      studentId: student.studentId,
      name: student.name,
      className: student.className,
      entryType: student.entryType,
    };
    setStudentSession(session);
    setStudentRecord(student);
    try {
      localStorage.setItem(STORAGE_STUDENT_KEY, JSON.stringify(session));
    } catch {
      // ignore storage quota
    }
    const existingAnswers = await fetchStudentStageAnswers(student.studentId);
    setSubmittedStages(existingAnswers);
    setLoginModalOpen(false);
    setView(student.allCompleted ? 'certificate' : 'map');
    notify(
      resumed
        ? `أهلاً بعودتكِ يا ${student.name}! تم استعادة تقدمك ونقاطك.`
        : `مرحباً بكِ يا ${student.name}! انطلقي في رحلة المهارات الرقمية.`
    );
  };

  const handleLogoutStudent = () => {
    setStudentSession(null);
    setStudentRecord(null);
    setSubmittedStages({});
    setActiveStageId(null);
    localStorage.removeItem(STORAGE_STUDENT_KEY);
    setView('home');
  };

  const handleNavigate = (target: AppView) => {
    if (target === 'map' && !studentSession) {
      setLoginModalOpen(true);
      return;
    }
    if (target === 'certificate' && (!studentSession || !studentRecord?.allCompleted)) {
      if (!studentSession) setLoginModalOpen(true);
      else setView('map');
      return;
    }
    setView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartJourney = () => {
    if (!studentSession) {
      setLoginModalOpen(true);
      return;
    }
    setView(studentRecord?.allCompleted ? 'certificate' : 'map');
  };

  const handleSelectStage = (stage: Stage) => {
    setActiveStageId(stage.id);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitStage = async (
    stage: Stage,
    responses: Record<string, number>
  ): Promise<StudentRecord> => {
    if (!studentRecord) {
      throw new Error('لا توجد جلسة طالبة نشطة.');
    }
    const { updatedStudent, stageAnswer } = await submitStageAnswersAtomic({
      student: studentRecord,
      stage,
      responses,
      existingAnswers: submittedStages,
    });
    setStudentRecord(updatedStudent);
    setSubmittedStages((prev) => ({
      ...prev,
      [stage.id]: stageAnswer,
    }));
    return updatedStudent;
  };

  const handleLoginTeacher = (session: TeacherSession) => {
    setTeacherSession(session);
    try {
      localStorage.setItem(STORAGE_TEACHER_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
  };

  const handleLogoutTeacher = () => {
    setTeacherSession(null);
    localStorage.removeItem(STORAGE_TEACHER_KEY);
  };

  const activeStage = activeStageId ? getStageById(activeStageId) : undefined;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F4F7FA] text-[#0F2942]">
        <TopBar
          currentView={view}
          onNavigate={handleNavigate}
          studentSession={studentSession}
          studentRecord={studentRecord}
          onOpenStudentLogin={() => setLoginModalOpen(true)}
          onLogoutStudent={handleLogoutStudent}
        />

        <div className="flex-1">
          {view === 'home' && (
            <HomeView
              studentSession={studentSession}
              studentRecord={studentRecord}
              totalParticipants={students.length}
              onStartJourney={handleStartJourney}
              onNavigate={handleNavigate}
            />
          )}

          {view === 'map' && studentRecord && (
            <StagesMapView
              student={studentRecord}
              submittedStages={submittedStages}
              onSelectStage={handleSelectStage}
              onOpenCertificate={() => setView('certificate')}
            />
          )}

          {view === 'quiz' && studentRecord && activeStage && (
            <QuizStageView
              student={studentRecord}
              stage={activeStage}
              submittedRecord={submittedStages[activeStage.id]}
              onSubmitStage={handleSubmitStage}
              onBackToMap={() => setView('map')}
              onOpenCertificate={() => setView('certificate')}
            />
          )}

          {view === 'leaderboard' && (
            <LeaderboardView
              students={students}
              activeStudentId={studentSession?.studentId}
            />
          )}

          {view === 'certificate' && studentRecord && (
            <CertificateView
              student={studentRecord}
              onBackToMap={() => setView('map')}
            />
          )}

          {view === 'teacher' && (
            <TeacherDashboardView
              students={students}
              teacherSession={teacherSession}
              onLoginTeacher={handleLoginTeacher}
              onLogoutTeacher={handleLogoutTeacher}
              onNotify={notify}
            />
          )}
        </div>

        <footer className="no-print border-t border-slate-200 bg-white py-6 px-4 mt-12">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
            <p className="font-semibold text-[#0F2942]">
              إعداد معلمة المهارات الرقمية بمتوسطة ديحمة / أسماء قيسي
            </p>
            <p>
              منصة رحلة المهارات الرقمية التفاعلية · الصف الثاني متوسط · الفصول (2م/أ · 2م/ب · 2م/ج)
            </p>
          </div>
        </footer>

        <StudentEntryModal
          isOpen={loginModalOpen}
          onClose={() => setLoginModalOpen(false)}
          onSubmit={handleStudentLogin}
        />

        {toast && (
          <div
            role="status"
            className={`no-print fixed bottom-5 left-5 z-50 animate-pop flex items-center gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-sm font-semibold ${
              toast.tone === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : 'bg-white border-teal-200 text-[#0F2942]'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
