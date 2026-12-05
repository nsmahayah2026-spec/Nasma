import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Wind,
  Music,
  Heart,
  ShieldCheck,
  CalendarCheck,
  Plus,
  CheckCircle2,
  Download,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Sparkles,
  PhoneCall,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { AppPublicConfig, InnerSafetySummary, ScheduledRelaxation } from '../types/nesma';
import { downloadSerenityCardImage } from '../utils/shareCard';
import { getLocalDateKey } from '../utils/moodHelpers';
import { toDialHref } from '../data/crisisHotlines';
import {
  AmbientNoiseHandle,
  playSoftBreathChime,
  startSoothingAmbientNoise,
} from '../utils/soothingAudio';

interface SerenityCornerProps {
  innerSafetySummaries: InnerSafetySummary[];
  scheduledRelaxation: ScheduledRelaxation[];
  publicConfig?: AppPublicConfig;
  showSpiritualSection?: boolean;
  onSaveSafetySummary: (summary: InnerSafetySummary) => void;
  onAddScheduledRelaxation: (item: ScheduledRelaxation) => void;
  onToggleRelaxationToday: (id: string) => void;
  onSaveMusicNote: (piece: string, feeling: string) => void;
  onRecordPostSessionFeeling: (sessionTitle: string, feeling: string) => void;
}

const BREATHE_PRESETS = [
  {
    id: 'quick_calm',
    title: 'تهدئة سريعة',
    durationLabel: 'دقيقتان',
    durationSeconds: 120,
    subtitle: 'استراحة سريعة لتهدئة نبضك وتخفيف التوتر اللحظي',
    freq: 220,
  },
  {
    id: 'stress_relief',
    title: 'تخفيف التوتر',
    durationLabel: '5 دقائق',
    durationSeconds: 300,
    subtitle: 'إيقاع هادئ يساعد جسمك على فك التشنج والضغط اليومي',
    freq: 196,
  },
  {
    id: 'before_sleep',
    title: 'قبل النوم',
    durationLabel: '10 دقائق',
    durationSeconds: 600,
    subtitle: 'تهيئة لطيفة للعقل والجسم لنوم أهدأ',
    freq: 174,
  },
  {
    id: 'busy_mind',
    title: 'عقلي مزدحم',
    durationLabel: '5 دقائق',
    durationSeconds: 300,
    subtitle: 'توجيه لطيف للتركيز على الحاضر عند كثرة الأفكار',
    freq: 256,
  },
  {
    id: 'spiritual_reflection',
    title: 'تأملات روحية (اختياري)',
    durationLabel: 'اختياري · 5 دقائق',
    durationSeconds: 300,
    subtitle: 'دعم روحي اختياري للتأمل والسكينة والرجاء (غير علاجي)',
    freq: 285,
  },
] as const;

const NATURE_IMAGE_PRESETS = [
  {
    title: 'غابة صنوبر ضبابية',
    prompt: 'A serene and peaceful misty pine forest at dawn, soft morning golden light filtering through trees, calming natural landscape, gentle atmosphere, high resolution photography',
  },
  {
    title: 'بحيرة جبلية هادئة',
    prompt: 'A calm crystal clear mountain lake reflecting snow-capped peaks and serene blue sky, peaceful nature landscape, tranquil water surface, soft lighting',
  },
  {
    title: 'شاطئ هادئ عند الغروب',
    prompt: 'A peaceful tranquil sandy beach at sunset, gentle pastel orange and soft purple sky, calm calming ocean waves softly kissing the shore',
  },
  {
    title: 'حقل لافندر تحت القمر',
    prompt: 'A serene blooming lavender field under a soft moonlight night sky, gentle breeze, peaceful calming night landscape, soothing ambient tones',
  },
];

