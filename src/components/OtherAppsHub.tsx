import React, { useState } from 'react';
import {
  Globe,
  Plus,
  Trash2,
  ExternalLink,
  Mail,
  CheckCircle2,
  X,
  Laptop,
  Pencil,
  Info,
  HeartHandshake,
  Link2,
} from 'lucide-react';
import { ExternalAppRecord } from '../types/nesma';
import { STARTER_EXTERNAL_APPS } from '../data/externalApps';

export { STARTER_EXTERNAL_APPS };

interface OtherAppsHubProps {
  externalApps?: ExternalAppRecord[];
  onSaveApp: (app: ExternalAppRecord) => void;
  onDeleteApp: (appId: string) => void;
  onOpenBuiltInPsychGames?: () => void;
  onOpenSingleMotherSpace?: () => void;
}

function normalizeSafeExternalUrl(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (typeof window !== 'undefined' && parsed.origin === window.location.origin) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export const OtherAppsHub: React.FC<OtherAppsHubProps> = ({
  externalApps,
  onSaveApp,
  onDeleteApp,
  onOpenBuiltInPsychGames,
  onOpenSingleMotherSpace,
}) => {
  const appsList = externalApps !== undefined ? externalApps : STARTER_EXTERNAL_APPS;

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [appName, setAppName] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [appUrl, setAppUrl] = useState('https://');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('أدوات عامة');
  const [activePreviewApp, setActivePreviewApp] = useState<ExternalAppRecord | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showBanner = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 3500);
  };

  const openAddModal = () => {
    setEditingId(null);
    setAppName('');
    setAccountEmail('');
    setAppUrl('https://');
    setDescription('');
    setCategory('تطبيقات جوجل الخاصة بي');
    setShowModal(true);
  };

  const openEditModal = (app: ExternalAppRecord) => {
    setEditingId(app.id);
    setAppName(app.appName);
    setAccountEmail(app.accountEmail);
    setAppUrl(app.appUrl || 'https://');
    setDescription(app.description);
    setCategory(app.category);
    setShowModal(true);
  };

  const handleSubmitApp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedUrl = appUrl.trim();
    if (!appName.trim() || !cleanedUrl || cleanedUrl === 'https://') return;

    const safeUrl = normalizeSafeExternalUrl(cleanedUrl);
    if (!safeUrl) {
      showBanner('يرجى إدخال رابط خارجي صالح يبدأ بـ https:// أو http:// وليس رابط المنصة الحالي');
      return;
    }

    const record: ExternalAppRecord = {
      id: editingId || `app_${Date.now()}`,
      appName: appName.trim(),
      accountEmail: accountEmail.trim() || 'حساب جوجل آخر',
      appUrl: safeUrl,
      description: description.trim() || 'تطبيق آخر تم تطويره بحساب جوجل مستقل.',
      category: category.trim() || 'تطبيقاتي',
      createdAt: new Date().toISOString().split('T')[0],
    };

    onSaveApp(record);
    setShowModal(false);
    setEditingId(null);
    showBanner(editingId ? 'تم تحديث بيانات التطبيق بنجاح' : 'تم ربط وإضافة التطبيق بنجاح');
  };

  const handleLaunchPreview = (app: ExternalAppRecord) => {
    const safeUrl = normalizeSafeExternalUrl(app.appUrl);
    if (!safeUrl) {
      openEditModal(app);
      return;
    }
    setActivePreviewApp({ ...app, appUrl: safeUrl });
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-[#26332D] dark:text-white">
            تطبيقاتي الأخرى (ربط حسابات جوجل المتعددة)
          </h2>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] mt-1">
            مكان واحد يجمع روابط التطبيقات التي طورتها على حسابات جوجل الأخرى
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] px-5 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl shadow-sm transition-colors flex items-center gap-2 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>ربط تطبيق جديد</span>
        </button>
      </div>

      {/* Cross-account guidance */}
      <div className="p-4 sm:p-5 rounded-3xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <div className="space-y-1 text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
            <p className="font-extrabold text-[#26332D] dark:text-white">
              كيف تربط تطبيقات حسابك الآخر (مثل Samah.moha.mena@gmail.com)؟
            </p>
            <p>
              لا يمكن للنظام سحب التطبيقات تلقائياً من بريد جوجل آخر لأسباب الخصوصية؛ انسخ رابط المشاركة المنشور للتطبيق وألصقه بالضغط على «إضافة الرابط»، أو حمّل ملف الكود وأرفقه في المحادثة لندمجه مباشرة داخل «نسمة الحياة».
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenBuiltInPsychGames && (
            <button
              type="button"
              onClick={onOpenBuiltInPsychGames}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>الألعاب النفسية المدمجة</span>
            </button>
          )}
          {onOpenSingleMotherSpace && (
            <button
              type="button"
              onClick={onOpenSingleMotherSpace}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Laptop className="w-4 h-4" />
              <span>مساحة Single Mother المدمجة</span>
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] border border-[#C5DACD] dark:border-[#2F4E3F] text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Apps Grid */}
      {appsList.length === 0 ? (
        <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-8 border border-[#E8DDCC] dark:border-[#2C3A33] text-center space-y-4">
          <p className="text-sm font-bold text-[#26332D] dark:text-white">
            لا توجد تطبيقات مرتبطة حالياً
          </p>
          <p className="text-xs text-[#54635C] dark:text-[#9BB0A5]">
            اضغط على الزر أدناه لإضافة رابط أي تطبيق طورته على حساب جوجل آخر.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[44px] px-5 py-2.5 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة تطبيق الآن</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {appsList.map((app) => {
            const safeUrl = normalizeSafeExternalUrl(app.appUrl);
            const hasValidUrl = Boolean(safeUrl);
            return (
              <div
                key={app.id}
                className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 border border-[#E8DDCC] dark:border-[#2C3A33] shadow-sm space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#E7F0EA] dark:bg-[#1E3329] text-[#355C4A] dark:text-[#A5C3B0] flex items-center justify-center shrink-0">
                        <Laptop className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-[#355C4A] dark:text-[#A5C3B0]">
                          {app.category}
                        </span>
                        <h3 className="text-base font-extrabold text-[#26332D] dark:text-white">
                          {app.appName}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(app)}
                        className="p-2 text-[#7D8C84] hover:text-[#355C4A] dark:hover:text-[#A5C3B0] transition-colors"
                        title="تعديل بيانات التطبيق"
                        aria-label="تعديل بيانات التطبيق"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteApp(app.id)}
                        className="p-2 text-[#7D8C84] hover:text-[#9B3B48] transition-colors"
                        title="إزالة الربط"
                        aria-label="إزالة الربط"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                    {app.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#7D8C84] tabular-nums pt-1">
                    <Mail className="w-3.5 h-3.5 text-[#355C4A] dark:text-[#A5C3B0]" />
                    <span>
                      حساب جوجل: {app.accountEmail || 'لم يحدد البريد بعد'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
                  {hasValidUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLaunchPreview(app)}
                        className="flex-1 min-h-[42px] px-4 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Globe className="w-4 h-4" />
                        <span>تشغيل داخل المنصة</span>
                      </button>
                      <a
                        href={safeUrl || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3.5 py-2 bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] hover:border-[#355C4A] text-[#26332D] dark:text-white text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                        title="فتح في تبويب جديد"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span className="hidden sm:inline">تبويب جديد</span>
                      </a>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openEditModal(app)}
                      className="flex-1 min-h-[42px] px-4 py-2 bg-[#E7F0EA] dark:bg-[#1E3329] hover:bg-[#D7E6DC] dark:hover:bg-[#264235] border border-[#C5DACD] dark:border-[#2F4E3F] text-[#355C4A] dark:text-[#A5C3B0] text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Link2 className="w-4 h-4" />
                      <span>إضافة رابط التطبيق المنشور</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Embedded App Preview Modal / Container */}
      {activePreviewApp && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6">
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl w-full max-w-5xl h-[88vh] shadow-2xl flex flex-col border border-[#E8DDCC] dark:border-[#2C3A33] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E8DDCC] dark:border-[#2C3A33] flex flex-wrap items-center justify-between gap-2 bg-[#F7F3EA] dark:bg-[#121815]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#355C4A] dark:text-[#A5C3B0] min-w-0">
                <Globe className="w-4 h-4 shrink-0" />
                <span className="truncate">{activePreviewApp.appName}</span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={activePreviewApp.appUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#355C4A] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>فتح في تبويب مستقل</span>
                </a>
                <button
                  type="button"
                  onClick={() => setActivePreviewApp(null)}
                  className="p-1.5 rounded-lg text-[#54635C] hover:text-[#26332D] dark:hover:text-white"
                  aria-label="إغلاق المعاينة"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="px-4 py-2 bg-[#E7F0EA]/60 dark:bg-[#1E3329]/60 border-b border-[#E8DDCC] dark:border-[#2C3A33] text-[11px] text-[#54635C] dark:text-[#9BB0A5]">
              إذا لم يظهر التطبيق داخل الإطار بسبب قيود المتصفح أو تسجيل الدخول، استخدم زر «فتح في تبويب مستقل» أعلاه.
            </div>
            <div className="flex-1 w-full bg-white relative">
              <iframe
                src={activePreviewApp.appUrl}
                title={activePreviewApp.appName}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add or Edit Connected App */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FDFBF7] dark:bg-[#1B2420] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-[#E8DDCC] dark:border-[#2C3A33] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#E8DDCC] dark:border-[#2C3A33] pb-4">
              <h3 className="text-base font-bold text-[#26332D] dark:text-white">
                {editingId ? 'تعديل وربط رابط التطبيق' : 'ربط تطبيق جوجل آخر'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-[#54635C] hover:text-[#26332D] dark:hover:text-white"
                aria-label="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitApp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  اسم التطبيق:
                </label>
                <input
                  type="text"
                  required
                  placeholder="مثال: تطبيق الألعاب النفسية"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  بريد حساب جوجل المرتبط:
                </label>
                <input
                  type="email"
                  placeholder="Samah.moha.mena@gmail.com"
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  رابط التطبيق المنشور (Share / App URL):
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={appUrl}
                  onChange={(e) => setAppUrl(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] tabular-nums"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  التصنيف:
                </label>
                <input
                  type="text"
                  placeholder="مثال: ألعاب نفسية وتأمل"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#26332D] dark:text-[#E8EDE9]">
                  وصف قصير:
                </label>
                <textarea
                  rows={2}
                  placeholder="ماذا يفعل هذا التطبيق؟"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] border border-[#E8DDCC] dark:border-[#2C3A33] text-xs focus:outline-none focus:ring-2 focus:ring-[#355C4A] resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#E8DDCC] dark:border-[#2C3A33]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#F7F3EA] dark:bg-[#121815] text-xs font-bold text-[#54635C]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 bg-[#355C4A] hover:bg-[#2A4A3B] text-white text-xs font-bold rounded-xl shadow-sm"
                >
                  حفظ وربط التطبيق
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
