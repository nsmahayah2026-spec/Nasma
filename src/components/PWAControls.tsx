import React, { useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#8FAF9A]/50 dark:border-[#355C4A] bg-[#8FAF9A]/15 dark:bg-[#355C4A]/30 text-[#355C4A] dark:text-[#C7DDD0] hover:bg-[#8FAF9A]/25 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>تثبيت</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E8DDCC] dark:border-[#2C3A33] text-xs font-semibold text-[#26332D] dark:text-[#E8EDE9] hover:bg-[#E8DDCC]/50 dark:hover:bg-[#24302A] transition-colors whitespace-nowrap shrink-0"
        >
          تثبيت
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-3xl bg-[#FDFBF7] dark:bg-[#1B2420] p-6 shadow-xl border border-[#E8DDCC] dark:border-[#2C3A33] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#26332D] dark:text-white">تثبيت نسمة الحياة على جهازك</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-[#54635C] hover:text-[#26332D] dark:hover:text-white"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#54635C] dark:text-[#9BB0A5] leading-relaxed">
                1. اضغط على زر <strong>المشاركة (Share)</strong> في شريط Safari.<br />
                2. مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#355C4A] text-white text-xs font-bold"
              >
                فهمت
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#8C4A32] px-4 py-2.5 text-xs font-semibold text-white shadow-lg no-print">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>يبدو إن الاتصال بالإنترنت انقطع. جرّب مرة أخرى عند التوفر — بياناتك محفوظة محلياً.</span>
    </div>
  );
};
