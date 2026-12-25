import React, { useState, useEffect } from 'react';
import {
  Heart,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  MessageCircleHeart,
  Clock,
  ShieldCheck,
  Wind,
  RotateCcw,
  Users,
  BookmarkCheck,
  Copy,
  BatteryCharging,
} from 'lucide-react';

interface SingleMotherHubProps {
  onSaveReflectionNote?: (text: string) => void;
  onOpenBreathe?: () => void;
}

type SoloMomSubTab = 'energy_planner' | 'guilt_relief' | 'child_scripts' | 'support_circle';
type BucketId = 'must_today' | 'can_wait' | 'for_me';
type EnergyBatteryLevel = 'low' | 'medium' | 'good';

interface PlannerTask {
  id: string;
  text: string;
  bucket: BucketId;
  done: boolean;
}

interface SupportContact {
  id: string;
  name: string;
  role: string;
  helpWith: string;
  contactNote?: string;
}

const STORAGE_PLANNER_KEY = 'nesma_single_mom_planner_v1';
const STORAGE_CIRCLE_KEY = 'nesma_single_mom_circle_v1';
const STORAGE_BATTERY_KEY = 'nesma_single_mom_battery_v1';

const ENERGY_BATTERY_META: Record<
  EnergyBatteryLevel,
  { label: string; tip: string }
> = {
  low: {
    label: 'منخفضة اليوم',
    tip: 'اختاري مهمة ضرورية واحدة فقط لليوم، وأجّلي كل ما سواها بلا أي ذنب. الأمان والوجبة البسيطة كافيان تماماً.',
  },
  medium: {
    label: 'متوسطة ومستقرة',
    tip: 'ركّزي على مهمتين أساسيتين، واحجزي 10 دقائق هدوء قبل نهاية اليوم حتى لا تنفد طاقتك فجأة.',
  },
  good: {
    label: 'مرتاحة وجيدة',
    tip: 'استفيدي من طاقتك بذكاء: أنجزي الأساسي وأبقي جزءاً من نشاطك للراحة أو لنشاط لطيف مع طفلك.',
  },
};

const DEFAULT_TASKS: PlannerTask[] = [
  { id: 't1', text: 'تجهيز وجبة سريعة وبسيطة لليوم', bucket: 'must_today', done: false },
  { id: 't2', text: 'متابعة واجب أو حقيبة الطفل فقط', bucket: 'must_today', done: false },
  { id: 't3', text: 'طيّ الغسيل المؤجل أو ترتيب الخزانة', bucket: 'can_wait', done: false },
  { id: 't4', text: '10 دقائق كوب دافئ وصمت بعد نوم الطفل', bucket: 'for_me', done: false },
];

const DEFAULT_CIRCLE: SupportContact[] = [
  {
    id: 'c1',
    name: 'شخص قريب أثق به (أخت / صديقة / جارة)',
    role: 'سند قريب عند الطوارئ',
    helpWith: 'استلام الطفل ساعة أو مرافقة لمشوار عاجل',
  },
  {
    id: 'c2',
    name: 'دعم منزلي / توصيل سريع',
    role: 'تخفيف عبء اليوم',
    helpWith: 'توفير وقتك في المشتريات والأعباء الثقيلة',
  },
];

