"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { DICT, type Dictionary, type Lang } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Dictionary;
  theme: "light" | "dark";
  toggleTheme: () => void;
  canInstall: boolean;
  isInstalled: boolean;
  promptInstall: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const PREFS_EVENT = "wc-prefs-change";

function subscribePrefs(cb: () => void) {
  window.addEventListener(PREFS_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PREFS_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function getLangSnapshot(): Lang {
  const saved = localStorage.getItem("wc-lang");
  return saved === "hi" || saved === "te" || saved === "en" ? saved : "en";
}

function getThemeSnapshot(): "light" | "dark" {
  const saved = localStorage.getItem("wc-theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore<Lang>(subscribePrefs, getLangSnapshot, () => "en");
  const theme = useSyncExternalStore<"light" | "dark">(
    subscribePrefs,
    getThemeSnapshot,
    () => "light"
  );
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore service worker registration errors in restricted contexts
      });
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const setLang = (next: Lang) => {
    localStorage.setItem("wc-lang", next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("wc-theme", next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  const promptInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: DICT[lang],
        theme,
        toggleTheme,
        canInstall: Boolean(deferredPrompt) && !isInstalled,
        isInstalled,
        promptInstall,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
