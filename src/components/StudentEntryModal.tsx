import React, { useState } from 'react';
import { ArrowLeft, Loader2, Users, User, X } from 'lucide-react';
import { CLASS_OPTIONS, ClassName, EntryType } from '../types';

interface StudentEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string, className: ClassName, entryType: EntryType) => Promise<void>;
  initialError?: string;
}

export function StudentEntryModal({
  isOpen,
  onClose,
  onSubmit,
  initialError = '',
}: StudentEntryModalProps) {
  const [entryType, setEntryType] = useState<EntryType>('student');
  const [name, setName] = useState('');
  const [className, setClassName] = useState<ClassName>('2م/أ');
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (trimmed.length < 2) {
      setError(
        entryType === 'student'
          ? 'يرجى كتابة اسم الطالبة الثنائي على الأقل.'
          : 'يرجى كتابة اسم المجموعة.'
      );
      return;
    }
    setError('');
    setLoading(true);
    try {
      await onSubmit(trimmed, className, entryType);
      setName('');
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? 'تعذر حفظ الدخول حالياً. يرجى المحاولة مجدداً.'
          : 'حدث خطأ أثناء الاتصال.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2942]/45 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-entry-title"
    >
      <div className="animate-pop w-full max-w-lg bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xl">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 id="student-entry-title" className="text-xl font-bold text-[#0F2942]">
              دخول الطالبة أو المجموعة
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              الدخول بالاسم والفصل فقط — لا حاجة إلى بريد إلكتروني
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Entry Type Toggle */}
          <div>
            <label className="block text-sm font-semibold text-[#0F2942] mb-2">
              نوع المشاركة
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setEntryType('student')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  entryType === 'student'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <User className="w-4 h-4" />
                طالبة فردية
              </button>
              <button
                type="button"
                onClick={() => setEntryType('group')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  entryType === 'group'
                    ? 'bg-white text-[#0F2942] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F2942]'
                }`}
              >
                <Users className="w-4 h-4" />
                مجموعة تعلم
              </button>
            </div>
          </div>

          {/* Name Input */}
          <div>
            <label htmlFor="entry-name" className="block text-sm font-semibold text-[#0F2942] mb-2">
              {entryType === 'student' ? 'اسم الطالبة' : 'اسم المجموعة'}
            </label>
            <input
              id="entry-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              autoFocus
              placeholder={
                entryType === 'student' ? 'مثال: سارة محمد العتيبي' : 'مثال: مجموعة الإبداع الرقمي'
              }
              className="w-full px-4 py-3 rounded-xl border border-slate-300 text-[#0F2942] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/30 focus:border-[#0F766E] transition-colors"
            />
            <p className="text-xs text-slate-500 mt-1.5">
              إذا سبق لكِ الدخول بنفس الاسم والفصل، فسيُستكمل تقدمك تلقائياً دون فقدان النقاط.
            </p>
          </div>

          {/* Class Selection */}
          <div>
            <label className="block text-sm font-semibold text-[#0F2942] mb-2">
              اختيار الفصل
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {CLASS_OPTIONS.map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setClassName(cls)}
                  className={`py-3 px-4 rounded-xl border text-sm font-bold transition-colors cursor-pointer ${
                    className === cls
                      ? 'bg-[#0F766E] border-[#0F766E] text-white'
                      : 'bg-white border-slate-200 text-[#0F2942] hover:border-[#0F766E]/60'
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#0F766E] text-white text-sm font-bold hover:bg-[#0D645D] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                جاري تجهيز الرحلة...
              </>
            ) : (
              <>
                الدخول وبدء الرحلة
                <ArrowLeft className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
