import React, { useMemo, useState } from 'react';
import { TrendingUp, Calendar, BedDouble } from 'lucide-react';
import { Checkin } from '../types/nesma';
import { getMoodMeta, parseDateInput } from '../utils/moodHelpers';

interface MoodTrendChartProps {
  checkins: Checkin[];
}

export const MoodTrendChart: React.FC<MoodTrendChartProps> = ({ checkins }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chronological = useMemo(() => {
    return [...checkins]
      .sort(
        (a, b) =>
          (parseDateInput(a.date)?.getTime() || 0) - (parseDateInput(b.date)?.getTime() || 0)
      )
      .slice(-14);
  }, [checkins]);

  const distribution = useMemo(() => {
    const counts: Record<string, number> = {
      calm: 0,
      good: 0,
      fair: 0,
      unsure: 0,
      not_good: 0,
      exhausted: 0,
    };
    checkins.forEach((c) => {
      if (c.moodValue in counts) {
        counts[c.moodValue] += 1;
      } else {
        counts.fair += 1;
      }
    });
    const total = checkins.length || 1;
    return Object.entries(counts).map(([key, count]) => ({
      key,
      count,
      percent: Math.round((count / total) * 100),
      meta: getMoodMeta(key),
    }));
  }, [checkins]);

  const contextInsights = useMemo(() => {
    const sleepEntries = checkins.filter((c) => typeof c.sleepHours === 'number');
    const avgSleep =
      sleepEntries.length > 0
        ? Number(
            (
              sleepEntries.reduce((sum, c) => sum + (c.sleepHours ?? 0), 0) / sleepEntries.length
            ).toFixed(1)
          )
        : null;

    const restfulDays = sleepEntries.filter((c) => (c.sleepHours ?? 0) >= 7);
    const shortSleepDays = sleepEntries.filter((c) => (c.sleepHours ?? 0) < 7);

    const avgMoodScore = (entries: Checkin[]) => {
      if (entries.length === 0) return null;
      const totalScore = entries.reduce((sum, c) => sum + getMoodMeta(c.moodValue).score, 0);
      return Number((totalScore / entries.length).toFixed(1));
    };

    const restfulMoodAvg = avgMoodScore(restfulDays);
    const shortSleepMoodAvg = avgMoodScore(shortSleepDays);

    const triggerCounts: Record<string, number> = {};
    checkins.forEach((c) => {
      c.triggers?.forEach((t) => {
        triggerCounts[t] = (triggerCounts[t] || 0) + 1;
      });
    });

    const topTriggers = Object.entries(triggerCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return {
      sleepCount: sleepEntries.length,
      avgSleep,
      restfulCount: restfulDays.length,
      shortSleepCount: shortSleepDays.length,
      restfulMoodAvg,
      shortSleepMoodAvg,
      topTriggers,
    };
  }, [checkins]);

  if (chronological.length === 0) {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] text-center text-sm text-[#54635C] dark:text-[#9BB0A5]">
        لسه مفيش تسجيلات كافية لعرض سجل الأيام. يمكنك تسجيل حالتك اليوم من الرئيسية.
      </div>
    );
  }

  const width = 680;
  const height = 210;
  const padX = 36;
  const padY = 26;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = chronological.map((item, idx) => {
    const meta = getMoodMeta(item.moodValue);
    const x =
      chronological.length === 1
        ? width / 2
        : padX + (idx / (chronological.length - 1)) * innerW;
    const y = padY + innerH - ((meta.score - 1) / 4) * innerH;
    return { x, y, item, meta };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#26332D] dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
            <span>سجل الأيام وتغيرات الحالة</span>
          </h3>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5 tabular-nums">
            عرض وصفي لآخر {chronological.length} تسجيلات يومية (هذه الملاحظات للمتابعة الشخصية وليست تقييماً طبياً)
          </p>
        </div>

        {activePoint && (
          <div className="text-xs text-[#54635C] dark:text-[#9BB0A5] flex items-center gap-2 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-[#355C4A] dark:text-[#8FAF9A] shrink-0" />
            <span>{activePoint.item.date}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-semibold ${activePoint.meta.textColor}`}>
              {activePoint.meta.label}
            </span>
          </div>
        )}
      </div>

      {/* SVG Line & Area Chart */}
      <div className="relative w-full overflow-x-auto" dir="ltr">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 min-w-[440px] overflow-visible"
          role="img"
          aria-label="رسم بياني وصفي للحالات اليومية المسجلة"
        >
          <defs>
            <linearGradient id="moodAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#355C4A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#8FAF9A" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {[1, 2, 3, 4, 5].map((lvl) => {
            const y = padY + innerH - ((lvl - 1) / 4) * innerH;
            return (
              <g key={lvl}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="currentColor"
                  className="text-[#E8DDCC] dark:text-[#2C3A33]"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={padX - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#7D8C84] dark:fill-[#6E8278] text-[10px] tabular-nums"
                >
                  {lvl}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#moodAreaGrad)" />}

          <path
            d={linePath}
            fill="none"
            stroke="#355C4A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((pt, idx) => {
            const isSelected = hoveredIdx === idx || (hoveredIdx === null && idx === points.length - 1);
            return (
              <g
                key={pt.item.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(idx)}
              >
                <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 6 : 4.5}
                  fill={pt.meta.dotColor}
                  stroke="#FDFBF7"
                  strokeWidth="2"
                  className="dark:stroke-[#1B2420] transition-transform"
                />
                <text
                  x={pt.x}
                  y={height - 4}
                  textAnchor="middle"
                  className="fill-[#7D8C84] dark:fill-[#6E8278] text-[9px] tabular-nums"
                >
                  {pt.item.date.slice(5)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {(activePoint?.item.optionalNote ||
        typeof activePoint?.item.sleepHours === 'number' ||
        (activePoint?.item.triggers && activePoint.item.triggers.length > 0)) && (
        <div className="p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs text-[#26332D] dark:text-[#E8EDE9] space-y-1.5 leading-relaxed">
          {typeof activePoint?.item.sleepHours === 'number' && (
            <p className="font-semibold text-[#355C4A] dark:text-[#A5C3B0] inline-flex items-center gap-1.5 tabular-nums ml-3">
              <BedDouble className="w-3.5 h-3.5" />
              <span>ساعات النوم: {activePoint.item.sleepHours} ساعة</span>
            </p>
          )}
          {activePoint?.item.triggers && activePoint.item.triggers.length > 0 && (
            <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">
              العوامل المسجلة: {activePoint.item.triggers.join(' · ')}
            </p>
          )}
          {activePoint?.item.optionalNote && (
            <p>
              <span className="font-bold">ملاحظة {activePoint.item.date}: </span>
              {activePoint.item.optionalNote}
            </p>
          )}
        </div>
      )}

      {/* Descriptive Distribution Breakdown */}
      <div className="pt-4 border-t border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
        <div className="flex items-center justify-between text-xs text-[#54635C] dark:text-[#9BB0A5]">
          <span>ملخص الأيام المسجلة</span>
          <span className="tabular-nums">سجلت حالتك {checkins.length} مرة</span>
        </div>

        <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#E8DDCC]/60 dark:bg-[#24302A]">
          {distribution
            .filter((d) => d.count > 0)
            .map((d) => (
              <div
                key={d.key}
                style={{ width: `${d.percent}%`, backgroundColor: d.meta.dotColor }}
                title={`${d.meta.label}: ${d.count} (${d.percent}%)`}
              />
            ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#54635C] dark:text-[#9BB0A5]">
          {distribution
            .filter((d) => d.count > 0)
            .map((d) => (
              <div key={d.key} className="flex items-center gap-1.5 tabular-nums">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: d.meta.dotColor }}
                />
                <span>{d.meta.label}</span>
                <span className="text-[#7D8C84]">({d.count} أيام)</span>
              </div>
            ))}
        </div>

        {(contextInsights.avgSleep !== null || contextInsights.topTriggers.length > 0) && (
          <div className="space-y-3 pt-3 border-t border-[#E8DDCC] dark:border-[#2C3A33] text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {contextInsights.avgSleep !== null && (
                <div className="p-3 rounded-xl bg-[#F7F3EA]/70 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-between tabular-nums">
                  <span className="text-[#54635C] dark:text-[#9BB0A5] inline-flex items-center gap-1.5">
                    <BedDouble className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                    <span>متوسط ساعات النوم ({contextInsights.sleepCount} ليالٍ)</span>
                  </span>
                  <span className="font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                    {contextInsights.avgSleep} ساعة
                  </span>
                </div>
              )}

              {contextInsights.topTriggers.length > 0 && (
                <div className="p-3 rounded-xl bg-[#F7F3EA]/70 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-1">
                  <span className="text-[#54635C] dark:text-[#9BB0A5] block">
                    أكثر العوامل تكراراً في يومك:
                  </span>
                  <p className="font-bold text-[#26332D] dark:text-[#E8EDE9] tabular-nums">
                    {contextInsights.topTriggers
                      .map(([tag, count]) => `${tag} (${count})`)
                      .join(' · ')}
                  </p>
                </div>
              )}
            </div>

            {contextInsights.sleepCount >= 2 && (
              <div className="p-3 rounded-xl bg-[#E7F0EA]/60 dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs text-[#26332D] dark:text-[#E8EDE9] leading-relaxed tabular-nums">
                {contextInsights.restfulMoodAvg !== null &&
                contextInsights.shortSleepMoodAvg !== null ? (
                  <p>
                    <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                      ملاحظة وصفية للنوم والمزاج:{' '}
                    </span>
                    متوسط حالتك في الأيام التي نمت فيها 7 ساعات فأكثر هو{' '}
                    <span className="font-bold">{contextInsights.restfulMoodAvg} / 5</span> مقارنة بـ{' '}
                    <span className="font-bold">{contextInsights.shortSleepMoodAvg} / 5</span> في الأيام الأقل نوماً (مؤشر للملاحظة الذاتية فقط).
                  </p>
                ) : (
                  <p>
                    <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                      ملاحظة وصفية للنوم:{' '}
                    </span>
                    سجلت {contextInsights.sleepCount} ليالٍ من النوم حتى الآن، واستمرار تسجيلك يساعدك على ملاحظة أثر الراحة على مزاجك.
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
