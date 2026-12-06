"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  MapPin,
  ShieldAlert,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface PublicJobPreview {
  id: number;
  title: string;
  skills: string;
  location: string;
  day: string;
  timing: string;
  wage: number;
  employerName: string;
}

export function HomeClient({ openJobs }: { openJobs: PublicJobPreview[] }) {
  const { t, canInstall, promptInstall } = useApp();
  const { data: session } = authClient.useSession();

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-200/70 dark:border-emerald-900/60 bg-gradient-to-br from-[#dceee5] via-[#eef7f2] to-white dark:from-[#0f2c26] dark:via-[#112420] dark:to-[#0d1715] p-6 sm:p-10 md:p-12 shadow-sm">
        <div className="max-w-3xl space-y-5">
          <Badge className="bg-emerald-700/15 text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200 border border-emerald-600/20 px-3 py-1 text-xs font-semibold tracking-wide">
            {t.heroPill}
          </Badge>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-emerald-950 dark:text-emerald-50 leading-[1.1]">
            {t.heroTitle}
          </h1>

          <p className="text-base sm:text-lg text-emerald-900/80 dark:text-emerald-100/80 max-w-2xl leading-relaxed">
            {t.heroDesc}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {session?.user ? (
              <Link href="/dashboard">
                <Button
                  size="lg"
                  className="gap-2 bg-[#176c52] text-white hover:bg-[#125742]"
                >
                  {t.navDashboard}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/register">
                  <Button
                    size="lg"
                    className="gap-2 bg-[#176c52] text-white hover:bg-[#125742]"
                  >
                    {t.getStarted}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-emerald-700/30 bg-white/80 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100 hover:bg-white dark:hover:bg-emerald-950"
                  >
                    {t.signIn}
                  </Button>
                </Link>
              </>
            )}

            {canInstall && (
              <Button
                size="lg"
                variant="secondary"
                onClick={promptInstall}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                {t.installApp}
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Core pillars */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="border-border/80">
          <CardHeader className="pb-2">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">{t.feature1Title}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {t.feature1Desc}
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="pb-2">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <IndianRupee className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">{t.feature2Title}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {t.feature2Desc}
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader className="pb-2">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <Star className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">{t.feature3Title}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {t.feature3Desc}
          </CardContent>
        </Card>
      </section>

      {/* Live open jobs preview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              {t.kpiOpenJobs} ({openJobs.length})
            </h2>
            <p className="text-sm text-muted-foreground">
              Upfront daily wages published by reviewed employers
            </p>
          </div>
          <Link href={session?.user ? "/dashboard" : "/login"}>
            <Button variant="outline" size="sm" className="gap-1.5">
              {session?.user ? t.navDashboard : t.signIn}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {openJobs.map((job) => (
            <Card key={job.id} className="flex flex-col justify-between border-border/80 hover:border-emerald-500/40 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="secondary" className="gap-1 text-xs">
                    <MapPin className="h-3 w-3" />
                    {job.location}
                  </Badge>
                  <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                    ₹{job.wage}
                  </span>
                </div>
                <CardTitle className="pt-2 text-lg leading-snug">{job.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex flex-wrap gap-1.5">
                  {job.skills.split(",").map((skill) => (
                    <Badge key={skill} variant="outline" className="text-xs font-normal">
                      {skill.trim()}
                    </Badge>
                  ))}
                </div>
                <div className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{job.day}</span>
                    <span>·</span>
                    <Clock className="h-3.5 w-3.5" />
                    <span>{job.timing}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <BadgeCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{job.employerName}</span>
                  </div>
                </div>
                <Link href={session?.user ? "/dashboard" : "/login"} className="block pt-1">
                  <Button className="w-full bg-[#176c52] text-white hover:bg-[#125742]" size="sm">
                    {session?.user ? t.applyBtn : t.signIn}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Workflow & Matching explainer */}
      <section className="grid gap-6 md:grid-cols-2">
        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Users className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              {t.howTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[t.howStep1, t.howStep2, t.howStep3, t.howStep4].map((step, i) => (
              <div key={step} className="flex items-center gap-3 rounded-xl bg-muted/50 px-3.5 py-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <span className="font-medium">{step}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
              Explainable 60 / 30 / 10 Ranking
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground">
            <p>
              No black-box algorithms. Every worker sees exactly how each job score is calculated:
            </p>
            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between font-medium text-foreground mb-1">
                  <span>Required skill overlap</span>
                  <span>60%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full w-[60%] rounded-full bg-emerald-600" />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium text-foreground mb-1">
                  <span>Exact locality match</span>
                  <span>30%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full w-[30%] rounded-full bg-teal-500" />
                </div>
              </div>
              <div>
                <div className="flex justify-between font-medium text-foreground mb-1">
                  <span>Worker availability status</span>
                  <span>10%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full w-[10%] rounded-full bg-amber-500" />
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                WorkConnect never charges recruitment fees. Need help?{" "}
                <Link href="/help" className="underline font-semibold">
                  Visit Safety & Welfare
                </Link>
              </span>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
