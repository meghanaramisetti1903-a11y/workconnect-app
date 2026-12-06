import { Suspense } from "react";
import { redirect } from "next/navigation";
import { and, desc, eq, gte, ne } from "drizzle-orm";
import { getDb } from "@/db";
import { applications, jobs, ratings, reports, user } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import {
  DashboardClient,
  type ApplicationRow,
  type DashboardData,
  type JobRow,
  type RatingRow,
  type ReportRow,
  type UserSummary,
} from "@/components/dashboard/dashboard-client";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardLoader() {
  const current = await getCurrentUser();
  if (!current) {
    redirect("/login");
  }

  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);

  const [allUsers, allRatings] = await Promise.all([
    db.select().from(user),
    db.select().from(ratings),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));

  const ratingStatsForUser = (uid: string) => {
    const received = allRatings.filter((r) => r.targetId === uid);
    if (received.length === 0) return { avg: null, count: 0 };
    const total = received.reduce((sum, r) => sum + r.stars, 0);
    return { avg: total / received.length, count: received.length };
  };

  const myRatingsReceived: RatingRow[] = allRatings
    .filter((r) => r.targetId === current.id)
    .map((r) => ({
      applicationId: r.applicationId,
      authorName: userMap.get(r.authorId)?.name ?? "User",
      stars: r.stars,
      comment: r.comment,
    }));

  let jobRows: JobRow[] = [];
  let appRows: ApplicationRow[] = [];
  let adminUsers: UserSummary[] = [];
  let adminReports: ReportRow[] = [];

  if (current.role === "worker") {
    const [openJobDbRows, myApps] = await Promise.all([
      db
        .select()
        .from(jobs)
        .innerJoin(user, eq(user.id, jobs.employerId))
        .where(
          and(
            eq(jobs.closed, false),
            eq(user.verified, true),
            eq(user.blocked, false),
            gte(jobs.day, today)
          )
        )
        .orderBy(desc(jobs.id)),
      db
        .select()
        .from(applications)
        .innerJoin(jobs, eq(jobs.id, applications.jobId))
        .where(eq(applications.workerId, current.id))
        .orderBy(desc(applications.id)),
    ]);

    jobRows = openJobDbRows.map(({ jobs: j, user: emp }) => {
      const stats = ratingStatsForUser(emp.id);
      return {
        id: j.id,
        employerId: emp.id,
        employerName: emp.name,
        employerBio: emp.bio,
        employerAvgRating: stats.avg,
        employerRatingCount: stats.count,
        title: j.title,
        skills: j.skills,
        location: j.location,
        day: j.day,
        timing: j.timing,
        wage: j.wage,
        details: j.details,
        closed: j.closed,
      };
    });

    appRows = myApps.map(({ applications: a, jobs: j }) => {
      const emp = userMap.get(j.employerId);
      const stats = ratingStatsForUser(j.employerId);
      const alreadyRated = allRatings.some(
        (r) => r.applicationId === a.id && r.authorId === current.id
      );
      return {
        id: a.id,
        jobId: j.id,
        title: j.title,
        wage: j.wage,
        day: j.day,
        timing: j.timing,
        location: j.location,
        status: a.status,
        paid: a.paid,
        otherId: j.employerId,
        otherName: emp?.name ?? "Employer",
        otherSkills: "",
        otherLocation: emp?.location ?? "",
        otherAvailable: true,
        otherBio: emp?.bio ?? "",
        otherAvgRating: stats.avg,
        otherRatingCount: stats.count,
        alreadyRated,
      };
    });
  } else if (current.role === "employer") {
    const [employerJobs, employerApps] = await Promise.all([
      db
        .select()
        .from(jobs)
        .where(eq(jobs.employerId, current.id))
        .orderBy(desc(jobs.id)),
      db
        .select()
        .from(applications)
        .innerJoin(jobs, eq(jobs.id, applications.jobId))
        .where(eq(jobs.employerId, current.id))
        .orderBy(desc(applications.id)),
    ]);

    jobRows = employerJobs.map((j) => ({
      id: j.id,
      employerId: current.id,
      employerName: current.name,
      employerBio: current.bio,
      employerAvgRating: null,
      employerRatingCount: 0,
      title: j.title,
      skills: j.skills,
      location: j.location,
      day: j.day,
      timing: j.timing,
      wage: j.wage,
      details: j.details,
      closed: j.closed,
    }));

    appRows = employerApps.map(({ applications: a, jobs: j }) => {
      const worker = userMap.get(a.workerId);
      const stats = ratingStatsForUser(a.workerId);
      const alreadyRated = allRatings.some(
        (r) => r.applicationId === a.id && r.authorId === current.id
      );
      return {
        id: a.id,
        jobId: j.id,
        title: j.title,
        wage: j.wage,
        day: j.day,
        timing: j.timing,
        location: j.location,
        status: a.status,
        paid: a.paid,
        otherId: a.workerId,
        otherName: worker?.name ?? "Worker",
        otherSkills: worker?.skills ?? "",
        otherLocation: worker?.location ?? "",
        otherAvailable: worker?.available ?? false,
        otherBio: worker?.bio ?? "",
        otherAvgRating: stats.avg,
        otherRatingCount: stats.count,
        alreadyRated,
      };
    });
  } else {
    const [nonAdmins, reportList] = await Promise.all([
      db.select().from(user).where(ne(user.role, "admin")).orderBy(desc(user.createdAt)),
      db.select().from(reports).orderBy(desc(reports.id)),
    ]);

    adminUsers = nonAdmins.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      skills: u.skills,
      location: u.location,
      available: u.available,
      verified: u.verified,
      blocked: u.blocked,
      phone: u.phone,
      bio: u.bio,
    }));

    adminReports = reportList.map((r) => {
      const rep = userMap.get(r.reporterId);
      return {
        id: r.id,
        reporterId: r.reporterId,
        reporterName: rep?.name ?? "User",
        reporterEmail: rep?.email ?? "",
        category: r.category,
        reason: r.reason,
        resolved: r.resolved,
        resolutionNote: r.resolutionNote,
      };
    });
  }

  const earnings = appRows
    .filter((a) => a.paid === 2)
    .reduce((sum, a) => sum + a.wage, 0);

  const payload: DashboardData = {
    currentUser: {
      id: current.id,
      name: current.name,
      email: current.email,
      role: current.role,
      skills: current.skills,
      location: current.location,
      available: current.available,
      verified: current.verified,
      blocked: current.blocked,
      phone: current.phone,
      bio: current.bio,
    },
    jobs: jobRows,
    applications: appRows,
    ratingsReceived: myRatingsReceived,
    adminUsers,
    adminReports,
    earnings,
  };

  return <DashboardClient data={payload} />;
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardLoader />
    </Suspense>
  );
}
