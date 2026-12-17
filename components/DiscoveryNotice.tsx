"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

const STORAGE_KEY = "discovery-notice-v1";

let memorySeen = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): boolean {
  if (memorySeen) {
    return true;
  }
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

function markSeen() {
  memorySeen = true;
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Storage unavailable — memory flag still hides it for this visit.
  }
  listeners.forEach((listener) => listener());
}

export default function DiscoveryNotice() {
  const seen = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (seen || document.documentElement.dataset.noticeSeen === "1") {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    buttonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Tab") {
        event.preventDefault();
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [seen]);

  if (seen) {
    return null;
  }

  return (
    <div className="discovery-notice notice-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-md dark:bg-black/60">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discovery-notice-title"
        aria-describedby="discovery-notice-body"
        className="notice-card max-h-[calc(100dvh-2rem)] w-full max-w-[360px] overflow-y-auto rounded-[28px] border border-white/60 bg-white/85 p-6 text-center shadow-[0_24px_80px_-12px_rgba(0,0,0,0.45)] backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-900/85"
      >
        <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900/[0.06] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-amber-500"
          />
          Discovery only
        </span>

        <h2
          id="discovery-notice-title"
          className="mt-4 text-[22px] font-semibold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50"
        >
          Before you begin
        </h2>

        <div id="discovery-notice-body" className="mt-2 space-y-3">
          <p className="text-[15px] leading-6 text-zinc-600 dark:text-zinc-300">
            This is a discovery interview, not the final school app. We want to
            understand the real problems that you, your coworkers and the school
            face.
          </p>
          <p className="text-[15px] leading-6 text-zinc-600 dark:text-zinc-300">
            Your answers are saved and read by the developer, so please
            don&apos;t include student or staff names.
          </p>
        </div>

        <div className="mt-5 flex items-center justify-center gap-3 border-t border-zinc-900/[0.08] pt-4 dark:border-white/10">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-[11px] font-semibold tracking-wide text-white dark:bg-zinc-100 dark:text-zinc-900"
          >
            BH
          </span>
          <span className="text-left">
            <span className="block text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Made by
            </span>
            <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Besufikad Hosiso
            </span>
          </span>
        </div>

        <button
          ref={buttonRef}
          type="button"
          onClick={markSeen}
          className="mt-5 h-12 w-full rounded-2xl bg-[#007AFF] text-[15px] font-semibold text-white shadow-sm transition duration-200 hover:bg-[#0071e3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/50 focus-visible:ring-offset-2 active:scale-[0.98] dark:bg-[#0A84FF] dark:hover:bg-[#409CFF] dark:focus-visible:ring-offset-zinc-900"
        >
          I understand — continue
        </button>
      </div>
    </div>
  );
}
