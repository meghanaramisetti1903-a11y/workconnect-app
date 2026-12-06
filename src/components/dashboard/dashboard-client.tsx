"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Lock,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { calculateMatchScore, parseSkillList } from "@/lib/matching";
import {
  applicationAction,
  applyJobAction,
  createJobAction,
  moderateUserAction,
  resolveReportAction,
  submitRatingAction,
  submitReportAction,
  updateProfileAction,
} from "@/app/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

export interface UserSummary {
  id: string;
  name: string;
  email: string;
  role: string;
  skills: string;
  location: string;
  available: boolean;
  verified: boolean;
  blocked: boolean;
  phone: string;
  bio: string;
}

export interface JobRow {
  id: number;
  employerId: string;
  employerName: string;
  employerBio: string;
  employerAvgRating: number | null;
  employerRatingCount: number;
  title: string;
  skills: string;
  location: string;
  day: string;
  timing: string;
  wage: number;
  details: string;
  closed: boolean;
}

export interface ApplicationRow {
  id: number;
  jobId: number;
  title: string;
  wage: number;
  day: string;
  timing: string;
  location: string;
  status: string;
  paid: number;
  otherId: string;
  otherName: string;
  otherSkills: string;
  otherLocation: string;
  otherAvailable: boolean;
  otherBio: string;
  otherAvgRating: number | null;
  otherRatingCount: number;
  alreadyRated: boolean;
}

export interface RatingRow {
  applicationId: number;
  authorName: string;
  stars: number;
  comment: string;
}

export interface ReportRow {
  id: number;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  category: string;
  reason: string;
  resolved: boolean;
  resolutionNote: string;
}

export interface DashboardData {
  currentUser: UserSummary;
  jobs: JobRow[];
  applications: ApplicationRow[];
  ratingsReceived: RatingRow[];
  adminUsers: UserSummary[];
  adminReports: ReportRow[];
  earnings: number;
}

const SKILL_CHIPS = [
  "painting",
  "cleaning",
  "masonry",
  "plumbing",
  "electrical",
  "carpentry",
  "loading",
  "gardening",
];

