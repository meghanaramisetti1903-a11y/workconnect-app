"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Briefcase, HardHat, Loader2, Shield } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const { t } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const signInWithCredentials = async (loginEmail: string, loginPassword: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await authClient.signIn.email({
        email: loginEmail.trim().toLowerCase(),
        password: loginPassword,
      });
      if (res.error) {
        setError(res.error.message || "Invalid email or password.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await signInWithCredentials(email, password);
  };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-10">
      <Card className="border-border/80 shadow-md">
        <CardHeader>
          <CardTitle className="text-2xl">{t.loginTitle}</CardTitle>
          <CardDescription>
            Enter your email and password or try a demo account below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">{t.emailLabel}</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">{t.passwordLabel}</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-[#176c52] text-white hover:bg-[#125742]"
            >
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {t.continueBtn}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            New to WorkConnect?{" "}
            <Link href="/register" className="font-semibold text-emerald-700 dark:text-emerald-400 underline">
              {t.navRegister}
            </Link>
          </p>
        </CardContent>
      </Card>

      {/* Instant 1-click Demo Login */}
      <Card className="border-emerald-500/30 bg-emerald-500/5">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t.demoTitle}</CardTitle>
          <CardDescription className="text-xs">{t.demoHint}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-3">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => signInWithCredentials("worker@demo.local", "Demo12345")}
            className="flex h-auto flex-col items-center gap-1 py-3 text-xs"
          >
            <HardHat className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>{t.demoWorker}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => signInWithCredentials("employer@demo.local", "Demo12345")}
            className="flex h-auto flex-col items-center gap-1 py-3 text-xs"
          >
            <Briefcase className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>{t.demoEmployer}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => signInWithCredentials("admin@demo.local", "Demo12345")}
            className="flex h-auto flex-col items-center gap-1 py-3 text-xs"
          >
            <Shield className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            <span>{t.demoAdmin}</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