const GUILT_RELIEF_CARDS = [
  {
    id: 'g1',
    guiltThought: '«أشعر بالذنب لأن صوتي ارتفع من شدة التعب.»',
    realityReframe:
      'الكمال خرافة مرهقة. الأم التي تعتذر بهدوء وتحتوي طفلها بعد لحظة ضغط تُعلّمه كيف تُرمّم العلاقات في الحياة الحقيقية.',
    gentleScript: '«ماما كانت متعبة جداً واعتذرت؛ حبي لك لا يتغير أبداً.»',
  },
  {
    id: 'g2',
    guiltThought: '«أخشى أنني مقصرة لأنني أدير كل شيء وحدي.»',
    realityReframe:
      'أنتِ تؤدين دورين بطاقة شخص واحد. اختيار الأساسيات وتأجيل الكماليات ليس تقصيراً، بل إدارة ذكية تحافظ على سلامك وسلام طفلك.',
    gentleScript: '«طفلي يحتاج أماً حاضرة مطمئنة أكثر من بيت مثالي الترتيب.»',
  },
  {
    id: 'g3',
    guiltThought: '«أشعر بالأنانية عندما أطلب 15 دقيقة لنفسي.»',
    realityReframe:
      'راحتك القصيرة هي الوقود الذي يحمي صبرك بقية اليوم. الاعتناء بكِ جزء مباشر من رعاية طفلك.',
    gentleScript: '«عندما أتنفس قليلاً، أعود لطفلي بقلب أهدأ.»',
  },
  {
    id: 'g4',
    guiltThought: '«أتساءل دائماً إن كان غياب الدعم الآخر سيؤثر على طفلي.»',
    realityReframe:
      'الاستقرار النفسي والحنان والثبات في بيت هادئ مع والد واحد حاضر عاطفياً يبني أماناً حقيقياً وقوة لدى الطفل.',
    gentleScript: '«بيتي الصغير الدافئ يكفي ليشعر طفلي بالأمان والحب.»',
  },
];

const CHILD_SITUATIONS = [
  {
    id: 's1',
    situation: 'عندما تنفد طاقتك وتحتاجين 10 دقائق هدوء بأمان:',
    script:
      '«ماما بطاريتها فاضية شوية ومحتاجة تشحن 10 دقايق جنبِك بهدوء. لما المنبه يرن هنلعب أو نكمل كلامنا سوا.»',
    tip: 'جهزي للطفل نشاطاً هادئاً بسيطاً (تلوين أو مكعبات) بجانبك دون انعزال مخيف.',
  },
  {
    id: 's2',
    situation: 'عندما يسأل الطفل بفضول أو حزن عن وضع الأسرة:',
    script:
      '«سؤالك مهم جداً ومفهوم. كل عائلة شكلها مختلف، وعائلتنا دلوقتي أنا وإنت وفيها حب كبير ومسؤولية أمان وأنا جنبك دايماً.»',
    tip: 'أجيبي بصدق مختصر يناسب عمره، وتجنبي تحميله هموم الكبار أو تفاصيل النزاع.',
  },
  {
    id: 's3',
    situation: 'وقت الضغط بين العمل أو المنزل وطلبات الطفل المتلاحقة:',
    script:
      '«أنا سامعاك وشايفاك، هخلص المكالمة أو الشغل ده في 15 دقيقة وهخصص لك 15 دقيقة كاملة ليك لوحدك من غير موبايل.»',
    tip: 'ربع ساعة من التركيز الكامل مع الطفل تشبعه عاطفياً أكثر من ساعات متقطعة بتوتر.',
  },
  {
    id: 's4',
    situation: 'وقت النوم عندما تتزاحم الهموم وتطول طلبات التأجيل:',
    script:
      '«خلصنا يومنا سوا، خلينا نقول 3 حاجات حلوة حصلت النهارده، وبكرة يوم جديد نكمل فيه.»',
    tip: 'روتين ثابت من 3 خطوات قصيرة يمنح الطفل أماناً ويمنحك بداية ساعة مسائية لنفسك.',
  },
];