export function DashboardClient({ data }: { data: DashboardData }) {
  const router = useRouter();
  const { t } = useApp();
  const { currentUser } = data;
  const [isPending, startTransition] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Worker search/filter state
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"score" | "wage" | "day">("score");

  // Profile form state
  const [skills, setSkills] = useState(currentUser.skills);
  const [location, setLocation] = useState(currentUser.location);
  const [phone, setPhone] = useState(currentUser.phone);
  const [bio, setBio] = useState(currentUser.bio);
  const [available, setAvailable] = useState(currentUser.available);

  // Post job dialog state
  const [postOpen, setPostOpen] = useState(false);

  // Rating drafts per application
  const [ratingStars, setRatingStars] = useState<Record<number, string>>({});
  const [ratingComments, setRatingComments] = useState<Record<number, string>>({});

  // Report resolution notes
  const [resolutionNotes, setResolutionNotes] = useState<Record<number, string>>({});

  const appliedJobIds = useMemo(
    () => new Set(data.applications.map((a) => a.jobId)),
    [data.applications]
  );

  const avgRating = useMemo(() => {
    if (data.ratingsReceived.length === 0) return null;
    const total = data.ratingsReceived.reduce((sum, r) => sum + r.stars, 0);
    return (total / data.ratingsReceived.length).toFixed(1);
  }, [data.ratingsReceived]);

  const rankedJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const withScore = data.jobs
      .map((j) => ({
        ...j,
        match: calculateMatchScore(
          { skills, location, available },
          { skills: j.skills, location: j.location }
        ),
      }))
      .filter((j) =>
        q === ""
          ? true
          : `${j.title} ${j.location} ${j.skills} ${j.employerName}`
              .toLowerCase()
              .includes(q)
      );

    return withScore.sort((a, b) => {
      if (sortBy === "wage") return b.wage - a.wage;
      if (sortBy === "day") return a.day.localeCompare(b.day);
      return b.match.total - a.match.total || b.wage - a.wage;
    });
  }, [data.jobs, query, sortBy, skills, location, available]);

  const runServerAction = (fn: () => Promise<{ ok: boolean; message: string }>) => {
    startTransition(async () => {
      const res = await fn();
      setNotice({ ok: res.ok, text: res.message });
      router.refresh();
    });
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case "applied":
        return t.statusApplied;
      case "accepted":
        return t.statusAccepted;
      case "rejected":
        return t.statusRejected;
      case "cancelled":
        return t.statusCancelled;
      case "submitted":
        return t.statusSubmitted;
      case "completed":
        return t.statusCompleted;
      default:
        return status;
    }
  };

  const statusBadgeVariant = (status: string) => {
    if (status === "completed" || status === "accepted") return "default";
    if (status === "rejected" || status === "cancelled") return "destructive";
    return "secondary";
  };

  const paidLabel = (paid: number) => {
    if (paid === 2) return t.paid2;
    if (paid === 1) return t.paid1;
    return t.paid0;
  };

  const defaultFutureDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  };

  const appendProfileSkill = (chip: string) => {
    const existing = parseSkillList(skills).map((s) => s.toLowerCase());
    if (!existing.includes(chip.toLowerCase())) {
      setSkills(existing.length > 0 ? `${skills.trim()}, ${chip}` : chip);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      {/* Header banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t.dashboardHello}, {currentUser.name}
            </h1>
            <Badge variant="secondary" className="capitalize">
              {currentUser.role}
            </Badge>
            <Badge
              variant={currentUser.verified ? "default" : "outline"}
              className={
                currentUser.verified
                  ? "bg-emerald-700 text-white"
                  : "border-amber-500/40 text-amber-700 dark:text-amber-300"
              }
            >
              {currentUser.verified ? (
                <span className="flex items-center gap-1">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  {t.reviewedBadge}
                </span>
              ) : (
                t.pendingReviewBadge
              )}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5" />
            <span>{currentUser.location || "Location not set"}</span>
            {currentUser.role === "worker" && currentUser.skills && (
              <>
                <span>·</span>
                <span>{currentUser.skills}</span>
              </>
            )}
          </p>
        </div>

        {currentUser.role === "worker" && (
          <div className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-2">
            <div className="text-right">
              <p className="text-xs font-semibold">
                {available ? "Available for work" : "Unavailable"}
              </p>
              <p className="text-[11px] text-muted-foreground">+10% match boost</p>
            </div>
            <Switch
              checked={available}
              disabled={isPending}
              onCheckedChange={(checked) => {
                setAvailable(checked);
                const fd = new FormData();
                fd.set("skills", skills);
                fd.set("location", location || "Hyderabad");
                fd.set("phone", phone);
                fd.set("bio", bio);
                fd.set("available", checked ? "1" : "0");
                runServerAction(() => updateProfileAction(fd));
              }}
            />
          </div>
        )}

        {currentUser.role === "employer" && (
          <Dialog open={postOpen} onOpenChange={setPostOpen}>
            <DialogTrigger
              render={
                <Button
                  disabled={!currentUser.verified}
                  className="gap-1.5 bg-[#176c52] text-white hover:bg-[#125742]"
                />
              }
            >
              <Plus className="h-4 w-4" />
              {t.postJobTitle}
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t.postJobTitle}</DialogTitle>
                <DialogDescription>
                  List exact wages (₹), required skills, hours, and site safety arrangements.
                </DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  runServerAction(async () => {
                    const res = await createJobAction(fd);
                    if (res.ok) setPostOpen(false);
                    return res;
                  });
                }}
                className="space-y-3"
              >
                <div className="space-y-1">
                  <Label htmlFor="job-title">{t.jobTitleLabel}</Label>
                  <Input id="job-title" name="title" required placeholder="e.g., Exterior Wall Painting" />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="job-skills">{t.jobSkillsLabel}</Label>
                    <Input id="job-skills" name="skills" required placeholder="painting, putty" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="job-location">{t.jobLocationLabel}</Label>
                    <Input
                      id="job-location"
                      name="location"
                      required
                      defaultValue={currentUser.location || "Hyderabad"}
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="job-day">{t.jobDateLabel}</Label>
                    <Input
                      id="job-day"
                      name="day"
                      type="date"
                      required
                      defaultValue={defaultFutureDate()}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="job-timing">{t.jobTimingLabel}</Label>
                    <Input id="job-timing" name="timing" required defaultValue="9 AM – 5 PM" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="job-wage">{t.jobWageLabel}</Label>
                    <Input id="job-wage" name="wage" type="number" min={100} required defaultValue={850} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="job-details">{t.jobDetailsLabel}</Label>
                  <Textarea
                    id="job-details"
                    name="details"
                    required
                    rows={3}
                    placeholder="Tools, water, lunch break, safety equipment, and UPI/cash payout timing."
                  />
                </div>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-[#176c52] text-white hover:bg-[#125742]"
                >
                  {t.publishJobBtn}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            notice.ok
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Employer pending review alert */}
      {currentUser.role === "employer" && !currentUser.verified && (
        <Card className="border-amber-500/40 bg-amber-500/10">
          <CardContent className="flex items-center gap-3 py-4 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{t.postJobPending}</span>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      {currentUser.role !== "admin" ? (
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">{t.kpiOpenJobs}</CardDescription>
              <CardTitle className="text-2xl font-extrabold">{data.jobs.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">{t.kpiApps}</CardDescription>
              <CardTitle className="text-2xl font-extrabold">
                {data.applications.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">
                {currentUser.role === "worker"
                  ? t.kpiEarningsWorker
                  : t.kpiEarningsEmployer}
              </CardDescription>
              <CardTitle className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                ₹{data.earnings}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">{t.kpiRatings}</CardDescription>
              <CardTitle className="text-2xl font-extrabold flex items-center gap-1.5">
                {avgRating ? `${avgRating} ★` : "—"}
                <span className="text-xs font-normal text-muted-foreground">
                  ({data.ratingsReceived.length})
                </span>
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      ) : (
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">Total Accounts</CardDescription>
              <CardTitle className="text-2xl font-extrabold">
                {data.adminUsers.length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">Reviewed Accounts</CardDescription>
              <CardTitle className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
                {data.adminUsers.filter((u) => u.verified).length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">Open Reports</CardDescription>
              <CardTitle className="text-2xl font-extrabold text-amber-600">
                {data.adminReports.filter((r) => !r.resolved).length}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-1">
              <CardDescription className="text-xs">Resolved Reports</CardDescription>
              <CardTitle className="text-2xl font-extrabold">
                {data.adminReports.filter((r) => r.resolved).length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      {/* Main Dashboard Tabs */}
      {currentUser.role === "admin" ? (
        <Tabs defaultValue="users" className="space-y-4">
          <TabsList>
            <TabsTrigger value="users">Account Moderation ({data.adminUsers.length})</TabsTrigger>
            <TabsTrigger value="reports">
              Safety & Dispute Reports ({data.adminReports.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-3">
            {data.adminUsers.map((u) => (
              <Card key={u.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold">{u.name}</span>
                      <Badge variant="secondary" className="capitalize">
                        {u.role}
                      </Badge>
                      <Badge variant={u.verified ? "default" : "outline"}>
                        {u.verified ? "Reviewed" : "Pending review"}
                      </Badge>
                      {u.blocked && <Badge variant="destructive">Blocked</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {u.email} · {u.location || "No locality"}
                      {u.skills ? ` · Skills: ${u.skills}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={u.verified ? "outline" : "default"}
                      disabled={isPending}
                      onClick={() => runServerAction(() => moderateUserAction(u.id, "verify"))}
                      className="gap-1.5"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      {u.verified ? "Revoke review" : "Approve review"}
                    </Button>
                    <Button
                      size="sm"
                      variant={u.blocked ? "secondary" : "destructive"}
                      disabled={isPending}
                      onClick={() => runServerAction(() => moderateUserAction(u.id, "block"))}
                      className="gap-1.5"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      {u.blocked ? "Unblock" : "Block"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="reports" className="space-y-3">
            {data.adminReports.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-sm text-muted-foreground">
                  No safety or wage reports submitted yet.
                </CardContent>
              </Card>
            ) : (
              data.adminReports.map((r) => (
                <Card key={r.id}>
                  <CardContent className="space-y-3 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">#{r.id}</Badge>
                        <Badge variant="secondary" className="capitalize">
                          {r.category.replace("_", " ")}
                        </Badge>
                        <span className="text-sm font-semibold">{r.reporterName}</span>
                        <span className="text-xs text-muted-foreground">({r.reporterEmail})</span>
                      </div>
                      <Badge variant={r.resolved ? "default" : "destructive"}>
                        {r.resolved ? "Resolved" : "Open"}
                      </Badge>
                    </div>
                    <p className="text-sm">{r.reason}</p>
                    {r.resolved ? (
                      r.resolutionNote && (
                        <p className="text-xs text-muted-foreground">
                          Resolution note: {r.resolutionNote}
                        </p>
                      )
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Input
                          className="max-w-md"
                          placeholder="Optional resolution note..."
                          value={resolutionNotes[r.id] ?? ""}
                          onChange={(e) =>
                            setResolutionNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                        />
                        <Button
                          size="sm"
                          disabled={isPending}
                          onClick={() =>
                            runServerAction(() =>
                              resolveReportAction(r.id, resolutionNotes[r.id] ?? "")
                            )
                          }
                        >
                          Mark Resolved
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        </Tabs>
      ) : (
        <Tabs defaultValue="jobs" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="jobs" className="text-xs sm:text-sm">
              {t.tabOverview}
            </TabsTrigger>
            <TabsTrigger value="ledger" className="text-xs sm:text-sm">
              {t.tabLedger} ({data.applications.length})
            </TabsTrigger>
            <TabsTrigger value="profile" className="text-xs sm:text-sm">
              {t.tabProfile}
            </TabsTrigger>
            <TabsTrigger value="report" className="text-xs sm:text-sm">
              {t.tabSafety}
            </TabsTrigger>
          </TabsList>

          {/* JOBS TAB */}
          <TabsContent value="jobs" className="space-y-4">
            {currentUser.role === "worker" && (
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder={t.searchPlaceholder}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <select
                  aria-label="Sort jobs"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as "score" | "wage" | "day")}
                  className="rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="score">Sort: Best Match</option>
                  <option value="wage">Sort: Highest Wage (₹)</option>
                  <option value="day">Sort: Soonest Date</option>
                </select>
              </div>
            )}

            {rankedJobs.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  {currentUser.role === "worker"
                    ? "No open jobs match your search right now."
                    : "You have not posted any jobs yet. Click 'Post a new job' above."}
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {rankedJobs.map((job) => {
                  const alreadyApplied = appliedJobIds.has(job.id);
                  return (
                    <Card key={job.id} className="flex flex-col justify-between border-border/80">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <MapPin className="h-3 w-3" />
                              {job.location}
                            </Badge>
                            {currentUser.role === "worker" ? (
                              <Badge className="gap-1 bg-emerald-700 text-white text-xs">
                                <Sparkles className="h-3 w-3" />
                                {t.matchLabel} {job.match.total}%
                              </Badge>
                            ) : (
                              <Badge variant={job.closed ? "secondary" : "default"}>
                                {job.closed ? "Closed / Filled" : "Open"}
                              </Badge>
                            )}
                          </div>
                          <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                            ₹{job.wage}
                          </span>
                        </div>
                        <CardTitle className="pt-2 text-lg">{job.title}</CardTitle>
                        <CardDescription className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {job.day}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {job.timing}
                          </span>
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-3 text-sm">
                        <div className="flex flex-wrap gap-1.5">
                          {parseSkillList(job.skills).map((skill) => {
                            const matched =
                              currentUser.role === "worker" &&
                              job.match.matchedSkills
                                .map((m) => m.toLowerCase())
                                .includes(skill.toLowerCase());
                            return (
                              <Badge
                                key={skill}
                                variant={matched ? "default" : "outline"}
                                className={
                                  matched
                                    ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200 border-emerald-500/30"
                                    : ""
                                }
                              >
                                {skill}
                              </Badge>
                            );
                          })}
                        </div>

                        <p className="text-muted-foreground text-xs leading-relaxed">
                          {job.details}
                        </p>

                        {currentUser.role === "worker" && (
                          <>
                            <div className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">
                              Score breakdown: Skills +{job.match.skillPoints} · Locality +
                              {job.match.locationPoints} · Availability +{job.match.availabilityPoints}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <Dialog>
                                <DialogTrigger
                                  render={
                                    <button
                                      type="button"
                                      className="text-xs font-medium text-emerald-700 dark:text-emerald-400 underline flex items-center gap-1"
                                    />
                                  }
                                >
                                  <BadgeCheck className="h-3.5 w-3.5" />
                                  {job.employerName}
                                  {job.employerAvgRating
                                    ? ` (${job.employerAvgRating.toFixed(1)}★)`
                                    : ""}
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle className="flex items-center gap-2">
                                      <BadgeCheck className="h-5 w-5 text-emerald-600" />
                                      {job.employerName}
                                    </DialogTitle>
                                    <DialogDescription>
                                      Reviewed Employer · {job.location}
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-3 text-sm">
                                    <p>{job.employerBio || "Local verified employer on WorkConnect."}</p>
                                    <div className="rounded-xl bg-muted/50 p-3">
                                      <span className="font-semibold">Rating: </span>
                                      {job.employerAvgRating
                                        ? `${job.employerAvgRating.toFixed(1)} / 5 (${job.employerRatingCount} reviews)`
                                        : "No ratings yet"}
                                    </div>
                                  </div>
                                </DialogContent>
                              </Dialog>

                              <Button
                                size="sm"
                                disabled={alreadyApplied || isPending || !available}
                                onClick={() => runServerAction(() => applyJobAction(job.id))}
                                className="bg-[#176c52] text-white hover:bg-[#125742]"
                              >
                                {alreadyApplied ? t.appliedLabel : t.applyBtn}
                              </Button>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* WORK & PAYMENTS LEDGER TAB */}
          <TabsContent value="ledger" className="space-y-4">
            {data.applications.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  No work records or applications yet.
                </CardContent>
              </Card>
            ) : (
              data.applications.map((a) => {
                const isEmployer = currentUser.role === "employer";
                return (
                  <Card key={a.id} className="border-border/80">
                    <CardContent className="space-y-4 py-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold">{a.title}</h3>
                            <Badge variant={statusBadgeVariant(a.status)}>
                              {statusLabel(a.status)}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={
                                a.paid === 2
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  : ""
                              }
                            >
                              <IndianRupee className="mr-0.5 h-3 w-3" />
                              {paidLabel(a.paid)}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {isEmployer ? "Worker" : "Employer"}: <strong>{a.otherName}</strong>
                            {a.otherAvgRating
                              ? ` (${a.otherAvgRating.toFixed(1)}★ · ${a.otherRatingCount})`
                              : ""}
                            {" · "}
                            {a.location} · {a.day} · {a.timing}
                          </p>
                          {isEmployer && a.otherSkills && (
                            <p className="text-xs text-muted-foreground">
                              Worker skills: {a.otherSkills} ·{" "}
                              {a.otherAvailable ? "Available" : "Unavailable"}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                            ₹{a.wage}
                          </span>
                        </div>
                      </div>

                      {/* Workflow action buttons */}
                      <div className="flex flex-wrap gap-2">
                        {isEmployer && a.status === "applied" && (
                          <>
                            <Button
                              size="sm"
                              disabled={isPending}
                              onClick={() =>
                                runServerAction(() => applicationAction(a.id, "accept"))
                              }
                              className="gap-1.5 bg-[#176c52] text-white hover:bg-[#125742]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t.acceptBtn}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() =>
                                runServerAction(() => applicationAction(a.id, "reject"))
                              }
                              className="gap-1.5"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              {t.rejectBtn}
                            </Button>
                          </>
                        )}

                        {(a.status === "applied" || a.status === "accepted") && (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isPending}
                            onClick={() =>
                              runServerAction(() => applicationAction(a.id, "cancel"))
                            }
                          >
                            {t.cancelBtn}
                          </Button>
                        )}

                        {!isEmployer && a.status === "accepted" && (
                          <Button
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              runServerAction(() => applicationAction(a.id, "complete"))
                            }
                            className="bg-[#176c52] text-white hover:bg-[#125742]"
                          >
                            {t.workerCompleteBtn}
                          </Button>
                        )}

                        {isEmployer && a.status === "submitted" && (
                          <Button
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              runServerAction(() => applicationAction(a.id, "complete"))
                            }
                            className="bg-[#176c52] text-white hover:bg-[#125742]"
                          >
                            {t.employerCompleteBtn}
                          </Button>
                        )}

                        {isEmployer && a.status === "completed" && a.paid === 0 && (
                          <Button
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              runServerAction(() => applicationAction(a.id, "pay"))
                            }
                            className="gap-1.5 bg-amber-600 text-white hover:bg-amber-700"
                          >
                            <IndianRupee className="h-3.5 w-3.5" />
                            {t.recordPaymentBtn}
                          </Button>
                        )}

                        {!isEmployer && a.status === "completed" && a.paid === 1 && (
                          <Button
                            size="sm"
                            disabled={isPending}
                            onClick={() =>
                              runServerAction(() => applicationAction(a.id, "confirm"))
                            }
                            className="gap-1.5 bg-emerald-700 text-white hover:bg-emerald-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t.confirmPaymentBtn}
                          </Button>
                        )}
                      </div>

                      {/* Two-way Rating form (completed jobs only) */}
                      {a.status === "completed" && !a.alreadyRated && (
                        <div className="rounded-xl border border-border/80 bg-muted/30 p-3 space-y-2">
                          <p className="text-xs font-semibold flex items-center gap-1.5">
                            <Star className="h-3.5 w-3.5 text-amber-500" />
                            Rate {a.otherName}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <select
                              aria-label="Star rating"
                              value={ratingStars[a.id] ?? "5"}
                              onChange={(e) =>
                                setRatingStars((prev) => ({ ...prev, [a.id]: e.target.value }))
                              }
                              className="rounded-lg border border-input bg-background px-2.5 py-1.5 text-sm"
                            >
                              <option value="5">5 ★ Excellent</option>
                              <option value="4">4 ★ Good</option>
                              <option value="3">3 ★ Fair</option>
                              <option value="2">2 ★ Poor</option>
                              <option value="1">1 ★ Issue</option>
                            </select>
                            <Input
                              className="flex-1 min-w-[200px]"
                              placeholder="Share honest feedback..."
                              value={ratingComments[a.id] ?? ""}
                              onChange={(e) =>
                                setRatingComments((prev) => ({
                                  ...prev,
                                  [a.id]: e.target.value,
                                }))
                              }
                            />
                            <Button
                              size="sm"
                              disabled={isPending}
                              onClick={() => {
                                const fd = new FormData();
                                fd.set("applicationId", String(a.id));
                                fd.set("stars", ratingStars[a.id] ?? "5");
                                fd.set("comment", ratingComments[a.id] ?? "");
                                runServerAction(() => submitRatingAction(fd));
                              }}
                            >
                              {t.submitRatingBtn}
                            </Button>
                          </div>
                        </div>
                      )}

                      {a.status === "completed" && a.alreadyRated && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Lock className="h-3 w-3" />
                          You have submitted your rating for this completed job.
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>

          {/* PROFILE & RATINGS TAB */}
          <TabsContent value="profile" className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Profile Settings</CardTitle>
                <CardDescription>
                  Keep your locality and skills updated for accurate 60/30/10 matching.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData();
                    fd.set("skills", skills);
                    fd.set("location", location);
                    fd.set("phone", phone);
                    fd.set("bio", bio);
                    fd.set("available", available ? "1" : "0");
                    runServerAction(() => updateProfileAction(fd));
                  }}
                  className="space-y-4"
                >
                  {currentUser.role === "worker" && (
                    <div className="space-y-2">
                      <Label htmlFor="prof-skills">{t.skillsLabel}</Label>
                      <Input
                        id="prof-skills"
                        value={skills}
                        onChange={(e) => setSkills(e.target.value)}
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {SKILL_CHIPS.map((c) => (
                          <Badge
                            key={c}
                            variant="outline"
                            className="cursor-pointer hover:bg-emerald-500/10"
                            onClick={() => appendProfileSkill(c)}
                          >
                            + {c}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="prof-location">{t.locationLabel}</Label>
                      <Input
                        id="prof-location"
                        required
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="prof-phone">{t.phoneLabel}</Label>
                      <Input
                        id="prof-phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="prof-bio">{t.bioLabel}</Label>
                    <Textarea
                      id="prof-bio"
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isPending}
                    className="bg-[#176c52] text-white hover:bg-[#125742]"
                  >
                    Save Profile
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-amber-500" />
                  {t.kpiRatings} ({data.ratingsReceived.length})
                </CardTitle>
                <CardDescription>
                  Verified feedback locked to completed jobs only.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.ratingsReceived.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No ratings received yet.</p>
                ) : (
                  data.ratingsReceived.map((r) => (
                    <div
                      key={`${r.applicationId}-${r.authorName}`}
                      className="rounded-xl border border-border/70 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold">{r.authorName}</span>
                        <span className="font-bold text-amber-600">{r.stars} / 5 ★</span>
                      </div>
                      {r.comment && <p className="text-sm text-muted-foreground">{r.comment}</p>}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* REPORT CONCERN TAB */}
          <TabsContent value="report">
            <Card className="max-w-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                  {t.reportTitle}
                </CardTitle>
                <CardDescription>
                  Reports go directly to WorkConnect safety moderators. For urgent danger, call 112.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const fd = new FormData(form);
                    runServerAction(async () => {
                      const res = await submitReportAction(fd);
                      if (res.ok) form.reset();
                      return res;
                    });
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1">
                    <Label htmlFor="rep-cat">Category</Label>
                    <select
                      id="rep-cat"
                      name="category"
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="wage_dispute">Wage Dispute / Unpaid Work</option>
                      <option value="safety">Unsafe Workplace / Missing Gear</option>
                      <option value="harassment">Harassment or Misconduct</option>
                      <option value="fraud">Fake Listing / Recruitment Fee</option>
                      <option value="general">General Concern</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="rep-reason">Details</Label>
                    <Textarea
                      id="rep-reason"
                      name="reason"
                      required
                      minLength={5}
                      rows={4}
                      placeholder={t.reportPlaceholder}
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={isPending}
                    className="bg-[#176c52] text-white hover:bg-[#125742]"
                  >
                    <Briefcase className="mr-2 h-4 w-4" />
                    {t.sendReportBtn}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
