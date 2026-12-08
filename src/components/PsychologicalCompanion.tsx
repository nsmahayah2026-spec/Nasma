import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, LifeBuoy, X, ShieldAlert, Heart, Wind, Shield, Users } from 'lucide-react';
import { toDialHref } from '../data/crisisHotlines';

interface Message {
  id: string;
  sender: 'user' | 'companion';
  text: string;
  timestamp: string;
  egoStateBadge?: string;
}

export type EgoStateMode = 'balanced' | 'child' | 'adult' | 'parent';

interface PsychologicalCompanionProps {
  onClose?: () => void;
  emergencyHotline?: string;
  initialEgoState?: EgoStateMode;
  initialPrompt?: string;
}

const EGO_STATE_CONFIGS: Record<
  EgoStateMode,
  { label: string; icon: string; title: string; description: string; badgeClass: string; cardBg: string }
> = {
  balanced: {
    label: 'متوازن',
    icon: '✨',
    title: 'نسيم المتوازن',
    description: 'يتنقل بذكاء بين الحالات الثلاث حسب ما تتطلبه لحظتك النفسية.',
    badgeClass: 'bg-[#355C4A] text-white border-[#355C4A]',
    cardBg: 'bg-[#E7F0EA]/60 dark:bg-[#1E3329]',
  },
  child: {
    label: 'الطفل الداخلي',
    icon: '👶',
    title: 'وضع المواساة واحتواء الطفل',
    description: 'يركز نسيم هنا على التعاطف الحاني، الاحتواء العاطفي، وتطمين مخاوفك.',
    badgeClass: 'bg-emerald-600 text-white border-emerald-500',
    cardBg: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800',
  },
  adult: {
    label: 'الراشد العاقل',
    icon: '🧑',
    title: 'وضع الحكمة والواقعية',
    description: 'يركز نسيم هنا على التفكير المنطقي، تنظيم الأفكار، وتقديم خطوات عملية.',
    badgeClass: 'bg-amber-700 text-white border-amber-600',
    cardBg: 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800',
  },
  parent: {
    label: 'الوالد الداعم',
    icon: '👴',
    title: 'وضع التوجيه الدافئ والحماية',
    description: 'يركز نسيم هنا على تخفيف قسوة نقدك لنفسك ومنحك الأمان الأبوي.',
    badgeClass: 'bg-indigo-700 text-white border-indigo-600',
    cardBg: 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800',
  },
};

const QUICK_PROMPTS = [
  'أشعر بقلق مفاجئ وأريد تمرين تأريض حسي (5-4-3-2-1)',
  'كيف أعيد صياغة فكرة سلبية قاسية ترهقني؟',
  'أعاني من صعوبة النوم وازدحام الأفكار ليلاً',
  'كيف أضع حدوداً صحية وأحمي طاقتي المستنزفة؟',
];

