import React, { useEffect, useState } from 'react';
import {
  X,
  Wind,
  Eye,
  ShieldCheck,
  PhoneCall,
  CheckCircle2,
  RotateCcw,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { AppPublicConfig, InnerSafetySummary } from '../types/nesma';
import { ARAB_CRISIS_HOTLINES, toDialHref } from '../data/crisisHotlines';
import { playSoftBreathChime } from '../utils/soothingAudio';

interface InstantGroundingDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  latestSafetyPlan?: InnerSafetySummary;
  publicConfig?: AppPublicConfig;
  onOpenSerenitySafety: () => void;
  onOpenSupport: () => void;
}

type GroundingTab = 'sensory' | 'breathe' | 'safety';
type QuickCadence = 'physiological' | 'box';
type QuickPhase = 'ready' | 'inhale' | 'topup' | 'hold' | 'exhale' | 'rest';

const SENSORY_STEPS = [
  {
    id: 'see',
    count: 5,
    title: '5 أشياء تراها بعينيك الآن',
    hint: 'لاحظ 5 تفاصيل هادئة في المكان: ضوء، لون جدار، شكل نافذة، كتاب، أو ظل.',
  },
  {
    id: 'touch',
    count: 4,
    title: '4 أشياء يمكنك لمسها بجسدك',
    hint: 'اشعر بملمس الكرسي، الملابس، برودة الهواء على يديك، أو ثبات الأرض تحت قدميك.',
  },
  {
    id: 'hear',
    count: 3,
    title: '3 أصوات تسمعها في الخلفية',
    hint: 'استمع بهدوء لثلاثة أصوات حولك سواء قريبة أو بعيدة دون تقييم.',
  },
  {
    id: 'smell',
    count: 2,
    title: 'رائحتان تلاحظهما أو تتذكرهما',
    hint: 'هواء الغرفة، رائحة مشروب دافئ، أو رائحة مألوفة مريحة في ذاكرتك.',
  },
  {
    id: 'anchor',
    count: 1,
    title: '1 جملة مطمئنة أو معنى يثبتك الآن',
    hint: 'قل لنفسك بهدوء: «هذه الموجة لحظية وستهدأ، وأنا في أمان في هذه اللحظة».',
  },
] as const;

