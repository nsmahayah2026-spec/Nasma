import React, { useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Wind,
  Shield,
  ClipboardList,
  CheckCircle2,
  Download,
  Copy,
  Sprout,
  Share2,
} from 'lucide-react';
import { downloadSerenityCardImage, copySerenityText } from '../utils/shareCard';
import { AppPublicConfig } from '../types/nesma';
import { MVP_ONBOARDING_OPTIONS } from './EntryFlow';

interface LandingShowcaseProps {
  currentChoices: string[];
  publicConfig?: AppPublicConfig;
  onUpdateChoices: (choices: string[]) => void;
  onNavigateApp: (tab: 'home' | 'explore' | 'relaxation' | 'assessments' | 'support' | 'journey') => void;
  onTrackShare?: () => void;
}

const FEATURED_QUOTE = 'كثيرون يعيشون الحياة... ولكن قليلون يستمتعون بها';

export const LandingShowcase: React.FC<LandingShowcaseProps> = ({
  currentChoices,
  publicConfig,
  onUpdateChoices,
  onNavigateApp,
  onTrackShare,
}) => {
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const rawShareBase =
    publicConfig?.publicShareUrl ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  const shareUrl = `${rawShareBase.replace(/\/+$/, '')}/?utm_source=web_share&utm_medium=referral`;

  const toggleChoice = (choice: string) => {
    const exists = currentChoices.includes(choice);
    onUpdateChoices(
      exists ? currentChoices.filter((c) => c !== choice) : [...currentChoices, choice]
    );
  };

  const handleDownloadCard = async () => {
    const ok = await downloadSerenityCardImage('نسمة الحياة · تذكير لطيف', FEATURED_QUOTE);
    if (ok) {
      onTrackShare?.();
      setShareFeedback('تم تنزيل البطاقة كصورة جاهزة للمشاركة');
      setTimeout(() => setShareFeedback(null), 3000);
    }
  };

  const handleCopyQuote = async () => {
    const ok = await copySerenityText(FEATURED_QUOTE);
    if (ok) {
      onTrackShare?.();
      setShareFeedback('تم نسخ العبارة إلى الحافظة');
      setTimeout(() => setShareFeedback(null), 2500);
    }
  };

  const handleShareApp = async () => {
    onTrackShare?.();
    const text =
      'أشاركك مساحة «نسمة الحياة» العربية الهادئة للتوعية النفسية وتمارين التهدئة بدون أحكام أو تشخيص:';
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'نسمة الحياة — مساحة آمنة تفهمك وتساندك',
          text,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy if user dismisses native share sheet
      }
    }
    const ok = await copySerenityText(`${text}\n${shareUrl}`);
    if (ok) {
      setShareFeedback('تم نسخ رابط الدعوة لمشاركته مع من تحب');
      setTimeout(() => setShareFeedback(null), 3000);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. Editorial Hero Section */}
      <section className="rounded-3xl bg-[#355C4A] dark:bg-[#1B2D24] text-[#F7F3EA] p-7 sm:p-10 lg:p-12 shadow-sm border border-[#2C4D3E] dark:border-[#2C3A33]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs text-[#C7DDD0] font-semibold">
              عن نسمة الحياة · التوعية + الاستكشاف + الدعم + التوجيه للخطوة المناسبة
            </p>
            <h2
              className="font-extrabold leading-tight text-balance text-white"
              style={{ fontSize: 'clamp(1.75rem, 3.3vw, 2.85rem)' }}
            >
              مساحة آمنة تفهمك وتساندك، بعيداً عن التعقيد أو الأحكام.
            </h2>
            <p className="text-sm sm:text-base text-[#E6EFE9] leading-relaxed max-w-2xl">
              «نسمة الحياة» تطبيق عربي للتوعية بالصحة النفسية، يساعدك على فهم مشاعرك، ملاحظة العلامات التي تستحق الانتباه، استخدام أدوات بسيطة للتهدئة، ومتابعة رحلتك الشخصية. التطبيق ليس بديلاً عن الطبيب أو المعالج النفسي ولا يقدم تشخيصاً طبياً.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigateApp('home')}
                className="min-h-[48px] px-6 py-3 bg-[#F7F3EA] text-[#26332D] hover:bg-[#E8DDCC] rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <span>الذهاب إلى الرئيسية</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateApp('relaxation')}
                className="min-h-[48px] px-5 py-3 bg-[#264235] hover:bg-[#1E352A] text-[#F7F3EA] border border-[#8FAF9A]/30 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Wind className="w-4 h-4" />
                <span>خد نفس دلوقتي</span>
              </button>
              <button
                type="button"
                onClick={handleShareApp}
                className="min-h-[48px] px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة التطبيق</span>
              </button>
            </div>
          </div>

          {/* Shareable Card Spotlight */}
          <div className="lg:col-span-5 bg-[#284739]/80 dark:bg-[#121815]/70 border border-[#8FAF9A]/25 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#C7DDD0] font-semibold">
              <Sprout className="w-4 h-4" />
              <span>شعار نسمة الحياة</span>
            </div>
            <blockquote className="text-lg sm:text-xl font-bold leading-relaxed text-[#F7F3EA]">
              «{FEATURED_QUOTE}»
            </blockquote>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={handleDownloadCard}
                className="min-h-[44px] px-4 py-2 bg-[#8FAF9A] hover:bg-[#7CA088] text-[#1D2823] rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>حفظ كصورة للمشاركة</span>
              </button>
              <button
                type="button"
                onClick={handleCopyQuote}
                className="min-h-[44px] px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>نسخ</span>
              </button>
            </div>
            {shareFeedback && (
              <p className="text-xs text-[#C7DDD0] font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{shareFeedback}</span>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2. Update Onboarding Choices Directly */}
      <section className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
        <div>
          <h3 className="text-xl font-extrabold text-[#26332D] dark:text-white">
            اهتماماتك الحالية في نسمة الحياة
          </h3>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            يمكنك اختيار أكثر من إجابة في أي وقت؛ لا تُفسّر هذه الاختيارات كتشخيص طبي.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {MVP_ONBOARDING_OPTIONS.map((choice) => {
            const active = currentChoices.includes(choice);
            return (
              <button
                key={choice}
                type="button"
                onClick={() => toggleChoice(choice)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'border-[#355C4A] bg-[#355C4A] text-white'
                    : 'border-[#E8DDCC] dark:border-[#2C3A33] bg-[#F7F3EA]/70 dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] hover:border-[#8FAF9A]'
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Core Pillars */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            <Compass className="w-4 h-4" />
            <span>01. أفهم نفسي</span>
          </div>
          <h4 className="text-base font-bold text-[#26332D] dark:text-white">
            توعية هادئة وأدوات استكشاف يومية
          </h4>
          <p className="text-xs sm:text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            من بوصلة المشاعر وفك العقدة في 15 دقيقة إلى ميزانية الطاقة ومطبخ المزاج، مع حفظ ما يهمك في رحلتك.
          </p>
        </div>

        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            <ClipboardList className="w-4 h-4" />
            <span>02. قيّم حالتك دون تشخيص</span>
          </div>
          <h4 className="text-base font-bold text-[#26332D] dark:text-white">
            ملاحظة التغيرات بهدوء ووعي
          </h4>
          <p className="text-xs sm:text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            أسئلة قصيرة تساعدك تلاحظ حالتك النفسية وتحدد ما إذا كان من المفيد طلب مساعدة متخصصة.
            {publicConfig ? ` في حالات الطوارئ: ${publicConfig.emergencyCountryLabel} (${publicConfig.emergencyHotline}).` : ''}
          </p>
        </div>

        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            <Shield className="w-4 h-4" />
            <span>03. احترام خصوصيتك</span>
          </div>
          <h4 className="text-base font-bold text-[#26332D] dark:text-white">
            تصدير وحذف بياناتك في أي وقت
          </h4>
          <p className="text-xs sm:text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            بياناتك تُحفظ محلياً في جهازك مع خيار المزامنة السحابية المؤمّنة وإمكانية تصديرها أو استيرادها بصيغة JSON وفق القانون 151 لسنة 2020.
          </p>
        </div>
      </section>
    </div>
  );
};
