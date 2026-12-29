import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  LogOut,
  Search,
  Trash2,
  Trophy,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ALL_STAGES } from '../data/questions';
import {
  deleteStudentWithAllAnswers,
  fetchStudentStageAnswers,
  findDuplicateGroups,
  removeDuplicateStudents,
  transferStudentClass,
} from '../lib/store';
import {
  CLASS_OPTIONS,
  ClassName,
  MAX_TOTAL_POINTS,
  StageAnswerRecord,
  StudentRecord,
  TeacherSession,
  TOTAL_QUESTIONS,
  TOTAL_STAGES,
} from '../types';

interface TeacherDashboardViewProps {
  students: StudentRecord[];
  teacherSession: TeacherSession | null;
  onLoginTeacher: (session: TeacherSession) => void;
  onLogoutTeacher: () => void;
  onNotify: (msg: string, tone?: 'success' | 'error') => void;
}

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];

export function TeacherDashboardView({
  students,
  teacherSession,
  onLoginTeacher,
  onLogoutTeacher,
  onNotify,
}: TeacherDashboardViewProps) {
  const [nameInput, setNameInput] = useState('أسماء قيسي');
  const [loginClass, setLoginClass] = useState<'all' | ClassName>('all');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<'students' | 'leaderboard' | 'duplicates'>('students');
  const [classFilter, setClassFilter] = useState<'all' | ClassName>(
    teacherSession?.selectedClass ?? 'all'
  );
  const [searchTerm, setSearchTerm] = useState('');

  const [inspectStudent, setInspectStudent] = useState<StudentRecord | null>(null);
  const [inspectAnswers, setInspectAnswers] = useState<Record<string, StageAnswerRecord>>({});
  const [inspectLoading, setInspectLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cleaningDuplicates, setCleaningDuplicates] = useState(false);

  const duplicateIds = useMemo(() => findDuplicateGroups(students), [students]);

  const classScopedStudents = useMemo(() => {
    let list =
      classFilter === 'all'
        ? students
        : students.filter((s) => s.className === classFilter);
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(term) ||
          s.className.includes(term)
      );
    }
    return list;
  }, [students, classFilter, searchTerm]);

  const duplicateStudents = useMemo(
    () =>
      classScopedStudents
        .filter((s) => duplicateIds.has(s.studentId))
        .sort((a, b) => {
          const cmp = a.normalizedName.localeCompare(b.normalizedName, 'ar');
          if (cmp !== 0) return cmp;
          return b.points - a.points;
        }),
    [classScopedStudents, duplicateIds]
  );

  const stats = useMemo(() => {
    const total = classScopedStudents.length;
    const completed = classScopedStudents.filter((s) => s.allCompleted).length;
    const avgPts =
      total > 0
        ? Math.round(classScopedStudents.reduce((acc, s) => acc + s.points, 0) / total)
        : 0;
    const dupCount = duplicateStudents.length;
    return { total, completed, avgPts, dupCount };
  }, [classScopedStudents, duplicateStudents]);

  const handleTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (cleaned.length < 2) {
      setLoginError('يرجى كتابة اسم المعلمة للدخول إلى لوحة المتابعة.');
      return;
    }
    setLoginError('');
    setClassFilter(loginClass);
    onLoginTeacher({ name: cleaned, selectedClass: loginClass });
  };

  const handleInspect = async (stu: StudentRecord) => {
    setInspectStudent(stu);
    setInspectAnswers({});
    setInspectLoading(true);
    try {
      const data = await fetchStudentStageAnswers(stu.studentId);
      setInspectAnswers(data);
    } catch {
      onNotify('تعذر تحميل تفاصيل إجابات الطالبة حالياً.', 'error');
    } finally {
      setInspectLoading(false);
    }
  };

  const handleTransfer = async (stu: StudentRecord, newClass: ClassName) => {
    if (stu.className === newClass) return;
    setBusyId(stu.studentId);
    try {
      await transferStudentClass(stu.studentId, newClass);
      onNotify(`تم نقل "${stu.name}" من فصل ${stu.className} إلى فصل ${newClass}.`);
    } catch {
      onNotify('تعذر نقل الطالبة حالياً. يرجى المحاولة مجدداً.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.studentId);
    try {
      await deleteStudentWithAllAnswers(deleteTarget.studentId);
      onNotify(`تم حذف "${deleteTarget.name}" مع جميع إجاباتها بنجاح.`);
      if (inspectStudent?.studentId === deleteTarget.studentId) {
        setInspectStudent(null);
      }
      setDeleteTarget(null);
    } catch {
      onNotify('تعذر حذف السجل. يرجى المحاولة مجدداً.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleCleanDuplicates = async () => {
    setCleaningDuplicates(true);
    try {
      const targetList =
        classFilter === 'all'
          ? students
          : students.filter((s) => s.className === classFilter);
      const { deletedCount } = await removeDuplicateStudents(targetList);
      if (deletedCount === 0) {
        onNotify('لا توجد أسماء مكررة للحذف حالياً.');
      } else {
        onNotify(`تم حذف ${deletedCount} من الأسماء المكررة مع الاحتفاظ بأعلى نتيجة لكل اسم.`);
      }
    } catch {
      onNotify('حدث خطأ أثناء حذف الأسماء المكررة.', 'error');
    } finally {
      setCleaningDuplicates(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'الاسم',
      'النوع',
      'الفصل',
      'المراحل المكتملة',
      'إنتاج الفيديو (صحيح/41)',
      'المخطط البياني (صحيح/39)',
      'البرمجة مع بايثون (صحيح/72)',
      'مجموع الإجابات الصحيحة',
      'مجموع النقاط',
      'الحالة',
    ];
    const rows = classScopedStudents.map((s) => [
      s.name,
      s.entryType === 'group' ? 'مجموعة' : 'طالبة',
      s.className,
      `${s.completedStagesCount}/${TOTAL_STAGES}`,
      `${s.videoCorrect}/41`,
      `${s.infographicCorrect}/39`,
      `${s.pythonCorrect}/72`,
      `${s.correctCount}/${TOTAL_QUESTIONS}`,
      String(s.points),
      s.allCompleted ? 'مكتملة' : 'قيد التقدم',
    ]);
    const csv =
      '\uFEFF' +
      [header, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `نتائج_المهارات_الرقمية_${classFilter === 'all' ? 'جميع_الفصول' : classFilter.replace('/', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Teacher Login Screen (Name + Class Selection)
  if (!teacherSession) {
    return (
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
          <p className="text-xs font-semibold text-[#0F766E] mb-2">
            متوسطة ديحمة · لوحة متابعة المهارات الرقمية
          </p>
          <h1 className="text-2xl font-bold text-[#0F2942] mb-2">دخول صفحة المعلمة</h1>
          <p className="text-sm text-slate-600 mb-6">
            أدخلي اسمكِ واختاري الفصل للاطلاع على مراحل تقدم الطالبات والإجابات ولوحة الصدارة
            وإدارة الفصول.
          </p>

          <form onSubmit={handleTeacherSubmit} className="space-y-5">
            <div>
              <label htmlFor="teacher-name" className="block text-sm font-semibold text-[#0F2942] mb-2">
                اسم المعلمة
              </label>
              <input
                id="teacher-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="أسماء قيسي"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-[#0F2942] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#0F2942] mb-2">
                اختيار الفصل
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setLoginClass('all')}
                  className={`py-2.5 px-3 rounded-xl border text-sm font-bold cursor-pointer ${
                    loginClass === 'all'
                      ? 'bg-[#0F766E] border-[#0F766E] text-white'
                      : 'bg-white border-slate-200 text-[#0F2942] hover:border-[#0F766E]'
                  }`}
                >
                  جميع الفصول
                </button>
                {CLASS_OPTIONS.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setLoginClass(cls)}
                    className={`py-2.5 px-3 rounded-xl border text-sm font-bold cursor-pointer ${
                      loginClass === cls
                        ? 'bg-[#0F766E] border-[#0F766E] text-white'
                        : 'bg-white border-slate-200 text-[#0F2942] hover:border-[#0F766E]'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            {loginError && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#0F2942] text-white text-sm font-bold hover:bg-slate-800 transition-colors cursor-pointer"
            >
              الدخول إلى لوحة المعلمة
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0F766E] mb-1">
            متوسطة ديحمة · لوحة تحكم المعلمة
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942]">
            مرحباً، أ. {teacherSession.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={classScopedStudents.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-[#0F2942] hover:border-[#0F766E] disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            تصدير الدرجات (CSV)
          </button>

          <button
            type="button"
            onClick={onLogoutTeacher}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 text-sm font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            خروج
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-2xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 overflow-hidden">
        <div className="p-5">
          <p className="text-2xl font-bold text-[#0F2942] tabular-nums">{stats.total}</p>
          <p className="text-xs text-slate-500 mt-1">إجمالي الطالبات والمجموعات</p>
        </div>
        <div className="p-5">
          <p className="text-2xl font-bold text-[#0F766E] tabular-nums">{stats.completed}</p>
          <p className="text-xs text-slate-500 mt-1">أتمّت جميع المراحل</p>
        </div>
        <div className="p-5">
          <p className="text-2xl font-bold text-[#B45309] tabular-nums">
            {stats.avgPts} / {MAX_TOTAL_POINTS}
          </p>
          <p className="text-xs text-slate-500 mt-1">متوسط النقاط</p>
        </div>
        <div className="p-5">
          <p className={`text-2xl font-bold tabular-nums ${stats.dupCount > 0 ? 'text-red-700' : 'text-slate-400'}`}>
            {stats.dupCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">سجلات بأسماء مكررة</p>
        </div>
      </div>

      {/* Toolbar: Tabs + Class Filter + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setTab('students')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'students' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            الطالبات والإجابات
          </button>
          <button
            type="button"
            onClick={() => setTab('leaderboard')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'leaderboard' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            لوحة الصدارة
          </button>
          <button
            type="button"
            onClick={() => setTab('duplicates')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'duplicates' ? 'bg-white text-[#0F2942] shadow-sm' : 'text-slate-600'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            الأسماء المكررة ({duplicateStudents.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث بالاسم..."
              className="pr-9 pl-3 py-2 rounded-xl bg-white border border-slate-200 text-sm text-[#0F2942] focus:outline-none focus:border-[#0F766E] w-48"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => setClassFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                classFilter === 'all' ? 'bg-[#0F766E] text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              الكل
            </button>
            {CLASS_OPTIONS.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setClassFilter(cls)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  classFilter === cls ? 'bg-[#0F766E] text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {tab === 'duplicates' ? (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#0F2942]">
                إدارة وحذف الأسماء المكررة
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                يعرض هذا القسم الطالبات أو المجموعات المسجلة بنفس الاسم داخل نفس الفصل. عند التنظيف
                التلقائي يُحتفظ بالسجل الأعلى نقاطاً وتُحذف التكرارات مع إجاباتها.
              </p>
            </div>
            <button
              type="button"
              disabled={duplicateStudents.length === 0 || cleaningDuplicates}
              onClick={handleCleanDuplicates}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-red-700 text-white text-sm font-bold hover:bg-red-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              {cleaningDuplicates ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              حذف جميع الأسماء المكررة تلقائياً
            </button>
          </div>

          {duplicateStudents.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              لا توجد أي أسماء مكررة في هذا الفصل.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-3 px-4">الاسم</th>
                    <th className="py-3 px-4">الفصل</th>
                    <th className="py-3 px-4">المراحل</th>
                    <th className="py-3 px-4">النقاط</th>
                    <th className="py-3 px-4">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {duplicateStudents.map((stu) => (
                    <tr key={stu.studentId} className="hover:bg-red-50/30">
                      <td className="py-3 px-4 font-semibold text-[#0F2942]">{stu.name}</td>
                      <td className="py-3 px-4 text-slate-600">{stu.className}</td>
                      <td className="py-3 px-4 tabular-nums text-slate-600">
                        {stu.completedStagesCount}/{TOTAL_STAGES}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-bold text-[#B45309]">
                        {stu.points}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(stu)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-red-700 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {classScopedStudents.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              لا توجد طالبات مسجلات في هذا الفصل حتى الآن.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    {tab === 'leaderboard' && <th className="py-3.5 px-4 w-14">المركز</th>}
                    <th className="py-3.5 px-4">الاسم والنوع</th>
                    <th className="py-3.5 px-4">نقل / الفصل</th>
                    <th className="py-3.5 px-4">الفيديو</th>
                    <th className="py-3.5 px-4">المخطط البياني</th>
                    <th className="py-3.5 px-4">بايثون</th>
                    <th className="py-3.5 px-4">المراحل</th>
                    <th className="py-3.5 px-4">النقاط</th>
                    <th className="py-3.5 px-4">الإدارة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {classScopedStudents.map((stu, idx) => {
                    const isDup = duplicateIds.has(stu.studentId);
                    const isBusy = busyId === stu.studentId;
                    return (
                      <tr key={stu.studentId} className="hover:bg-slate-50/70">
                        {tab === 'leaderboard' && (
                          <td className="py-3.5 px-4 font-bold text-[#0F2942] tabular-nums">
                            #{idx + 1}
                          </td>
                        )}
                        <td className="py-3.5 px-4 min-w-[180px]">
                          <div className="font-semibold text-[#0F2942] flex items-center gap-2">
                            <span>{stu.name}</span>
                            {isDup && (
                              <span className="text-[11px] font-bold text-red-700">مكرر</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {stu.entryType === 'group' ? 'مجموعة' : 'طالبة'}
                            {' · '}
                            {stu.allCompleted ? (
                              <span className="text-emerald-700 font-semibold">مكتملة ومقفلة</span>
                            ) : (
                              'قيد الحل'
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <ArrowLeftRight className="w-3.5 h-3.5 text-slate-400" />
                            <select
                              aria-label={`نقل فصل ${stu.name}`}
                              value={stu.className}
                              disabled={isBusy}
                              onChange={(e) => handleTransfer(stu, e.target.value as ClassName)}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-[#0F2942] focus:outline-none focus:border-[#0F766E] cursor-pointer"
                            >
                              {CLASS_OPTIONS.map((cls) => (
                                <option key={cls} value={cls}>
                                  {cls}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-xs text-slate-700 whitespace-nowrap">
                          {stu.videoCorrect}/41
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-xs text-slate-700 whitespace-nowrap">
                          {stu.infographicCorrect}/39
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-xs text-slate-700 whitespace-nowrap">
                          {stu.pythonCorrect}/72
                        </td>
                        <td className="py-3.5 px-4 tabular-nums text-xs font-semibold text-[#0F766E] whitespace-nowrap">
                          {stu.completedStagesCount}/{TOTAL_STAGES}
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-bold text-[#B45309] whitespace-nowrap">
                          {stu.points}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleInspect(stu)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-[#0F2942] hover:bg-slate-200 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              الإجابات
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(stu)}
                              disabled={isBusy}
                              title="حذف الطالبة مع جميع إجاباتها"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Inspect Student Answers Modal */}
      {inspectStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-pop w-full max-w-3xl max-h-[85vh] bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0F2942]">
                  تفاصيل إجابات: {inspectStudent.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {inspectStudent.className} · {inspectStudent.points} نقطة ·{' '}
                  {inspectStudent.correctCount}/{TOTAL_QUESTIONS} صحيحة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectStudent(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {inspectLoading ? (
                <div className="py-12 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري تحميل الإجابات...
                </div>
              ) : Object.keys(inspectAnswers).length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  لم تُسلّم هذه الطالبة أي مرحلة بعد.
                </p>
              ) : (
                ALL_STAGES.filter((st) => Boolean(inspectAnswers[st.id])).map((stage) => {
                  const rec = inspectAnswers[stage.id];
                  return (
                    <div key={stage.id} className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[#0F2942]">{stage.title}</h3>
                        <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                          {rec.correctCount}/{rec.totalQuestions} صحيحة · {rec.points} نقطة
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {stage.questions.map((q) => {
                          const chosenIdx = rec.responses[q.id];
                          const isCorrect = chosenIdx === q.correctIndex;
                          return (
                            <div key={q.id} className="px-4 py-3 text-xs space-y-1">
                              <p className="font-semibold text-[#0F2942]">
                                {q.number}. {q.text}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                <span
                                  className={`inline-flex items-center gap-1 font-semibold ${
                                    isCorrect ? 'text-emerald-700' : 'text-red-700'
                                  }`}
                                >
                                  {isCorrect ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <XCircle className="w-3.5 h-3.5" />
                                  )}
                                  إجابة الطالبة:{' '}
                                  {typeof chosenIdx === 'number'
                                    ? `${OPTION_LETTERS[chosenIdx]}. ${q.options[chosenIdx]}`
                                    : 'لم تُجب'}
                                </span>
                                {!isCorrect && (
                                  <span className="text-emerald-700">
                                    الصحيح: {OPTION_LETTERS[q.correctIndex]}.{' '}
                                    {q.options[q.correctIndex]}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-pop w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-xl">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-700 flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[#0F2942] mb-2">
              تأكيد حذف السجل بالكامل
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              هل أنتِ متأكدة من حذف{' '}
              <strong className="text-[#0F2942]">{deleteTarget.name}</strong> (فصل{' '}
              {deleteTarget.className}) مع جميع إجاباتها ونقاطها؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-sm font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.studentId}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-700 text-white text-sm font-bold hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                {busyId === deleteTarget.studentId && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