export const SingleMotherHub: React.FC<SingleMotherHubProps> = ({
  onSaveReflectionNote,
  onOpenBreathe,
}) => {
  const [subTab, setSubTab] = useState<SoloMomSubTab>('energy_planner');
  const [tasks, setTasks] = useState<PlannerTask[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_TASKS;
    try {
      const raw = window.localStorage.getItem(STORAGE_PLANNER_KEY);
      if (!raw) return DEFAULT_TASKS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TASKS;
    } catch {
      return DEFAULT_TASKS;
    }
  });
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskBucket, setNewTaskBucket] = useState<BucketId>('must_today');

  const [revealedGuiltIds, setRevealedGuiltIds] = useState<string[]>(['g1']);

  const [circle, setCircle] = useState<SupportContact[]>(() => {
    if (typeof window === 'undefined') return DEFAULT_CIRCLE;
    try {
      const raw = window.localStorage.getItem(STORAGE_CIRCLE_KEY);
      if (!raw) return DEFAULT_CIRCLE;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : DEFAULT_CIRCLE;
    } catch {
      return DEFAULT_CIRCLE;
    }
  });
  const [contactName, setContactName] = useState('');
  const [contactRole, setContactRole] = useState('');
  const [contactHelp, setContactHelp] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [energyLevel, setEnergyLevel] = useState<EnergyBatteryLevel>(() => {
    if (typeof window === 'undefined') return 'medium';
    const saved = window.localStorage.getItem(STORAGE_BATTERY_KEY);
    return saved === 'low' || saved === 'good' || saved === 'medium' ? saved : 'medium';
  });
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_PLANNER_KEY, JSON.stringify(tasks));
    }
  }, [tasks]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_CIRCLE_KEY, JSON.stringify(circle));
    }
  }, [circle]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_BATTERY_KEY, energyLevel);
    }
  }, [energyLevel]);

  const showToast = (msg: string) => {
    setSavedBanner(msg);
    window.setTimeout(() => setSavedBanner(null), 3500);
  };

  const handleCopyScript = async (text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(`تم نسخ ${label}`);
      } else {
        showToast('تعذر النسخ التلقائي على هذا المتصفح');
      }
    } catch {
      showToast('تعذر النسخ التلقائي على هذا المتصفح');
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    setTasks((prev) => [
      { id: `t_${Date.now()}`, text: newTaskText.trim(), bucket: newTaskBucket, done: false },
      ...prev,
    ]);
    setNewTaskText('');
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim()) return;
    setCircle((prev) => [
      ...prev,
      {
        id: `c_${Date.now()}`,
        name: contactName.trim(),
        role: contactRole.trim() || 'جهة دعم',
        helpWith: contactHelp.trim() || 'مساعدة وقت الحاجة',
        contactNote: contactNote.trim() || undefined,
      },
    ]);
    setContactName('');
    setContactRole('');
    setContactHelp('');
    setContactNote('');
    showToast('تمت إضافة جهة الدعم إلى شبكتك (محفوظة محلياً فقط لخصوصيتك)');
  };

  const buckets: { id: BucketId; title: string; subtitle: string }[] = [
    { id: 'must_today', title: 'ضروري اليوم فقط (1-2)', subtitle: 'ركّزي على الأساسي ولا تثقلي نفسك' },
    { id: 'can_wait', title: 'يُؤجّل للغد بلا ذنب', subtitle: 'أعمال البيت والكماليات تنتظر راحتك' },
    { id: 'for_me', title: 'مساحة لي أنا وحدي', subtitle: 'ولو 10 دقائق شحن هدوء' },
  ];

  const completedCount = tasks.filter((t) => t.done).length;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            مساحة عملية وداعمة غير تشخيصية · للأمهات المعيلات (Single Mother)
          </p>
          <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">
            ركن الأم بمفردها — طاقتكِ تكفي ليوم هادئ
          </h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            أدوات خفيفة لتوزيع المهام بلا جلد ذات، عبارات مطمئنة للأبناء، وتخفيف عبء إدارة البيت والتربية وحدك.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {onOpenBreathe && (
            <button
              type="button"
              onClick={onOpenBreathe}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Wind className="w-4 h-4" />
              <span>دقيقتا تنفس الآن</span>
            </button>
          )}
          {onSaveReflectionNote && (
            <button
              type="button"
              onClick={() => {
                onSaveReflectionNote('تذكير لطيف لي اليوم: أنا أبذل ما بوسعي بحب، وراحتي جزء من أمان طفلي.');
                showToast('تم حفظ رسالة التذكير في يومياتك داخل رحلتي');
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5 whitespace-nowrap"
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>احفظي رسالة دعم في رحلتي</span>
            </button>
          )}
        </div>
      </div>

      {savedBanner && (
        <div className="p-3.5 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#E8DDCC]/60 dark:bg-[#1B2420] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] w-fit max-w-full">
        {[
          { id: 'energy_planner', label: 'موزّع طاقتي اليوم', icon: Clock },
          { id: 'guilt_relief', label: 'تخفيف ذنب الأمومة', icon: Heart },
          { id: 'child_scripts', label: 'عبارات مطمئنة لطفلي', icon: MessageCircleHeart },
          { id: 'support_circle', label: 'شبكة السند والمساعدة', icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as SoloMomSubTab)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                  : 'text-[#54635C] dark:text-[#9BB0A5]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DAILY ENERGY PLANNER */}
      {subTab === 'energy_planner' && (
        <div className="space-y-5">
          {/* Gentle Daily Energy Battery */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#26332D] dark:text-white">
                <BatteryCharging className="w-4 h-4 text-[#355C4A] dark:text-[#A5C3B0]" />
                <span>بطارية طاقتكِ اليوم:</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['low', 'medium', 'good'] as EnergyBatteryLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergyLevel(lvl)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap ${
                      energyLevel === lvl
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                    }`}
                  >
                    {ENERGY_BATTERY_META[lvl].label}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
              {ENERGY_BATTERY_META[energyLevel].tip}
            </p>
          </div>

          <form
            onSubmit={handleAddTask}
            className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              placeholder="اكتبي مهمة صغيرة أو لحظة راحة ليومك..."
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
            <select
              value={newTaskBucket}
              onChange={(e) => setNewTaskBucket(e.target.value as BucketId)}
              aria-label="تصنيف المهمة"
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#26332D] dark:text-white"
            >
              <option value="must_today">ضروري اليوم فقط</option>
              <option value="can_wait">يُؤجّل بلا ذنب</option>
              <option value="for_me">10 دقائق لي وحدي</option>
            </select>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>أضيفي لليوم</span>
            </button>
          </form>

          <div className="flex items-center justify-between text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            <span>المنجز اليوم: {completedCount} من {tasks.length}</span>
            <button
              type="button"
              onClick={() => setTasks(DEFAULT_TASKS)}
              className="font-bold text-[#355C4A] dark:text-[#A5C3B0] hover:underline flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة القائمة المقترحة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {buckets.map((bucket) => {
              const bucketTasks = tasks.filter((t) => t.bucket === bucket.id);
              return (
                <div
                  key={bucket.id}
                  className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3"
                >
                  <div>
                    <h3 className="text-sm font-extrabold text-[#26332D] dark:text-white">
                      {bucket.title}
                    </h3>
                    <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                      {bucket.subtitle}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {bucketTasks.length === 0 ? (
                      <p className="text-xs text-[#7D8C84] py-4 text-center">
                        لا توجد بنود هنا حالياً
                      </p>
                    ) : (
                      bucketTasks.map((task) => (
                        <div
                          key={task.id}
                          className="p-3 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-between gap-2"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleTask(task.id)}
                            className="flex items-center gap-2.5 text-right flex-1 min-w-0"
                          >
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                task.done
                                  ? 'bg-[#355C4A] border-[#355C4A] text-white'
                                  : 'border-[#7D8C84]'
                              }`}
                            >
                              {task.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                            </span>
                            <span
                              className={`text-xs font-bold leading-relaxed ${
                                task.done
                                  ? 'line-through text-[#7D8C84]'
                                  : 'text-[#26332D] dark:text-[#E8EDE9]'
                              }`}
                            >
                              {task.text}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            className="p-1.5 text-[#7D8C84] hover:text-[#9B3B48]"
                            aria-label="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: GUILT RELIEF CARDS */}
      {subTab === 'guilt_relief' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {GUILT_RELIEF_CARDS.map((card) => {
            const revealed = revealedGuiltIds.includes(card.id);
            return (
              <div
                key={card.id}
                className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#9B3B48] dark:text-rose-300">
                    صوت اللوم الداخلي:
                  </p>
                  <p className="text-sm font-extrabold text-[#26332D] dark:text-white leading-relaxed">
                    {card.guiltThought}
                  </p>

                  {revealed && (
                    <div className="p-4 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] space-y-2 animate-fadeIn">
                      <p className="text-xs text-[#26332D] dark:text-white leading-relaxed">
                        {card.realityReframe}
                      </p>
                      <p className="text-xs font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                        رددي لنفسك: {card.gentleScript}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedGuiltIds((prev) =>
                        prev.includes(card.id)
                          ? prev.filter((x) => x !== card.id)
                          : [...prev, card.id]
                      )
                    }
                    className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{revealed ? 'إخفاء النظرة الرحيمة' : 'اقرئي الرد اللطيف الواقعي'}</span>
                  </button>
                  {revealed && onSaveReflectionNote && (
                    <button
                      type="button"
                      onClick={() => {
                        onSaveReflectionNote(
                          `تخفيف ذنب الأمومة: ${card.gentleScript} (${card.realityReframe})`
                        );
                        showToast('تم حفظ العبارة الرحيمة في يومياتك');
                      }}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center gap-1.5"
                      title="حفظ في رحلتي"
                      aria-label="حفظ في رحلتي"
                    >
                      <BookmarkCheck className="w-4 h-4" />
                      <span>حفظ</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: CHILD SCRIPTS */}
      {subTab === 'child_scripts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CHILD_SITUATIONS.map((item) => (
            <div
              key={item.id}
              className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                  {item.situation}
                </h3>
                <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]">
                  <p className="text-xs sm:text-sm font-bold text-[#26332D] dark:text-white leading-relaxed">
                    {item.script}
                  </p>
                </div>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                  فكرة مساعدة: {item.tip}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
                <button
                  type="button"
                  onClick={() => void handleCopyScript(item.script, 'العبارة')}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ العبارة</span>
                </button>
                {onSaveReflectionNote && (
                  <button
                    type="button"
                    onClick={() => {
                      onSaveReflectionNote(`عبارة مطمئنة لطفلي: ${item.script}`);
                      showToast('تم حفظ العبارة في يومياتك');
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5"
                  >
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>حفظ في رحلتي</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: SUPPORT CIRCLE */}
      {subTab === 'support_circle' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3">
            {circle.length === 0 ? (
              <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-8 border border-[#E8DDCC] dark:border-[#2C3A33] text-center space-y-3">
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                  شبكتك فارغة حالياً — يمكنك إضافة أي سند قريب من النموذج الجانبي أو استعادة الأمثلة المقترحة.
                </p>
                <button
                  type="button"
                  onClick={() => setCircle(DEFAULT_CIRCLE)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>استعادة الأمثلة</span>
                </button>
              </div>
            ) : (
              circle.map((person) => (
                <div
                  key={person.id}
                  className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 border border-[#E8DDCC] dark:border-[#2C3A33] flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                      {person.role}
                    </span>
                    <h4 className="text-sm font-extrabold text-[#26332D] dark:text-white">
                      {person.name}
                    </h4>
                    <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                      يمكنه المساعدة في: {person.helpWith}
                    </p>
                    {person.contactNote && (
                      <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
                        ملاحظة تواصل (محلية): {person.contactNote}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCircle((prev) => prev.filter((c) => c.id !== person.id))}
                    className="p-2 text-[#7D8C84] hover:text-[#9B3B48]"
                    aria-label="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddContact}
            className="lg:col-span-5 bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4 h-fit"
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#26332D] dark:text-white">
              <ShieldCheck className="w-4 h-4 text-[#355C4A] dark:text-[#A5C3B0]" />
              <span>أضيفي اسماً لشبكة المساندة</span>
            </div>
            <p className="text-[11px] text-[#7D8C84] leading-relaxed">
              تُحفظ هذه القائمة محلياً على جهازكِ فقط ولا تُشارك مع أي طرف.
            </p>
            <input
              type="text"
              required
              placeholder="الاسم أو الصفة (مثلاً: أختي سارة)"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
            />
            <input
              type="text"
              placeholder="الدور (جارة، صديقة، خدمة توصيل)"
              value={contactRole}
              onChange={(e) => setContactRole(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
            />
            <input
              type="text"
              placeholder="نوع المساعدة الممكنة"
              value={contactHelp}
              onChange={(e) => setContactHelp(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
            />
            <input
              type="text"
              placeholder="رقم أو ملاحظة تواصل سريعة (اختياري)"
              value={contactNote}
              onChange={(e) => setContactNote(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs tabular-nums"
            />
            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl transition-colors"
            >
              إضافة لشبكة الأمان
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
