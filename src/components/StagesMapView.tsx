import React from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Eye,
  Lock,
  Play,
} from 'lucide-react';
import { UNITS } from '../data/questions';
import {
  getAchievementRank,
  MAX_TOTAL_POINTS,
  Stage,
  StageAnswerRecord,
  StudentRecord,
  TOTAL_QUESTIONS,
  TOTAL_STAGES,
} from '../types';

interface StagesMapViewProps {
  student: StudentRecord;
  submittedStages: Record<string, StageAnswerRecord>;
  onSelectStage: (stage: Stage) => void;
  onOpenCertificate: () => void;
}

export function StagesMapView({
  student,
  submittedStages,
  onSelectStage,
  onOpenCertificate,
}: StagesMapViewProps) {
  const rank = getAchievementRank(student.points, MAX_TOTAL_POINTS);
  const progressPct = Math.round((student.completedStagesCount / TOTAL_STAGES) * 100);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Student Progress Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">
              <span>{student.entryType === 'group' ? 'مجموعة تعلم' : 'طالبة'}</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span>الفصل {student.className}</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span className="text-[#0F766E] font-semibold">{rank.title}</span>
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942]">{student.name}</h1>
            <p className="text-sm text-slate-600 mt-1.5">
              {student.allCompleted
                ? 'مبارك! أتممتِ جميع مراحل الرحلة بنجاح. الإجابات محفوظة ونهائية ولا يمكن تعديلها.'
                : 'اختاري أي مرحلة لبدء الحل وجمع النقاط. عند تسليم كل مرحلة تُحفظ الإجابات نهائياً وتصل إلى المعلمة.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div className="text-center">
              <p className="text-2xl font-bold text-[#B45309] tabular-nums">
                {student.points.toLocaleString('en-US')}
              </p>
              <p className="text-xs text-slate-500">النقاط المكتسبة</p>
            </div>
            <div className="h-10 w-px bg-slate-200 hidden sm:block" />
            <div className="text-center">
              <p className="text-2xl font-bold text-[#0F2942] tabular-nums">
                {student.completedStagesCount}/{TOTAL_STAGES}
              </p>
              <p className="text-xs text-slate-500">مراحل مكتملة</p>
            </div>
            <div className="h-10 w-px bg-slate-200 hidden sm:block" />
            <div className="text-center">
              <p className="text-2xl font-bold text-[#0F766E] tabular-nums">
                {student.correctCount}/{TOTAL_QUESTIONS}
              </p>
              <p className="text-xs text-slate-500">إجابة صحيحة</p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-2">
            <span>التقدم الكلي في الرحلة</span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0F766E] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Certificate Action Banner when Completed */}
        {student.allCompleted && (
          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#B45309] flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="font-bold text-[#0F2942]">شهادة الإنجاز جاهزة للطباعة</p>
                <p className="text-xs text-slate-600">
                  تم إغلاق التعديل بعد إتمام الرحلة بنجاح بنسبة {rank.percent}%
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenCertificate}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#B45309] text-white text-sm font-bold hover:bg-amber-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Award className="w-4 h-4" />
              عرض وطباعة الشهادة
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* Units and Stages */}
      <div className="space-y-8">
        {UNITS.map((unit) => {
          const unitDoneStages = unit.stages.filter((s) => Boolean(submittedStages[s.id])).length;
          const unitTotalQuestions = unit.stages.reduce((acc, s) => acc + s.questions.length, 0);
          const unitCorrect = unit.stages.reduce(
            (acc, s) => acc + (submittedStages[s.id]?.correctCount ?? 0),
            0
          );

          return (
            <section
              key={unit.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={unit.imageUrl}
                    alt={unit.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-12 rounded-xl object-cover border border-slate-200 shrink-0 hidden sm:block"
                  />
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      <span>{unit.unitLabel}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span>{unit.termLabel}</span>
                    </p>
                    <h2 className="text-xl font-bold text-[#0F2942]">{unit.title}</h2>
                  </div>
                </div>
                <div className="text-xs font-semibold text-slate-600 tabular-nums">
                  <span>
                    مكتمل: {unitDoneStages}/{unit.stages.length} مراحل
                  </span>
                  <span className="mx-2 text-slate-300">·</span>
                  <span className={unit.accentTextClass}>
                    {unitCorrect}/{unitTotalQuestions} صحيحة
                  </span>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {unit.stages.map((stage) => {
                  const submitted = submittedStages[stage.id];
                  const isLocked = Boolean(submitted) || student.allCompleted;
                  const stagePct = submitted
                    ? Math.round((submitted.correctCount / stage.questions.length) * 100)
                    : 0;

                  return (
                    <div
                      key={stage.id}
                      className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 tabular-nums ${
                            submitted
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-[#0F2942]'
                          }`}
                        >
                          {submitted ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            stage.lessonNumber
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-[#0F2942]">{stage.title}</h3>
                          <p className="text-xs text-slate-500 mt-0.5">{stage.subtitle}</p>
                          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                            <span>{stage.questions.length} سؤالاً</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{stage.questions.length * 10} نقطة</span>
                            {submitted && (
                              <>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span className="font-semibold text-emerald-700">
                                  النتيجة: {submitted.correctCount}/{stage.questions.length} ({stagePct}%)
                                </span>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span className="font-semibold text-[#B45309]">
                                  +{submitted.points} نقطة
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0 sm:self-center">
                        {isLocked ? (
                          <button
                            type="button"
                            onClick={() => onSelectStage(stage)}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>استعراض فقط</span>
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectStage(stage)}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold hover:bg-[#0D645D] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>ابدئي المرحلة</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
