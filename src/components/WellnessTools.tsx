import React, { useState } from 'react';
import {
  Compass,
  Puzzle,
  BatteryCharging,
  Utensils,
  MessageCircleHeart,
  CheckCircle2,
  Sparkles,
  Download,
  RefreshCw,
  Users,
} from 'lucide-react';
import { downloadSerenityCardImage } from '../utils/shareCard';

interface WellnessToolsProps {
  onSaveNote: (text: string, moodTag?: string) => void;
}

type ToolTab = 'compass' | 'untangle' | 'reframe' | 'energy' | 'translate' | 'kitchen' | 'ego_states';

const COMPASS_EMOTIONS = [
  {
    id: 'exhaustion',
    label: 'إنهاك واستنزاف',
    reminder:
      'أنت لست فاشلاً أو كسولاً؛ بل كنت قوياً لفترة أطول مما ينبغي دون راحة كافية.',
  },
  {
    id: 'loss',
    label: 'خيبة أمل أو فقد',
    reminder:
      'الحزن على ما فات حق مشروع لمشاعرك؛ لا تتعجل في القفز فوق الألم.',
  },
  {
    id: 'overwhelm',
    label: 'ثقل وضغط متراكم',
    reminder:
      'لست مطالباً بحمل كل العالم على كتفيك اليوم. اختر شيئاً واحداً صغيراً واترك الباقي للغد.',
  },
  {
    id: 'anxiety',
    label: 'قلق وتفكير زائد',
    reminder:
      'عقلك يحاول حمايتك بتوقع الخطر، لكنك في هذه اللحظة آمن. عد إلى تنفسك وجسدك.',
  },
  {
    id: 'calm',
    label: 'سكينة وهدوء',
    reminder:
      'احتفظ بهذه اللحظة الهادئة في ذاكرتك؛ إنها دليلك على أن التوازن ممكن دائماً.',
  },
];

const UNTANGLE_DOMAINS = [
  '💼 الشغل والمهام',
  '🧠 الأفكار والمشاعر',
  '🏠 البيت والأسرة',
  '💬 العلاقات والتواصل',
  '🩺 الصحة والراحة',
];

const TRANSLATION_PRESETS = [
  {
    surface: 'حاسس إني تعبان ومش قادر أعمل حاجة',
    underlying: 'مرهق جسدياً ونفسياً وطاقتي في أدنى مستوياتها، وأحتاج لراحة دون تأنيب.',
  },
  {
    surface: 'حاسة كأن في جبل وضغط على صدري',
    underlying: 'تراكمت الضغوط دون مساحة للتنفيس أو مشاركة الحمل مع شخص يتفهمني.',
  },
  {
    surface: 'مش طايق حد ومش عايز أتكلم',
    underlying: 'جهازي العصبي مثقل بالمثيرات وأحتاج لحدود واضحة وهدوء لاستعادة توازني.',
  },
  {
    surface: 'كله تمام مفيش حاجة',
    underlying: 'أخشى أن يكون تعبيري عبئاً أو لا أجد الكلمات المناسبة لوصف ما أشعر به.',
  },
];

const KITCHEN_HABITS = [
  { id: 'hydration', label: 'شربت ماءً كافياً' },
  { id: 'mindful', label: 'أكلت بهدوء دون تشتيت' },
  { id: 'balanced', label: 'وجبة دافئة أو متوازنة' },
  { id: 'low_caffeine', label: 'تجنبت الإفراط في الكافيين/السكريات' },
] as const;

const KITCHEN_MOODS = [
  { id: 'calm', label: 'هادئ' },
  { id: 'good', label: 'جيد' },
  { id: 'fair', label: 'عادي' },
  { id: 'exhausted', label: 'مرهق' },
] as const;

const THOUGHT_PATTERNS = [
  'التعميم (دائماً / أبداً)',
  'توقع الأسوأ',
  'التفكير بصيغة الكل أو لا شيء',
  'لوم الذات القاسي',
  'قراءة أفكار الآخرين',
] as const;

