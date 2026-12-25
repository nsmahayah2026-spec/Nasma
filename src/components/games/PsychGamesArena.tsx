import React, { useState, useCallback } from 'react';
import {
  HeartHandshake,
  Sparkles,
  Play,
  RotateCcw,
  Award,
  CheckCircle2,
  ArrowLeft,
  Compass,
  Lightbulb,
  BookmarkCheck,
} from 'lucide-react';
import { playGameTone } from '../../utils/gameAudio';
import { shuffleArray } from '../../data/brainGamesData';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY';

interface PsychGameProps {
  muted: boolean;
  onCompleteGame: (gameTitle: string, summary: string) => void;
}

// ==================== GAME 9: مختبر الأفكار الهادئة (THOUGHT DETECTOR) ====================
type ThoughtCategoryId = 'all_or_nothing' | 'mind_reading' | 'self_criticism' | 'balanced';

interface ThoughtScenario {
  id: string;
  thought: string;
  context: string;
  category: ThoughtCategoryId;
  reframe: string;
}

const THOUGHT_CATEGORIES: { id: ThoughtCategoryId; label: string; hint: string }[] = [
  {
    id: 'all_or_nothing',
    label: 'أبيض وأسود (الكمالية)',
    hint: 'الحكم على التجربة كلها بالنجاح الكامل أو الفشل التام',
  },
  {
    id: 'mind_reading',
    label: 'قراءة النوايا والتوقع',
    hint: 'افتراض ما يفكر فيه الآخرون أو توقع الأسوأ دون دليل',
  },
  {
    id: 'self_criticism',
    label: 'قسوة وجلد للذات',
    hint: 'تضخيم الخطأ البسيط وتوجيه لوم قاسٍ للنفس',
  },
  {
    id: 'balanced',
    label: 'فكرة متوازنة ولطيفة',
    hint: 'رؤية واقعية تراعي الجهد والإنسانية دون مبالغة',
  },
];

