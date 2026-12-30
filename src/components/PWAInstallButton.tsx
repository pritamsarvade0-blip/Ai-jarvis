import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <p className="text-xs text-sky-300">Installed on this device as an app.</p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors whitespace-nowrap"
      >
        <Download className="h-4 w-4" />
        Install JARVIS App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-400/30 px-4 py-2.5 text-sm font-medium text-sky-200 hover:bg-sky-500/10 transition-colors whitespace-nowrap"
        >
          <Smartphone className="h-4 w-4" />
          Add to Home Screen
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-sky-400/25 bg-[#070d18] p-6">
              <h3 className="font-display text-lg font-semibold text-white">Install on iPhone or iPad</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                1. Tap the Share icon in the Safari toolbar.
                <br />
                2. Select Add to Home Screen to launch JARVIS AI like a native app.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-[#03060c] hover:bg-sky-400 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <p className="text-xs text-slate-400">
      Open in Chrome on Android to install JARVIS AI to your home screen.
    </p>
  );
}
