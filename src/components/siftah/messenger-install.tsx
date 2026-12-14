import { useCallback, useEffect, useState } from "react";
import { Download, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Install Siftah Messenger as a home-screen app (Android Chrome / Edge). */
export function MessengerInstallButton() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      setInstalled(true);
      return;
    }

    const onBip = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
      setHelpOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setDeferred(null);
      return;
    }
    setHelpOpen(true);
  }, [deferred]);

  if (installed) return null;

  return (
    <>
      <button
        type="button"
        onClick={install}
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white/15 px-2 text-[11px] font-bold text-white hover:bg-white/25"
        aria-label="Install Messenger app"
        title="Install on Android"
      >
        <Download className="size-3.5 shrink-0" />
        <span className="max-[420px]:sr-only">Install</span>
      </button>
      {helpOpen ? (
        <div className="fixed inset-x-3 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-[60] rounded-2xl border border-white/15 bg-[#0b0b0c] p-4 text-white shadow-2xl sm:inset-x-auto sm:right-3 sm:max-w-sm">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold">Install Siftah Messenger</p>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="inline-flex size-7 items-center justify-center rounded-full bg-white/10"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </div>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-white/80">
            <li>Open this page in Chrome on Android.</li>
            <li>Tap the menu (three dots).</li>
            <li>Choose Install app or Add to Home screen.</li>
          </ol>
          <p className="mt-2 text-[11px] text-white/55">
            Opens full screen as Messenger, without the main site chrome.
          </p>
        </div>
      ) : null}
    </>
  );
}