const THOUGHT_SCENARIOS: ThoughtScenario[] = [
  {
    id: 't1',
    context: 'بعد يوم عمل مزدحم لم تنجز فيه كل المهام:',
    thought: '«طالما مخلصتش كل القائمة يبقى أنا معملتش أي حاجة النهارده.»',
    category: 'all_or_nothing',
    reframe: 'إنجاز جزء من القائمة في يوم مزدحم ما زال تقدماً حقيقياً يستحق التقدير.',
  },
  {
    id: 't2',
    context: 'عند تأخر صديق مقرب عن الرد على رسالتك:',
    thought: '«أكيد هو متضايق مني وبيتهرب ومش عايز يكلمني.»',
    category: 'mind_reading',
    reframe: 'التأخر في الرد غالباً يعني انشغال الطرف الآخر أو إرهاقه، وليس حكماً على علاقتكما.',
  },
  {
    id: 't3',
    context: 'عند ارتكاب خطأ بسيط أثناء حديث أمام مجموعة:',
    thought: '«أنا محرج جداً، أكيد الكل لاحظ إني غير كفء ومبعرفش أتكلم.»',
    category: 'self_criticism',
    reframe: 'الأخطاء اللفظية العابرة طبيعية جداً، والناس عادة ينسونها خلال دقائق.',
  },
  {
    id: 't4',
    context: 'عند الشعور بانخفاض الطاقة في منتصف الأسبوع:',
    thought: '«جسمي وعقلي تعبانين النهارده، محتاج أهدّي الإيقاع شوية عشان أقدر أكمل.»',
    category: 'balanced',
    reframe: 'هذه الفكرة نفسها متوازنة؛ الاعتراف بالحاجة للراحة حكمة وليس كسلاً.',
  },
  {
    id: 't5',
    context: 'عند محاولة البدء في عادة صحية جديدة مثل المشي أو القراءة:',
    thought: '«لو مش هقدر التزم كل يوم 45 دقيقة، يبقى ملوش لازمة أبدأ أصلاً.»',
    category: 'all_or_nothing',
    reframe: 'عشر دقائق مرتين في الأسبوع أفضل بكثير من الانتظار للظروف المثالية.',
  },
  {
    id: 't6',
    context: 'قبل اجتماع أو مقابلة جديدة لم يسبق لك تجربتها:',
    thought: '«شكلي هرتبك ومش هعرف أرد وهضيع الفرصة من إيدي.»',
    category: 'mind_reading',
    reframe: 'التوتر قبل المواقف الجديدة طبيعي، وهو يسبق التعلّم لا الفشل.',
  },
  {
    id: 't7',
    context: 'عند مقارنة يومك الهادئ بما ينشره الآخرون:',
    thought: '«كل الناس بتتطور وبتنجح إلا أنا واقف مكاني ومليش لازمة.»',
    category: 'self_criticism',
    reframe: 'ما نراه هو لحظات منتقاة فقط؛ ولكل إنسان وتيرته وظروفه الخاصة.',
  },
  {
    id: 't8',
    context: 'بعد مواجهة موقف صعب ومحاولة التعامل معه:',
    thought: '«الموقف كان تقيل شوية بس اتعلمت منه إني أطلب مساعدة بدري المرة الجاية.»',
    category: 'balanced',
    reframe: 'فكرة بنّاءة ومتوازنة تحوّل التجربة الصعبة إلى خبرة لطيفة دون لوم.',
  },
  {
    id: 't9',
    context: 'عند رؤية زميل يمر بجانبك دون ابتسامة معتادة:',
    thought: '«هو أكيد سمع حاجة عني أو واخد موقف مني.»',
    category: 'mind_reading',
    reframe: 'ربما كان شارد الذهن في أمر يخص يومه ولا علاقة لك به إطلاقاً.',
  },
  {
    id: 't10',
    context: 'عند نسيان تفصيلة صغيرة في ترتيبات المنزل أو العمل:',
    thought: '«أنا دايماً بنسى ومش قد المسؤولية، مفيش فايدة فيّ.»',
    category: 'self_criticism',
    reframe: 'نسيان تفصيلة تحت الضغط علامة إرهاق ذهني، وليس وصفاً لشخصيتك.',
  },
  {
    id: 't11',
    context: 'عند تغيير خطة عطلة الأسبوع بسبب ظرف طارئ:',
    thought: '«اليوم باظ خلاص، مبقاش فيه أي حاجة حلوة تتعمل النهارده.»',
    category: 'all_or_nothing',
    reframe: 'تغيّر الخطة يفتح مجالاً لراحة هادئة أو بديل بسيط في البيت.',
  },
  {
    id: 't12',
    context: 'عند الشعور بالحزن أو الضيق دون سبب واضح:',
    thought: '«مش لازم أكون مبسوط طول الوقت؛ هسيب الشعور يعدي بهدوء وأعمل حاجة تريحني.»',
    category: 'balanced',
    reframe: 'قبول المشاعر المتغيرة بلطف هو جوهر المرونة النفسية.',
  },
  {
    id: 't13',
    context: 'بعد تقديم مشروع أو طبخة بذلت فيها مجهوداً:',
    thought: '«الناس مجاملين بس، هم أكيد شايفين العيوب ومش عاجبهم بجد.»',
    category: 'mind_reading',
    reframe: 'اقبل التقدير ببساطة؛ غالباً ما يرى الآخرون الجهد والنتيجة بإيجابية أكبر مما نظن.',
  },
  {
    id: 't14',
    context: 'عند كسر روتين النوم ليوم واحد:',
    thought: '«نظامي باظ تماماً، الأسبوع كله اتدمر خلاص.»',
    category: 'all_or_nothing',
    reframe: 'ليلة واحدة غير منتظمة لا تمحو أسبوعاً كاملاً؛ نبدأ مجدداً الليلة القادمة بلطف.',
  },
];

const THOUGHT_STORAGE_KEY = 'nesma_games_thought_best_v1';
const THOUGHT_ROUND_LEN = 8;

