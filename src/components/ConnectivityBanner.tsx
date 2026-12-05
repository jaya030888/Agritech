import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  Smartphone,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { ConnectivityState } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ConnectivityBannerProps {
  state: ConnectivityState;
  pendingCount: number;
  lastSyncedAt?: string;
  onSyncNow: () => void;
  lang: 'en' | 'hi';
}

export const ConnectivityBanner: React.FC<ConnectivityBannerProps> = ({
  state,
  pendingCount,
  lastSyncedAt,
  onSyncNow,
  lang,
}) => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showAndroidHelp, setShowAndroidHelp] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      setShowAndroidHelp(true);
    }
  };

  const formattedTime = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  let barStyle = 'bg-[#F2EFE7] border-[#E2DDD2] text-[#1A1D1B]';
  let icon = <Wifi className="w-3.5 h-3.5 text-[#143D2B] shrink-0" />;
  let message =
    lang === 'hi'
      ? 'ऑनलाइन — लाइव जानकारी उपलब्ध है।'
      : 'Online — Live information can be refreshed.';

  if (state === 'OFFLINE') {
    barStyle = 'bg-[#F5EFE0] border-[#D9C7A3] text-[#4A3B22]';
    icon = <WifiOff className="w-3.5 h-3.5 text-[#8C6D46] shrink-0" />;
    message =
      lang === 'hi'
        ? 'इंटरनेट उपलब्ध नहीं है। फ़ोन में सहेजी गई जानकारी चालू है।'
        : 'Offline — Locally saved information remains accessible.';
  } else if (state === 'SYNC_PENDING') {
    barStyle = 'bg-[#F5EFE0] border-[#D9C7A3] text-[#4A3B22]';
    icon = <Clock className="w-3.5 h-3.5 text-[#8C6D46] shrink-0" />;
    message =
      lang === 'hi'
        ? `${pendingCount} बदलाव सिंक होने की प्रतीक्षा में हैं।`
        : `${pendingCount} item${pendingCount === 1 ? '' : 's'} waiting to sync.`;
  } else if (state === 'SYNCING') {
    barStyle = 'bg-[#EDF2EE] border-[#C6D6CB] text-[#143D2B]';
    icon = <RefreshCw className="w-3.5 h-3.5 text-[#143D2B] animate-spin shrink-0" />;
    message = lang === 'hi' ? 'सिंक हो रहा है...' : 'Synchronising pending items...';
  } else if (state === 'SYNCED') {
    barStyle = 'bg-[#EDF2EE] border-[#C6D6CB] text-[#143D2B]';
    icon = <CheckCircle2 className="w-3.5 h-3.5 text-[#143D2B] shrink-0" />;
    message =
      lang === 'hi'
        ? 'सभी बदलाव सफलतापूर्वक सिंक हो गए।'
        : 'All pending changes uploaded.';
  }

  return (
    <>
      <div className={`border-b px-4 py-2 ${barStyle}`}>
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {icon}
            <span>{message}</span>
            {formattedTime && (
              <span className="text-[#5A5E59]">
                · {lang === 'hi' ? `अंतिम अपडेट ${formattedTime}` : `Last updated ${formattedTime}`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {pendingCount > 0 && state !== 'OFFLINE' && state !== 'SYNCING' && (
              <button
                type="button"
                onClick={onSyncNow}
                className="inline-flex items-center gap-1 rounded bg-[#143D2B] hover:bg-[#0E2C1F] text-white px-2.5 py-1 text-xs font-medium cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                {lang === 'hi' ? 'अभी सिंक करें' : 'Sync Now'}
              </button>
            )}
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#143D2B] hover:underline underline-offset-4 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {lang === 'hi' ? 'फ़ोन में इंस्टॉल करें' : 'Install PWA'}
            </button>
          </div>
        </div>
      </div>

      {showAndroidHelp && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-[#FAF8F4] border border-[#E2DDD2] rounded-lg max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-lg font-medium text-[#1A1D1B] flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#143D2B]" />
                Install on Android
              </h3>
              <button
                type="button"
                onClick={() => setShowAndroidHelp(false)}
                className="p-1 text-[#5A5E59] hover:text-[#1A1D1B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-sm text-[#5A5E59] space-y-2 list-decimal pl-4">
              <li>Open this site in <strong className="text-[#1A1D1B]">Google Chrome</strong>.</li>
              <li>Tap the <strong className="text-[#1A1D1B]">3-dot menu (⋮)</strong> at top-right.</li>
              <li>Tap <strong className="text-[#1A1D1B]">Add to Home screen</strong> or <strong className="text-[#1A1D1B]">Install app</strong>.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowAndroidHelp(false)}
              className="w-full rounded-md bg-[#143D2B] text-white font-medium py-2.5 text-sm cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
