import React from 'react';
import { Award, GraduationCap, LogOut, Menu, X } from 'lucide-react';
import { ActiveStudentSession, AppView, StudentRecord } from '../types';

interface TopBarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  studentSession: ActiveStudentSession | null;
  studentRecord: StudentRecord | null;
  onOpenStudentLogin: () => void;
  onLogoutStudent: () => void;
}

export function TopBar({
  currentView,
  onNavigate,
  studentSession,
  studentRecord,
  onOpenStudentLogin,
  onLogoutStudent,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems: { id: AppView; label: string }[] = [
    { id: 'home', label: 'الرئيسية' },
    { id: 'map', label: 'المراحل' },
    { id: 'leaderboard', label: 'لوحة الصدارة' },
    { id: 'teacher', label: 'صفحة المعلمة' },
  ];

  const handleNav = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-lg font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 font-display hover:text-[#0F766E] transition-colors cursor-pointer"
        >
          رحلة المهارات الرقمية
        </button>

        {/* Zone 2: Primary Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'map' && (currentView === 'quiz' || currentView === 'certificate'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F766E] text-[#0F2942] font-semibold'
                    : 'border-transparent hover:text-[#0F2942]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {studentSession ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleNav(studentRecord?.allCompleted ? 'certificate' : 'map')}
                className="flex items-center gap-2 text-sm font-semibold text-[#0F2942] hover:text-[#0F766E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {studentRecord?.allCompleted ? (
                  <Award className="w-4 h-4 text-[#B45309]" />
                ) : (
                  <GraduationCap className="w-4 h-4 text-[#0F766E]" />
                )}
                <span className="max-w-[140px] truncate">{studentSession.name}</span>
                <span className="text-slate-400 font-normal">·</span>
                <span className="text-[#B45309] tabular-nums">
                  {studentRecord?.points ?? 0} نقطة
                </span>
              </button>
              <button
                type="button"
                onClick={onLogoutStudent}
                title="تبديل الطالبة"
                className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenStudentLogin}
              className="px-5 py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold hover:bg-[#0D645D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ابدئي الرحلة
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          aria-label="القائمة"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-[#0F2942] hover:bg-slate-100 cursor-pointer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-right px-3 py-2.5 rounded-lg text-sm font-medium ${
                  currentView === item.id
                    ? 'bg-teal-50 text-[#0F766E] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-100">
            {studentSession ? (
              <div className="flex items-center justify-between px-3 py-2">
                <div className="text-sm">
                  <span className="font-semibold text-[#0F2942]">{studentSession.name}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="text-slate-600">{studentSession.className}</span>
                  <span className="text-slate-400 mx-1.5">·</span>
                  <span className="text-[#B45309] font-semibold tabular-nums">
                    {studentRecord?.points ?? 0} نقطة
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onLogoutStudent();
                  }}
                  className="text-xs font-semibold text-red-700 px-2 py-1"
                >
                  خروج
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenStudentLogin();
                }}
                className="w-full py-2.5 rounded-xl bg-[#0F766E] text-white text-sm font-semibold"
              >
                ابدئي الرحلة
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
