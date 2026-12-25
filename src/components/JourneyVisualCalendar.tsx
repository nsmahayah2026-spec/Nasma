import React, { useMemo } from 'react';
import { Calendar as CalendarIcon, Flame, CheckCircle2, Sparkles } from 'lucide-react';
import { Checkin, ScheduledRelaxation } from '../types/nesma';
import { getLocalDateKey, getMoodMeta } from '../utils/moodHelpers';

interface JourneyVisualCalendarProps {
  checkins: Checkin[];
  scheduledRelaxation: ScheduledRelaxation[];
}

export const JourneyVisualCalendar: React.FC<JourneyVisualCalendarProps> = ({
  checkins,
  scheduledRelaxation,
}) => {
  // Build a set of active dates (YYYY-MM-DD) where user logged checkins or completed relaxation
  const activeDatesMap = useMemo(() => {
    const map = new Map<string, { hasCheckin: boolean; hasRelaxation: boolean; moodLabel?: string }>();

    checkins.forEach((c) => {
      const dateKey = c.date; // expecting YYYY-MM-DD
      const meta = getMoodMeta(c.moodValue);
      const existing = map.get(dateKey) || { hasCheckin: false, hasRelaxation: false };
      map.set(dateKey, {
        ...existing,
        hasCheckin: true,
        moodLabel: meta.label,
      });
    });

    scheduledRelaxation.forEach((sr) => {
      sr.completedDates?.forEach((d) => {
        const existing = map.get(d) || { hasCheckin: false, hasRelaxation: false };
        map.set(d, {
          ...existing,
          hasRelaxation: true,
        });
      });
    });

    return map;
  }, [checkins, scheduledRelaxation]);

  // Generate past 28 days for the grid (4 weeks)
  const daysGrid = useMemo(() => {
    const list: {
      dateStr: string;
      dayNumber: number;
      dayName: string;
      isToday: boolean;
      data?: { moodValue?: string; hasCheckin: boolean; hasRelaxation: boolean };
    }[] = [];
    const today = new Date();

    for (let i = 27; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const dayNumber = d.getDate();
      const dayName = d.toLocaleDateString('ar-EG', { weekday: 'short' });
      const isToday = i === 0;
      const data = activeDatesMap.get(dateStr);

      list.push({ dateStr, dayNumber, dayName, isToday, data });
    }
    return list;
  }, [activeDatesMap]);

  // Calculate current streak
  const currentStreak = useMemo(() => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 60; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const data = activeDatesMap.get(dateStr);
      if (data && (data.hasCheckin || data.hasRelaxation)) {
        streak++;
      } else if (i > 0) {
        // allow breaking streak if missing yesterday onwards, but if today is missing allow streak from yesterday
        break;
      }
    }
    return streak;
  }, [activeDatesMap]);

  const totalActiveDays = activeDatesMap.size;

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base sm:text-lg font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-[#355C4A] dark:text-[#8FAF9A]" />
            <span>التقويم البصري لالتزامك ورحلتك</span>
          </h3>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            عرض بصري للأيام الـ 28 الأخيرة التي سجلت فيها حالتك النفسية أو أنجزت تمارين التنفس والهدوء.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3.5 py-2 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5 tabular-nums">
            <Flame className="w-4 h-4 text-amber-600 fill-amber-500 animate-pulse" />
            <span>سلسلة الالتزام: {currentStreak} أيام متتالية</span>
          </div>
        </div>
      </div>

      {/* 28 Days Grid */}
      <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
        {daysGrid.map((item) => {
          const isActive = item.data && (item.data.hasCheckin || item.data.hasRelaxation);
          return (
            <div
              key={item.dateStr}
              title={`${item.dateStr} — ${isActive ? 'يوم ملتزم' : 'بدون تسجيل'}`}
              className={`p-2.5 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                item.isToday
                  ? 'ring-2 ring-[#355C4A] dark:ring-[#8FAF9A]'
                  : ''
              } ${
                isActive
                  ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
                  : 'bg-[#F7F3EA]/70 dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
              }`}
            >
              <span className="text-[10px] font-medium opacity-80">{item.dayName}</span>
              <span className="text-sm font-extrabold tabular-nums">{item.dayNumber}</span>
              <span className="h-3.5 flex items-center justify-center">
                {isActive ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#D7E6DC]" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E8DDCC] dark:bg-[#2C3A33]" />
                )}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#54635C] dark:text-[#9BB0A5] pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33] tabular-nums">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-lg bg-[#355C4A] inline-block" />
            <span>يوم مسجل / تمرين منجز</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-lg bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] inline-block" />
            <span>استراحة هادئة</span>
          </span>
        </div>

        <span className="font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
          إجمالي الأيام النشطة: {totalActiveDays} يوماً
        </span>
      </div>
    </div>
  );
};
