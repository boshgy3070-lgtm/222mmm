import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  Lock,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { getUnitById } from '../data/questions';
import {
  playCertificateFanfare,
  playCorrectSound,
  playStageCompleteSound,
  playWrongSound,
} from '../lib/sound';
import {
  POINTS_PER_QUESTION,
  Stage,
  StageAnswerRecord,
  StudentRecord,
} from '../types';

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];

interface QuizStageViewProps {
  student: StudentRecord;
  stage: Stage;
  submittedRecord?: StageAnswerRecord;
  onSubmitStage: (stage: Stage, responses: Record<string, number>) => Promise<StudentRecord>;
  onBackToMap: () => void;
  onOpenCertificate: () => void;
}

export function QuizStageView({
  student,
  stage,
  submittedRecord,
  onSubmitStage,
  onBackToMap,
  onOpenCertificate,
}: QuizStageViewProps) {
  const unit = getUnitById(stage.unitId);
  const isReadOnly = Boolean(submittedRecord) || student.allCompleted;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>(
    submittedRecord?.responses ?? {}
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [justFinished, setJustFinished] = useState<{
    correctCount: number;
    points: number;
    allCompleted: boolean;
  } | null>(null);

  useEffect(() => {
    setCurrentIndex(0);
    setAnswers(submittedRecord?.responses ?? {});
    setSubmitError('');
    setJustFinished(null);
  }, [stage.id, submittedRecord]);

  const currentQuestion = stage.questions[currentIndex];
  const answeredCount = stage.questions.filter((q) => typeof answers[q.id] === 'number').length;
  const allAnswered = answeredCount === stage.questions.length;
  const selectedIndex = currentQuestion ? answers[currentQuestion.id] : undefined;
  const hasAnsweredCurrent = typeof selectedIndex === 'number';

  const handleChoose = (optIndex: number) => {
    if (isReadOnly || !currentQuestion) return;
    if (typeof answers[currentQuestion.id] === 'number') {
      // Allow changing inside the active unsubmitted stage? Better: instant-feedback locks this question inside the stage
      return;
    }
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optIndex,
    }));
    if (soundEnabled) {
      if (optIndex === currentQuestion.correctIndex) {
        playCorrectSound();
      } else {
        playWrongSound();
      }
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isReadOnly || justFinished || !currentQuestion) return;
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= currentQuestion.options.length && !hasAnsweredCurrent) {
        handleChoose(num - 1);
      } else if (e.key === 'ArrowLeft' && currentIndex < stage.questions.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === 'ArrowRight' && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const liveCorrectCount = stage.questions.reduce((acc, q) => {
    return acc + (answers[q.id] === q.correctIndex ? 1 : 0);
  }, 0);

  const handleFinalizeStage = async () => {
    if (isReadOnly || !allAnswered || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const updated = await onSubmitStage(stage, answers);
      const earnedPoints = liveCorrectCount * POINTS_PER_QUESTION;
      setJustFinished({
        correctCount: liveCorrectCount,
        points: earnedPoints,
        allCompleted: updated.allCompleted,
      });
      if (soundEnabled) {
        if (updated.allCompleted) {
          playCertificateFanfare();
        } else {
          playStageCompleteSound();
        }
      }
      confetti({
        particleCount: updated.allCompleted ? 140 : 75,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#0F766E', '#D97706', '#0F2942', '#10B981'],
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'تعذر حفظ الإجابات في قاعدة البيانات. يرجى المحاولة مجدداً.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (justFinished) {
    const pct = Math.round((justFinished.correctCount / stage.questions.length) * 100);
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="animate-pop bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-5">
            {justFinished.allCompleted ? (
              <Award className="w-9 h-9 text-[#B45309]" />
            ) : (
              <CheckCircle2 className="w-9 h-9" />
            )}
          </div>
          <p className="text-xs font-semibold text-[#0F766E] mb-2">
            {justFinished.allCompleted
              ? 'مبارك! اكتملت رحلة المهارات الرقمية'
              : 'تم تسليم المرحلة وإرسال الإجابات للمعلمة'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942] mb-2">
            {stage.title}
          </h1>
          <p className="text-sm text-slate-600 mb-8">
            حُفظت إجاباتكِ بشكل نهائي ولا يمكن تعديلها بعد التسليم.
          </p>

          <div className="grid grid-cols-3 gap-4 p-5 rounded-2xl bg-[#F4F7FA] border border-slate-200/80 mb-8">
            <div>
              <p className="text-2xl font-bold text-[#0F2942] tabular-nums">
                {justFinished.correctCount}/{stage.questions.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">إجابة صحيحة</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#0F766E] tabular-nums">{pct}%</p>
              <p className="text-xs text-slate-500 mt-1">نسبة الإتقان</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#B45309] tabular-nums">
                +{justFinished.points}
              </p>
              <p className="text-xs text-slate-500 mt-1">نقطة مضافة</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {justFinished.allCompleted ? (
              <button
                type="button"
                onClick={onOpenCertificate}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#B45309] text-white text-sm font-bold hover:bg-amber-800 transition-colors cursor-pointer"
              >
                <Award className="w-5 h-5" />
                استلام وطباعة شهادة الإنجاز
              </button>
            ) : (
              <button
                type="button"
                onClick={onBackToMap}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#0F766E] text-white text-sm font-bold hover:bg-[#0D645D] transition-colors cursor-pointer"
              >
                <span>العودة إلى خريطة المراحل</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Bar of Stage */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0F2942] mb-2 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            العودة إلى خريطة المراحل
          </button>
          <p className="text-xs font-medium text-slate-500">
            <span>{unit?.unitLabel}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span>{unit?.title}</span>
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F2942]">{stage.title}</h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isReadOnly && (
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-2 rounded-lg">
              <Lock className="w-3.5 h-3.5" />
              <span>مرحلة مقفلة (للاستعراض فقط)</span>
            </div>
          )}
          <div className="text-sm font-bold text-[#B45309] tabular-nums bg-white border border-slate-200 px-3.5 py-2 rounded-xl">
            {liveCorrectCount * POINTS_PER_QUESTION} نقطة
          </div>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            title={soundEnabled ? 'كتم الصوت' : 'تفعيل الصوت'}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-[#0F2942] cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Question Navigator Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4">
        <div className="flex items-center justify-between text-xs text-slate-600 mb-3">
          <span>
            التقدم: <strong className="tabular-nums text-[#0F2942]">{answeredCount}</strong> من{' '}
            <strong className="tabular-nums text-[#0F2942]">{stage.questions.length}</strong> سؤال
          </span>
          <span className="tabular-nums font-semibold text-[#0F766E]">
            {Math.round((answeredCount / stage.questions.length) * 100)}%
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {stage.questions.map((q, idx) => {
            const ans = answers[q.id];
            const isCurrent = idx === currentIndex;
            const isRight = typeof ans === 'number' && ans === q.correctIndex;
            const isWrong = typeof ans === 'number' && ans !== q.correctIndex;

            let classes = 'bg-slate-100 text-slate-600 hover:bg-slate-200';
            if (isRight) classes = 'bg-emerald-100 text-emerald-800';
            else if (isWrong) classes = 'bg-red-100 text-red-800';

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-8 h-8 rounded-lg text-xs font-bold tabular-nums transition-transform cursor-pointer ${classes} ${
                  isCurrent ? 'ring-2 ring-[#0F2942] ring-offset-1 scale-105' : ''
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Question Card */}
      {currentQuestion && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 mb-5">
            <p className="text-xs font-semibold text-slate-500">
              <span>السؤال {currentIndex + 1} من {stage.questions.length}</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span>{currentQuestion.kind === 'tf' ? 'صح أو خطأ' : 'اختيار من متعدد'}</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <span className="text-[#B45309]">{POINTS_PER_QUESTION} نقاط</span>
            </p>
            <span className="text-xs text-slate-400 tabular-nums">
              رقم السؤال في الملف: {currentQuestion.number}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-[#0F2942] leading-[1.6] mb-7">
            {currentQuestion.text}
          </h2>

          <div
            className={`grid gap-3 ${
              currentQuestion.kind === 'tf' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {currentQuestion.options.map((opt, optIdx) => {
              const isSelected = selectedIndex === optIdx;
              const isCorrectOpt = optIdx === currentQuestion.correctIndex;
              const showFeedback = hasAnsweredCurrent || isReadOnly;

              let cardClasses =
                'bg-white border-slate-200 text-[#0F2942] hover:border-[#0F766E] hover:bg-teal-50/30';
              if (showFeedback) {
                if (isCorrectOpt) {
                  cardClasses = 'bg-emerald-50 border-emerald-600 text-emerald-950';
                } else if (isSelected && !isCorrectOpt) {
                  cardClasses = 'bg-red-50 border-red-600 text-red-950';
                } else {
                  cardClasses = 'bg-slate-50 border-slate-200 text-slate-500';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={showFeedback}
                  onClick={() => handleChoose(optIdx)}
                  className={`w-full text-right p-4 sm:p-5 rounded-xl border-2 transition-colors flex items-center justify-between gap-4 min-h-[60px] ${cardClasses} ${
                    showFeedback ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                        showFeedback && isCorrectOpt
                          ? 'bg-emerald-600 text-white'
                          : showFeedback && isSelected && !isCorrectOpt
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-100 text-[#0F2942]'
                      }`}
                    >
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="text-base font-semibold leading-snug">{opt}</span>
                  </div>

                  {showFeedback && isCorrectOpt && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      صحيحة
                    </span>
                  )}
                  {showFeedback && isSelected && !isCorrectOpt && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 shrink-0">
                      <XCircle className="w-4 h-4" />
                      غير صحيحة
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {hasAnsweredCurrent && (
            <div
              className={`mt-5 px-4 py-3 rounded-xl text-sm font-medium flex items-center gap-2 ${
                selectedIndex === currentQuestion.correctIndex
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {selectedIndex === currentQuestion.correctIndex ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>إجابة صحيحة! أحسنتِ وحصلتِ على {POINTS_PER_QUESTION} نقاط.</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>
                    الإجابة الصحيحة هي:{' '}
                    <strong>{currentQuestion.options[currentQuestion.correctIndex]}</strong>
                  </span>
                </>
              )}
            </div>
          )}

          {/* Controls Footer */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-[#0F2942] hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              السابق
            </button>

            <div className="flex items-center gap-3">
              {currentIndex < stage.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((i) => Math.min(stage.questions.length - 1, i + 1))}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F2942] text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  السؤال التالي
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : !isReadOnly ? (
                <button
                  type="button"
                  disabled={!allAnswered || submitting}
                  onClick={handleFinalizeStage}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-bold hover:bg-[#0D645D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      تسليم المرحلة وحفظ النقاط
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onBackToMap}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold hover:bg-[#0D645D] transition-colors cursor-pointer"
                >
                  العودة للمراحل
                </button>
              )}
            </div>
          </div>

          {!isReadOnly && currentIndex === stage.questions.length - 1 && !allAnswered && (
            <p className="mt-3 text-xs text-amber-800 text-center">
              يرجى الإجابة على جميع أسئلة المرحلة ({answeredCount}/{stage.questions.length}) قبل
              التسليم النهائي.
            </p>
          )}

          {submitError && (
            <div className="mt-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {submitError}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