export const PsychologicalCompanion: React.FC<PsychologicalCompanionProps> = ({
  onClose,
  emergencyHotline = '16328',
  initialEgoState = 'balanced',
  initialPrompt = '',
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'msg_welcome',
      sender: 'companion',
      text: 'أهلاً بك. أنا «نسيم»، رفيقك النفسي. يمكنك في الأعلى التبديل الفوري بين حالات الأنا (الطفل، الراشد، الوالد) لتختار النبرة والدعم المناسب لحالتك الآن.',
      timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      egoStateBadge: `${EGO_STATE_CONFIGS[initialEgoState].icon} ${EGO_STATE_CONFIGS[initialEgoState].label}`,
    },
  ]);
  const [inputMessage, setInputMessage] = useState(initialPrompt);
  const [isTyping, setIsTyping] = useState(false);
  const [showCrisisBanner, setShowCrisisBanner] = useState(false);
  const [egoStateMode, setEgoStateMode] = useState<EgoStateMode>(initialEgoState);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    const userMsg: Message = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputMessage('');
    setIsTyping(true);
    setShowCrisisBanner(false);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      }));

      const res = await fetch('/api/gemini/companion-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text.trim(),
          history: historyPayload,
          egoStateMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'عذراً، حدث خطأ أثناء الاتصال بالرفيق النفسي.');
      }

      const activeCfg = EGO_STATE_CONFIGS[egoStateMode];
      const companionMsg: Message = {
        id: `cmp_${Date.now()}`,
        sender: 'companion',
        text: data.reply || 'أنا معك.. خذ نفساً عميقاً ولا تحمل كل الهموم وحدك.',
        timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        egoStateBadge: `${activeCfg.icon} ${activeCfg.label}`,
      };

      setMessages((prev) => [...prev, companionMsg]);

      if (
        text.includes('انتحار') ||
        text.includes('موت') ||
        text.includes('أذي') ||
        data.reply?.includes('طوارئ') ||
        data.reply?.includes('مساندة')
      ) {
        setShowCrisisBanner(true);
      }
    } catch (err: any) {
      const errorMsg: Message = {
        id: `err_${Date.now()}`,
        sender: 'companion',
        text: 'عذراً، أواجه صعوبة في الاتصال مؤقتاً. تذكّر أن تأخذ تنفساً عميقاً، وأنا معك دائماً هنا.',
        timestamp: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
        egoStateBadge: '✨ نسيم المتوازن',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const currentConfig = EGO_STATE_CONFIGS[egoStateMode];

  return (
    <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm flex flex-col h-[720px] overflow-hidden animate-fadeIn">
      {/* Header */}
      <div className="px-6 py-4 bg-[#E7F0EA]/70 dark:bg-[#1E3329] border-b border-[#C5DACD] dark:border-[#2F4E3F] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#355C4A] text-white flex items-center justify-center shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#26332D] dark:text-white flex items-center gap-2">
              <span>نسيم · الرفيق النفسي المتفاعل</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </h3>
            <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">
              التحليل التفاعلي لحالات الأنا (الطفل، الراشد، الوالد)
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-[#C5DACD] dark:border-[#2F4E3F] flex items-center justify-center text-[#54635C] dark:text-[#9BB0A5] hover:bg-black/5 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Prominent Visual Status Bar & State Switcher */}
      <div className={`px-5 py-3.5 border-b transition-all duration-300 ${currentConfig.cardBg} space-y-3 shrink-0`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{currentConfig.icon}</span>
            <div>
              <p className="text-xs font-bold text-[#26332D] dark:text-white">الحالة النشطة لنسيم: {currentConfig.label}</p>
              <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5]">{currentConfig.title}</p>
            </div>
          </div>
          <span className={`text-xs px-3 py-1 rounded-xl font-bold border shadow-sm ${currentConfig.badgeClass}`}>
            {currentConfig.icon} نشط الآن
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {(['balanced', 'child', 'adult', 'parent'] as EgoStateMode[]).map((mode) => {
            const cfg = EGO_STATE_CONFIGS[mode];
            const active = egoStateMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setEgoStateMode(mode)}
                className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'bg-[#355C4A] text-white border-[#355C4A] shadow-md ring-2 ring-[#355C4A]/30 scale-[1.02]'
                    : 'bg-[#FDFBF7] dark:bg-[#1B2420] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A]'
                }`}
              >
                <span>{cfg.icon}</span>
                <span className="truncate">{cfg.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
          💡 {currentConfig.description}
        </p>
      </div>

      {/* Crisis Banner if triggered */}
      {showCrisisBanner && (
        <div className="px-4 py-3 bg-[#FBF2F0] dark:bg-rose-950/40 border-b border-[#E5BFC4] dark:border-rose-900 flex items-center justify-between gap-3 text-xs shrink-0 animate-fadeIn">
          <div className="flex items-center gap-2 text-[#7D2B36] dark:text-rose-200">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>نلاحظ أنك تمر بضغط شديد. تذكر أنك لست وحدك، ويمكنك التواصل مع الدعم السريع:</span>
          </div>
          <a
            href={toDialHref(emergencyHotline)}
            className="px-3.5 py-1.5 rounded-xl bg-[#9B3B48] hover:bg-[#7D2B36] text-white font-bold shrink-0 tabular-nums"
          >
            اتصال: {emergencyHotline}
          </a>
        </div>
      )}

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {messages.map((m) => {
          const isUser = m.sender === 'user';
          return (
            <div
              key={m.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isUser
                    ? 'bg-[#355C4A] text-white'
                    : 'bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] border border-[#C5DACD] dark:border-[#2F4E3F]'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[80%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed space-y-2 ${
                  isUser
                    ? 'bg-[#355C4A] text-white rounded-tl-sm'
                    : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#26332D] dark:text-[#E8EDE9] border border-[#E8DDCC] dark:border-[#2C3A33] rounded-tr-sm'
                }`}
              >
                {!isUser && m.egoStateBadge && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#355C4A]/15 dark:bg-[#8FAF9A]/20 text-[#355C4A] dark:text-[#A5C3B0] text-[10px] font-bold">
                    <span>{m.egoStateBadge}</span>
                  </div>
                )}
                <div className="whitespace-pre-wrap">{m.text}</div>
                <div
                  className={`text-[10px] tabular-nums text-left ${
                    isUser ? 'text-[#D7E6DC]' : 'text-[#7D8C84]'
                  }`}
                >
                  {m.timestamp}
                </div>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] border border-[#C5DACD] dark:border-[#2F4E3F] flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-3 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs text-[#54635C] dark:text-[#9BB0A5] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#355C4A] animate-bounce" />
              <span
                className="w-2 h-2 rounded-full bg-[#355C4A] animate-bounce"
                style={{ animationDelay: '0.2s' }}
              />
              <span
                className="w-2 h-2 rounded-full bg-[#355C4A] animate-bounce"
                style={{ animationDelay: '0.4s' }}
              />
              <span className="mr-1">نسيم يجهز ردّه بنبرة ({currentConfig.label})...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2 bg-[#F7F3EA]/50 dark:bg-[#121815]/50 border-t border-[#E8DDCC] dark:border-[#2C3A33] flex gap-2 overflow-x-auto shrink-0">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => handleSendMessage(prompt)}
            disabled={isTyping}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] text-[11px] font-semibold text-[#355C4A] dark:text-[#A5C3B0] hover:border-[#355C4A] whitespace-nowrap shrink-0 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-4 bg-[#FDFBF7] dark:bg-[#1B2420] border-t border-[#E8DDCC] dark:border-[#2C3A33] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder={`تحدث مع نسيم بصوت (${currentConfig.label}) بكل راحـة واطمئنان...`}
          disabled={isTyping}
          className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
        />
        <button
          type="submit"
          disabled={isTyping || !inputMessage.trim()}
          className="min-w-[44px] min-h-[44px] bg-[#355C4A] hover:bg-[#2A4A3B] disabled:opacity-50 text-white rounded-xl flex items-center justify-center shadow transition-colors shrink-0"
          aria-label="إرسال"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
