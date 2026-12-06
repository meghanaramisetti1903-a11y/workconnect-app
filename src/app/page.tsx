import { Suspense } from "react";
import { and, desc, eq, gte } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";
import { jobs, user } from "@/db/schema";
import { HomeClient, type PublicJobPreview } from "@/components/home-client";
import { Skeleton } from "@/components/ui/skeleton";

async function HomeContent() {
  await connection();
  const today = new Date().toISOString().slice(0, 10);
  let openJobs: PublicJobPreview[] = [];
  try {
    openJobs = await getDb()
      .select({
        id: jobs.id,
        title: jobs.title,
        skills: jobs.skills,
        location: jobs.location,
        day: jobs.day,
        timing: jobs.timing,
        wage: jobs.wage,
        employerName: user.name,
      })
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
      .orderBy(desc(jobs.id))
      .limit(6);
  } catch {
    openJobs = [];
  }

  return <HomeClient openJobs={openJobs} />;
}

function HomeFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <Skeleton className="h-72 w-full rounded-3xl" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-36 rounded-2xl" />
        <Skeleton className="h-36 rounded-2xl" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}
