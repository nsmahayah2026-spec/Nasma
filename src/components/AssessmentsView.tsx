import React, { useMemo, useState } from 'react';
import {
  Award,
  AlertTriangle,
  CheckCircle2,
  X,
  ClipboardList,
  Printer,
  ShieldAlert,
  Lock,
  PhoneCall,
  ChevronDown,
  ChevronUp,
  Sun,
  Gauge,
} from 'lucide-react';
import { AppPublicConfig, Assessment } from '../types/nesma';
import { formatArabicDate } from '../utils/moodHelpers';
import { ARAB_CRISIS_HOTLINES, toDialHref } from '../data/crisisHotlines';

interface AssessmentsViewProps {
  assessments: Assessment[];
  userId: string;
  publicConfig?: AppPublicConfig;
  onSaveAssessment: (assessment: Assessment) => void;
  onNavigateSupport: () => void;
  onNavigateBreathe: () => void;
}

type ActiveTestType = 'none' | 'initial' | 'gad7' | 'who5' | 'pss4';

const GAD7_QUESTIONS = [
  { id: '1', text: 'الشعور بالتوتر، القلق، أو على حافة نفاذ الصبر' },
  { id: '2', text: 'عدم القدرة على إيقاف القلق أو السيطرة عليه' },
  { id: '3', text: 'القلق المفرط بشأن أمور مختلفة' },
  { id: '4', text: 'صعوبة في الاسترخاء' },
  { id: '5', text: 'التململ لدرجة صعوبة الجلوس بهدوء' },
  { id: '6', text: 'سرعة الغضب أو الانزعاج بسهولة' },
  { id: '7', text: 'الشعور بالخوف وكأن شيئاً سيئاً قد يحدث' },
];

const INITIAL_CHECK_QUESTIONS = [
  { id: 'q1_mood', text: 'المزاج: انخفاض المزاج أو الشعور بالحزن خلال الأيام الماضية' },
  { id: 'q2_energy', text: 'الطاقة: انخفاض الطاقة أو الشعور بالإجهاد المستمر' },
  { id: 'q3_enjoyment', text: 'الاهتمام والاستمتاع: قلة الاستمتاع بالأنشطة المعتادة' },
  { id: 'q4_sleep', text: 'النوم: اضطرابات النوم (أرق أو نوم متقطع أو زائد)' },
  { id: 'q5_focus', text: 'التركيز: صعوبة التركيز أو اتخاذ القرارات اليومية' },
  { id: 'q6_stress', text: 'الضغط: الشعور بالضغط النفسي أو العبء الزائد' },
  { id: 'q7_emotions', text: 'المشاعر: تقلب المشاعر أو الشعور بضيق داخلي متكرر' },
  { id: 'q8_relations', text: 'العلاقات: صعوبة التواصل أو الانسحاب من العلاقات' },
  { id: 'q9_daily', text: 'المهام اليومية: تأثر القدرة على القيام بالمهام والمسؤوليات اليومية' },
];

const WHO5_QUESTIONS = [
  { id: 'w1', text: 'شعرت بالبهجة وروح معنوية طيبة' },
  { id: 'w2', text: 'شعرت بالهدوء والاسترخاء' },
  { id: 'w3', text: 'شعرت بالنشاط والحيوية' },
  { id: 'w4', text: 'استيقظت وأنا أشعر بالانتعاش والراحة' },
  { id: 'w5', text: 'كان يومي مليئاً بأمور تثير اهتمامي' },
];

const PSS4_QUESTIONS = [
  {
    id: 'p1',
    text: 'كم مرة شعرت بأنك غير قادر على التحكم في الأمور المهمة في حياتك؟',
    reverse: false,
  },
  {
    id: 'p2',
    text: 'كم مرة شعرت بالثقة في قدرتك على التعامل مع مشكلاتك الشخصية؟',
    reverse: true,
  },
  {
    id: 'p3',
    text: 'كم مرة شعرت بأن الأمور تسير لصالحك وفي اتجاهك؟',
    reverse: true,
  },
  {
    id: 'p4',
    text: 'كم مرة شعرت بأن الصعوبات تتراكم لدرجة لا تستطيع التغلب عليها؟',
    reverse: false,
  },
];

const FREQUENCY_OPTIONS = [
  { val: 0, label: 'أبداً (0)' },
  { val: 1, label: 'لأيام قليلة (1)' },
  { val: 2, label: 'أكثر من نصف الأيام (2)' },
  { val: 3, label: 'تقريباً كل يوم (3)' },
];

