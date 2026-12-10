import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Share, SquarePlus, X } from 'lucide-react';

const DISMISS_KEY = 'tasha_install_dismissed_at';
const QUIET_DAYS = 14;

// Not while someone is booking or paying: the prompt would get in the way.
const QUIET_PATHS = [/^\/book/, /^\/bookings\/\d+\/seats/, /^\/payment/, /^\/login/, /^\/register/];

const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

// iPhone and iPad Safari never fire an install event: people add the site
// from the Share menu, so we show them how instead.
const isIosSafari = () => {
  const ua = window.navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && 'ontouchend' in document);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
};

const recentlyDismissed = () => {
  const at = Number(localStorage.getItem(DISMISS_KEY));
  return at && Date.now() - at < QUIET_DAYS * 24 * 60 * 60 * 1000;
};

/**
 * "Install TASHA" card, phones and small tablets only. Android Chrome: one tap installs the app.
 * iPhone Safari: shows the two steps to add it to the home screen.
 * Hidden once installed, during checkout, and for two weeks after "Not now".
 */
export default function InstallPrompt() {
  const { pathname } = useLocation();
  const [deferred, setDeferred] = useState(null);
  const [ios, setIos] = useState(false);
  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (isStandalone() || recentlyDismissed()) return undefined;
    setDismissed(false);

    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    const onInstalled = () => {
      setDeferred(null);
      setDismissed(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    setIos(isIosSafari());

    // Let people see the page first; the card slides in after a short while.
    const timer = setTimeout(() => setReady(true), 8000);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      clearTimeout(timer);
    };
  }, []);

  const quiet = QUIET_PATHS.some((re) => re.test(pathname));
  if (dismissed || !ready || quiet || (!deferred && !ios)) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDismissed(true);
  };

  const install = async () => {
    deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    if (outcome !== 'accepted') dismiss();
  };

  return (
    <aside
      aria-label="Install the TASHA app"
      className="fixed inset-x-3 bottom-3 z-40 animate-[fade-up_0.4s_var(--ease-out)_both] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[380px] md:hidden print:hidden"
    >
      <div className="flex gap-4 rounded-3xl bg-white p-4 shadow-[0_24px_60px_-20px_rgba(10,31,60,0.5)] ring-1 ring-asphalt/8">
        <img src="/pwa-192x192.png" alt="" className="h-14 w-14 shrink-0 rounded-xl ring-1 ring-asphalt/8" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-base font-bold text-asphalt">Get the TASHA app</p>
            <button type="button" onClick={dismiss} aria-label="Close" className="-mr-1 -mt-1 cursor-pointer rounded-full p-1 text-slate hover:bg-paper-dim hover:text-asphalt">
              <X size={16} />
            </button>
          </div>
          {ios ? (
            <>
              <p className="mt-0.5 text-sm text-slate">Open your tickets from your home screen, even without data.</p>
              <ol className="mt-2 space-y-1 text-sm font-semibold text-asphalt">
                <li className="flex items-center gap-1.5">
                  1. Tap <Share size={15} className="text-danfo" aria-label="Share" /> below
                </li>
                <li className="flex items-center gap-1.5">
                  2. Choose <SquarePlus size={15} className="text-danfo" aria-hidden="true" /> Add to Home Screen
                </li>
              </ol>
            </>
          ) : (
            <>
              <p className="mt-0.5 text-sm text-slate">Free, no app store. Open your tickets from your home screen, even without data.</p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={install}
                  className="cursor-pointer rounded-full bg-rose px-4 py-2 text-sm font-bold text-white transition-[background-color,transform] duration-200 ease-(--ease-out) hover:-translate-y-px hover:bg-rose-dark"
                >
                  Install
                </button>
                <button type="button" onClick={dismiss} className="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-slate hover:bg-paper-dim hover:text-asphalt">
                  Not now
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
