"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Briefcase,
  Download,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useApp } from "@/components/providers/app-provider";
import { LANG_LABELS, type Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const { lang, setLang, t, theme, toggleTheme, canInstall, promptInstall } = useApp();

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-white/15 text-white"
        : "text-emerald-100/85 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-emerald-950/30 bg-[#123e36] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-300/30 text-sm font-extrabold tracking-tight text-emerald-100">
              WC
            </div>
            <div className="leading-tight">
              <span className="text-lg font-bold tracking-tight">WorkConnect</span>
              <span className="hidden sm:inline-block ml-2 text-xs text-emerald-200/85">
                • {t.brandTag}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <Link href="/" className={navLinkClass(pathname === "/")}>
              <Home className="h-4 w-4" />
              {t.navHome}
            </Link>
            {session?.user && (
              <Link
                href="/dashboard"
                className={navLinkClass(pathname.startsWith("/dashboard"))}
              >
                <LayoutDashboard className="h-4 w-4" />
                {t.navDashboard}
              </Link>
            )}
            <Link href="/help" className={navLinkClass(pathname.startsWith("/help"))}>
              <ShieldCheck className="h-4 w-4" />
              {t.navSafety}
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Language switcher */}
            <div
              className="flex items-center rounded-lg bg-black/20 p-0.5 text-xs"
              role="group"
              aria-label="Language"
            >
              {(["en", "hi", "te"] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded-md px-2 py-1 font-semibold transition-colors ${
                    lang === code
                      ? "bg-emerald-500 text-white shadow-xs"
                      : "text-emerald-100/80 hover:text-white"
                  }`}
                >
                  {LANG_LABELS[code]}
                </button>
              ))}
            </div>

            {/* Theme toggle */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="h-8 w-8 text-emerald-100 hover:bg-white/10 hover:text-white"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>

            {/* PWA Install button */}
            {canInstall && (
              <Button
                type="button"
                size="sm"
                onClick={promptInstall}
                className="hidden sm:inline-flex gap-1.5 bg-emerald-500 text-white hover:bg-emerald-400"
              >
                <Download className="h-3.5 w-3.5" />
                {t.installApp}
              </Button>
            )}

            {/* Auth controls */}
            {session?.user ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                className="hidden md:inline-flex gap-1.5 text-emerald-100 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                {t.navLogout}
              </Button>
            ) : (
              <div className="hidden md:flex items-center gap-1.5">
                <Link href="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-emerald-100 hover:bg-white/10 hover:text-white"
                  >
                    {t.navLogin}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button
                    size="sm"
                    className="bg-emerald-500 text-white hover:bg-emerald-400"
                  >
                    {t.navRegister}
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile App Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden items-center justify-around border-t border-border bg-background/95 backdrop-blur-md px-2 py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]">
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium ${
            pathname === "/"
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-muted-foreground"
          }`}
        >
          <Home className="h-5 w-5" />
          <span>{t.navHome}</span>
        </Link>

        {session?.user ? (
          <Link
            href="/dashboard"
            className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium ${
              pathname.startsWith("/dashboard")
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-muted-foreground"
            }`}
          >
            <Briefcase className="h-5 w-5" />
            <span>{t.navDashboard}</span>
          </Link>
        ) : (
          <Link
            href="/login"
            className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium ${
              pathname === "/login"
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-muted-foreground"
            }`}
          >
            <LogIn className="h-5 w-5" />
            <span>{t.navLogin}</span>
          </Link>
        )}

        <Link
          href="/help"
          className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium ${
            pathname.startsWith("/help")
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-muted-foreground"
          }`}
        >
          <ShieldCheck className="h-5 w-5" />
          <span>{t.navSafety}</span>
        </Link>

        {session?.user ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium text-muted-foreground"
          >
            <LogOut className="h-5 w-5" />
            <span>{t.navLogout}</span>
          </button>
        ) : (
          <Link
            href="/register"
            className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium ${
              pathname === "/register"
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-muted-foreground"
            }`}
          >
            <UserPlus className="h-5 w-5" />
            <span>{t.navRegister}</span>
          </Link>
        )}
      </nav>
    </>
  );
}