const WHO5_OPTIONS = [
  { val: 5, label: 'طوال الوقت (5)' },
  { val: 4, label: 'معظم الوقت (4)' },
  { val: 3, label: 'أكثر من نصف الوقت (3)' },
  { val: 2, label: 'أقل من نصف الوقت (2)' },
  { val: 1, label: 'في بعض الأوقات (1)' },
  { val: 0, label: 'لم يحدث أبداً (0)' },
];

const PSS4_OPTIONS = [
  { val: 0, label: 'أبداً (0)' },
  { val: 1, label: 'نادراً (1)' },
  { val: 2, label: 'أحياناً (2)' },
  { val: 3, label: 'غالباً (3)' },
  { val: 4, label: 'كثيراً جداً (4)' },
];

export const AssessmentsView: React.FC<AssessmentsViewProps> = ({
  assessments,
  userId,
  publicConfig,
  onSaveAssessment,
  onNavigateSupport,
  onNavigateBreathe,
}) => {
  const [activeTest, setActiveTest] = useState<ActiveTestType>('none');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showAllHotlines, setShowAllHotlines] = useState(false);

  const openAssessment = (type: Exclude<ActiveTestType, 'none'>) => {
    setValidationError(null);
    setAnswers({});
    setActiveTest(type);
  };

  const activeConfig = useMemo(() => {
    if (activeTest === 'gad7') {
      return {
        title: 'مقياس القلق العام (GAD-7)',
        timeframe: 'على مدار الأسبوعين الماضيين، كم مرة لاحظت ما يلي؟',
        questions: GAD7_QUESTIONS.map((q) => ({ ...q, reverse: false })),
        options: FREQUENCY_OPTIONS,
        maxScore: 21,
      };
    }
    if (activeTest === 'who5') {
      return {
        title: 'مؤشر الرفاهية النفسية (WHO-5)',
        timeframe: 'خلال الأسبوعين الماضيين، أي عبارة تصف شعورك بأقرب شكل؟',
        questions: WHO5_QUESTIONS.map((q) => ({ ...q, reverse: false })),
        options: WHO5_OPTIONS,
        maxScore: 25,
      };
    }
    if (activeTest === 'pss4') {
      return {
        title: 'مقياس التوتر المدرك القصير (PSS-4)',
        timeframe: 'خلال الشهر الماضي، كم مرة راودتك المشاعر أو الأفكار التالية؟',
        questions: PSS4_QUESTIONS,
        options: PSS4_OPTIONS,
        maxScore: 16,
      };
    }
    return {
      title: 'التقييم المبدئي الخاص بنسمة الحياة',
      timeframe: 'على مدار الأسبوعين الماضيين، كم مرة لاحظت ما يلي؟',
      questions: INITIAL_CHECK_QUESTIONS.map((q) => ({ ...q, reverse: false })),
      options: FREQUENCY_OPTIONS,
      maxScore: 27,
    };
  }, [activeTest]);

  const answeredCount = activeConfig.questions.filter((q) => answers[q.id] !== undefined).length;

  const currentTotal = activeConfig.questions.reduce((sum, q) => {
    const raw = answers[q.id];
    if (raw === undefined) return sum;
    return sum + (q.reverse ? 4 - raw : raw);
  }, 0);

  const handleSaveActiveTest = () => {
    const missing = activeConfig.questions.filter((q) => answers[q.id] === undefined);
    if (missing.length > 0) {
      setValidationError(
        `يرجى الإجابة على جميع البنود الـ ${activeConfig.questions.length} للحصول على قراءة دقيقة (متبقٍ ${missing.length}).`
      );
      return;
    }

    const score = currentTotal;
    const now = new Date().toISOString();
    let resultTitle = '';
    let resultText = '';
    let recommendation = '';
    let safetyFlagTriggered = false;
    let assessmentType = 'initial_check';
    let instrumentVersion = 'v1.0-MVP';

    if (activeTest === 'gad7') {
      assessmentType = 'gad7';
      instrumentVersion = 'GAD-7';
      safetyFlagTriggered = score >= 15;
      if (score <= 4) {
        resultTitle = 'مؤشرات قلق بسيطة جداً (0 - 4)';
        resultText = 'النتيجة تشير إلى هدوء نسبي، وهذا ليس تشخيصاً طبياً.';
        recommendation = 'استمر في ممارسة عادات التهدئة وتنظيم النوم.';
      } else if (score <= 9) {
        resultTitle = 'مؤشرات توتر خفيفة (5 - 9)';
        resultText = 'بعض التوتر العابر الذي قد يرافق أيام الضغط.';
        recommendation = 'تمارين التنفس السريعة وتقسيم المهام قد تساعدك على استعادة الهدوء.';
      } else if (score <= 14) {
        resultTitle = 'مؤشرات تستحق الانتباه (10 - 14)';
        resultText =
          'إجاباتك تشير إلى وجود بعض الأمور التي قد تستحق مزيداً من الانتباه. يمكنك استكشاف المحتوى المناسب أو التفكير في طلب دعم متخصص إذا استمر الأمر أو أثّر على حياتك.';
        recommendation = 'خصص وقتاً للراحة، أو أرسل طلب دعم، أو فكّر في استشارة مختص.';
      } else {
        resultTitle = 'مؤشرات مرتفعة تستحق رعاية متخصصة (15 - 21)';
        resultText =
          'النتيجة تشير إلى ضغط وتوتر ملحوظ يستحق الانتباه. هذا الفحص ليس تشخيصاً، والنتيجة تحتاج إلى تفسير مناسب من متخصص.';
        recommendation = 'نوصي بالتفكير في استشارة طبيب أو أخصائي نفسي للمتابعة الدقيقة.';
      }
    } else if (activeTest === 'who5') {
      assessmentType = 'who5';
      instrumentVersion = 'WHO-5';
      const pct = score * 4;
      safetyFlagTriggered = score <= 7;
      if (score >= 16) {
        resultTitle = `مؤشر رفاهية وحيوية جيد (${pct}%)`;
        resultText =
          'النتيجة تعكس حضوراً جيداً للهدوء والنشاط اليومي خلال الأسبوعين الماضيين. هذا المقياس لمتابعة الرفاهية العامة وليس تشخيصاً طبياً.';
        recommendation = 'حافظ على روتين النوم والأنشطة التي تمنحك معنى وطاقة لطيفة.';
      } else if (score >= 13) {
        resultTitle = `مؤشر رفاهية معتدل (${pct}%)`;
        resultText =
          'مستوى متوسط من الحيوية والارتياح مع بعض التذبذب الطبيعي. استمر في ملاحظة ما يرفع طاقتك.';
        recommendation = 'جرّب جدولة لحظات راحة قصيرة في «خد نفس» أو تصفح أدوات الطاقة.';
      } else if (score >= 8) {
        resultTitle = `انخفاض نسبي في الرفاهية والحيوية (${pct}%)`;
        resultText =
          'المؤشر يعكس إرهاقاً أو قلة استمتاع خلال الفترة الأخيرة، وقد يستفيد يومك من دعم إضافي أو تخفيف للأعباء.';
        recommendation = 'خصص وقتاً للتهدئة والراحة، وفكّر في التحدث مع شخص موثوق أو مختص.';
      } else {
        resultTitle = `انخفاض ملحوظ في الرفاهية والحيوية (${pct}%)`;
        resultText =
          'إجاباتك تشير إلى انخفاض واضح في الطاقة والانشراح خلال الأسبوعين الماضيين. هذا ليس تشخيصاً طبياً، ولكنه إشارة مهمة لطلب المساندة.';
        recommendation = 'نوصي بالتفكير في استشارة مختص نفسي أو استخدام خيار «محتاج أتكلم».';
      }
    } else if (activeTest === 'pss4') {
      assessmentType = 'pss4';
      instrumentVersion = 'PSS-4';
      safetyFlagTriggered = score >= 12;
      if (score <= 5) {
        resultTitle = 'مستوى توتر مدرك منخفض (0 - 5)';
        resultText =
          'تشير إجاباتك إلى شعور جيد بالقدرة على التكيف مع ضغوط الشهر الماضي. هذا التقييم غير تشخيصي.';
        recommendation = 'حافظ على توازنك وتدرب على تمارين التنفس كوقاية يومية لطيفة.';
      } else if (score <= 10) {
        resultTitle = 'مستوى توتر مدرك متوسط (6 - 10)';
        resultText =
          'بعض الضغوط تجعل الشعور بالسيطرة أقل أحياناً. من المفيد تقسيم المهام ومنح نفسك فترات راحة.';
        recommendation = 'استخدم أداة «فك العقدة» أو جلسات «تخفيف التوتر» في ركن خد نفس.';
      } else {
        resultTitle = 'مستوى توتر مدرك مرتفع (11 - 16)';
        resultText =
          'إجاباتك تشير إلى عبء ضغوط مرتفع يستحق الانتباه والرعاية. هذا المقياس ليس تشخيصاً بل دعوة للرفق بنفسك.';
        recommendation = 'لا تحمل العبء وحدك؛ تواصل مع «محتاج أتكلم» أو فكّر في دعم مختص.';
      }
    } else {
      assessmentType = 'initial_check';
      instrumentVersion = 'v1.0-MVP';
      safetyFlagTriggered = score >= 18;
      if (score <= 7) {
        resultTitle = 'حالة مستقرة ومتوازنة';
        resultText =
          'إجاباتك تشير إلى توازن جيد حالياً. تذكر أن هذا التقييم ليس تشخيصاً طبياً بل وسيلة لملاحظة نفسك.';
        recommendation = 'حافظ على لحظات الهدوء اليومية واستكشف محتوى الوعي الذاتي.';
      } else if (score <= 15) {
        resultTitle = 'بعض التغيرات التي تستحق اللطف مع النفس';
        resultText =
          'إجاباتك تشير إلى وجود بعض الضغوط أو التغيرات البسيطة التي قد تستحق مزيداً من الانتباه وتخصيص وقت للراحة.';
        recommendation = 'جرّب تمارين «خد نفس» أو تصفح مواضيع إدارة الضغط والنوم.';
      } else {
        resultTitle = 'مؤشرات تستحق الانتباه وطلب الدعم';
        resultText =
          'إجاباتك تشير إلى وجود بعض الأمور التي قد تستحق مزيداً من الانتباه. يمكنك استكشاف المحتوى المناسب أو التفكير في طلب دعم متخصص إذا استمر الأمر أو أثّر على حياتك.';
        recommendation = 'فكّر في التواصل مع مختص نفسي أو استخدام خيار «محتاج أتكلم».';
      }
    }

    onSaveAssessment({
      id: `assess_${Date.now()}`,
      userId,
      assessmentType,
      assessmentTitle: activeConfig.title,
      instrumentVersion,
      answers: { ...answers },
      score,
      maxScore: activeConfig.maxScore,
      resultTitle,
      resultText,
      recommendation,
      createdAt: now,
      safetyFlagTriggered,
      version: 1,
      updatedAt: now,
    });

    setValidationError(null);
    setActiveTest('none');
  };

  // Evaluate Safety Flag based on the MOST RECENT assessment of each scale
  const { hasActiveSafetyFlag, hasResolvedHistoricalFlag } = useMemo(() => {
    const sorted = [...assessments].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const latestByType = new Map<string, Assessment>();
    for (const item of sorted) {
      if (!latestByType.has(item.assessmentType)) {
        latestByType.set(item.assessmentType, item);
      }
    }
    const activeFlag = Array.from(latestByType.values()).some((a) => Boolean(a.safetyFlagTriggered));
    const anyHistorical = sorted.some((a) => Boolean(a.safetyFlagTriggered));
    return {
      hasActiveSafetyFlag: activeFlag,
      hasResolvedHistoricalFlag: !activeFlag && anyHistorical,
    };
  }, [assessments]);

  const primaryHotline = publicConfig?.emergencyHotline || '16328';
  const primaryHotlineLabel =
    publicConfig?.emergencyCountryLabel || 'الخط الساخن للأمانة العامة للصحة النفسية في مصر';

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">
            خد خطوة لفهم نفسك
          </h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            اختار التقييم المناسب ليك · هذا التقييم ليس تشخيصاً طبياً ولا يغني عن التقييم المتخصص.
          </p>
        </div>

        {activeTest === 'none' && (
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-4 py-2 bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 self-start sm:self-auto"
          >
            <Printer className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
            <span>طباعة ملخص رحلتي</span>
          </button>
        )}
      </div>

      {/* Mandatory Safety Flag Card (Active based on latest assessment per scale) */}
      {hasActiveSafetyFlag && activeTest === 'none' && (
        <div className="rounded-3xl p-5 sm:p-6 bg-[#FBF2F0] dark:bg-rose-950/30 border border-[#E5BFC4] dark:border-rose-900 space-y-3.5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#9B3B48] dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-sm font-extrabold text-[#7D2B36] dark:text-rose-200">
                مسار الأمان النفسي (Safety Flag) — لست وحدك
              </h3>
              <p className="text-xs text-[#5E3A3F] dark:text-rose-200/90 leading-relaxed">
                أحدث تقييم مسجّل لك يشير إلى مستوى ضغط أو انخفاض ملحوظ في الحيوية يستحق رعاية متخصصة. <strong>تطبيق نسمة الحياة لا يمثل خدمة طوارئ طبية أو علاجية.</strong> إذا كنت تشعر بأزمة حادة أو بأي أفكار لإيذاء النفس، يرجى التوجه فوراً لأقرب مستشفى أو الاتصال مباشرة بخط المساندة ({primaryHotlineLabel}).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={toDialHref(primaryHotline)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#9B3B48] hover:bg-[#7D2B36] text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-4 h-4" />
              <span className="tabular-nums">اتصال مباشر: {primaryHotline}</span>
            </a>

            <button
              type="button"
              onClick={onNavigateBreathe}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold transition-colors"
            >
              خد نفس وخطة السلامة
            </button>

            <button
              type="button"
              onClick={onNavigateSupport}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-white dark:bg-[#1B2420] border border-[#E5BFC4] dark:border-rose-800 text-[#7D2B36] dark:text-rose-200 text-xs font-semibold transition-colors"
            >
              محتاج أتكلم (إرسال طلب دعم)
            </button>

            <button
              type="button"
              onClick={() => setShowAllHotlines((prev) => !prev)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E5BFC4] dark:border-rose-800 text-[#7D2B36] dark:text-rose-200 text-xs font-semibold inline-flex items-center gap-1"
            >
              <span>أرقام دول عربية أخرى</span>
              {showAllHotlines ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {showAllHotlines && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-[#E5BFC4]/70 dark:border-rose-900">
              {ARAB_CRISIS_HOTLINES.map((line) => (
                <div
                  key={`${line.country}_${line.number}`}
                  className="p-3 rounded-2xl bg-white/80 dark:bg-[#1B2420] border border-[#E5BFC4]/70 dark:border-rose-900 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#26332D] dark:text-white">{line.country}</p>
                    <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">{line.service}</p>
                  </div>
                  <a
                    href={toDialHref(line.number)}
                    className="px-3 py-1.5 rounded-lg bg-[#9B3B48] text-white font-bold tabular-nums shrink-0 hover:bg-[#7D2B36]"
                  >
                    {line.number}
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Supportive calm notice if older assessment flagged high distress, but latest assessment improved */}
      {hasResolvedHistoricalFlag && activeTest === 'none' && (
        <div className="rounded-2xl p-4 bg-[#E7F0EA]/70 dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#355C4A] dark:text-[#A5C3B0] shrink-0 mt-0.5" />
            <p className="text-[#26332D] dark:text-[#E8EDE9] leading-relaxed">
              مؤشرات آخر تقييم لك أهدأ من فترة سابقة؛ استمر في رعاية نفسك بلطف. أرقام المساندة تظل متاحة لك في أي وقت.
            </p>
          </div>
          <a
            href={toDialHref(primaryHotline)}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FDFBF7] dark:bg-[#121815] border border-[#C5DACD] dark:border-[#2F4E3F] text-[#355C4A] dark:text-[#A5C3B0] font-bold inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span className="tabular-nums">مساندة سريعة: {primaryHotline}</span>
          </a>
        </div>
      )}

      {/* Assessment Selection Cards when idle */}
      {activeTest === 'none' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Option 1: Nesma Initial Check */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                <ClipboardList className="w-4 h-4" />
                <span>فحص شامل · 9 مؤشرات</span>
              </div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                التقييم المبدئي
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                أسئلة قصيرة لملاحظة حالتك العامة (المزاج، الطاقة، النوم، التركيز، الضغط، العلاقات).
              </p>
              <p className="text-[11px] font-medium text-[#7D8C84] dark:text-[#6E8278]">
                ملاحظة: هذا التقييم ليس تشخيصاً طبياً.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAssessment('initial')}
              className="w-full min-h-[44px] px-4 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold transition-colors"
            >
              ابدأ التقييم المبدئي
            </button>
          </div>

          {/* Option 2: WHO-5 Well-Being Index */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                <Sun className="w-4 h-4" />
                <span>مقياس منظمة الصحة العالمية · 5 بنود</span>
              </div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                مؤشر الرفاهية النفسية (WHO-5)
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                يركز على الجانب الإيجابي لحيويتك، هدوئك، ونشاطك النفسي خلال الأسبوعين الماضيين.
              </p>
              <p className="text-[11px] font-medium text-[#7D8C84] dark:text-[#6E8278]">
                أداة متابعة عالمية غير تشخيصية للرفاهية النفسية.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAssessment('who5')}
              className="w-full min-h-[44px] px-4 py-2.5 bg-[#8FAF9A]/25 hover:bg-[#8FAF9A]/40 dark:bg-[#24302A] dark:hover:bg-[#2C3A33] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-bold transition-colors"
            >
              قياس الرفاهية (WHO-5)
            </button>
          </div>

          {/* Option 3: GAD-7 */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                <Award className="w-4 h-4" />
                <span>استبيان معياري · 7 بنود</span>
              </div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                مقياس القلق العام (GAD-7)
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                استبيان معتمد لملاحظة مؤشرات القلق والتوتر خلال الأسبوعين الماضيين.
              </p>
              <p className="text-[11px] font-medium text-[#7D8C84] dark:text-[#6E8278]">
                النتيجة تحتاج إلى تفسير مناسب ولا تغني عن التقييم المتخصص.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAssessment('gad7')}
              className="w-full min-h-[44px] px-4 py-2.5 bg-[#8FAF9A]/25 hover:bg-[#8FAF9A]/40 dark:bg-[#24302A] dark:hover:bg-[#2C3A33] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-bold transition-colors"
            >
              إجراء مقياس GAD-7
            </button>
          </div>

          {/* Option 4: PSS-4 Perceived Stress */}
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                <Gauge className="w-4 h-4" />
                <span>استبيان سريع · 4 بنود</span>
              </div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                مقياس التوتر المدرك (PSS-4)
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                يقيس درجة إحساسك بضغوط الحياة والقدرة على التكيف معها خلال الشهر الماضي.
              </p>
              <p className="text-[11px] font-medium text-[#7D8C84] dark:text-[#6E8278]">
                مفيد لمتابعة أثر الضغوط اليومية عبر الزمن دون تشخيص.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAssessment('pss4')}
              className="w-full min-h-[44px] px-4 py-2.5 bg-[#8FAF9A]/25 hover:bg-[#8FAF9A]/40 dark:bg-[#24302A] dark:hover:bg-[#2C3A33] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-bold transition-colors"
            >
              إجراء مقياس PSS-4
            </button>
          </div>

          {/* PHQ-9 Governance Notice per PDF Section 11 */}
          <div className="bg-[#F7F3EA] dark:bg-[#161D19] rounded-3xl p-6 border border-dashed border-[#C9BFA9] dark:border-[#2C3A33] flex flex-col justify-between space-y-4 md:col-span-2 lg:col-span-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#5A5448] dark:text-[#9BB0A5]">
                <Lock className="w-4 h-4" />
                <span>قيد المراجعة التخصصية · البند 11</span>
              </div>
              <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                فحص أعراض الاكتئاب (PHQ-9)
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                وفق معايير السلامة في وثيقة نسمة الحياة، لا يُفعّل فحص PHQ-9 إلا بعد اعتماد النسخة المرخصة ومراجعة مختص نفسي ومسؤول قانوني لمسار الأمان الخاص بسؤال إيذاء النفس.
              </p>
            </div>
            <span className="inline-block text-[11px] font-semibold text-[#7D8C84] dark:text-[#6E8278]">
              الحالة: ينتظر اعتماد المختص قبل الإطلاق
            </span>
          </div>
        </div>
      )}

      {/* Active Assessment Runner */}
      {activeTest !== 'none' ? (
        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#26332D] dark:text-white">
                {activeConfig.title}
              </h3>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                {activeConfig.timeframe} · تمت الإجابة على{' '}
                <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
                  {answeredCount} / {activeConfig.questions.length}
                </span>{' '}
                · المجموع الحالي:{' '}
                <span className="font-bold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
                  {currentTotal} / {activeConfig.maxScore}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setActiveTest('none');
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#54635C] hover:text-[#26332D] dark:hover:text-white"
              aria-label="إغلاق التقييم"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            {activeConfig.questions.map((q, idx) => {
              const selectedVal = answers[q.id];
              const isMissing = validationError !== null && selectedVal === undefined;
              return (
                <div
                  key={q.id}
                  className={`space-y-2.5 p-4 rounded-2xl border transition-colors ${
                    isMissing
                      ? 'bg-[#FBF2F0] dark:bg-rose-950/25 border-[#9B3B48] dark:border-rose-700'
                      : 'bg-[#F7F3EA]/70 dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#26332D] dark:text-[#E8EDE9]">
                      <span className="tabular-nums">{idx + 1}.</span> {q.text}
                    </p>
                    {isMissing && (
                      <span className="text-[11px] font-bold text-[#9B3B48] shrink-0">مطلوب</span>
                    )}
                  </div>
                  <div
                    className={`grid gap-2 ${
                      activeConfig.options.length === 6
                        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
                        : activeConfig.options.length === 5
                          ? 'grid-cols-2 sm:grid-cols-5'
                          : 'grid-cols-2 sm:grid-cols-4'
                    }`}
                  >
                    {activeConfig.options.map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => {
                          setValidationError(null);
                          setAnswers((prev) => ({ ...prev, [q.id]: opt.val }));
                        }}
                        className={`min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-medium border transition-colors ${
                          selectedVal === opt.val
                            ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-sm'
                            : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {validationError && (
            <div className="p-3.5 rounded-xl bg-[#FBF2F0] dark:bg-rose-950/30 border border-[#E5BFC4] dark:border-rose-800 text-xs font-bold text-[#7D2B36] dark:text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] bg-[#F7F3EA] dark:bg-[#121815] p-3 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33]">
            تذكير: هذا التقييم ليس تشخيصاً طبياً، والنتيجة تحتاج إلى تفسير مناسب ولا تغني عن استشارة متخصص.
          </p>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setValidationError(null);
                setActiveTest('none');
              }}
              className="min-h-[44px] px-5 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-medium text-[#54635C] dark:text-[#9BB0A5]"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleSaveActiveTest}
              className="min-h-[44px] px-6 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
            >
              حفظ النتيجة وعرض التوجيه
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-[#26332D] dark:text-white">
            التقييمات السابقة ({assessments.length})
          </h3>
          {assessments.map((item) => {
            const pct = Math.min(100, Math.round((item.score / (item.maxScore || 21)) * 100));
            const isPositiveScale = item.assessmentType === 'who5';
            const barColorClass = isPositiveScale
              ? pct >= 52
                ? 'bg-[#355C4A]'
                : pct >= 32
                  ? 'bg-[#B56B4E]'
                  : 'bg-[#B95462]'
              : pct >= 65
                ? 'bg-[#B95462]'
                : pct >= 35
                  ? 'bg-[#B56B4E]'
                  : 'bg-[#355C4A]';

            return (
              <div
                key={item.id}
                className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-2xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#54635C] dark:text-[#9BB0A5]">
                      <span className="font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
                        {item.instrumentVersion}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatArabicDate(item.createdAt)}</span>
                      {item.safetyFlagTriggered && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[#9B3B48] dark:text-rose-400 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            مسار أمان: يستحق مراجعة مختص
                          </span>
                        </>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-[#26332D] dark:text-white mt-1">
                      {item.assessmentTitle}
                    </h4>
                  </div>

                  <div className="text-left shrink-0 tabular-nums">
                    <span className="text-2xl font-extrabold text-[#26332D] dark:text-white">
                      {item.score}
                    </span>
                    <span className="text-xs text-[#7D8C84]">
                      {' '}
                      / {item.maxScore}
                      {isPositiveScale ? ` (${item.score * 4}%)` : ''}
                    </span>
                  </div>
                </div>

                <div className="h-2 w-full bg-[#E8DDCC]/70 dark:bg-[#24302A] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColorClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="p-4 rounded-xl bg-[#F7F3EA]/80 dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#26332D] dark:text-[#E8EDE9]">
                    {item.safetyFlagTriggered ? (
                      <AlertTriangle className="w-4 h-4 text-[#9B3B48] shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-[#355C4A] shrink-0" />
                    )}
                    <span>{item.resultTitle}</span>
                  </div>
                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                    {item.resultText}
                  </p>
                  {item.recommendation && (
                    <p className="text-xs text-[#355C4A] dark:text-[#A5C3B0] font-medium pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
                      لفهم النتيجة والخطوة المقترحة: {item.recommendation}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