export const ThoughtLabGame: React.FC<PsychGameProps> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [deck, setDeck] = useState<ThoughtScenario[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedCat, setSelectedCat] = useState<ThoughtCategoryId | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    return Number(window.localStorage.getItem(THOUGHT_STORAGE_KEY) || 0);
  });

  const startRound = useCallback(() => {
    const chosen = shuffleArray(THOUGHT_SCENARIOS).slice(0, THOUGHT_ROUND_LEN);
    setDeck(chosen);
    setIndex(0);
    setSelectedCat(null);
    setScore(0);
    setStreak(0);
    setGameState('PLAYING');
    playGameTone('tap', muted);
  }, [muted]);

  const currentItem = deck[index];

  const handleSelectCategory = (catId: ThoughtCategoryId) => {
    if (selectedCat !== null || !currentItem) return;
    setSelectedCat(catId);
    const isCorrect = catId === currentItem.category;
    if (isCorrect) {
      playGameTone('match', muted);
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      playGameTone('mismatch', muted);
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (index + 1 < deck.length) {
      setIndex((i) => i + 1);
      setSelectedCat(null);
      playGameTone('tap', muted);
    } else {
      playGameTone('win', muted);
      if (score > bestScore) {
        setBestScore(score);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(THOUGHT_STORAGE_KEY, String(score));
        }
      }
      onCompleteGame(
        'مختبر الأفكار الهادئة',
        `صنّفت ${score} من أصل ${deck.length} أفكار يومية بوعي ولطف`
      );
      setGameState('ROUND_SUMMARY');
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            لعبة نفسية للتأمل والمرونة الفكرية · للتسلية والوعي الذاتي
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            مختبر الأفكار الهادئة — اكتشف نمط الفكرة وأعد صياغتها
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            في كل بطاقة فكرة يومية شائعة تمر بعقولنا. خمن إن كانت «تفكير أبيض وأسود» أو «قراءة نوايا» أو «قسوة على الذات» أو «فكرة متوازنة»، واكتشف الصياغة اللطيفة لها.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
          {THOUGHT_CATEGORIES.map((cat) => (
            <div
              key={cat.id}
              className="p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-1"
            >
              <p className="text-xs font-extrabold text-[#26332D] dark:text-white">{cat.label}</p>
              <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">{cat.hint}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <div className="text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            أفضل نتيجة محفوظة: {bestScore} / {THOUGHT_ROUND_LEN}
          </div>
          <button
            type="button"
            onClick={startRound}
            className="min-h-[46px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold rounded-2xl shadow-sm transition-colors flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ الجولة (8 بطاقات)</span>
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'ROUND_SUMMARY') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center">
          <Award className="w-7 h-7" />
        </div>
        <div className="space-y-2 max-w-md mx-auto">
          <h3 className="text-xl font-extrabold text-[#26332D] dark:text-white">
            نظرة أهدأ وأوضح لأفكارك
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            أصبت في {score} من {deck.length} مواقف · أفضل نتيجة لك: {bestScore}/{deck.length}
          </p>
          <p className="text-xs text-[#7D8C84] leading-relaxed">
            ملاحظة: هذه اللعبة للتسلية وتدريب الانتباه الذاتي غير التشخيصي؛ مجرد تسمية الفكرة بهدوء يخفف من سطوتها.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={startRound}
            className="min-h-[44px] px-5 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>جولة جديدة ببطاقات متنوعة</span>
          </button>
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[44px] px-5 py-2.5 bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] rounded-xl"
          >
            القائمة الرئيسية
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="flex flex-wrap items-center gap-4 text-xs font-bold tabular-nums">
          <span className="text-[#26332D] dark:text-white">
            البطاقة: {index + 1}/{deck.length}
          </span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">النقاط: {score}</span>
          {streak >= 2 && (
            <>
              <span className="text-[#7D8C84]" aria-hidden="true">·</span>
              <span className="text-amber-700 dark:text-amber-300">سلسلة: {streak}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setGameState('TITLE_MENU')}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]"
        >
          تغيير اللعبة
        </button>
      </div>

      {/* Thought Prompt Card */}
      {currentItem && (
        <div className="space-y-4">
          <div className="p-5 sm:p-6 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2">
            <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
              {currentItem.context}
            </p>
            <p className="text-base sm:text-lg font-extrabold text-[#26332D] dark:text-white leading-relaxed">
              {currentItem.thought}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {THOUGHT_CATEGORIES.map((cat) => {
              const chosen = selectedCat === cat.id;
              const isTrueCat = currentItem.category === cat.id;
              const answered = selectedCat !== null;

              let btnClass =
                'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9]';
              if (answered) {
                if (isTrueCat) {
                  btnClass =
                    'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] text-[#26332D] dark:text-white';
                } else if (chosen) {
                  btnClass =
                    'bg-rose-50 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700 text-rose-900 dark:text-rose-200';
                } else {
                  btnClass =
                    'bg-[#F7F3EA]/60 dark:bg-[#121815]/60 border-[#E8DDCC] dark:border-[#2C3A33] text-[#7D8C84] opacity-75';
                }
              }

              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={answered}
                  onClick={() => handleSelectCategory(cat.id)}
                  className={`min-h-[56px] p-3.5 rounded-2xl border text-right transition-colors space-y-0.5 ${btnClass}`}
                >
                  <p className="text-xs font-extrabold">{cat.label}</p>
                  <p className="text-[11px] opacity-80">{cat.hint}</p>
                </button>
              );
            })}
          </div>

          {selectedCat !== null && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] space-y-3 animate-fadeIn">
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-[#355C4A] dark:text-[#A5C3B0] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-[#355C4A] dark:text-[#A5C3B0]">
                    {selectedCat === currentItem.category
                      ? 'إجابة دقيقة! إعادة الصياغة اللطيفة:'
                      : 'التصنيف الأقرب كان مختلفاً — إليك الصياغة الألطف:'}
                  </p>
                  <p className="text-xs sm:text-sm text-[#26332D] dark:text-white leading-relaxed">
                    {currentItem.reframe}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[42px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <span>{index + 1 < deck.length ? 'البطاقة التالية' : 'عرض النتيجة النهائية'}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ==================== GAME 10: بوصلة الشعور والاحتياج (EMOTION DECODER) ====================
interface EmotionNeedPuzzle {
  id: string;
  feelingCue: string;
  options: string[];
  correctIndex: number;
  insight: string;
  microStep: string;
}

const EMOTION_NEED_PUZZLES: EmotionNeedPuzzle[] = [
  {
    id: 'e1',
    feelingCue: 'تؤجل مهمة بسيطة جداً تأخذ 10 دقائق فقط، وتشعر بثقل في صدرك كلما فكرت فيها.',
    options: [
      'الحاجة إلى كسر المهمة لخطوة أولى صغيرة وواضحة بلا ضغط',
      'نقص دائم في الذكاء أو الإرادة',
      'الحاجة لترك كل المسؤوليات فوراً',
      'عدم وجود أي هدف في الحياة',
    ],
    correctIndex: 0,
    insight: 'التسويف غالباً ليس كسلاً، بل محاولة من العقل لحماية نفسه من التوتر أو غموض البداية.',
    microStep: 'افتح الملف أو اكتب أول سطر واحد فقط لمدة دقيقتين دون إلزام بالإكمال.',
  },
  {
    id: 'e2',
    feelingCue: 'انفعال سريع وعصبية غير معتادة من سؤال عادي وبسيط في البيت.',
    options: [
      'أنك شخص قاسي الطبع بطبيعتك',
      'امتلاء الكوب الذهني والحاجة إلى 15 دقيقة هدوء وعزلة مريحة',
      'ضرورة الدخول في نقاش طويل لإثبات وجهة نظرك',
      'رفض كل أنواع التواصل الاجتماعي للأبد',
    ],
    correctIndex: 1,
    insight: 'الغضب السريع على التفاصيل الصغيرة غالباً ما يكون إشارة تعب متراكم وحدود مستنزفة.',
    microStep: 'اعتذر بلطف وخذ 10 دقائق بعيداً عن الشاشات والأصوات لتهدئة الجهاز العصبي.',
  },
  {
    id: 'e3',
    feelingCue: 'تصفح الهاتف لساعات متأخرة رغم أنك متعب وتحتاج للنوم.',
    options: [
      'أنه أفضل وقت لحل كل مشكلات الأسبوع',
      'رغبة في استعادة مساحة حرية شخصية هادئة بعد يوم مليء بالطلبات',
      'عدم حاجة الجسم للنوم اليوم',
      'الاحتياج لمتابعة مزيد من الأخبار العاجلة',
    ],
    correctIndex: 1,
    insight: 'السهر الترفيهي المتأخر يعكس غالباً حاجة لنيل «وقت خاص بك» لم تجده خلال النهار.',
    microStep: 'امنح نفسك 20 دقيقة مخصصة لهواية تحبها مبكراً بالمساء قبل موعد النوم بساعة.',
  },
  {
    id: 'e4',
    feelingCue: 'فراغ داخلي وملل مفاجئ رغم أن اليوم يمر بهدوء ولا توجد مشكلات كبيرة.',
    options: [
      'الحاجة إلى تغيير بسيط في الروتين أو تجربة لمسة إبداع أو حركة خفيفة',
      'علامة أن الحياة فقدت معناها كلياً',
      'ضرورة شراء أشياء كثيرة لتغيير المزاج فوراً',
      'وجوب ملء كل دقيقة بعمل شاق',
    ],
    correctIndex: 0,
    insight: 'الملل الهادئ دعوة لطيفة لتجديد المحفزات: نسمة هواء، مكالمة قصيرة، أو لعبة ذهنية.',
    microStep: 'غيّر مكان جلوسك أو اخرج للشمس 5 دقائق أو تواصل مع شخص يضحكك.',
  },
  {
    id: 'e5',
    feelingCue: 'شعور بالضيق بعد مجاملة الآخرين على حساب راحتك للمرة الثالثة هذا الأسبوع.',
    options: [
      'الحاجة إلى وضع حد لطيف وقول «لا أستطيع هذه المرة» دون ذنب',
      'التوقف عن التعامل مع الناس نهائياً',
      'بذل مجهود مضاعف لإرضائهم أكثر',
      'إخفاء الضيق والابتسام طول الوقت',
    ],
    correctIndex: 0,
    insight: 'الضيق بعد المجاملة المتكررة رسالة واضحة بأن طاقتك تحتاج حماية وحدوداً صحية.',
    microStep: 'تدرب على عبارة قصيرة ولطيفة: «يسعدني مساعدتك لاحقاً، لكن جدولي ممتلئ اليوم».',
  },
  {
    id: 'e6',
    feelingCue: 'تشتت ذهني وصعوبة في التركيز على قراءة فقرة واحدة لعدة دقائق.',
    options: [
      'الحاجة إلى تفريغ الأفكار المتزاحمة على ورقة وشرب كوب ماء',
      'ضعف دائم في الذاكرة لا حل له',
      'ضرورة فتح 5 مهام أخرى في نفس الوقت',
      'مواصلة الضغط على النفس بنفس الطريقة لساعتين',
    ],
    correctIndex: 0,
    insight: 'العقل المشتت يشبه مكتباً مزدحماً بالأوراق؛ يحتاج فقط لترتيب سريع لا لقسوة.',
    microStep: 'اكتب أهم 3 أشياء تشغل بالك الآن في ورقة جانبية لترتاح ذاكرتك من حملها.',
  },
  {
    id: 'e7',
    feelingCue: 'ضغط نفسي عند تذكّر موقف محرج قديم مضى عليه سنوات.',
    options: [
      'إعادة تحليل الموقف مراراً لمعرفة من المخطئ',
      'التربيت اللطيف على الذات وتذكّر أن نسخة الماضي كانت تتعلم بما تملك من وعي حينها',
      'تجنب الناس حتى لا يتكرر الإحراج',
      'لوم النفس لأنها لم تتصرف بكمال',
    ],
    correctIndex: 1,
    insight: 'الندم على الماضي يخبرك بأن وعيك نضج اليوم، لا أنك سيئ كما كنت تظن.',
    microStep: 'قل لنفسك بصوت هادئ: «تلك اللحظة انتهت، وأنا اليوم أكثر رحمة بنفسي».',
  },
  {
    id: 'e8',
    feelingCue: 'حزن مفاجئ دون أحداث كبيرة، مع رغبة في الجلوس بصمت.',
    options: [
      'الحاجة إلى احتواء هادئ والاعتراف بالمشاعر دون مطالبة النفس بالإيجابية الفورية',
      'محاولة إجبار النفس على الضحك فوراً',
      'انتقاد الذات لأن هناك نعماً كثيرة ولا يحق لك الحزن',
      'الدخول في جدال مع النفس حول سبب الحزن طوال الليل',
    ],
    correctIndex: 0,
    insight: 'المشاعر مثل الطقس؛ مرور سحابة رمادية ليوم لا يعني أن السماء تعطلت.',
    microStep: 'اشرب مشروباً دافئاً واسمح لنفسك بنصف ساعة هدوء بلا أحكام.',
  },
  {
    id: 'e9',
    feelingCue: 'توتر عند انتظار خبر أو نتيجة مهمة لا تملك التحكم في توقيتها.',
    options: [
      'تفقد الرسائل كل دقيقتين لحين وصول الرد',
      'نقل الانتباه نحو نشاط ملموس بين يديك تقرر أنت تفاصيله الآن',
      'تخيل أسوأ السيناريوهات للاستعداد لها',
      'إلغاء كل خطط اليوم والجلوس للانتظار',
    ],
    correctIndex: 1,
    insight: 'القلق يتغذى على الفراغ ومحاولة السيطرة على غير المتاح؛ العمل اليدوي أو الحركي يهدئه.',
    microStep: 'رتّب زاوية صغيرة، اطبخ شيئاً بسيطاً، أو العب جولة تركيز لتثبيت حضورك في الحاضر.',
  },
  {
    id: 'e10',
    feelingCue: 'شعور بالوحدة رغم وجودك وسط مجموعة كبيرة أو معارف كثر.',
    options: [
      'الحاجة إلى تواصل حقيقي دافئ مع شخص واحد يفهمك بصدق، لا مجرد وجود عدد أكبر',
      'الانسحاب الكامل من كل العلاقات',
      'الاندفاع لتكوين عشرات المعارف السطحية',
      'الاعتقاد بأنك غير مفهوم من أي إنسان',
    ],
    correctIndex: 0,
    insight: 'جودة الأذن المصغية والشعور بالأمان أهم بكثير من كثرة الحضور حولك.',
    microStep: 'أرسل رسالة صادقة من سطرين لصديق تثق به تسأل فيها عن حاله أو تشاركه خاطرة.',
  },
];

const EMOTION_STORAGE_KEY = 'nesma_games_emotion_best_v1';
const EMOTION_ROUND_LEN = 7;

export const EmotionDecoderGame: React.FC<PsychGameProps> = ({ muted, onCompleteGame }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [puzzles, setPuzzles] = useState<EmotionNeedPuzzle[]>([]);
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    return Number(window.localStorage.getItem(EMOTION_STORAGE_KEY) || 0);
  });

  const startRound = useCallback(() => {
    const selected = shuffleArray(EMOTION_NEED_PUZZLES).slice(0, EMOTION_ROUND_LEN);
    setPuzzles(selected);
    setIdx(0);
    setSelectedOpt(null);
    setScore(0);
    setGameState('PLAYING');
    playGameTone('tap', muted);
  }, [muted]);

  const activePuzzle = puzzles[idx];

  const handleChoose = (optIdx: number) => {
    if (selectedOpt !== null || !activePuzzle) return;
    setSelectedOpt(optIdx);
    if (optIdx === activePuzzle.correctIndex) {
      playGameTone('match', muted);
      setScore((s) => s + 1);
    } else {
      playGameTone('mismatch', muted);
    }
  };

  const handleNext = () => {
    if (idx + 1 < puzzles.length) {
      setIdx((i) => i + 1);
      setSelectedOpt(null);
      playGameTone('tap', muted);
    } else {
      playGameTone('win', muted);
      if (score > bestScore) {
        setBestScore(score);
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(EMOTION_STORAGE_KEY, String(score));
        }
      }
      onCompleteGame(
        'بوصلة الشعور والاحتياج',
        `فككت شفرة ${score} من أصل ${puzzles.length} مواقف شعورية`
      );
      setGameState('ROUND_SUMMARY');
    }
  };

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            لعبة نفسية لاكتشاف الرسائل الخفية وراء مشاعرنا
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            بوصلة الشعور والاحتياج — ماذا يخبرك إحساسك؟
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            كل شعور عابر — كالتأجيل أو التشتت أو العصبية السريعة — يحمل خلفه احتياجاً إنسانياً بسيطاً. اقرأ الموقف واختر الاحتياج الحقيقي لتحصل على خطوة تهدئة عملية.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <div className="text-xs text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            أفضل نتيجة: {bestScore} / {EMOTION_ROUND_LEN}
          </div>
          <button
            type="button"
            onClick={startRound}
            className="min-h-[46px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold rounded-2xl shadow-sm transition-colors flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ فك الشفرة (7 مواقف)</span>
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'ROUND_SUMMARY') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center">
          <HeartHandshake className="w-7 h-7" />
        </div>
        <div className="space-y-2 max-w-md mx-auto">
          <h3 className="text-xl font-extrabold text-[#26332D] dark:text-white">
            وعي أعمق باحتياجاتك اليومية
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] tabular-nums">
            النتيجة: {score} من {puzzles.length} مواقف · الأعلى: {bestScore}/{puzzles.length}
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={startRound}
            className="min-h-[44px] px-5 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>العب جولة أخرى</span>
          </button>
          <button
            type="button"
            onClick={() => setGameState('TITLE_MENU')}
            className="min-h-[44px] px-5 py-2.5 bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] rounded-xl"
          >
            العودة للقائمة
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="flex items-center gap-4 text-xs font-bold tabular-nums">
          <span className="text-[#26332D] dark:text-white">
            الموقف: {idx + 1}/{puzzles.length}
          </span>
          <span className="text-[#7D8C84]" aria-hidden="true">·</span>
          <span className="text-[#355C4A] dark:text-[#A5C3B0]">النقاط: {score}</span>
        </div>
        <button
          type="button"
          onClick={() => setGameState('TITLE_MENU')}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]"
        >
          تغيير اللعبة
        </button>
      </div>

      {activePuzzle && (
        <div className="space-y-4">
          <div className="p-5 sm:p-6 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
              <Compass className="w-4 h-4" />
              <span>الإحساس الظاهر الآن:</span>
            </div>
            <p className="text-base font-extrabold text-[#26332D] dark:text-white leading-relaxed">
              {activePuzzle.feelingCue}
            </p>
          </div>

          <div className="space-y-2.5">
            {activePuzzle.options.map((optionText, optIdx) => {
              const answered = selectedOpt !== null;
              const isCorrect = optIdx === activePuzzle.correctIndex;
              const isChosen = optIdx === selectedOpt;

              let btnClass =
                'bg-[#F7F3EA] dark:bg-[#121815] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9]';
              if (answered) {
                if (isCorrect) {
                  btnClass =
                    'bg-[#E7F0EA] dark:bg-[#1E3329] border-[#355C4A] text-[#26332D] dark:text-white';
                } else if (isChosen) {
                  btnClass =
                    'bg-rose-50 dark:bg-rose-950/30 border-rose-400 dark:border-rose-700 text-rose-900 dark:text-rose-200';
                } else {
                  btnClass =
                    'bg-[#F7F3EA]/60 dark:bg-[#121815]/60 border-[#E8DDCC] dark:border-[#2C3A33] text-[#7D8C84] opacity-75';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={answered}
                  onClick={() => handleChoose(optIdx)}
                  className={`w-full min-h-[48px] p-3.5 rounded-2xl border text-right text-xs sm:text-sm font-bold transition-colors flex items-center justify-between gap-3 ${btnClass}`}
                >
                  <span>{optionText}</span>
                  {answered && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-[#355C4A] dark:text-[#A5C3B0] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOpt !== null && (
            <div className="p-4 sm:p-5 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] space-y-3 animate-fadeIn">
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" />
                  <span>لماذا يحدث هذا؟</span>
                </p>
                <p className="text-xs sm:text-sm text-[#26332D] dark:text-white leading-relaxed">
                  {activePuzzle.insight}
                </p>
                <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] pt-1">
                  خطوة صغيرة الآن: {activePuzzle.microStep}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="min-h-[42px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <span>{idx + 1 < puzzles.length ? 'الموقف التالي' : 'إنهاء الجولة'}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ==================== GAME 11: بوصلة القيم والأولويات (VALUES COMPASS) ====================
interface LifeValueDef {
  id: string;
  label: string;
  description: string;
  dailyStep: string;
}

const LIFE_VALUES: LifeValueDef[] = [
  {
    id: 'calm',
    label: 'الهدوء والسكينة',
    description: 'حماية سلامك الداخلي وتقليل الضوضاء النفسية اليومية',
    dailyStep: 'احجز اليوم 10 دقائق بلا شاشات أو إشعارات قبل النوم.',
  },
  {
    id: 'family',
    label: 'الدفء والعائلة',
    description: 'قرب حقيقي وآمن مع من تحبهم وتمنحهم رعايتك',
    dailyStep: 'تواصل اليوم بدفء وتركيز كامل مع شخص قريب لمدة 15 دقيقة.',
  },
  {
    id: 'autonomy',
    label: 'الاستقلالية والحدود',
    description: 'أن تقود خياراتك بلطف وتحمي وقتك من الاستنزاف',
    dailyStep: 'تدرّب على تأجيل طلب غير عاجل واحد دون شعور بالذنب.',
  },
  {
    id: 'growth',
    label: 'التعلّم والتطور',
    description: 'خطوات صغيرة مستمرة تغذي فضولك وشعورك بالحياة',
    dailyStep: 'اقرأ أو استمع لموضوع يهمك لمدة 10 دقائق اليوم.',
  },
  {
    id: 'compassion',
    label: 'الرحمة بالنفس',
    description: 'التخفيف من جلد الذات ومسامحة نفسها في أيام التعب',
    dailyStep: 'خاطب نفسك اليوم كما تخاطب صديقاً عزيزاً يمر بيوم صعب.',
  },
  {
    id: 'achievement',
    label: 'الإنجاز المتزن',
    description: 'التقدم الملموس بخطوات واقعية لا تحرق طاقتك',
    dailyStep: 'اختر مهمة واحدة صغيرة فقط وأتمّها بهدوء اليوم.',
  },
  {
    id: 'joy',
    label: 'الفرح والبساطة',
    description: 'الاحتفاء باللحظات الصغيرة: كوب دافئ، ضحكة، أو نسمة هواء',
    dailyStep: 'أضف لليوم لمسة بهجة صغيرة جداً لا تكلفك جهداً.',
  },
  {
    id: 'connection',
    label: 'الأثر والعطاء',
    description: 'مساعدة الآخرين بلطف مع بقاء طاقتك محفوظة',
    dailyStep: 'أرسل كلمة تقدير أو تشجيع صادقة لشخص تعرفه.',
  },
];

interface ValueMatchup {
  left: LifeValueDef;
  right: LifeValueDef;
}

function buildValueMatchups(): ValueMatchup[] {
  const pool = shuffleArray(LIFE_VALUES);
  const pairs: ValueMatchup[] = [];
  for (let i = 0; i + 1 < pool.length; i += 2) {
    pairs.push({ left: pool[i], right: pool[i + 1] });
  }
  const extra = shuffleArray(pool);
  pairs.push({ left: extra[0], right: extra[1] });
  pairs.push({ left: extra[2], right: extra[3] });
  return pairs;
}

export const ValuesCompassGame: React.FC<
  PsychGameProps & { onSaveReflection?: (text: string) => void }
> = ({ muted, onCompleteGame, onSaveReflection }) => {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [matchups, setMatchups] = useState<ValueMatchup[]>([]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [tally, setTally] = useState<Record<string, number>>({});
  const [savedToNotes, setSavedToNotes] = useState(false);

  const startRound = useCallback(() => {
    setMatchups(buildValueMatchups());
    setRoundIdx(0);
    setTally({});
    setSavedToNotes(false);
    setGameState('PLAYING');
    playGameTone('tap', muted);
  }, [muted]);

  const currentPair = matchups[roundIdx];

  const handlePick = (chosen: LifeValueDef) => {
    const nextTally = { ...tally, [chosen.id]: (tally[chosen.id] || 0) + 1 };
    setTally(nextTally);

    if (roundIdx + 1 < matchups.length) {
      playGameTone('match', muted);
      setRoundIdx((i) => i + 1);
    } else {
      playGameTone('win', muted);
      const ranked = [...LIFE_VALUES].sort(
        (a, b) => (nextTally[b.id] || 0) - (nextTally[a.id] || 0)
      );
      const topLabels = ranked
        .slice(0, 3)
        .map((v) => v.label)
        .join(' · ');
      onCompleteGame('بوصلة القيم والأولويات', `أولوياتك الأقرب اليوم: ${topLabels}`);
      setGameState('ROUND_SUMMARY');
    }
  };

  const topValues = [...LIFE_VALUES]
    .sort((a, b) => (tally[b.id] || 0) - (tally[a.id] || 0))
    .slice(0, 3);

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
            لعبة نفسية تأملية بلا إجابات صحيحة أو خاطئة
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold text-[#26332D] dark:text-white">
            بوصلة القيم والأولويات — ما الذي يمنح يومك معنى الآن؟
          </h3>
          <p className="text-sm text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            في 6 مقارنات سريعة، اختر القيمة الأقرب لقلبك في هذه المرحلة من حياتك، لتكتشف أهم 3 أولويات توجه طاقتك وهدوءك اليوم.
          </p>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          <button
            type="button"
            onClick={startRound}
            className="min-h-[46px] px-6 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-sm font-bold rounded-2xl shadow-sm transition-colors flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            <span>ابدأ البوصلة (6 اختيارات)</span>
          </button>
        </div>
      </div>
    );
  }

  if (gameState === 'ROUND_SUMMARY') {
    return (
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center">
            <Compass className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-extrabold text-[#26332D] dark:text-white">
            أهم 3 قيم حاضرة في قلبك اليوم
          </h3>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
            لا توجد إجابة ثابتة للأبد؛ يمكنك إعادة البوصلة كلما تغيرت مرحلتك أو طاقتك.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {topValues.map((val, idx) => (
            <div
              key={val.id}
              className="p-4 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] space-y-2"
            >
              <span className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0] tabular-nums">
                الأولوية #{idx + 1}
              </span>
              <h4 className="text-sm font-extrabold text-[#26332D] dark:text-white">{val.label}</h4>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                {val.description}
              </p>
              <p className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0] pt-1">
                خطوة اليوم: {val.dailyStep}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
          {onSaveReflection && (
            <button
              type="button"
              disabled={savedToNotes}
              onClick={() => {
                const summary = topValues.map((v, i) => `${i + 1}) ${v.label}`).join(' · ');
                onSaveReflection(`بوصلة قيمي اليوم: ${summary}`);
                setSavedToNotes(true);
              }}
              className="min-h-[44px] px-5 py-2.5 bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-[#355C4A] dark:text-[#A5C3B0] text-xs font-bold rounded-xl flex items-center gap-2 disabled:opacity-70"
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>{savedToNotes ? 'تم الحفظ في رحلتي' : 'احفظ أولوياتي في رحلتي'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={startRound}
            className="min-h-[44px] px-5 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>إعادة البوصلة</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-5 sm:p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8DDCC] dark:border-[#2C3A33]">
        <div className="text-xs font-bold text-[#26332D] dark:text-white tabular-nums">
          الاختيار: {roundIdx + 1}/{matchups.length} · أيهما الأقرب لاحتياجك اليوم؟
        </div>
        <button
          type="button"
          onClick={() => setGameState('TITLE_MENU')}
          className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-bold text-[#54635C] dark:text-[#9BB0A5]"
        >
          تغيير اللعبة
        </button>
      </div>

      {currentPair && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[currentPair.left, currentPair.right].map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => handlePick(choice)}
              className="min-h-[150px] p-6 rounded-3xl bg-[#F7F3EA] dark:bg-[#121815] border-2 border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] hover:bg-[#E7F0EA]/60 dark:hover:bg-[#1E3329]/60 text-right space-y-2.5 transition-colors flex flex-col justify-between"
            >
              <div className="space-y-2">
                <p className="text-base sm:text-lg font-extrabold text-[#26332D] dark:text-white">
                  {choice.label}
                </p>
                <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                  {choice.description}
                </p>
              </div>
              <span className="text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-1 pt-2">
                <span>اختر هذه القيمة</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