const BALANCED_STARTERS = [
  'هذا مجرد احتمال وليس حقيقة مؤكدة، وهناك جوانب أخرى لم أضعها في الحسبان.',
  'أمرّ بظرف ضاغط الآن، ولست مطالباً بالكمال لأستحق الهدوء والاحترام.',
  'أستطيع التعامل مع هذه الخطوة بهدوء دون استباق النتائج البعيدة.',
] as const;

export const WellnessTools: React.FC<WellnessToolsProps> = ({ onSaveNote }) => {
  const [activeTool, setActiveTool] = useState<ToolTab>('compass');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // 1. Compass state
  const [selectedEmotion, setSelectedEmotion] = useState(COMPASS_EMOTIONS[0]);

  // 2. Untangle state
  const [bigSentence, setBigSentence] = useState('');
  const [selectedDomain, setSelectedDomain] = useState(UNTANGLE_DOMAINS[0]);
  const [microStep, setMicroStep] = useState('');

  // 3. Energy check & budget state
  const [energyLevel, setEnergyLevel] = useState(5);
  const [energyDrain, setEnergyDrain] = useState('');
  const [energyBoost, setEnergyBoost] = useState('');
  const [weeklyReduce, setWeeklyReduce] = useState('');

  // 4. Emotion translator state
  const [surfacePhrase, setSurfacePhrase] = useState('');
  const [underlyingNeed, setUnderlyingNeed] = useState('');

  // 5. Mood Kitchen state
  const [mealType, setMealType] = useState<'فطور' | 'غداء' | 'عشاء' | 'سناك'>('غداء');
  const [mealMood, setMealMood] = useState<'calm' | 'good' | 'fair' | 'exhausted'>('calm');
  const [mealHabits, setMealHabits] = useState<string[]>(['hydration']);
  const [mealDetails, setMealDetails] = useState('');

  // 6. CBT Thought Reframing Record state
  const [reframeSituation, setReframeSituation] = useState('');
  const [reframeAutoThought, setReframeAutoThought] = useState('');
  const [reframePatterns, setReframePatterns] = useState<string[]>([]);
  const [distressBefore, setDistressBefore] = useState(7);
  const [reframeEvidence, setReframeEvidence] = useState('');
  const [reframeBalanced, setReframeBalanced] = useState('');
  const [distressAfter, setDistressAfter] = useState(4);

  // 7. Ego States state
  const [egoSituation, setEgoSituation] = useState('');
  const [childVoice, setChildVoice] = useState('');
  const [parentVoice, setParentVoice] = useState('');
  const [adultVoice, setAdultVoice] = useState('');

  const notifySaved = (label: string) => {
    setSavedNotice(label);
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleSaveCompass = () => {
    const text = `استكشفت مشاعري عبر بوصلة المشاعر: شعرت بـ «${selectedEmotion.label}». التذكير اللطيف: ${selectedEmotion.reminder}`;
    onSaveNote(text, selectedEmotion.id === 'calm' ? 'calm' : undefined);
    notifySaved('تم حفظ استكشاف بوصلة المشاعر في يومياتك');
  };

  const handleSaveUntangle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bigSentence.trim() || !microStep.trim()) return;
    const text = `🧩 فك العقدة:\n• الجملة الكبيرة: «${bigSentence.trim()}»\n• المجال المحدد: ${selectedDomain}\n• الخطوة الصغرى في 15 دقيقة: ${microStep.trim()}`;
    onSaveNote(text);
    setBigSentence('');
    setMicroStep('');
    notifySaved('تم حفظ خطوة فك العقدة في يومياتك');
  };

  const getEnergyGuidance = (level: number) => {
    if (level <= 3) {
      return {
        label: 'طاقة منخفضة 🪫',
        tip: 'قلل المهام للضروري فقط، وتذكر أن وضع الهاتف على الشاحن ليس ترفاً.',
      };
    }
    if (level <= 7) {
      return {
        label: 'طاقة متوسطة ⚡',
        tip: 'اختار حاجة مهمة واحدة، وسيب مساحة لنفسك.',
      };
    }
    return {
      label: 'طاقة متوازنة ومرتفعة ✨',
      tip: 'استثمر طاقتك بلطف دون استنزافها بالكامل في يوم واحد.',
    };
  };

  const handleSaveEnergy = (e: React.FormEvent) => {
    e.preventDefault();
    const guidance = getEnergyGuidance(energyLevel);
    const lines = [
      `🔋 فحص طاقتي اليوم: ${energyLevel}/10 (${guidance.label})`,
      `💡 التوجيه: ${guidance.tip}`,
    ];
    if (energyDrain.trim()) lines.push(`🔻 ما سحب طاقتي: ${energyDrain.trim()}`);
    if (energyBoost.trim()) lines.push(`🔺 حاجة ترفع طاقتي 5%: ${energyBoost.trim()}`);
    if (weeklyReduce.trim()) {
      lines.push(`⚖️ ميزانية الطاقة: قررت تقليل «${weeklyReduce.trim()}» هذا الأسبوع لحماية طاقتي.`);
    }
    onSaveNote(lines.join('\n'));
    setEnergyDrain('');
    setEnergyBoost('');
    setWeeklyReduce('');
    notifySaved('تم حفظ فحص وميزانية الطاقة في يومياتك');
  };

  const handleSaveTranslation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!surfacePhrase.trim() || !underlyingNeed.trim()) return;
    const text = `🗣️ ترجمة المشاعر:\nالجملة الأصلية: «${surfacePhrase.trim()}»\nما قد يكون خلفها:\n• ${underlyingNeed.trim()}`;
    onSaveNote(text);
    setSurfacePhrase('');
    setUnderlyingNeed('');
    notifySaved('تم حفظ ترجمة المشاعر في يومياتك');
  };

  const toggleMealHabit = (id: string) => {
    setMealHabits((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const getGutFeedback = (mood: typeof mealMood, habits: string[]) => {
    const hasWater = habits.includes('hydration');
    const isMindful = habits.includes('mindful');
    const isBalanced = habits.includes('balanced');

    if (mood === 'exhausted') {
      return !hasWater
        ? 'الإرهاق قد يزيد حساسية المعدة؛ ابدأ بكوب ماء واختر وجبة دافئة خفيفة سهلة الهضم دون استعجال.'
        : 'جهازك الهضمي يتأثر بالإجهاد النفسي؛ تناول وجبتك ببطء واختر أطعمة دافئة وبسيطة تدعم راحتك.';
    }
    if (!hasWater) {
      return 'أول خطوة لطيفة لمحور الأمعاء–الدماغ هي شرب كوب ماء بهدوء؛ الجفاف الخفيف يزيد الإحساس بالتوتر والتعب.';
    }
    if (mood === 'calm' && isMindful && isBalanced) {
      return 'الأكل الهادئ مع توازن الوجبة وترطيب الجسم يساعد الجهاز العصبي والهضمي على العمل بسلاسة وراحة (ملاحظة توعوية عامة).';
    }
    if (mood === 'good' || mood === 'calm') {
      return 'خطوة جيدة للانتباه لغذائك؛ الحفاظ على انتظام الوجبات وتقليل المشتتات أثناء الأكل يدعم استقرار الطاقة والتركيز.';
    }
    return 'ملاحظة طعامك ومزاجك بوعي تساعدك تكتشف ما يريح بطنك وأعصابك مع الوقت دون ضغط أو قيود قاسية.';
  };

  const handleSaveKitchen = (e: React.FormEvent) => {
    e.preventDefault();
    const feedback = getGutFeedback(mealMood, mealHabits);
    const moodLabel = KITCHEN_MOODS.find((m) => m.id === mealMood)?.label || 'هادئ';
    const habitLabels = KITCHEN_HABITS.filter((h) => mealHabits.includes(h.id)).map((h) => h.label);
    const mealNote = mealDetails.trim() ? ` (${mealDetails.trim()})` : '';
    const habitsNote = habitLabels.length > 0 ? ` · عادات: ${habitLabels.join('، ')}` : '';
    const text = `سجلت وجبة (${mealType}${mealNote}) في مطبخ المزاج: شعوري كان «${moodLabel}»${habitsNote}. التوجيه التوعوي: ${feedback}`;
    onSaveNote(text, mealMood);
    setMealDetails('');
    notifySaved('تم تسجيل الوجبة في مطبخ المزاج');
  };

  const toggleThoughtPattern = (pattern: string) => {
    setReframePatterns((prev) =>
      prev.includes(pattern) ? prev.filter((p) => p !== pattern) : [...prev, pattern]
    );
  };

  const handleSaveReframe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reframeAutoThought.trim() || !reframeBalanced.trim()) return;
    const lines = ['إعادة صياغة فكرة:'];
    if (reframeSituation.trim()) lines.push(`• الموقف: ${reframeSituation.trim()}`);
    lines.push(`• الفكرة التلقائية: «${reframeAutoThought.trim()}» (ضيق قبل: ${distressBefore}/10)`);
    if (reframePatterns.length > 0) lines.push(`• أنماط التفكير الملاحظة: ${reframePatterns.join('، ')}`);
    if (reframeEvidence.trim()) lines.push(`• زاوية متوازنة / أدلة أخرى: ${reframeEvidence.trim()}`);
    lines.push(`• الصياغة البديلة اللطيفة: «${reframeBalanced.trim()}» (ضيق بعد: ${distressAfter}/10)`);
    onSaveNote(lines.join('\n'), distressAfter < distressBefore ? 'calm' : undefined);
    setReframeSituation('');
    setReframeAutoThought('');
    setReframePatterns([]);
    setReframeEvidence('');
    setReframeBalanced('');
    setDistressBefore(7);
    setDistressAfter(4);
    notifySaved('تم حفظ إعادة صياغة الفكرة في يومياتك');
  };

  const energyInfo = getEnergyGuidance(energyLevel);

  const toolTabs: { id: ToolTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'compass', label: 'بوصلة المشاعر', icon: Compass },
    { id: 'reframe', label: 'إعادة صياغة فكرة', icon: RefreshCw },
    { id: 'untangle', label: 'فك العقدة', icon: Puzzle },
    { id: 'energy', label: 'ميزانية الطاقة', icon: BatteryCharging },
    { id: 'translate', label: 'ترجمة المشاعر', icon: MessageCircleHeart },
    { id: 'kitchen', label: 'مطبخ المزاج', icon: Utensils },
    { id: 'ego_states', label: 'حوار الأنا الثلاثة', icon: Users },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">أدوات الوعي الذاتي والتنظيم</h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            أدوات تفاعلية لحماية طاقتك، تفكيك الضغوط في 15 دقيقة، وفهم إشارات جسدك
          </p>
        </div>
        {savedNotice && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0] bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] px-3.5 py-2 rounded-xl">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}
      </div>

      {/* Tool Selector Segmented Control */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#E8DDCC]/50 dark:bg-[#1B2420] rounded-2xl border border-[#E8DDCC] dark:border-[#2C3A33]">
        {toolTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTool === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTool(tab.id)}
              className={`flex-1 min-w-[120px] min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                  : 'text-[#54635C] dark:text-[#9BB0A5] hover:text-[#26332D] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TOOL 1: EMOTION COMPASS */}
      {activeTool === 'compass' && (
        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-[#26332D] dark:text-white">بوصلة المشاعر</h3>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
              تسمية الشعور بدقة هي الخطوة الأولى لتهدئة الجهاز العصبي. ماذا يخبرك قلبك الآن؟
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {COMPASS_EMOTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedEmotion(item)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  selectedEmotion.id === item.id
                    ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="p-5 rounded-2xl bg-[#E7F0EA]/70 dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
              <Sparkles className="w-4 h-4" />
              <span>التذكير اللطيف لشعور «{selectedEmotion.label}»</span>
            </div>
            <p className="text-sm sm:text-base font-medium text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
              {selectedEmotion.reminder}
            </p>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={async () => {
                const ok = await downloadSerenityCardImage(
                  `بوصلة المشاعر · ${selectedEmotion.label}`,
                  selectedEmotion.reminder
                );
                if (ok) notifySaved('تم تنزيل بطاقة التذكير كصورة للمشاركة');
              }}
              className="min-h-[44px] px-4 py-2.5 border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>مشاركة كصورة</span>
            </button>
            <button
              type="button"
              onClick={handleSaveCompass}
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              حفظ في يومياتي
            </button>
          </div>
        </div>
      )}

      {/* TOOL 2: UNTANGLE THE KNOT */}
      {activeTool === 'untangle' && (
        <form
          onSubmit={handleSaveUntangle}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5"
        >
          <div>
            <h3 className="text-lg font-bold text-[#26332D] dark:text-white">فك العقدة في 15 دقيقة</h3>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
              حوّل الشعور الكبير الغامض إلى خطوة عملية صغيرة يمكن تنفيذها في ربع ساعة فقط.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              الجملة الكبيرة أو الشعور الضاغط:
            </label>
            <input
              type="text"
              value={bigSentence}
              onChange={(e) => setBigSentence(e.target.value)}
              placeholder="مثال: أشعر بضغط كبير من المهام المتراكمة ولا أعرف من أين أبدأ..."
              className="w-full px-4 py-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-sm focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">المجال المحدد:</label>
            <div className="flex flex-wrap gap-2">
              {UNTANGLE_DOMAINS.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedDomain(domain)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    selectedDomain === domain
                      ? 'bg-[#355C4A] text-white border-[#355C4A]'
                      : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                  }`}
                >
                  {domain}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              الخطوة الصغرى الممكنة في 15 دقيقة:
            </label>
            <input
              type="text"
              value={microStep}
              onChange={(e) => setMicroStep(e.target.value)}
              placeholder="مثال: أجلس وحدي في هدوء وأكتب أهم مهمتين فقط..."
              className="w-full px-4 py-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-sm focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!bigSentence.trim() || !microStep.trim()}
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              حفظ خطوة فك العقدة
            </button>
          </div>
        </form>
      )}

      {/* TOOL 2B: CBT THOUGHT REFRAMING RECORD */}
      {activeTool === 'reframe' && (
        <form
          onSubmit={handleSaveReframe}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5"
        >
          <div>
            <h3 className="text-lg font-bold text-[#26332D] dark:text-white">
              إعادة صياغة فكرة مقلقة (سجل الأفكار اللطيف)
            </h3>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
              تمرين ذاتي مستلهم من العلاج المعرفي السلوكي لفحص الفكرة القاسية وإيجاد صياغة أهدأ وأكثر توازناً (غير تشخيصي).
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              1. ما الموقف الذي أثار الضيق؟ (اختياري):
            </label>
            <input
              type="text"
              value={reframeSituation}
              onChange={(e) => setReframeSituation(e.target.value)}
              placeholder="مثال: لم أردّ على رسالة مهمة أو أخطأت في تفصيلة بالعمل..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              2. الفكرة التلقائية التي راودتك:
            </label>
            <textarea
              rows={2}
              value={reframeAutoThought}
              onChange={(e) => setReframeAutoThought(e.target.value)}
              placeholder="مثال: أنا دائماً أفسد الأمور ولن يتغير شيء..."
              className="w-full p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              هل تلاحظ أياً من هذه الأنماط في الفكرة؟ (اختياري):
            </span>
            <div className="flex flex-wrap gap-1.5">
              {THOUGHT_PATTERNS.map((pattern) => {
                const active = reframePatterns.includes(pattern);
                return (
                  <button
                    key={pattern}
                    type="button"
                    onClick={() => toggleThoughtPattern(pattern)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    {pattern}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#26332D] dark:text-[#E8EDE9]">
                درجة الضيق قبل إعادة الصياغة:
              </span>
              <span className="font-extrabold text-[#9B3B48] dark:text-rose-300 tabular-nums">
                {distressBefore} / 10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={distressBefore}
              onChange={(e) => setDistressBefore(Number(e.target.value))}
              className="w-full accent-[#9B3B48] cursor-pointer"
              aria-label="درجة الضيق قبل إعادة الصياغة"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              3. ما الحقائق أو الزوايا الأخرى التي تخفف حدة الفكرة؟ (اختياري):
            </label>
            <textarea
              rows={2}
              value={reframeEvidence}
              onChange={(e) => setReframeEvidence(e.target.value)}
              placeholder="مثال: أنجزت أموراً كثيرة سابقاً بنجاح، وهذا موقف واحد عابر وليس قاعدة دائمة..."
              className="w-full p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              4. الفكرة البديلة الأكثر لطفاً وتوازناً:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BALANCED_STARTERS.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setReframeBalanced(starter)}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#E7F0EA]/70 dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-[11px] font-medium text-[#355C4A] dark:text-[#A5C3B0] text-right hover:border-[#355C4A] transition-colors"
                >
                  «{starter}»
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={reframeBalanced}
              onChange={(e) => setReframeBalanced(e.target.value)}
              placeholder="اكتب صياغة بديلة رحيمة وواقعية كما لو كنت تخاطب صديقاً عزيزاً..."
              className="w-full p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
            />
          </div>

          <div className="p-4 rounded-2xl bg-[#E7F0EA]/70 dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#26332D] dark:text-[#E8EDE9]">
                5. درجة الضيق الآن بعد الصياغة:
              </span>
              <span className="font-extrabold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
                {distressAfter} / 10
                {distressAfter < distressBefore
                  ? ` (انخفاض ${distressBefore - distressAfter})`
                  : ''}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={distressAfter}
              onChange={(e) => setDistressAfter(Number(e.target.value))}
              className="w-full accent-[#355C4A] cursor-pointer"
              aria-label="درجة الضيق بعد إعادة الصياغة"
            />
          </div>

          {distressAfter >= 8 && (
            <div className="p-3.5 rounded-xl bg-[#FBF2F0] dark:bg-rose-950/30 border border-[#E5BFC4] dark:border-rose-800 text-xs text-[#7D2B36] dark:text-rose-200 space-y-1">
              <p className="font-bold">الشعور بالضغط ما زال مرتفعاً؟</p>
              <p className="leading-relaxed">
                إذا كنت تشعر بضغط حاد، لا تحمل العبء وحدك. جرب أخذ استراحة في نافذة «تهدئة فورية» أو تواصل مع مساندة سريعة.
              </p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!reframeAutoThought.trim() || !reframeBalanced.trim()}
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              حفظ الصياغة الجديدة في يومياتي
            </button>
          </div>
        </form>
      )}

      {/* TOOL 3: ENERGY CHECK & BUDGET */}
      {activeTool === 'energy' && (
        <form
          onSubmit={handleSaveEnergy}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-[#26332D] dark:text-white">فحص الطاقة وميزانيتها الأسبوعية</h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
                راقب بطاريتك النفسية، وحدد ما يستنزفك وما يرفع شحنك بنسبة 5% فقط
              </p>
            </div>
            <div className="text-2xl font-extrabold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
              {energyLevel} / 10
            </div>
          </div>

          <div className="space-y-3">
            <input
              type="range"
              min={1}
              max={10}
              value={energyLevel}
              onChange={(e) => setEnergyLevel(Number(e.target.value))}
              className="w-full accent-[#355C4A] cursor-pointer"
              aria-label="مستوى الطاقة من 1 إلى 10"
            />
            <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs space-y-1">
              <p className="font-bold text-[#26332D] dark:text-white">{energyInfo.label}</p>
              <p className="text-[#54635C] dark:text-[#9BB0A5]">{energyInfo.tip}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">ما سحب طاقتي اليوم:</label>
              <input
                type="text"
                value={energyDrain}
                onChange={(e) => setEnergyDrain(e.target.value)}
                placeholder="مثال: مجهود زائد، قلة نوم، مكالمات متلاحقة..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">حاجة ترفع طاقتي 5%:</label>
              <input
                type="text"
                value={energyBoost}
                onChange={(e) => setEnergyBoost(e.target.value)}
                placeholder="مثال: فنجان قهوة بهدوء، 10 دقائق مشي، مقطوعة موسيقية..."
                className="w-full px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              ميزانية الطاقة (شيء سأقلله هذا الأسبوع لحماية طاقتي):
            </label>
            <input
              type="text"
              value={weeklyReduce}
              onChange={(e) => setWeeklyReduce(e.target.value)}
              placeholder="مثال: تصفح الأخبار ليلاً، أو الالتزامات غير الضرورية..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              حفظ فحص الطاقة
            </button>
          </div>
        </form>
      )}

      {/* TOOL 4: EMOTION TRANSLATOR */}
      {activeTool === 'translate' && (
        <form
          onSubmit={handleSaveTranslation}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5"
        >
          <div>
            <h3 className="text-lg font-bold text-[#26332D] dark:text-white">مترجم المشاعر</h3>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
              أحياناً نعبر عن الألم بعبارات مختصرة؛ اكتشف الاحتياج الحقيقي خلف كلماتك اليومية.
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#54635C] dark:text-[#9BB0A5]">نماذج سريعة للاستلهام:</span>
            <div className="flex flex-wrap gap-2">
              {TRANSLATION_PRESETS.map((preset) => (
                <button
                  key={preset.surface}
                  type="button"
                  onClick={() => {
                    setSurfacePhrase(preset.surface);
                    setUnderlyingNeed(preset.underlying);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs text-[#26332D] dark:text-[#E8EDE9] hover:border-[#355C4A] transition-colors"
                >
                  «{preset.surface}»
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">الجملة الأصلية التي قلتها أو فكرت بها:</label>
            <input
              type="text"
              value={surfacePhrase}
              onChange={(e) => setSurfacePhrase(e.target.value)}
              placeholder="اكتب الجملة كما تخرج منك..."
              className="w-full px-4 py-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-sm focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">ما قد يكون خلفها (الشعور أو الاحتياج الأعمق):</label>
            <textarea
              rows={3}
              value={underlyingNeed}
              onChange={(e) => setUnderlyingNeed(e.target.value)}
              placeholder="ما الذي تحتاجه فعلاً خلف هذه الكلمات؟"
              className="w-full p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-sm focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!surfacePhrase.trim() || !underlyingNeed.trim()}
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              حفظ الترجمة في يومياتي
            </button>
          </div>
        </form>
      )}

      {/* TOOL 5: MOOD KITCHEN */}
      {activeTool === 'kitchen' && (
        <form
          onSubmit={handleSaveKitchen}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5"
        >
          <div>
            <h3 className="text-lg font-bold text-[#26332D] dark:text-white">مطبخ المزاج والوعي الغذائي</h3>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
              لاحظ العلاقة بين طريقة أكلك وشرب الماء وإحساسك بالراحة والتركيز (للملاحظة الذاتية غير العلاجية).
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">الوجبة:</label>
              <div className="grid grid-cols-4 gap-2">
                {(['فطور', 'غداء', 'عشاء', 'سناك'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMealType(m)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                      mealType === m
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">شعورك أثناء/بعد الوجبة:</label>
              <div className="grid grid-cols-4 gap-2">
                {KITCHEN_MOODS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMealMood(opt.id)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                      mealMood === opt.id
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">عادات داعمة رافقت الوجبة (اختياري):</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {KITCHEN_HABITS.map((habit) => {
                const active = mealHabits.includes(habit.id);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleMealHabit(habit.id)}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold border text-right transition-colors ${
                      active
                        ? 'bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {habit.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">ملاحظة أو مكونات الوجبة (اختياري):</label>
            <input
              type="text"
              value={mealDetails}
              onChange={(e) => setMealDetails(e.target.value)}
              placeholder="مثال: وجبة دافئة بعيداً عن الهاتف، كوب ماء أو شاي أعشاب..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="p-4 rounded-2xl bg-[#E8DDCC]/55 dark:bg-[#121815] border border-[#D8CBB6] dark:border-[#2C3A33] text-xs text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
            <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">توجيه توعوي: </span>
            {getGutFeedback(mealMood, mealHabits)}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              تسجيل في مطبخ المزاج
            </button>
          </div>
        </form>
      )}

      {/* TOOL 7: EGO STATES (TRANSACTIONAL ANALYSIS) */}
      {activeTool === 'ego_states' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!childVoice.trim() && !adultVoice.trim()) return;
            const text = `حوار الأنا الثلاثة (التحليل التفاعلي):\n• الموقف: ${egoSituation.trim() || 'موقف ضاغط'}\n• 👶 الطفل الداخلي: «${childVoice.trim() || 'شعور بالعفوية أو الخوف'}»\n• 👴 الوالد الداخلي: «${parentVoice.trim() || 'صوت التوجيه أو النقد'}»\n• 🧑 الراشد العاقل: «${adultVoice.trim() || 'الرؤية الواقعية والاتزان'}»`;
            onSaveNote(text);
            setEgoSituation('');
            setChildVoice('');
            setParentVoice('');
            setAdultVoice('');
            notifySaved('تم حفظ حوار الأنا الثلاثة في يومياتك');
          }}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5"
        >
          <div>
            <h3 className="text-lg font-bold text-[#26332D] dark:text-white">حوار الأنا الثلاثة (الطفل، الوالد، والراشد)</h3>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
              أداة مستوحاة من التحليل النفسي التفاعلي لفهم أصواتك الداخلية الثلاثة في المواقف الضاغطة وتحقيق الاتزان.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
              1. ما الموقف الذي أثار هذا الحوار داخلك؟ (اختياري):
            </label>
            <input
              type="text"
              value={egoSituation}
              onChange={(e) => setEgoSituation(e.target.value)}
              placeholder="مثال: موقف في العمل أو تحدٍ شخصي..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-[#E7F0EA]/50 dark:bg-[#1E3329]/40 border border-[#C5DACD] dark:border-[#2F4E3F] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                <span>👶</span>
                <span>الطفل الداخلي (المشاعر والعفوية أو الخوف)</span>
              </div>
              <textarea
                rows={3}
                value={childVoice}
                onChange={(e) => setChildVoice(e.target.value)}
                placeholder="ماذا يشعر طفلك الداخلي؟ (خائف، مرهق، يريد اللعب أو الاحتواء)..."
                className="w-full p-3 rounded-xl bg-[#FDFBF7] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#E8DDCC]/40 dark:bg-[#1B2420] border border-[#D8CBB6] dark:border-[#2C3A33] space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                <span>👴</span>
                <span>الوالد الداخلي (الرسائل، التوجيه، أو النقد)</span>
              </div>
              <textarea
                rows={3}
                value={parentVoice}
                onChange={(e) => setParentVoice(e.target.value)}
                placeholder="ماذا يقول والدك الداخلي؟ (صوت القسوة واللوم، أو صوت الحماية والرعاية)..."
                className="w-full p-3 rounded-xl bg-[#FDFBF7] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[#355C4A]/10 dark:bg-[#355C4A]/20 border border-[#355C4A]/30 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                <span>🧑</span>
                <span>الراشد العاقل (الواقع، الاتزان، والحلول)</span>
              </div>
              <textarea
                rows={3}
                value={adultVoice}
                onChange={(e) => setAdultVoice(e.target.value)}
                placeholder="ماذا يقول الراشد العاقل في الحاضر؟ (الحقيقة، احتواء الطفل، وتوجيه الوالد بلطف)..."
                className="w-full p-3 rounded-xl bg-[#FDFBF7] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={!childVoice.trim() && !adultVoice.trim()}
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow transition-colors"
            >
              حفظ حوار الأنا الثلاثة في يومياتي
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