export const InstantGroundingDrawer: React.FC<InstantGroundingDrawerProps> = ({
  isOpen,
  onClose,
  latestSafetyPlan,
  publicConfig,
  onOpenSerenitySafety,
  onOpenSupport,
}) => {
  const [activeTab, setActiveTab] = useState<GroundingTab>('sensory');

  // 5-4-3-2-1 Sensory checklist state
  const [checkedSensory, setCheckedSensory] = useState<Record<string, boolean>>({});

  // Quick calming breath state (Physiological Sigh 4-2-7 or Box Breathing 4-4-4-4)
  const [cadence, setCadence] = useState<QuickCadence>('physiological');
  const [phase, setPhase] = useState<QuickPhase>('ready');
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [isBreathing, setIsBreathing] = useState(false);
  const [roundsCompleted, setRoundsCompleted] = useState(0);
  const [chimeEnabled, setChimeEnabled] = useState(false);
  const [showHotlines, setShowHotlines] = useState(false);

  const primaryHotline = publicConfig?.emergencyHotline || '16328';
  const primaryHotlineLabel =
    publicConfig?.emergencyCountryLabel || 'الخط الساخن للأمانة العامة للصحة النفسية في مصر';

  useEffect(() => {
    if (!isOpen) {
      setIsBreathing(false);
      setPhase('ready');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isBreathing) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (cadence === 'physiological') {
          if (phase === 'ready' || phase === 'exhale') {
            if (phase === 'exhale') {
              setRoundsCompleted((r) => r + 1);
            }
            if (chimeEnabled) playSoftBreathChime('inhale');
            setPhase('inhale');
            return 4;
          }
          if (phase === 'inhale') {
            if (chimeEnabled) playSoftBreathChime('hold');
            setPhase('topup');
            return 2;
          }
          if (chimeEnabled) playSoftBreathChime('exhale');
          setPhase('exhale');
          return 7;
        }

        // Box Breathing 4-4-4-4
        if (phase === 'ready' || phase === 'rest') {
          if (phase === 'rest') {
            setRoundsCompleted((r) => r + 1);
          }
          if (chimeEnabled) playSoftBreathChime('inhale');
          setPhase('inhale');
          return 4;
        }
        if (phase === 'inhale') {
          if (chimeEnabled) playSoftBreathChime('hold');
          setPhase('hold');
          return 4;
        }
        if (phase === 'hold') {
          if (chimeEnabled) playSoftBreathChime('exhale');
          setPhase('exhale');
          return 4;
        }
        if (chimeEnabled) playSoftBreathChime('rest');
        setPhase('rest');
        return 4;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isBreathing, cadence, phase, chimeEnabled]);

  if (!isOpen) return null;

  const completedSensoryCount = SENSORY_STEPS.filter((s) => checkedSensory[s.id]).length;

  const phaseLabelMap: Record<QuickPhase, string> = {
    ready: 'جاهز للبدء',
    inhale: 'شهيق عميق من الأنف',
    topup: 'شهقة إضافية سريعة',
    hold: 'احتفاظ هادئ بالنفس',
    exhale: 'زفير طويل ومريح من الفم',
    rest: 'راحة لطيفة قبل الدورة التالية',
  };

  const switchCadence = (next: QuickCadence) => {
    setIsBreathing(false);
    setCadence(next);
    setPhase('ready');
    setSecondsLeft(4);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="نافذة التهدئة الفورية والتأريض"
      dir="rtl"
    >
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl border border-[#E8DDCC] dark:border-[#2C3A33] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden animate-fadeIn">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-between gap-3 bg-[#F7F3EA]/70 dark:bg-[#161E1A]">
          <div className="space-y-0.5">
            <h2 className="text-base sm:text-lg font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>تهدئة فورية · خُذ لحظة أمان</span>
            </h2>
            <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">
              أنت بأمان هنا. اختر ما يخفف عنك خلال هذه الدقيقة.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] flex items-center justify-center text-[#54635C] hover:text-[#26332D] dark:hover:text-white"
            aria-label="إغلاق نافذة التهدئة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Clean Tabs */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#E8DDCC]/60 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33]">
            <button
              type="button"
              onClick={() => setActiveTab('sensory')}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'sensory'
                  ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                  : 'text-[#54635C] dark:text-[#9BB0A5]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>تأريض 5-4-3-2-1</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('breathe')}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'breathe'
                  ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#355C4A] dark:text-white shadow-sm'
                  : 'text-[#54635C] dark:text-[#9BB0A5]'
              }`}
            >
              <Wind className="w-3.5 h-3.5 shrink-0" />
              <span>تنفس فوري</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('safety')}
              className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'safety'
                  ? 'bg-[#FDFBF7] dark:bg-[#2C3A33] text-[#9B3B48] dark:text-rose-300 shadow-sm'
                  : 'text-[#54635C] dark:text-[#9BB0A5]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>خطة أماني</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* TAB 1: 5-4-3-2-1 SENSORY GROUNDING */}
          {activeTab === 'sensory' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#54635C] dark:text-[#9BB0A5]">
                <span>تمرين الحواس الخمس لإعادتك للحظة الحاضرة بهدوء:</span>
                <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
                  {completedSensoryCount} / 5
                </span>
              </div>

              <div className="space-y-2.5">
                {SENSORY_STEPS.map((step) => {
                  const done = Boolean(checkedSensory[step.id]);
                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() =>
                        setCheckedSensory((prev) => ({ ...prev, [step.id]: !done }))
                      }
                      className={`w-full p-3.5 rounded-2xl border text-right flex items-start gap-3 transition-colors ${
                        done
                          ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#C5DACD] dark:border-[#2F4E3F]'
                          : 'bg-[#F7F3EA]/70 dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 tabular-nums mt-0.5 ${
                          done
                            ? 'bg-[#355C4A] text-white'
                            : 'bg-[#E8DDCC] dark:bg-[#24302A] text-[#26332D] dark:text-[#E8EDE9]'
                        }`}
                      >
                        {done ? <CheckCircle2 className="w-4 h-4" /> : step.count}
                      </span>
                      <div className="space-y-1">
                        <p
                          className={`text-xs font-bold ${
                            done
                              ? 'text-[#355C4A] dark:text-[#A5C3B0]'
                              : 'text-[#26332D] dark:text-white'
                          }`}
                        >
                          {step.title}
                        </p>
                        <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                          {step.hint}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {completedSensoryCount === 5 ? (
                <div className="p-3.5 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                    أحسنت. لاحظ تنفسك الآن وخذ رشفة ماء ببطء.
                  </span>
                  <button
                    type="button"
                    onClick={() => setCheckedSensory({})}
                    className="inline-flex items-center gap-1 font-bold text-[#355C4A] dark:text-[#A5C3B0] hover:underline shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة</span>
                  </button>
                </div>
              ) : (
                completedSensoryCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedSensory({})}
                    className="text-xs font-semibold text-[#7D8C84] hover:text-[#355C4A] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>إعادة ضبط الخطوات</span>
                  </button>
                )
              )}
            </div>
          )}

          {/* TAB 2: QUICK BREATHING (PHYSIOLOGICAL SIGH & BOX BREATHING) */}
          {activeTab === 'breathe' && (
            <div className="space-y-5 text-center">
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => switchCadence('physiological')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    cadence === 'physiological'
                      ? 'bg-[#355C4A] text-white border-[#355C4A]'
                      : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                  }`}
                >
                  التنفس الفسيولوجي (4-2-7)
                </button>
                <button
                  type="button"
                  onClick={() => switchCadence('box')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    cadence === 'box'
                      ? 'bg-[#355C4A] text-white border-[#355C4A]'
                      : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                  }`}
                >
                  تنفس الصندوق (4-4-4-4)
                </button>
              </div>

              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                {cadence === 'physiological'
                  ? 'شهيق عميق + شهقة إضافية صغيرة ثم زفير طويل: يساعد سريعاً على خفض استثارة التوتر.'
                  : 'إيقاع متساوٍ (4 ثوانٍ لكل مرحلة) لاستعادة التوازن وتهدئة تسارع الأفكار.'}
              </p>

              <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
                <div
                  className={`absolute inset-0 rounded-full bg-[#8FAF9A]/30 dark:bg-[#8FAF9A]/15 transition-transform duration-1000 ${
                    isBreathing && (phase === 'inhale' || phase === 'topup')
                      ? 'scale-115'
                      : isBreathing && phase === 'hold'
                        ? 'scale-110'
                        : 'scale-95'
                  }`}
                />
                <div className="relative z-10 w-36 h-36 rounded-full bg-[#355C4A] text-white flex flex-col items-center justify-center shadow-lg px-3">
                  <span className="text-[11px] text-[#D7E6DC] font-medium leading-tight">
                    {phaseLabelMap[phase]}
                  </span>
                  <span className="text-3xl font-extrabold mt-1 tabular-nums">
                    {isBreathing ? secondsLeft : 4}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!isBreathing ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (chimeEnabled) playSoftBreathChime('inhale');
                      setPhase('inhale');
                      setSecondsLeft(4);
                      setIsBreathing(true);
                    }}
                    className="min-h-[44px] px-6 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold flex items-center gap-2"
                  >
                    <Wind className="w-4 h-4" />
                    <span>ابدأ التنفس الآن</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsBreathing(false);
                      setPhase('ready');
                    }}
                    className="min-h-[44px] px-6 py-2 bg-[#9B3B48] hover:bg-[#7D2B36] text-white rounded-xl text-xs font-bold"
                  >
                    إيقاف مؤقت
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setChimeEnabled((prev) => !prev)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                    chimeEnabled
                      ? 'border-[#355C4A] bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0]'
                      : 'border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] dark:text-[#9BB0A5]'
                  }`}
                >
                  {chimeEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span>نغمة الانتقال الهادئة</span>
                </button>
              </div>

              <p className="text-[11px] text-[#7D8C84] tabular-nums">
                الدورات المكتملة في هذه الجلسة: <span className="font-bold">{roundsCompleted}</span>
              </p>
            </div>
          )}

          {/* TAB 3: SAVED SAFETY PLAN + HOTLINES */}
          {activeTab === 'safety' && (
            <div className="space-y-4">
              {latestSafetyPlan ? (
                <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                      {latestSafetyPlan.title || 'خطتي الخاصة لحماية الاستقرار'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSerenitySafety();
                      }}
                      className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0] hover:underline"
                    >
                      تعديل الخطة
                    </button>
                  </div>

                  {latestSafetyPlan.calmingActions.length > 0 && (
                    <div>
                      <p className="font-bold text-[#26332D] dark:text-white mb-1">
                        خطوات التهدئة الخاصة بي:
                      </p>
                      <p className="text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                        {latestSafetyPlan.calmingActions.join(' · ')}
                      </p>
                    </div>
                  )}

                  {latestSafetyPlan.safePlaces && latestSafetyPlan.safePlaces.length > 0 && (
                    <div>
                      <p className="font-bold text-[#26332D] dark:text-white mb-1">
                        أماكن آمنة للتواجد فيها:
                      </p>
                      <p className="text-[#54635C] dark:text-[#9BB0A5]">
                        {latestSafetyPlan.safePlaces.join(' · ')}
                      </p>
                    </div>
                  )}

                  {latestSafetyPlan.trustedContact && (
                    <div>
                      <p className="font-bold text-[#26332D] dark:text-white mb-1">
                        شخص أثق به للتواصل:
                      </p>
                      <p className="text-[#355C4A] dark:text-[#A5C3B0] font-semibold">
                        {latestSafetyPlan.trustedContact}
                      </p>
                    </div>
                  )}

                  {latestSafetyPlan.environmentSafety && (
                    <div>
                      <p className="font-bold text-[#26332D] dark:text-white mb-1">
                        تأمين محيطي الآن:
                      </p>
                      <p className="text-[#54635C] dark:text-[#9BB0A5]">
                        {latestSafetyPlan.environmentSafety}
                      </p>
                    </div>
                  )}

                  {latestSafetyPlan.reasonsForLiving && latestSafetyPlan.reasonsForLiving.length > 0 && (
                    <div>
                      <p className="font-bold text-[#26332D] dark:text-white mb-1">
                        مراسي أمل أتمسك بها:
                      </p>
                      <p className="text-[#54635C] dark:text-[#9BB0A5]">
                        {latestSafetyPlan.reasonsForLiving.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs space-y-2">
                  <p className="text-[#54635C] dark:text-[#9BB0A5]">
                    لم تقم بحفظ خطة أمان شخصية بعد. يمكنك تجهيزها من ركن «خد نفس» في أي وقت هادئ.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSerenitySafety();
                    }}
                    className="font-bold text-[#355C4A] dark:text-[#A5C3B0] hover:underline"
                  >
                    إعداد خطتي الخاصة الآن
                  </button>
                </div>
              )}

              {/* Crisis Hotlines Box */}
              <div className="p-4 rounded-2xl bg-[#FBF2F0] dark:bg-rose-950/30 border border-[#E5BFC4] dark:border-rose-900 space-y-3">
                <div className="space-y-1 text-xs">
                  <p className="font-extrabold text-[#7D2B36] dark:text-rose-200">
                    مساندة فورية وقت الأزمة — لست وحدك
                  </p>
                  <p className="text-[#5E3A3F] dark:text-rose-200/90 leading-relaxed">
                    إذا كنت في خطر فوري أو تمر بأزمة نفسية حادة، يرجى الاتصال مباشرة بخط الطوارئ ({primaryHotlineLabel}) أو التوجه لأقرب مستشفى.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href={toDialHref(primaryHotline)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#9B3B48] hover:bg-[#7D2B36] text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <PhoneCall className="w-4 h-4" />
                    <span className="tabular-nums">اتصال مباشر: {primaryHotline}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSupport();
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#1B2420] border border-[#E5BFC4] dark:border-rose-800 text-[#7D2B36] dark:text-rose-200 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>محتاج أتكلم</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowHotlines((prev) => !prev)}
                    className="min-h-[42px] px-3 py-2 rounded-xl border border-[#E5BFC4] dark:border-rose-800 text-[#7D2B36] dark:text-rose-200 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <span>دول عربية أخرى</span>
                    {showHotlines ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {showHotlines && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#E5BFC4]/70 dark:border-rose-900">
                    {ARAB_CRISIS_HOTLINES.map((line) => (
                      <div
                        key={`${line.country}_${line.number}`}
                        className="p-2.5 rounded-xl bg-white/80 dark:bg-[#1B2420] border border-[#E5BFC4]/70 dark:border-rose-900 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#26332D] dark:text-white">{line.country}</p>
                          <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">
                            {line.service}
                          </p>
                        </div>
                        <a
                          href={toDialHref(line.number)}
                          className="px-2.5 py-1 rounded-lg bg-[#9B3B48] text-white font-bold tabular-nums shrink-0 hover:bg-[#7D2B36]"
                        >
                          {line.number}
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
