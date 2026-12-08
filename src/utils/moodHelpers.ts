import { Checkin, MoodValue, NoteCategory } from '../types/nesma';

export interface MoodMeta {
  label: string;
  score: number;
  textColor: string;
  surfaceBg: string;
  dotColor: string;
}

export const MOOD_META: Record<MoodValue, MoodMeta> = {
  exhausted: {
    label: 'متعب جداً',
    score: 1,
    textColor: 'text-[#8C4A32] dark:text-amber-300',
    surfaceBg: 'bg-[#F5E9E2] dark:bg-amber-950/40 border-[#E0C7B9] dark:border-amber-900',
    dotColor: '#B56B4E',
  },
  not_good: {
    label: 'مش كويس',
    score: 2,
    textColor: 'text-[#9B3B48] dark:text-rose-300',
    surfaceBg: 'bg-[#F7E8EA] dark:bg-rose-950/40 border-[#E5C5CA] dark:border-rose-900',
    dotColor: '#B95462',
  },
  unsure: {
    label: 'مش عارف',
    score: 3,
    textColor: 'text-[#5A5448] dark:text-stone-300',
    surfaceBg: 'bg-[#E8DDCC]/60 dark:bg-stone-900 border-[#D8CBB6] dark:border-stone-700',
    dotColor: '#8B8170',
  },
  fair: {
    label: 'مقبول',
    score: 3,
    textColor: 'text-[#3F6174] dark:text-sky-300',
    surfaceBg: 'bg-[#E7F0F4] dark:bg-sky-950/40 border-[#C7DBE5] dark:border-sky-900',
    dotColor: '#568199',
  },
  good: {
    label: 'كويس',
    score: 4,
    textColor: 'text-[#355C4A] dark:text-[#A5C3B0]',
    surfaceBg: 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#C5DACD] dark:border-[#2F4E3F]',
    dotColor: '#5B8A72',
  },
  calm: {
    label: 'هادئ ومستقر',
    score: 5,
    textColor: 'text-[#284B3C] dark:text-[#B3D1BE]',
    surfaceBg: 'bg-[#DCEADF] dark:bg-[#1A2E25] border-[#B6D0BE] dark:border-[#2F4E3F]',
    dotColor: '#355C4A',
  },
};

export function getMoodMeta(moodValue: string): MoodMeta {
  if (moodValue in MOOD_META) {
    return MOOD_META[moodValue as MoodValue];
  }
  return MOOD_META.fair;
}

export function classifyNote(text: string): { category: NoteCategory; label: string } {
  if (text.includes('بوصلة المشاعر')) {
    return { category: 'compass', label: 'بوصلة المشاعر' };
  }
  if (text.includes('إعادة صياغة فكرة')) {
    return { category: 'reframe', label: 'إعادة صياغة فكرة' };
  }
  if (text.includes('فك العقدة')) {
    return { category: 'untangle', label: 'فك العقدة' };
  }
  if (text.includes('ترجمة المشاعر')) {
    return { category: 'translation', label: 'ترجمة المشاعر' };
  }
  if (text.includes('ميزانية الطاقة') || text.includes('فحص طاقتي')) {
    return { category: 'energy', label: 'إدارة الطاقة' };
  }
  if (text.includes('مطبخ المزاج')) {
    return { category: 'kitchen', label: 'مطبخ المزاج' };
  }
  if (text.includes('استمعت لمقطوعة') || text.includes('الموسيقار')) {
    return { category: 'music', label: 'تأمل موسيقي' };
  }
  if (text.includes('بطاقة سكينة') || text.includes('خطة نسمة')) {
    return { category: 'serenity', label: 'سكينة وخطة رعاية' };
  }
  if (text.includes('الاستكشاف الذاتي')) {
    return { category: 'compass', label: 'الاستكشاف الذاتي' };
  }
  return { category: 'general', label: 'ملاحظة شخصية' };
}

export const NOTE_CATEGORY_FILTERS: { id: NoteCategory; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'compass', label: 'بوصلة المشاعر' },
  { id: 'reframe', label: 'إعادة صياغة الأفكار' },
  { id: 'energy', label: 'الطاقة والميزانية' },
  { id: 'untangle', label: 'فك العقدة' },
  { id: 'translation', label: 'ترجمة المشاعر' },
  { id: 'kitchen', label: 'مطبخ المزاج' },
  { id: 'music', label: 'الموسيقى والسكينة' },
];