export const SerenityCorner: React.FC<SerenityCornerProps> = ({
  innerSafetySummaries,
  scheduledRelaxation,
  publicConfig,
  showSpiritualSection = true,
  onSaveSafetySummary,
  onAddScheduledRelaxation,
  onToggleRelaxationToday,
  onSaveMusicNote,
  onRecordPostSessionFeeling,
}) => {
  const visiblePresets = useMemo(
    () =>
      BREATHE_PRESETS.filter(
        (preset) => showSpiritualSection || preset.id !== 'spiritual_reflection'
      ),
    [showSpiritualSection]
  );

  // Audio Session Player (PDF Section 14)
  const [selectedPreset, setSelectedPreset] = useState<(typeof BREATHE_PRESETS)[number]>(
    BREATHE_PRESETS[0]
  );
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [volume, setVolume] = useState(0.4);
  const [showPostCheckin, setShowPostCheckin] = useState(false);
  const [postFeelingSaved, setPostFeelingSaved] = useState<string | null>(null);

  // Visual Nature Image Generation state
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [selectedImagePrompt, setSelectedImagePrompt] = useState(NATURE_IMAGE_PRESETS[0].prompt);

  const handleGenerateNatureImage = async (promptToUse?: string) => {
    const prompt = promptToUse || selectedImagePrompt;
    if (!prompt.trim()) return;
    setIsGeneratingImage(true);
    setImageError(null);
    try {
      const res = await fetch('/api/gemini/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, aspectRatio: '16:9' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'فشل توليد الصورة');
      }
      setGeneratedImageUrl(data.imageUrl);
      showSuccess('تم توليد صورة الطبيعة المريحة بنجاح');
    } catch (err: any) {
      setImageError(err.message || 'حدث خطأ أثناء توليد الصورة');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const noiseHandleRef = useRef<AmbientNoiseHandle | null>(null);

  // Guided Breathing Timer
  const [cadence, setCadence] = useState<'4-7-8' | '4-4-4-4' | 'physiological' | '4-4-4'>('4-7-8');
  const [breathPhase, setBreathPhase] = useState<
    'ready' | 'inhale' | 'topup' | 'hold' | 'exhale' | 'rest'
  >('ready');
  const [breathSeconds, setBreathSeconds] = useState(4);
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [breathRounds, setBreathRounds] = useState(0);
  const [breathChimeEnabled, setBreathChimeEnabled] = useState(false);

  // Music reflection form
  const [musicPiece, setMusicPiece] = useState('');
  const [musicFeeling, setMusicFeeling] = useState('');

  // Stanley-Brown Safety Plan form
  const latestSafety = innerSafetySummaries[0];
  const [triggersText, setTriggersText] = useState(
    latestSafety?.triggers.join('، ') || 'الضغط المتراكم في المهام، قلة النوم'
  );
  const [calmingText, setCalmingText] = useState(
    latestSafety?.calmingActions.join('، ') || '15 دقيقة هدوء بدون هاتف، تمرين تنفس'
  );
  const [safePlacesText, setSafePlacesText] = useState(
    latestSafety?.safePlaces?.join('، ') || 'الجلوس في مكان مفتوح أو مقهى هادئ، المشي في الحديقة'
  );
  const [trustedContact, setTrustedContact] = useState(
    latestSafety?.trustedContact || 'شخص مقرب أثق به'
  );
  const [environmentSafety, setEnvironmentSafety] = useState(
    latestSafety?.environmentSafety || 'إغلاق الشاشات الموترة، الابتعاد عن أي شيء مؤذٍ، البقاء في مكان مريح ومضاء'
  );
  const [reasonsText, setReasonsText] = useState(
    latestSafety?.reasonsForLiving?.join('، ') || 'أشخاص أحبهم، أهداف لم تكتمل، أيامي الهادئة القادمة'
  );

  // Schedule form
  const [scheduleTitle, setScheduleTitle] = useState('');
  const [scheduleTime, setScheduleTime] = useState('20:30');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  useEffect(() => {
    if (!showSpiritualSection && selectedPreset.id === 'spiritual_reflection') {
      setIsAudioPlaying(false);
      noiseHandleRef.current?.stop();
      noiseHandleRef.current = null;
      setSelectedPreset(BREATHE_PRESETS[0]);
      setElapsedSec(0);
    }
  }, [showSpiritualSection, selectedPreset.id]);

  const durations =
    cadence === '4-7-8'
      ? { inhale: 4, hold: 7, exhale: 8, rest: 0 }
      : cadence === '4-4-4-4'
        ? { inhale: 4, hold: 4, exhale: 4, rest: 4 }
        : cadence === 'physiological'
          ? { inhale: 4, hold: 2, exhale: 7, rest: 0 }
          : { inhale: 4, hold: 4, exhale: 4, rest: 0 };

  const stopAmbientAudio = () => {
    noiseHandleRef.current?.stop();
    noiseHandleRef.current = null;
  };

  const startAmbientAudio = (freq: number, vol: number) => {
    stopAmbientAudio();
    const cutoffHz = Math.max(280, Math.min(460, freq + 140));
    noiseHandleRef.current = startSoothingAmbientNoise(vol, cutoffHz);
  };

  useEffect(() => {
    return () => stopAmbientAudio();
  }, []);

  useEffect(() => {
    noiseHandleRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    if (!isAudioPlaying) return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= selectedPreset.durationSeconds) {
          setIsAudioPlaying(false);
          stopAmbientAudio();
          setShowPostCheckin(true);
          return selectedPreset.durationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isAudioPlaying, selectedPreset.durationSeconds]);

  useEffect(() => {
    if (!isBreathingActive) return;
    const timer = setInterval(() => {
      setBreathSeconds((prev) => {
        if (prev > 1) return prev - 1;

        if (cadence === 'physiological') {
          if (breathPhase === 'ready' || breathPhase === 'exhale') {
            if (breathPhase === 'exhale') setBreathRounds((r) => r + 1);
            if (breathChimeEnabled) playSoftBreathChime('inhale');
            setBreathPhase('inhale');
            return durations.inhale;
          }
          if (breathPhase === 'inhale') {
            if (breathChimeEnabled) playSoftBreathChime('hold');
            setBreathPhase('topup');
            return durations.hold;
          }
          if (breathChimeEnabled) playSoftBreathChime('exhale');
          setBreathPhase('exhale');
          return durations.exhale;
        }

        if (cadence === '4-4-4-4') {
          if (breathPhase === 'ready' || breathPhase === 'rest') {
            if (breathPhase === 'rest') setBreathRounds((r) => r + 1);
            if (breathChimeEnabled) playSoftBreathChime('inhale');
            setBreathPhase('inhale');
            return durations.inhale;
          }
          if (breathPhase === 'inhale') {
            if (breathChimeEnabled) playSoftBreathChime('hold');
            setBreathPhase('hold');
            return durations.hold;
          }
          if (breathPhase === 'hold') {
            if (breathChimeEnabled) playSoftBreathChime('exhale');
            setBreathPhase('exhale');
            return durations.exhale;
          }
          if (breathChimeEnabled) playSoftBreathChime('rest');
          setBreathPhase('rest');
          return durations.rest;
        }

        // 4-7-8 or 4-4-4
        if (breathPhase === 'ready' || breathPhase === 'exhale') {
          if (breathPhase === 'exhale') setBreathRounds((r) => r + 1);
          if (breathChimeEnabled) playSoftBreathChime('inhale');
          setBreathPhase('inhale');
          return durations.inhale;
        }
        if (breathPhase === 'inhale') {
          if (breathChimeEnabled) playSoftBreathChime('hold');
          setBreathPhase('hold');
          return durations.hold;
        }
        if (breathChimeEnabled) playSoftBreathChime('exhale');
        setBreathPhase('exhale');
        return durations.exhale;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [
    isBreathingActive,
    cadence,
    breathPhase,
    breathChimeEnabled,
    durations.inhale,
    durations.hold,
    durations.exhale,
    durations.rest,
  ]);

  const showSuccess = (msg: string) => {
    setFeedbackBanner(msg);
    setTimeout(() => setFeedbackBanner(null), 3000);
  };

  const togglePlayPreset = () => {
    if (isAudioPlaying) {
      setIsAudioPlaying(false);
      stopAmbientAudio();
      setShowPostCheckin(true);
    } else {
      if (elapsedSec >= selectedPreset.durationSeconds) {
        setElapsedSec(0);
      }
      setPostFeelingSaved(null);
      setIsAudioPlaying(true);
      startAmbientAudio(selectedPreset.freq, volume);
    }
  };

  const selectPreset = (preset: (typeof BREATHE_PRESETS)[number]) => {
    setIsAudioPlaying(false);
    stopAmbientAudio();
    setSelectedPreset(preset);
    setElapsedSec(0);
    setShowPostCheckin(false);
    setPostFeelingSaved(null);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const todayStr = getLocalDateKey();

  const splitCommaList = (raw: string) =>
    raw
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSaveSafety = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSafetySummary({
      id: `safety_${Date.now()}`,
      title: 'خطة نسمة الحياة الخاصة بي',
      triggers: splitCommaList(triggersText),
      calmingActions: splitCommaList(calmingText),
      safePlaces: splitCommaList(safePlacesText),
      trustedContact: trustedContact.trim(),
      environmentSafety: environmentSafety.trim(),
      reasonsForLiving: splitCommaList(reasonsText),
      updatedAt: new Date().toISOString(),
    });
    showSuccess('تم تحديث خطة الأمان الخاصة بك (وفق نموذج Stanley-Brown)');
  };

  const handleAddSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTitle.trim()) return;
    onAddScheduledRelaxation({
      id: `relax_${Date.now()}`,
      title: scheduleTitle.trim(),
      durationMinutes: 15,
      preferredTime: scheduleTime,
      completedDates: [],
    });
    setScheduleTitle('');
    showSuccess('تمت إضافة جلسة استرخاء مجدولة');
  };

  const handleMusicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!musicPiece.trim() || !musicFeeling.trim()) return;
    onSaveMusicNote(musicPiece.trim(), musicFeeling.trim());
    setMusicPiece('');
    setMusicFeeling('');
    showSuccess('تم حفظ تأملك في رحلتي');
  };

  const progressPct = Math.min(
    100,
    Math.round((elapsedSec / selectedPreset.durationSeconds) * 100)
  );

  return (
    <div className="space-y-8 animate-fadeIn max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">خد نفس...</h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            مش لازم تحل كل حاجة دلوقتي. اختر جلسة تهدئة أو تمرين تنفس هادئ.
          </p>
        </div>
        {feedbackBanner && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
            <CheckCircle2 className="w-4 h-4" />
            <span>{feedbackBanner}</span>
          </div>
        )}
      </div>

      {/* PDF Section 14: 5 Presets + Audio Player + Post-Activity Check-in */}
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            visiblePresets.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
          } gap-2.5`}
        >
          {visiblePresets.map((preset) => {
            const active = selectedPreset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`p-3.5 rounded-2xl border text-right transition-colors space-y-1 ${
                  active
                    ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
                    : 'bg-[#F7F3EA]/70 dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                }`}
              >
                <p className="text-xs font-bold">{preset.title}</p>
                <p
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-[#D7E6DC]' : 'text-[#7D8C84] dark:text-[#9BB0A5]'
                  }`}
                >
                  {preset.durationLabel}
                </p>
              </button>
            );
          })}
        </div>

        {/* Audio Player Bar (Play, Pause, Progress, Duration, Volume) */}
        <div className="p-5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#26332D] dark:text-white">
                {selectedPreset.title} · {selectedPreset.durationLabel}
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                {selectedPreset.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={togglePlayPreset}
              className="min-h-[44px] px-5 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold shadow-sm transition-colors flex items-center justify-center gap-2 shrink-0"
            >
              {isAudioPlaying ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>{elapsedSec > 0 ? 'متابعة الجلسة' : 'تشغيل الجلسة الصوتية'}</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2">
            <div className="h-2 w-full bg-[#E8DDCC] dark:bg-[#24302A] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#355C4A] dark:bg-[#8FAF9A] rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
              <span>
                {formatTimer(elapsedSec)} / {formatTimer(selectedPreset.durationSeconds)}
              </span>

              <label className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-24 accent-[#355C4A]"
                  aria-label="مستوى الصوت"
                />
              </label>
            </div>
          </div>

          {/* Post-activity Question per PDF Section 14 */}
          {(showPostCheckin || elapsedSec > 0) && (
            <div className="pt-4 border-t border-[#E8DDCC] dark:border-[#2C3A33] space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#26332D] dark:text-white">
                  بعد النشاط — إيه إحساسك دلوقتي؟
                </p>
                <span className="text-[11px] text-[#7D8C84]">هذه ليست نتيجة طبية.</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['أفضل', 'زي ما أنا', 'لسه متعب'] as const).map((feeling) => (
                  <button
                    key={feeling}
                    type="button"
                    onClick={() => {
                      setPostFeelingSaved(feeling);
                      onRecordPostSessionFeeling(selectedPreset.title, feeling);
                      showSuccess(`تم تسجيل شعورك بعد الجلسة: ${feeling}`);
                    }}
                    className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      postFeelingSaved === feeling
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                    }`}
                  >
                    {feeling}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Visual Nature Meditation Generator */}
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[#355C4A] dark:text-[#A5C3B0] text-sm font-bold">
              <ImageIcon className="w-5 h-5" />
              <h3>استرخاء بصري — توليد مشهد طبيعي مريح</h3>
            </div>
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
              اختر نمط الطبيعة الهادئ الذي يريح عينيك قبل بدء تمرين التنفس أو التأمل.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {NATURE_IMAGE_PRESETS.map((item) => {
            const active = selectedImagePrompt === item.prompt;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => {
                  setSelectedImagePrompt(item.prompt);
                  handleGenerateNatureImage(item.prompt);
                }}
                disabled={isGeneratingImage}
                className={`p-3.5 rounded-2xl border text-right transition-colors space-y-1 ${
                  active
                    ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
                    : 'bg-[#F7F3EA]/70 dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                }`}
              >
                <p className="text-xs font-bold">{item.title}</p>
                <p className={`text-[11px] line-clamp-1 ${active ? 'text-[#D7E6DC]' : 'text-[#7D8C84]'}`}>
                  تأمل بصري هادئ
                </p>
              </button>
            );
          })}
        </div>

        {generatedImageUrl && (
          <div className="relative rounded-2xl overflow-hidden border border-[#E8DDCC] dark:border-[#2C3A33] bg-black/5 aspect-video flex items-center justify-center">
            <img
              src={generatedImageUrl}
              alt="مشهد طبيعي مريح للتأمل البصري"
              className="w-full h-full object-cover animate-fadeIn"
            />
            <div className="absolute bottom-3 right-3 bg-black/60 backdrop-blur-md text-white text-[11px] px-3 py-1 rounded-xl">
              مشهد طبيعي مخصص للتأمل والسكينة
            </div>
          </div>
        )}

        {imageError && (
          <div className="p-3 rounded-xl bg-[#FBF2F0] dark:bg-rose-950/30 border border-[#E5BFC4] text-xs text-[#7D2B36] dark:text-rose-200">
            {imageError}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <input
            type="text"
            value={selectedImagePrompt}
            onChange={(e) => setSelectedImagePrompt(e.target.value)}
            placeholder="أو اكتب وصفاً خاصاً لمشهد طبيعي مريح..."
            className="w-full sm:flex-1 px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
          />
          <button
            type="button"
            onClick={() => handleGenerateNatureImage()}
            disabled={isGeneratingImage || !selectedImagePrompt.trim()}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow transition-colors flex items-center justify-center gap-2 shrink-0"
          >
            {isGeneratingImage ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري توليد المشهد...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>توليد المشهد البصري</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Breathing Exercise Widget */}
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-center space-y-6">
        <div className="flex flex-wrap justify-center gap-2">
          {[
            { id: '4-7-8', label: 'تنفس التهدئة العميقة (4-7-8)' },
            { id: '4-4-4-4', label: 'تنفس الصندوق (4-4-4-4)' },
            { id: 'physiological', label: 'التنفس الفسيولوجي (4-2-7)' },
            { id: '4-4-4', label: 'تنفس التوازن السريع (4-4-4)' },
          ].map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => {
                setIsBreathingActive(false);
                setBreathPhase('ready');
                setCadence(mode.id as typeof cadence);
                setBreathSeconds(4);
              }}
              className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                cadence === mode.id
                  ? 'bg-[#355C4A] text-white border-[#355C4A]'
                  : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="relative w-52 h-52 mx-auto flex items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full bg-[#8FAF9A]/30 dark:bg-[#8FAF9A]/15 transition-transform duration-1000 ${
              isBreathingActive && (breathPhase === 'inhale' || breathPhase === 'topup')
                ? 'scale-115'
                : isBreathingActive && breathPhase === 'hold'
                  ? 'scale-110'
                  : 'scale-95'
            }`}
          />
          <div className="relative z-10 w-40 h-40 rounded-full bg-[#355C4A] text-white flex flex-col items-center justify-center shadow-lg px-3">
            <span className="text-xs text-[#D7E6DC] font-medium">
              {breathPhase === 'ready' && 'استعد للتنفس'}
              {breathPhase === 'inhale' && 'شهيق ببطء'}
              {breathPhase === 'topup' && 'شهقة إضافية سريعة'}
              {breathPhase === 'hold' && 'احتفظ بالنفس'}
              {breathPhase === 'exhale' && 'زفير هادئ'}
              {breathPhase === 'rest' && 'راحة هادئة'}
            </span>
            <span className="text-4xl font-extrabold mt-1 tabular-nums">
              {isBreathingActive ? breathSeconds : durations.inhale}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isBreathingActive ? (
            <button
              type="button"
              onClick={() => {
                if (breathChimeEnabled) playSoftBreathChime('inhale');
                setIsBreathingActive(true);
                setBreathPhase('inhale');
                setBreathSeconds(durations.inhale);
              }}
              className="min-h-[44px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2"
            >
              <Wind className="w-4 h-4" />
              <span>ابدأ تمرين التنفس</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsBreathingActive(false);
                setBreathPhase('ready');
              }}
              className="min-h-[44px] px-6 py-2.5 bg-[#9B3B48] hover:bg-[#822F3A] text-white rounded-xl text-sm font-bold shadow-sm transition-colors"
            >
              إيقاف التمرين
            </button>
          )}

          <button
            type="button"
            onClick={() => setBreathChimeEnabled((prev) => !prev)}
            className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              breathChimeEnabled
                ? 'border-[#355C4A] bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0]'
                : 'border-[#E8DDCC] dark:border-[#2C3A33] text-[#54635C] dark:text-[#9BB0A5]'
            }`}
          >
            {breathChimeEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>نغمة الانتقال الهادئة</span>
          </button>
        </div>

        <p className="text-xs text-[#7D8C84] dark:text-[#9BB0A5] tabular-nums">
          الدورات المكتملة: <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0]">{breathRounds}</span>
        </p>
      </div>

      {/* Inner Safety Plan & Scheduled Relaxation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveSafety}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#355C4A] dark:text-[#A5C3B0] text-sm font-bold">
              <ShieldCheck className="w-5 h-5" />
              <h3>خطتي الشخصية لحماية الاستقرار</h3>
            </div>
            <span className="text-[11px] font-semibold text-[#7D8C84]">Stanley-Brown</span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9]">
              1. مؤشرات الضغط المبكرة (افصل بفاصلة):
            </label>
            <input
              type="text"
              value={triggersText}
              onChange={(e) => setTriggersText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9]">
              2. خطوات التهدئة الداخلية التي تناسبني:
            </label>
            <input
              type="text"
              value={calmingText}
              onChange={(e) => setCalmingText(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9]">
              3. أماكن آمنة أو اجتماعية للتشتيت الإيجابي:
            </label>
            <input
              type="text"
              value={safePlacesText}
              onChange={(e) => setSafePlacesText(e.target.value)}
              placeholder="مثال: الجلوس في غرفة المعيشة، زيارة صديق، المشي في حديقة"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9]">
              4. جهة تواصل موثوقة وقت الحاجة:
            </label>
            <input
              type="text"
              value={trustedContact}
              onChange={(e) => setTrustedContact(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9]">
              5. تأمين المحيط وقت الأزمة:
            </label>
            <input
              type="text"
              value={environmentSafety}
              onChange={(e) => setEnvironmentSafety(e.target.value)}
              placeholder="مثال: الابتعاد عن المثيرات أو الأدوات المؤذية، الجلوس مع الأهل"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9]">
              6. مراسي الأمل وأسباب الاستمرار المهمة لي:
            </label>
            <input
              type="text"
              value={reasonsText}
              onChange={(e) => setReasonsText(e.target.value)}
              placeholder="مثال: أسرتي، أحلام لم أحققها بعد، أثر لطيف أتركه"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold transition-colors"
          >
            حفظ وتحديث خطتي الخاصة
          </button>

          <div className="p-3.5 rounded-2xl bg-[#FBF2F0] dark:bg-rose-950/25 border border-[#E5BFC4] dark:border-rose-900 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#7D2B36] dark:text-rose-200 font-semibold">
              عند اشتداد الأزمة، تواصل فوراً مع مختص أو خط الطوارئ:
            </span>
            <a
              href={toDialHref(publicConfig?.emergencyHotline || '16328')}
              className="px-3.5 py-1.5 rounded-xl bg-[#9B3B48] hover:bg-[#7D2B36] text-white font-bold inline-flex items-center gap-1.5 tabular-nums"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>اتصال: {publicConfig?.emergencyHotline || '16328'}</span>
            </a>
          </div>
        </form>

        {/* Scheduled Relaxation */}
        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-[#355C4A] dark:text-[#A5C3B0] text-sm font-bold">
            <CalendarCheck className="w-5 h-5" />
            <h3>مواعيد الراحة المجدولة</h3>
          </div>

          <form onSubmit={handleAddSchedule} className="flex gap-2">
            <input
              type="text"
              value={scheduleTitle}
              onChange={(e) => setScheduleTitle(e.target.value)}
              placeholder="مثال: 15 دقيقة هدوء بدون هاتف..."
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
            />
            <input
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs tabular-nums"
            />
            <button
              type="submit"
              disabled={!scheduleTitle.trim()}
              className="min-w-[44px] min-h-[44px] bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl flex items-center justify-center"
              aria-label="إضافة موعد استرخاء"
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <div className="space-y-2.5">
            {scheduledRelaxation.length === 0 ? (
              <p className="text-xs text-[#7D8C84] py-4 text-center">
                لسه مفيش مواعيد مجدولة. أضف وقتاً هادئاً لنفسك اليوم.
              </p>
            ) : (
              scheduledRelaxation.map((item) => {
                const doneToday = item.completedDates.includes(todayStr);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleRelaxationToday(item.id)}
                    className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-right flex items-center justify-between transition-colors ${
                      doneToday
                        ? 'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#C5DACD] dark:border-[#2F4E3F]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          doneToday
                            ? 'line-through text-[#7D8C84]'
                            : 'text-[#26332D] dark:text-[#E8EDE9]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#7D8C84] tabular-nums">
                        {item.preferredTime} · {item.durationMinutes} دقيقة
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        doneToday ? 'text-[#355C4A] dark:text-[#A5C3B0]' : 'text-[#7D8C84]'
                      }`}
                    >
                      {doneToday ? 'تم اليوم' : 'تسجيل إنجاز'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Music Reflection & Serenity Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form
          onSubmit={handleMusicSubmit}
          className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-3"
        >
          <div className="flex items-center gap-2 text-[#355C4A] dark:text-[#A5C3B0] text-xs font-bold">
            <Music className="w-4 h-4" />
            <span>سجل تأملك الموسيقي</span>
          </div>
          <input
            type="text"
            value={musicPiece}
            onChange={(e) => setMusicPiece(e.target.value)}
            placeholder="اسم المقطوعة أو الصوت الهادئ..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
          />
          <input
            type="text"
            value={musicFeeling}
            onChange={(e) => setMusicFeeling(e.target.value)}
            placeholder="بماذا شعرت أثناء الاستماع؟ (مثال: سكينة وهدوء تام)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs"
          />
          <button
            type="submit"
            disabled={!musicPiece.trim() || !musicFeeling.trim()}
            className="min-h-[44px] px-4 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl text-xs font-bold"
          >
            حفظ التأمل في رحلتي
          </button>
        </form>

        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-3 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-[#355C4A] dark:text-[#A5C3B0] text-xs font-bold">
            <Heart className="w-4 h-4" />
            <span>بطاقة سكينة · رحمة النفس</span>
          </div>
          <p className="text-xs sm:text-sm text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
            «لستَ مطالباً بأن تكون كل شيء لكل الناس، ولا بأن تصلح كل ما انكسر في يوم واحد. يكفي أن تكون رحيماً بقلبك الآن.»
          </p>
          <div className="pt-1 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = await downloadSerenityCardImage(
                  'نسمة الحياة · رحمة النفس',
                  'لستَ مطالباً بأن تكون كل شيء لكل الناس، ولا بأن تصلح كل ما انكسر في يوم واحد. يكفي أن تكون رحيماً بقلبك الآن.'
                );
                if (ok) showSuccess('تم حفظ بطاقة السكينة كصورة للمشاركة');
              }}
              className="min-h-[40px] px-4 py-2 border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>حفظ كصورة للمشاركة</span>
            </button>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#7D8C84]">
              <Sparkles className="w-3.5 h-3.5" />
              تذكرة غير علاجية
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
