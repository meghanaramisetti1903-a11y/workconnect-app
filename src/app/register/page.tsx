"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

const SUGGESTED_SKILLS = [
  "painting",
  "cleaning",
  "masonry",
  "plumbing",
  "electrical",
  "carpentry",
  "loading",
  "gardening",
];

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useApp();
  const [role, setRole] = useState<"worker" | "employer">("worker");
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [skills, setSkills] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const appendSkill = (skill: string) => {
    const existing = skills
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (!existing.includes(skill.toLowerCase())) {
      setSkills(existing.length > 0 ? `${skills.trim()}, ${skill}` : skill);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        email: email.trim().toLowerCase(),
        password,
        name: name.trim(),
        role,
        location: location.trim(),
        skills: skills.trim(),
        phone: phone.trim(),
        available: true,
        bio: "",
      };
      const signUpRes = await authClient.signUp.email(
        payload as unknown as Parameters<typeof authClient.signUp.email>[0]
      );

      if (signUpRes?.error) {
        setError(signUpRes.error.message || "Could not create account.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error during registration. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Card className="border-border/80 shadow-md">
        <CardHeader>
          <CardTitle className="text-2xl">{t.registerTitle}</CardTitle>
          <CardDescription>
            Adult worker and employer accounts (18+). Free forever, zero commission.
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
              <Label>{t.roleLabel}</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRole("worker")}
                  className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    role === "worker"
                      ? "border-emerald-600 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  {t.roleWorker}
                </button>
                <button
                  type="button"
                  onClick={() => setRole("employer")}
                  className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    role === "employer"
                      ? "border-emerald-600 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  {t.roleEmployer}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="name">{t.nameLabel}</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Ramesh Kumar or Sri Sai Contractors"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="location">{t.locationLabel}</Label>
                <Input
                  id="location"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Hyderabad"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">{t.phoneLabel}</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                />
              </div>
            </div>

            {role === "worker" && (
              <div className="space-y-2">
                <Label htmlFor="skills">{t.skillsLabel}</Label>
                <Input
                  id="skills"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="painting, cleaning, masonry"
                />
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.map((s) => (
                    <Badge
                      key={s}
                      variant="outline"
                      className="cursor-pointer gap-1 hover:bg-emerald-500/10"
                      onClick={() => appendSkill(s)}
                    >
                      <Plus className="h-3 w-3" />
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">{t.emailLabel}</Label>
              <Input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password">{t.passwordLabel}</Label>
              <Input
                id="reg-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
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
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 underline">
              {t.navLogin}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