export const CHECKIN_TRIGGER_OPTIONS = [
  'ضغط عمل أو دراسة',
  'قلة نوم',
  'خلاف أو توتر أسري',
  'شعور بالوحدة',
  'إجهاد جسدي',
  'قلق وتفكير زائد',
] as const;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateInput(dateStr: string): Date | null {
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]) - 1;
    const day = Number(ymdMatch[3]);
    return new Date(year, month, day);
  }
  const parsed = new Date(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatArabicDate(dateStr: string): string {
  try {
    const d = parseDateInput(dateStr);
    if (!d) return dateStr;
    return d.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export function detectCrisisKeywords(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  const lower = text.toLowerCase();
  const crisisTerms = [
    'انتحار',
    'أنتحر',
    'موت',
    'اموت',
    'أموت',
    'مش عايز أعيش',
    'مش عايزة أعيش',
    'أخلص من حياتي',
    'اخلص من حياتي',
    'أؤذي نفسي',
    'أذي نفسي',
    'أذى نفسي',
    'مش قادر أستحمل',
    'خلاص تعبت وعايز أخلص',
  ];
  return crisisTerms.some((term) => lower.includes(term));
}

export function formatRelativeArabicDay(dateStr: string): string {
  try {
    const target = parseDateInput(dateStr);
    if (!target) return dateStr;
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const yesterdayKey = getLocalDateKey(yesterday);

    const normalized = getLocalDateKey(target);
    if (normalized === todayKey) return 'اليوم';
    if (normalized === yesterdayKey) return 'أمس';

    return target.toLocaleDateString('ar-EG', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export interface NasimProactiveHint {
  id: string;
  title: string;
  message: string;
  suggestedEgoState: 'balanced' | 'child' | 'adult' | 'parent';
  suggestedPrompt: string;
  ctaLabel: string;
  secondaryAction?: 'relaxation' | 'tools';
  secondaryLabel?: string;
}

export function getNasimProactiveHint(checkins: Checkin[]): NasimProactiveHint | null {
  if (!checkins || checkins.length === 0) return null;

  const recent = checkins.slice(0, 5);
  const lowEnergyCount = recent.filter(
    (c) => c.moodValue === 'exhausted' || c.moodValue === 'not_good'
  ).length;

  const sleepEntries = recent.filter((c) => typeof c.sleepHours === 'number');
  const avgSleep =
    sleepEntries.length >= 2
      ? sleepEntries.reduce((sum, c) => sum + (c.sleepHours ?? 0), 0) / sleepEntries.length
      : null;

  const triggerCounts: Record<string, number> = {};
  recent.forEach((c) => {
    c.triggers?.forEach((t) => {
      triggerCounts[t] = (triggerCounts[t] || 0) + 1;
    });
  });
  const topTrigger = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1])[0];

  if (lowEnergyCount >= 2 || (avgSleep !== null && avgSleep < 6)) {
    return {
      id: 'hint_low_energy',
      title: 'تلميح هادئ من نسيم · رعاية طاقتك',
      message:
        avgSleep !== null && avgSleep < 6
          ? `لاحظت أن ساعات نومك الأخيرة كانت أقل من المعتاد (${avgSleep.toFixed(1)} س تقريباً) مع بعض الإرهاق. لست مطالباً بالإنجاز الكامل اليوم؛ خطوة تهدئة صغيرة تكفي.`
          : 'لاحظت تكرار الشعور بالإرهاق أو انخفاض الطاقة في تسجيلاتك الأخيرة. هل نمنح «طفلك الداخلي» مساحة راحة لطيفة الآن؟',
      suggestedEgoState: 'child',
      suggestedPrompt: 'أشعر بانخفاض في طاقتي وإرهاق متكرر هذه الأيام، أحتاج كلمات احتواء وخطوة تهدئة خفيفة.',
      ctaLabel: 'تحدث مع نسيم (الطفل الداخلي)',
      secondaryAction: 'relaxation',
      secondaryLabel: 'جلسة تهدئة سريعة',
    };
  }

  if (topTrigger && topTrigger[1] >= 2) {
    return {
      id: 'hint_recurring_trigger',
      title: 'ملاحظة لطيفة من نسيم · نمط متكرر',
      message: `تكرر عامل «${topTrigger[0]}» في تسجيلاتك الأخيرة. التوقف لحظة لتفكيك هذا الضغط مع «الراشد العاقل» قد يخفف ثقله عليك.`,
      suggestedEgoState: 'adult',
      suggestedPrompt: `تكرر عندي عامل «${topTrigger[0]}» مؤخراً، كيف أتعامل معه بواقعية وهدوء دون استنزاف؟`,
      ctaLabel: 'استشر نسيم (الراشد العاقل)',
      secondaryAction: 'tools',
      secondaryLabel: 'أداة فك العقدة',
    };
  }

  const calmGoodCount = recent.filter(
    (c) => c.moodValue === 'calm' || c.moodValue === 'good'
  ).length;
  if (calmGoodCount >= 3) {
    return {
      id: 'hint_steady_calm',
      title: 'رسالة تشجيع هادئة من نسيم',
      message:
        'استقرارك الملحوظ في التسجيلات الأخيرة يعكس وعيك الجميل بنفسك. احتفظ بهذه المساحة الآمنة وشاركني كيف تحافظ على توازنك.',
      suggestedEgoState: 'parent',
      suggestedPrompt: 'ألاحظ استقراراً جيداً في مزاجي مؤخراً، ما هي العادات اللطيفة التي تساعدني على استمراره؟',
      ctaLabel: 'شارك نسيم تأملك',
    };
  }

  return null;
}

