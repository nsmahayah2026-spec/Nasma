import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Shield,
  CheckCircle2,
  Bell,
  Printer,
  AlertCircle,
  HelpCircle,
  MessageSquare,
  Sprout,
  Bookmark,
  Info,
  ChevronDown,
  ChevronUp,
  LogIn,
  LogOut,
  Cloud,
  Share2,
} from 'lucide-react';
import { AppPublicConfig, StaffRoleType, UserData } from '../types/nesma';
import { MVP_ONBOARDING_OPTIONS } from './EntryFlow';

interface ProfilePrivacyViewProps {
  data: UserData;
  isRestoredFromLocal: boolean;
  authUser: { uid: string; email: string | null; displayName: string | null } | null;
  staffRole: StaffRoleType;
  cloudBusy: boolean;
  publicConfig?: AppPublicConfig;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncLocalToCloud: () => Promise<void>;
  onOpenAdmin: () => void;
  onUpdatePreferences: (prefs: UserData['preferences']) => void;
  onImportData: (imported: UserData) => void;
  onResetToSource: () => Promise<void>;
  onNavigateTab: (tab: 'journey' | 'support' | 'explore' | 'favorites' | 'about') => void;
  onReplayOnboarding: () => void;
}

const PRIVACY_NINE_POINTS = [
  {
    q: '1. ما البيانات التي نجمعها؟',
    a: 'تسجيلات المزاج اليومية، الملاحظات الشخصية، إجابات التقييمات المبدئية، تفضيلات التعارف والإشعارات، ونصوص طلبات الدعم عند إرسالها.',
  },
  {
    q: '2. لماذا نجمعها؟',
    a: 'فقط لتمكينك من متابعة رحلتك الشخصية، اقتراح محتوى يناسب اهتماماتك دون تشخيص، وتوصيل طلب الدعم عند تفعيل الخدمة.',
  },
  {
    q: '3. أين يتم تخزينها؟',
    a: 'تُحفظ بياناتك محلياً داخل جهازك بشكل افتراضي، وعند اختيارك تسجيل الدخول بحساب Google تُزامن البيانات سحابياً في مساحة مؤمّنة ومعزولة الخاصة بحسابك فقط دون إعلانات.',
  },
  {
    q: '4. من يستطيع الوصول إليها؟',
    a: 'ملاحظاتك وتسجيلاتك وتقييماتك خاصة بك وحدك. أما طلبات الدعم المرسلة طوعاً فيصل إليها فريق الدعم المختص فقط وفق صلاحيات مقيدة (RBAC) وتحت رقابة سجل التدقيق.',
  },
  {
    q: '5. هل يتم مشاركتها مع أي طرف ثالث؟',
    a: 'لا تُباع البيانات ولا تُستخدم للإعلانات ولا تُشارك مع أي طرف ثالث دون أساس قانوني وموافقة صريحة مسبقة.',
  },
  {
    q: '6. مدة الاحتفاظ بها؟',
    a: 'تبقى محفوظة محلياً على جهازك طالما تستخدم التطبيق حتى تطلب حذفها أو تستعيد الوضع الأصلي.',
  },
  {
    q: '7. كيف يطلب المستخدم حذفها؟',
    a: 'يمكنك مسح كل التعديلات المحلية فوراً من زر «سحب الموافقة ومسح البيانات المحلية» أدناه أو عبر التواصل مع مسؤول حماية البيانات.',
  },
  {
    q: '8. كيف يسحب موافقته؟',
    a: 'يمكنك إيقاف التذكيرات أو تعديل اختيارات التعارف أو مسح البيانات المحلية وسحب الموافقة في أي وقت.',
  },
  {
    q: '9. التواصل مع مسؤول حماية البيانات (DPO)',
    a: 'للاستفسارات القانونية أو طلبات البيانات وفق القانون المصري 151 لسنة 2020: privacy@nesmatalhayat.org (بعد المراجعة القانونية الرسمية قبل النشر).',
  },
];

const FAQ_ITEMS = [
  {
    q: 'هل نسمة الحياة بديل عن الطبيب أو المعالج النفسي؟',
    a: 'لا. نسمة الحياة تطبيق للتوعية بالصحة النفسية والاستكشاف الذاتي غير التشخيصي، ولا يقدم تشخيصاً طبياً أو وصف أدوية أو خدمات طوارئ.',
  },
  {
    q: 'هل يتم قراءة ملاحظاتي الشخصية أو إرسالها؟',
    a: 'ملاحظاتك وتسجيلات مزاجك في النسخة الحالية محفوظة محلياً على جهازك ويمكنك تصديرها كنسخة JSON أو حذفها في أي وقت.',
  },
  {
    q: 'متى يتم الرد على طلبات «محتاج أتكلم»؟',
    a: 'يتم التعامل مع طلبك وفق آلية الدعم المتاحة حالياً وسياسة الخصوصية الخاصة بنسمة الحياة، والتطبيق لا يَعِد برد فوري أو خدمة طوارئ.',
  },
];

