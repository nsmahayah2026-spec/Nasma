import React, { useMemo } from 'react';
import { Sprout, ArrowLeft } from 'lucide-react';
import { Checkin, Note } from '../types/nesma';
import { classifyNote, getMoodMeta, parseDateInput } from '../utils/moodHelpers';

interface GentleWeeklyDigestProps {
  checkins: Checkin[];
  notes: Note[];
  onOpenExplore: () => void;
}

export const GentleWeeklyDigest: React.FC<GentleWeeklyDigestProps> = ({
  checkins,
  notes,
  onOpenExplore,
}) => {
  const summary = useMemo(() => {
    const moodCounts: Record<string, number> = {};
    checkins.forEach((c) => {
      moodCounts[c.moodValue] = (moodCounts[c.moodValue] || 0) + 1;
    });

    let topMood = 'fair';
    let topCount = 0;
    Object.entries(moodCounts).forEach(([k, v]) => {
      if (v > topCount) {
        topMood = k;
        topCount = v;
      }
    });

    const toolCounts: Record<string, number> = {};
    notes.forEach((n) => {
      const label = classifyNote(n.text).label;
      toolCounts[label] = (toolCounts[label] || 0) + 1;
    });

    const topTools = Object.entries(toolCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekCheckins = checkins.filter((c) => {
      const parsed = parseDateInput(c.date);
      if (!parsed) return false;
      const diff = todayStart - parsed.getTime();
      return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
    }).length;

    const sleepEntries = checkins.filter((c) => typeof c.sleepHours === 'number');
    const avgSleep =
      sleepEntries.length > 0
        ? Number(
            (
              sleepEntries.reduce((sum, c) => sum + (c.sleepHours ?? 0), 0) / sleepEntries.length
            ).toFixed(1)
          )
        : null;

    const sleepSuffix =
      avgSleep !== null ? ` بمتوسط نوم ${avgSleep} ساعة` : '';

    const descriptiveSummary =
      weekCheckins > 0
        ? `سجلت حالتك ${weekCheckins} أيام خلال آخر 7 أيام${sleepSuffix}، وكتبت ${notes.length} ملاحظة في رحلتك.`
        : `سجلت حالتك ${checkins.length} مرة حتى الآن${sleepSuffix}، وكتبت ${notes.length} ملاحظة شخصية. خطوة صغيرة كل يوم ممكن تعمل فرقاً.`;

    return {
      topMoodMeta: getMoodMeta(topMood),
      topCount,
      topTools,
      descriptiveSummary,
    };
  }, [checkins, notes]);

  return (
    <section className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#26332D] dark:text-white">
          <Sprout className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
          <h3>ملخص رحلتك الوصفي</h3>
        </div>
        <button
          type="button"
          onClick={onOpenExplore}
          className="text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0] hover:underline flex items-center gap-1"
        >
          <span>استكشف «أفهم نفسي»</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      <p className="text-xs sm:text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed tabular-nums">
        {summary.descriptiveSummary}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33] text-xs">
        <div className="space-y-1">
          <span className="text-[#7D8C84] dark:text-[#6E8278]">الحالة الأكثر تكراراً في سجلك</span>
          <p className={`font-bold text-sm ${summary.topMoodMeta.textColor} tabular-nums`}>
            {summary.topMoodMeta.label} ({summary.topCount} أيام)
          </p>
        </div>

        <div className="space-y-1">
          <span className="text-[#7D8C84] dark:text-[#6E8278]">أكثر المواضيع والأدوات استخداماً</span>
          <div className="flex flex-wrap items-center gap-2 text-[#26332D] dark:text-[#E8EDE9] font-semibold tabular-nums">
            {summary.topTools.map(([label, count], idx) => (
              <React.Fragment key={label}>
                {idx > 0 && <span aria-hidden="true" className="text-[#7D8C84]">·</span>}
                <span>
                  {label} ({count})
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
