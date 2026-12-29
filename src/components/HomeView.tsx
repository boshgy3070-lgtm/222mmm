import React from 'react';
import { ArrowLeft, Award, BookOpen, Lock, Trophy } from 'lucide-react';
import { HERO_IMAGE_URL, UNITS } from '../data/questions';
import {
  ActiveStudentSession,
  AppView,
  MAX_TOTAL_POINTS,
  StudentRecord,
  TOTAL_QUESTIONS,
  TOTAL_STAGES,
} from '../types';

interface HomeViewProps {
  studentSession: ActiveStudentSession | null;
  studentRecord: StudentRecord | null;
  totalParticipants: number;
  onStartJourney: () => void;
  onNavigate: (view: AppView) => void;
}

export function HomeView({
  studentSession,
  studentRecord,
  totalParticipants,
  onStartJourney,
  onNavigate,
}: HomeViewProps) {
  return (
    <main className="canvas-grid">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Text Zone (Right in RTL) */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-[#0F766E] mb-3">
              متوسطة ديحمة · الصف الثاني متوسط · المهارات الرقمية
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold text-[#0F2942] leading-[1.2] tracking-tight mb-5 [text-wrap:balance]">
              رحلة المهارات الرقمية التفاعلية
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-[1.8] max-w-xl mb-8">
              منصة تعليمية متعددة المراحل تغطي كامل أسئلة وحدات إنتاج مقطع الفيديو ومخطط المعلومات
              البياني والبرمجة بلغة بايثون. اجمعي النقاط، نافسي في لوحة الصدارة، واحصلي على شهادة
              إنجاز معتمدة باسمكِ عند إتمام الرحلة.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-8">
              <button
                type="button"
                onClick={onStartJourney}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#0F766E] text-white text-base font-bold hover:bg-[#0D645D] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>
                  {studentSession
                    ? studentRecord?.allCompleted
                      ? 'عرض شهادة الإنجاز'
                      : 'متابعة المراحل'
                    : 'ابدئي الرحلة الآن'}
                </span>
                <ArrowLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('leaderboard')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-slate-300 text-[#0F2942] text-base font-semibold hover:border-[#0F766E] hover:text-[#0F766E] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Trophy className="w-4 h-4 text-[#B45309]" />
                <span>لوحة الصدارة</span>
              </button>
            </div>

            <div className="pt-5 border-t border-slate-200/90 text-sm text-slate-600">
              <span>إعداد معلمة المهارات الرقمية: </span>
              <strong className="font-bold text-[#0F2942]">أسماء قيسي</strong>
              <span className="mx-2 text-slate-300">·</span>
              <span>متوسطة ديحمة</span>
            </div>
          </div>

          {/* Visual Zone (Left in RTL) */}
          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-white relative min-h-[280px] sm:min-h-[360px]">
              <img
                src={HERO_IMAGE_URL}
                alt="مسار تعليمي تفاعلي يربط محطات إنتاج الفيديو والمخططات البيانية والبرمجة بلغة بايثون"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>

        {/* 4-column summary strip below hero */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-2xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 overflow-hidden">
          <div className="p-6">
            <p className="text-3xl font-bold text-[#0F2942] tabular-nums">{TOTAL_QUESTIONS}</p>
            <p className="text-sm text-slate-600 mt-1">سؤالاً شاملاً من المنهج</p>
          </div>
          <div className="p-6">
            <p className="text-3xl font-bold text-[#0F766E] tabular-nums">{TOTAL_STAGES}</p>
            <p className="text-sm text-slate-600 mt-1">مرحلة تعليمية متدرجة</p>
          </div>
          <div className="p-6">
            <p className="text-3xl font-bold text-[#B45309] tabular-nums">
              {MAX_TOTAL_POINTS.toLocaleString('en-US')}
            </p>
            <p className="text-sm text-slate-600 mt-1">نقطة إنجاز ممكنة</p>
          </div>
          <div className="p-6">
            <p className="text-3xl font-bold text-[#0F2942] tabular-nums">
              {totalParticipants.toLocaleString('en-US')}
            </p>
            <p className="text-sm text-slate-600 mt-1">طالبة ومجموعة مشاركة</p>
          </div>
        </div>
      </section>

      {/* Curriculum Units Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-t border-slate-200/80">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-semibold text-[#0F766E] mb-1.5">محتوى الرحلة</p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F2942]">
              ثلاث وحدات دراسية متكاملة
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            تشمل الرحلة جميع أسئلة ملفات المراجعة بصيغتي الصح والخطأ والاختيار من متعدد، مع حفظ
            تلقائي وإرسال مباشر إلى صفحة المعلمة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {UNITS.map((unit) => {
            const qCount = unit.stages.reduce((acc, s) => acc + s.questions.length, 0);
            return (
              <article
                key={unit.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                  <img
                    src={unit.imageUrl}
                    alt={unit.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <p className="text-xs font-medium text-slate-500 mb-2">
                    <span>{unit.unitLabel}</span>
                    <span className="mx-1.5 text-slate-300">·</span>
                    <span>{unit.termLabel}</span>
                  </p>
                  <h3 className="text-xl font-bold text-[#0F2942] mb-2">{unit.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5 flex-1">
                    {unit.description}
                  </p>
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600 tabular-nums">
                      {unit.stages.length} مراحل · {qCount} سؤالاً
                    </span>
                    <span className={`${unit.accentTextClass} tabular-nums`}>
                      {qCount * 10} نقطة
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* How the Journey Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-t border-slate-200/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0F766E] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F2942] mb-1.5">دخول ميسّر بالاسم والفصل</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                تختار الطالبة أو المجموعة اسمها وفصلها (2م/أ أو 2م/ب أو 2م/ج) وتبدأ الحل فوراً دون
                الحاجة لبريد إلكتروني.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#0F2942] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F2942] mb-1.5">حفظ نهائي وضمان المصداقية</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                تصل الإجابات والنقاط مباشرة لصفحة المعلمة، وعند إتمام كل مرحلة أو الرحلة كاملة تُغلق
                الإجابات لمنع التعديل.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#B45309] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F2942] mb-1.5">شهادة إنجاز قابلة للطباعة</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                فور إتمام جميع المراحل، تحصل الطالبة على شهادة تقدير رسمية باسمها وفصلها ومجموع
                نقاطها جاهزة للطباعة.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
