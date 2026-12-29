import React from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import { CERTIFICATE_SEAL_URL } from '../data/questions';
import {
  getAchievementRank,
  MAX_TOTAL_POINTS,
  StudentRecord,
  TOTAL_QUESTIONS,
} from '../types';

interface CertificateViewProps {
  student: StudentRecord;
  onBackToMap: () => void;
}

export function CertificateView({ student, onBackToMap }: CertificateViewProps) {
  const rank = getAchievementRank(student.points, MAX_TOTAL_POINTS);
  const completionDate = student.completedAt
    ? new Date(student.completedAt).toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('ar-SA', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  const handlePrint = () => {
    window.print();
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Screen-only actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToMap}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#0F2942] cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          العودة إلى خريطة المراحل
        </button>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F766E] text-white text-sm font-bold hover:bg-[#0D645D] transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          طباعة الشهادة (A4 أفقية)
        </button>
      </div>

      {/* Printable Certificate Canvas */}
      <div className="print-only-certificate">
        <article className="certificate-frame bg-white border-[3px] border-[#0F2942] p-3 sm:p-5 rounded-sm shadow-lg max-w-4xl mx-auto">
          <div className="border-[1.5px] border-[#B45309] p-6 sm:p-10 md:p-12 text-center relative bg-[radial-gradient(circle_at_top,#F8FAFC_0%,#FFFFFF_58%)]">
            {/* Corner Geometric Ornaments */}
            <div className="absolute top-3 right-3 w-7 h-7 border-t-2 border-r-2 border-[#B45309]" />
            <div className="absolute top-3 left-3 w-7 h-7 border-t-2 border-l-2 border-[#B45309]" />
            <div className="absolute bottom-3 right-3 w-7 h-7 border-b-2 border-r-2 border-[#B45309]" />
            <div className="absolute bottom-3 left-3 w-7 h-7 border-b-2 border-l-2 border-[#B45309]" />

            {/* School Header */}
            <div className="space-y-1 mb-5">
              <p className="text-xs sm:text-sm font-semibold text-[#0F766E]">
                المملكة العربية السعودية · وزارة التعليم
              </p>
              <p className="text-sm sm:text-base font-bold text-[#0F2942]">
                متوسطة ديحمة · قسم المهارات الرقمية
              </p>
            </div>

            {/* Seal Crest */}
            <img
              src={CERTIFICATE_SEAL_URL}
              alt="شعار شهادة التميز"
              referrerPolicy="no-referrer"
              className="w-20 h-20 sm:w-24 sm:h-24 mx-auto object-contain mb-4"
            />

            {/* Main Certificate Title */}
            <h1 className="font-certificate text-3xl sm:text-5xl font-bold text-[#0F2942] mb-2">
              شهادة شكر وتقدير وإنجاز
            </h1>
            <p className="text-sm sm:text-base text-[#B45309] font-bold mb-6">
              {rank.title}
            </p>

            {/* Recipient Body */}
            <p className="font-certificate text-lg sm:text-xl text-slate-700 leading-relaxed mb-3">
              تُشهد معلمة مادة المهارات الرقمية بأن {student.entryType === 'group' ? 'المجموعة المتميزة' : 'الطالبة المتميزة'}:
            </p>

            <div className="inline-block border-b-2 border-[#0F766E]/60 px-8 sm:px-14 pb-2 mb-5">
              <p className="font-certificate text-3xl sm:text-4xl font-bold text-[#0F2942]">
                {student.name}
              </p>
            </div>

            <p className="font-certificate text-base sm:text-lg text-slate-700 max-w-2xl mx-auto leading-loose mb-7">
              من الصف الثاني متوسط — الفصل{' '}
              <strong className="text-[#0F2942] font-bold">{student.className}</strong> قد أتمّت
              بنجاح جميع مراحل رحلة المهارات الرقمية التفاعلية (إنتاج مقطع فيديو، ومخطط المعلومات
              البياني، والبرمجة مع بايثون)، محققةً مجموع{' '}
              <strong className="text-[#B45309] tabular-nums">{student.points} نقطة</strong>{' '}
              بإجابات صحيحة عددها{' '}
              <strong className="text-[#0F766E] tabular-nums">
                {student.correctCount} من {TOTAL_QUESTIONS}
              </strong>{' '}
              بنسبة إتقان{' '}
              <strong className="text-[#0F2942] tabular-nums">{rank.percent}%</strong>.
            </p>

            {/* Signature Row */}
            <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-3 gap-6 items-end text-sm">
              <div className="text-right">
                <p className="text-xs text-slate-500">تاريخ الإنجاز</p>
                <p className="font-bold text-[#0F2942] mt-1">{completionDate}</p>
              </div>
              <div className="hidden sm:block text-center">
                <p className="text-xs text-slate-500">تقدير الإنجاز</p>
                <p className="font-bold text-[#0F766E] mt-1">{rank.title}</p>
              </div>
              <div className="text-left">
                <p className="text-xs text-slate-500">معلمة المهارات الرقمية</p>
                <p className="font-certificate text-xl font-bold text-[#0F2942] mt-0.5">
                  أسماء قيسي
                </p>
                <p className="text-xs text-slate-500">متوسطة ديحمة</p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
