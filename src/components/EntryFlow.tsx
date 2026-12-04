import React, { useState } from 'react';
import { Sprout, ArrowLeft, Check } from 'lucide-react';

export const MVP_ONBOARDING_OPTIONS = [
  'حاسس إني مضغوط',
  'حاسس إني مش كويس ومش فاهم مالي',
  'محتاج حد يسمعني',
  'عايز أفهم نفسي أكتر',
  'عايز أساعد شخص قريب مني',
  'عايز أتعلم عن الصحة النفسية',
  'مش عارف... بس محتاج حاجة تساعدني',
] as const;

interface WelcomeScreenProps {
  onStartJourney: () => void;
  onOpenAbout: () => void;
  onSkipToHome: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onStartJourney,
  onOpenAbout,
  onSkipToHome,
}) => {
  return (
    <div className="min-h-screen bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] flex flex-col justify-center items-center px-4 py-10 animate-fadeIn">
      <div className="max-w-xl w-full bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-8 sm:p-12 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-center space-y-8">
        <div className="w-16 h-16 rounded-2xl bg-[#8FAF9A]/25 dark:bg-[#355C4A]/40 text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center mx-auto">
          <Sprout className="w-8 h-8" />
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#26332D] dark:text-white text-balance">
            نسمة الحياة
          </h1>
          <p className="text-base sm:text-lg font-medium text-[#355C4A] dark:text-[#A5C3B0]">
            مساحة آمنة تفهمك وتساندك
          </p>
        </div>

        <blockquote className="py-5 px-6 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-base sm:text-lg font-medium leading-relaxed text-[#26332D] dark:text-[#E8EDE9]">
          «كثيرون يعيشون الحياة... ولكن قليلون يستمتعون بها»
        </blockquote>

        <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
          تطبيق عربي للتوعية بالصحة النفسية والاستكشاف الذاتي غير التشخيصي. ليس بديلاً عن الطبيب أو المعالج النفسي.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onStartJourney}
            className="w-full sm:w-auto min-h-[48px] px-8 py-3 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Sprout className="w-4 h-4" />
            <span>ابدأ رحلتك</span>
          </button>

          <button
            type="button"
            onClick={onOpenAbout}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 bg-[#E8DDCC]/70 hover:bg-[#E8DDCC] dark:bg-[#24302A] dark:hover:bg-[#2C3A33] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-sm font-semibold transition-colors whitespace-nowrap"
          >
            عن نسمة الحياة
          </button>
        </div>

        <button
          type="button"
          onClick={onSkipToHome}
          className="text-xs font-medium text-[#54635C] dark:text-[#9BB0A5] hover:text-[#355C4A] dark:hover:text-white underline underline-offset-4 transition-colors"
        >
          الدخول مباشرة إلى الرئيسية
        </button>
      </div>
    </div>
  );
};

interface OnboardingScreenProps {
  initialChoices: string[];
  onComplete: (choices: string[]) => void;
  onBack: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  initialChoices,
  onComplete,
  onBack,
}) => {
  const [selected, setSelected] = useState<string[]>(initialChoices);

  const toggleOption = (choice: string) => {
    setSelected((prev) =>
      prev.includes(choice) ? prev.filter((item) => item !== choice) : [...prev, choice]
    );
  };

  return (
    <div className="min-h-screen bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] flex flex-col justify-center items-center px-4 py-10 animate-fadeIn">
      <div className="max-w-2xl w-full bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-10 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">خلينا نتعرف عليك</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#26332D] dark:text-white text-balance">
            إيه اللي جابك لنسمة الحياة النهارده؟
          </h2>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5]">
            ممكن تختار أكتر من حاجة.
          </p>
        </div>

        <div className="space-y-2.5">
          {MVP_ONBOARDING_OPTIONS.map((opt) => {
            const isActive = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggleOption(opt)}
                className={`w-full min-h-[52px] px-4 py-3 rounded-2xl border text-right flex items-center justify-between gap-3 transition-colors ${
                  isActive
                    ? 'bg-[#8FAF9A]/25 dark:bg-[#355C4A]/40 border-[#355C4A] dark:border-[#8FAF9A] text-[#26332D] dark:text-white font-bold'
                    : 'bg-[#F7F3EA]/70 dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] text-[#26332D] dark:text-[#E8EDE9] hover:border-[#8FAF9A]'
                }`}
              >
                <span className="text-sm">{opt}</span>
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                    isActive
                      ? 'bg-[#355C4A] border-[#355C4A] text-white'
                      : 'border-[#C9BFA9] dark:border-[#3A4A42] bg-white dark:bg-[#1B2420]'
                  }`}
                >
                  {isActive && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed bg-[#F7F3EA] dark:bg-[#121815] p-3.5 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33]">
          ملاحظة: لا يتم تفسير اختياراتك كتشخيص طبي؛ بل تُستخدم فقط لاقتراح محتوى هادئ يناسب اهتماماتك، ويمكنك تعديلها في أي وقت من «حسابي».
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] px-5 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-semibold text-[#54635C] dark:text-[#9BB0A5] hover:text-[#26332D] dark:hover:text-white transition-colors"
          >
            رجوع
          </button>

          <button
            type="button"
            onClick={() => onComplete(selected)}
            className="min-h-[48px] px-8 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-sm font-bold shadow-sm transition-colors flex items-center gap-2"
          >
            <span>متابعة</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
