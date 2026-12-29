import React, { useMemo, useState } from 'react';
import { Award, Medal, Trophy } from 'lucide-react';
import {
  CLASS_OPTIONS,
  ClassName,
  MAX_TOTAL_POINTS,
  StudentRecord,
  TOTAL_QUESTIONS,
  TOTAL_STAGES,
} from '../types';

interface LeaderboardViewProps {
  students: StudentRecord[];
  activeStudentId?: string;
}

export function LeaderboardView({ students, activeStudentId }: LeaderboardViewProps) {
  const [selectedClass, setSelectedClass] = useState<'all' | ClassName>('all');

  const filtered = useMemo(() => {
    const list =
      selectedClass === 'all'
        ? students
        : students.filter((s) => s.className === selectedClass);
    return [...list].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
      if (b.completedStagesCount !== a.completedStagesCount) {
        return b.completedStagesCount - a.completedStagesCount;
      }
      return a.updatedAt.localeCompare(b.updatedAt);
    });
  }, [students, selectedClass]);

  const topThree = filtered.slice(0, 3);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#B45309] mb-1">
            التنافس الرقمي · متوسطة ديحمة
          </p>
          <h1 className="text-3xl font-bold text-[#0F2942]">لوحة الصدارة</h1>
          <p className="text-sm text-slate-600 mt-1">
            تحديث فوري للترتيب حسب النقاط المكتسبة وعدد الإجابات الصحيحة ونسبة الإنجاز.
          </p>
        </div>

        {/* Interactive Class Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSelectedClass('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              selectedClass === 'all'
                ? 'bg-white text-[#0F2942] shadow-sm'
                : 'text-slate-600 hover:text-[#0F2942]'
            }`}
          >
            جميع الفصول
          </button>
          {CLASS_OPTIONS.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                selectedClass === cls
                  ? 'bg-white text-[#0F2942] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F2942]'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {topThree.map((stu, idx) => {
            const isFirst = idx === 0;
            const rankLabel = idx === 0 ? 'المركز الأول' : idx === 1 ? 'المركز الثاني' : 'المركز الثالث';
            const iconColor =
              idx === 0 ? 'text-[#B45309] bg-amber-50' : idx === 1 ? 'text-slate-600 bg-slate-100' : 'text-orange-700 bg-orange-50';

            return (
              <div
                key={stu.studentId}
                className={`bg-white border rounded-2xl p-6 flex flex-col justify-between ${
                  isFirst ? 'border-amber-300 ring-1 ring-amber-200/60' : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${iconColor}`}>
                    {isFirst ? <Trophy className="w-6 h-6" /> : <Medal className="w-5 h-5" />}
                  </div>
                  <span className="text-xs font-bold text-slate-500">{rankLabel}</span>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#0F2942] truncate">{stu.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    <span>{stu.className}</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>{stu.entryType === 'group' ? 'مجموعة' : 'طالبة'}</span>
                    {stu.allCompleted && (
                      <>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-emerald-700 font-semibold">مكتملة</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
                  <span className="font-bold text-[#B45309] tabular-nums">
                    {stu.points.toLocaleString('en-US')} نقطة
                  </span>
                  <span className="text-xs text-slate-600 tabular-nums">
                    {stu.correctCount}/{TOTAL_QUESTIONS} صحيحة
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Full Rankings Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#0F2942]">لا توجد نتائج مسجلة بعد</h3>
            <p className="text-sm text-slate-500 mt-1">
              ستظهر أسماء الطالبات والمجموعات ونقاطهن هنا فور بدء الرحلة وحل المراحل.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                  <th className="py-3.5 px-4 w-16">الترتيب</th>
                  <th className="py-3.5 px-4">الاسم</th>
                  <th className="py-3.5 px-4">الفصل</th>
                  <th className="py-3.5 px-4">المراحل المكتملة</th>
                  <th className="py-3.5 px-4">الإجابات الصحيحة</th>
                  <th className="py-3.5 px-4">النسبة</th>
                  <th className="py-3.5 px-4">النقاط</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((stu, idx) => {
                  const isMe = stu.studentId === activeStudentId;
                  const pct = Math.round((stu.points / MAX_TOTAL_POINTS) * 100);
                  return (
                    <tr
                      key={stu.studentId}
                      className={isMe ? 'bg-teal-50/50' : 'hover:bg-slate-50/70 transition-colors'}
                    >
                      <td className="py-3.5 px-4 font-bold text-[#0F2942] tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0F2942]">
                          {stu.name}
                          {isMe && (
                            <span className="mr-2 text-xs font-bold text-[#0F766E]">(أنتِ)</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          {stu.entryType === 'group' ? 'مجموعة تعلم' : 'طالبة فردية'}
                          {stu.allCompleted && ' · أتمت الرحلة'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {stu.className}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        {stu.completedStagesCount}/{TOTAL_STAGES}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                        {stu.correctCount}/{TOTAL_QUESTIONS}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                        <span className="text-xs font-semibold text-[#0F766E]">{pct}%</span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#B45309] tabular-nums whitespace-nowrap">
                        {stu.points.toLocaleString('en-US')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