export const ProfilePrivacyView: React.FC<ProfilePrivacyViewProps> = ({
  data,
  isRestoredFromLocal,
  authUser,
  staffRole,
  cloudBusy,
  publicConfig,
  onSignInGoogle,
  onSignOut,
  onSyncLocalToCloud,
  onOpenAdmin,
  onUpdatePreferences,
  onImportData,
  onResetToSource,
  onNavigateTab,
  onReplayOnboarding,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);
  const [showPrivacyDetails, setShowPrivacyDetails] = useState(true);
  const [showFaq, setShowFaq] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showNotice = (msg: string) => {
    setSavedFeedback(msg);
    setTimeout(() => setSavedFeedback(null), 3000);
  };

  const toggleOnboardingChoice = (choice: string) => {
    const exists = data.preferences.onboardingChoices.includes(choice);
    const updated = exists
      ? data.preferences.onboardingChoices.filter((c) => c !== choice)
      : [...data.preferences.onboardingChoices, choice];

    onUpdatePreferences({
      ...data.preferences,
      onboardingChoices: updated,
    });
    showNotice('تم تحديث اختياراتك');
  };

  const handleNotificationChange = (
    patch: Partial<UserData['preferences']['notificationPreferences']>
  ) => {
    onUpdatePreferences({
      ...data.preferences,
      notificationPreferences: {
        ...data.preferences.notificationPreferences,
        ...patch,
      },
    });
    showNotice('تم حفظ إعدادات التذكير');
  };

  const handleTestNotification = async () => {
    setNotifStatus(null);
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifStatus('المتصفح الحالي لا يدعم إشعارات النظام؛ يمكنك الاعتماد على التذكير داخل التطبيق.');
      return;
    }

    try {
      let permission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }
      if (permission === 'granted') {
        new Notification('نسمة الحياة', {
          body: 'حابب تاخد دقيقتين لنفسك النهارده؟',
          icon: '/pwa-192x192.png',
        });
        setNotifStatus('تم إرسال تذكير لطيف تجريبي بنجاح.');
      } else {
        setNotifStatus('تم إيقاف إشعارات المتصفح. الإشعارات اختيارية بالكامل.');
      }
    } catch {
      setNotifStatus('تعذر إرسال إشعار النظام داخل وضع المعاينة، ولكن تفضيل الوقت محفوظ.');
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nesma_alhayat_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as UserData;
        if (
          !parsed ||
          !parsed.user ||
          !Array.isArray(parsed.checkins) ||
          !Array.isArray(parsed.notes) ||
          !Array.isArray(parsed.assessments)
        ) {
          setImportError('صيغة الملف غير متوافقة مع بيانات نسمة الحياة.');
          return;
        }
        onImportData({
          ...parsed,
          innerSafetySummaries: parsed.innerSafetySummaries || [],
          scheduledRelaxation: parsed.scheduledRelaxation || [],
          supportRequests: parsed.supportRequests || [],
          favorites: parsed.favorites || [],
        });
        showNotice('تم استيراد النسخة الاحتياطية بنجاح');
      } catch {
        setImportError('تعذر قراءة ملف JSON. تأكد من سلامة الملف.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fadeIn">
      {/* Screen 10 Account Menu Strip (PDF Page 19-20) */}
      <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#8FAF9A]/25 dark:bg-[#355C4A] text-[#355C4A] dark:text-[#E8EDE9] flex items-center justify-center font-bold text-lg">
              {data.user.name.trim().charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#26332D] dark:text-white">
                حسابي · {data.user.name}
              </h2>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-0.5">
                {data.user.emailOrPhone} · النسخة: {data.user.consentVersion}
              </p>
            </div>
          </div>

          {savedFeedback && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0]">
              <CheckCircle2 className="w-4 h-4" />
              {savedFeedback}
            </span>
          )}
        </div>

        {/* Cloud Account & RBAC Access Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0]">
              <Cloud className="w-4 h-4" />
              <span>
                {authUser
                  ? 'الحساب السحابي متصل ومؤمّن'
                  : 'المزامنة السحابية (اختيارية)'}
              </span>
            </div>
            {authUser ? (
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
                مسجل الدخول باسم{' '}
                <strong className="text-[#26332D] dark:text-white">
                  {authUser.displayName || authUser.email}
                </strong>
                {authUser.email ? ` (${authUser.email})` : ''} · الدور:{' '}
                <span className="font-bold">{staffRole}</span>
              </p>
            ) : (
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                سجّل الدخول بحساب Google لحفظ رحلتك وملاحظاتك ومفضلاتك عبر الأجهزة بأمان، أو استمر محلياً بدون تسجيل.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {authUser ? (
              <>
                {staffRole !== 'user' && (
                  <button
                    type="button"
                    onClick={onOpenAdmin}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Shield className="w-4 h-4" />
                    <span>لوحة الإدارة</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={onSyncLocalToCloud}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#FDFBF7] dark:bg-[#1B2420] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] disabled:opacity-50"
                >
                  {cloudBusy ? 'جاري المزامنة...' : 'رفع بياناتي للسحابة'}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-semibold text-[#54635C] dark:text-[#9BB0A5] flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>خروج</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={cloudBusy}
                onClick={onSignInGoogle}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                <LogIn className="w-4 h-4" />
                <span>تسجيل الدخول بحساب Google</span>
              </button>
            )}
          </div>
        </div>

        {/* Screen 10 Quick Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('journey')}
            className="min-h-[52px] p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A] text-right flex items-center gap-2.5 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] transition-colors"
          >
            <Sprout className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A] shrink-0" />
            <span>رحلتي</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('support')}
            className="min-h-[52px] p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A] text-right flex items-center gap-2.5 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] transition-colors"
          >
            <MessageSquare className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A] shrink-0" />
            <span>طلبات الدعم ({data.supportRequests.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('favorites')}
            className="min-h-[52px] p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A] text-right flex items-center gap-2.5 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] transition-colors"
          >
            <Bookmark className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A] shrink-0" />
            <span>المحفوظات ({data.favorites.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('about')}
            className="min-h-[52px] p-3.5 rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#8FAF9A] text-right flex items-center gap-2.5 text-xs font-bold text-[#26332D] dark:text-[#E8EDE9] transition-colors"
          >
            <Info className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A] shrink-0" />
            <span>عن نسمة الحياة</span>
          </button>
        </div>

        {/* Notifications (Section 26) & Onboarding Choices (Section 5) */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#26332D] dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>الإشعارات (اختيارية دون ضغط أو لوم)</span>
            </h3>
            <button
              type="button"
              onClick={handleTestNotification}
              className="text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0] hover:underline text-right"
            >
              تجربة تذكير لطيف
            </button>
          </div>

          {notifStatus && (
            <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] rounded-xl px-3.5 py-2">
              {notifStatus}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs cursor-pointer">
              <span className="font-semibold">حابب تاخد دقيقتين لنفسك؟</span>
              <input
                type="checkbox"
                checked={data.preferences.notificationPreferences.dailyReminder}
                onChange={(e) => handleNotificationChange({ dailyReminder: e.target.checked })}
                className="accent-[#355C4A] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs cursor-pointer">
              <span className="font-semibold">محتوى جديد ممكن يهمك</span>
              <input
                type="checkbox"
                checked={data.preferences.notificationPreferences.newContent}
                onChange={(e) => handleNotificationChange({ newContent: e.target.checked })}
                className="accent-[#355C4A] w-4 h-4"
              />
            </label>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs">
              <span className="font-semibold">الوقت المفضل:</span>
              <input
                type="time"
                value={data.preferences.notificationPreferences.preferredTime}
                onChange={(e) => handleNotificationChange({ preferredTime: e.target.value })}
                className="bg-transparent font-bold tabular-nums focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#54635C] dark:text-[#9BB0A5]">
                اختيارات التعارف الحالية (يمكنك تغييرها في أي وقت):
              </span>
              <button
                type="button"
                onClick={onReplayOnboarding}
                className="text-xs font-semibold text-[#355C4A] dark:text-[#A5C3B0] hover:underline"
              >
                إعادة عرض شاشة البداية والتعارف
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {MVP_ONBOARDING_OPTIONS.map((opt) => {
                const active = data.preferences.onboardingChoices.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOnboardingChoice(opt)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#355C4A] text-white border-[#355C4A]'
                        : 'bg-[#F7F3EA] dark:bg-[#121815] text-[#54635C] dark:text-[#9BB0A5] border-[#E8DDCC] dark:border-[#2C3A33]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 24: 9-Point Privacy Policy inside App */}
        <div className="rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowPrivacyDetails(!showPrivacyDetails)}
            className="w-full p-4 flex items-center justify-between text-right text-sm font-bold text-[#26332D] dark:text-white"
          >
            <span className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>الخصوصية وحماية البيانات (البنود التسعة — قانون 151 لسنة 2020)</span>
            </span>
            {showPrivacyDetails ? (
              <ChevronUp className="w-4 h-4 text-[#54635C]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#54635C]" />
            )}
          </button>

          {showPrivacyDetails && (
            <div className="px-4 pb-4 space-y-2.5 border-t border-[#E8DDCC] dark:border-[#2C3A33] pt-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {PRIVACY_NINE_POINTS.map((item, idx) => {
                  const answer =
                    idx === 8
                      ? `للاستفسارات القانونية أو طلبات البيانات وفق القانون المصري 151 لسنة 2020: ${
                          publicConfig?.dpoEmail || 'privacy@nesmatalhayat.org'
                        }`
                      : item.a;
                  return (
                    <div key={item.q} className="space-y-0.5">
                      <p className="font-bold text-[#26332D] dark:text-[#E8EDE9]">{item.q}</p>
                      <p className="text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">{answer}</p>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#7D8C84] pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
                سياسة الصلاحيات الصفرية (البند 25): لا يطلب التطبيق الموقع الجغرافي، جهات الاتصال، الصور، الكاميرا، الميكروفون، أو Health Connect · حالة الإطلاق الحالية: {publicConfig?.launchStage === 'public' ? 'الإطلاق العام' : 'الإصدار التجريبي (Beta)'}.
              </p>
            </div>
          )}
        </div>

        {/* Help / FAQ Accordion */}
        <div className="rounded-2xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowFaq(!showFaq)}
            className="w-full p-4 flex items-center justify-between text-right text-sm font-bold text-[#26332D] dark:text-white"
          >
            <span className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>المساعدة والأسئلة الشائعة (FAQ / Help)</span>
            </span>
            {showFaq ? (
              <ChevronUp className="w-4 h-4 text-[#54635C]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#54635C]" />
            )}
          </button>

          {showFaq && (
            <div className="px-4 pb-4 space-y-3 border-t border-[#E8DDCC] dark:border-[#2C3A33] pt-3 text-xs">
              {FAQ_ITEMS.map((item) => (
                <div key={item.q} className="space-y-0.5">
                  <p className="font-bold text-[#26332D] dark:text-[#E8EDE9]">{item.q}</p>
                  <p className="text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Data Portability: Export, Import, Print & Consent Withdrawal */}
        {importError && (
          <div className="p-3 rounded-xl bg-[#F7E8EA] dark:bg-rose-950/40 border border-[#E5C5CA] dark:border-rose-900 text-xs text-[#9B3B48] dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        <div className="pt-4 border-t border-[#E8DDCC] dark:border-[#2C3A33] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="min-h-[44px] px-4 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>تصدير بياناتي (JSON)</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2 bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-semibold transition-colors flex items-center gap-2"
            >
              <Upload className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>استيراد نسخة احتياطية</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[44px] px-4 py-2 bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-semibold transition-colors flex items-center gap-2"
            >
              <Printer className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>طباعة ملخص رحلتي</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const url =
                  publicConfig?.publicShareUrl ||
                  (typeof window !== 'undefined' ? window.location.origin : '');
                const text =
                  'أشاركك تطبيق «نسمة الحياة» العربي للتوعية النفسية والاستكشاف الهادئ بدون تشخيص:';
                if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                  try {
                    await navigator.share({ title: 'نسمة الحياة', text, url });
                    return;
                  } catch {
                    // Fallback to copy
                  }
                }
                try {
                  await navigator.clipboard.writeText(`${text}\n${url}`);
                  showNotice('تم نسخ رابط مشاركة التطبيق');
                } catch {
                  showNotice('تعذر النسخ التلقائي');
                }
              }}
              className="min-h-[44px] px-4 py-2 bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-[#E8EDE9] rounded-xl text-xs font-semibold transition-colors flex items-center gap-2"
            >
              <Share2 className="w-4 h-4 text-[#355C4A] dark:text-[#8FAF9A]" />
              <span>مشاركة التطبيق</span>
            </button>
          </div>

          {isRestoredFromLocal && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-semibold text-[#54635C] dark:text-[#9BB0A5] hover:border-[#9B3B48] hover:text-[#9B3B48] transition-colors flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>سحب الموافقة ومسح التعديلات المحلية</span>
            </button>
          )}

          {confirmReset && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#9B3B48] font-semibold">تأكيد مسح التعديلات المحلية؟</span>
              <button
                type="button"
                onClick={async () => {
                  await onResetToSource();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-3.5 py-1.5 bg-[#9B3B48] text-white rounded-xl text-xs font-bold"
              >
                نعم، مسح
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3.5 py-1.5 border border-[#E8DDCC] dark:border-[#2C3A33] rounded-xl text-xs"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
