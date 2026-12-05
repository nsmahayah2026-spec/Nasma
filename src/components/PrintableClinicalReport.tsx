import React from 'react';
import { UserData } from '../types/nesma';
import { formatArabicDate, getMoodMeta } from '../utils/moodHelpers';

interface PrintableClinicalReportProps {
  data: UserData;
}

export const PrintableClinicalReport: React.FC<PrintableClinicalReportProps> = ({ data }) => {
  const sleepEntries = data.checkins.filter((c) => typeof c.sleepHours === 'number');
  const avgSleep =
    sleepEntries.length > 0
      ? (
          sleepEntries.reduce((sum, c) => sum + (c.sleepHours ?? 0), 0) / sleepEntries.length
        ).toFixed(1)
      : null;

  const triggerCounts: Record<string, number> = {};
  data.checkins.forEach((c) => {
    c.triggers?.forEach((t) => {
      triggerCounts[t] = (triggerCounts[t] || 0) + 1;
    });
  });
  const topTriggers = Object.entries(triggerCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <section className="hidden print:block p-8 bg-white text-[#26332D] space-y-6" dir="rtl">
      <div className="border-b-2 border-[#355C4A] pb-4 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#355C4A]">ملخص رحلتي الشخصية — نسمة الحياة</h1>
          <p className="text-xs text-slate-600 mt-1">
            {data.disclaimer} — هذا الملخص وصفي للمتابعة الشخصية وليس تقريراً أو تشخيصاً طبياً.
          </p>
        </div>
        <div className="text-left text-xs text-slate-600 tabular-nums">
          <p>تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
          <p>الاسم: {data.user.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 border border-slate-200 rounded-xl p-4 text-xs tabular-nums">
        <div>
          <p className="text-slate-500">الأيام المسجلة</p>
          <p className="text-lg font-bold">{data.checkins.length} تسجيلات</p>
        </div>
        <div>
          <p className="text-slate-500">الملاحظات الشخصية</p>
          <p className="text-lg font-bold">{data.notes.length} ملاحظات</p>
        </div>
        <div>
          <p className="text-slate-500">التقييمات السابقة</p>
          <p className="text-lg font-bold">{data.assessments.length} تقييمات</p>
        </div>
        <div>
          <p className="text-slate-500">متوسط النوم المسجل</p>
          <p className="text-lg font-bold">{avgSleep ? `${avgSleep} ساعة` : 'غير مسجل'}</p>
        </div>
      </div>

      {topTriggers.length > 0 && (
        <div className="border border-slate-200 rounded-xl p-3 text-xs tabular-nums">
          <span className="font-bold text-[#355C4A]">أبرز العوامل المتكررة المسجلة: </span>
          <span>{topTriggers.map(([tag, count]) => `${tag} (${count})`).join(' · ')}</span>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-base font-bold border-b border-slate-200 pb-1">سجل التقييمات السابقة (غير تشخيصية)</h2>
        <table className="w-full text-xs border-collapse tabular-nums">
          <thead>
            <tr className="border-b border-slate-300 text-right">
              <th className="py-2">التقييم</th>
              <th className="py-2">التاريخ</th>
              <th className="py-2">النتيجة</th>
              <th className="py-2">الملخص</th>
            </tr>
          </thead>
          <tbody>
            {data.assessments.map((a) => (
              <tr key={a.id} className="border-b border-slate-100 align-top">
                <td className="py-2 font-semibold">{a.assessmentTitle}</td>
                <td className="py-2">{formatArabicDate(a.createdAt)}</td>
                <td className="py-2 font-bold">
                  {a.score} / {a.maxScore}
                </td>
                <td className="py-2">
                  <p className="font-semibold">{a.resultTitle}</p>
                  <p className="text-slate-600">{a.recommendation}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2">
        <h2 className="text-base font-bold border-b border-slate-200 pb-1">آخر 10 تسجيلات في رحلتي</h2>
        <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
          {data.checkins.slice(0, 10).map((c) => (
            <div key={c.id} className="p-2 border border-slate-200 rounded-lg space-y-0.5">
              <div>
                <span className="font-bold">{c.date}</span> · {getMoodMeta(c.moodValue).label}
                {typeof c.sleepHours === 'number' ? ` · النوم ${c.sleepHours} س` : ''}
              </div>
              {c.triggers && c.triggers.length > 0 && (
                <div className="text-[11px] text-slate-600">العوامل: {c.triggers.join('، ')}</div>
              )}
              {c.optionalNote && <div className="text-[11px] text-slate-700">{c.optionalNote}</div>}
            </div>
          ))}
        </div>
      </div>

      {data.innerSafetySummaries && data.innerSafetySummaries.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-base font-bold border-b border-slate-200 pb-1">ملخص السلامة والدعم الذاتي</h2>
          {data.innerSafetySummaries.map((s) => (
            <div key={s.id} className="p-3 border border-slate-200 rounded-lg text-xs space-y-1">
              <p className="font-bold text-[#355C4A]">{s.title}</p>
              {s.triggers.length > 0 && <p><span className="font-semibold">مؤشرات الضغط:</span> {s.triggers.join('، ')}</p>}
              {s.calmingActions.length > 0 && <p><span className="font-semibold">خطوات التهدئة:</span> {s.calmingActions.join('، ')}</p>}
              {s.trustedContact && <p><span className="font-semibold">جهة الاتصال الموثوقة:</span> {s.trustedContact}</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
