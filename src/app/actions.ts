"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { getDb, getSql } from "@/db";
import { applications, jobs, ratings, reports, user } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function updateProfileAction(formData: FormData): Promise<ActionResult> {
  const startedAt = performance.now();
  try {
    const current = await getCurrentUser();
    if (!current || (current.role !== "worker" && current.role !== "employer")) {
      return { ok: false, message: "Unauthorized." };
    }
    const skills = String(formData.get("skills") ?? "").trim();
    const location = String(formData.get("location") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const bio = String(formData.get("bio") ?? "").trim();
    const available = String(formData.get("available") ?? "1") === "1";

    if (!location) {
      return { ok: false, message: "City or locality is required." };
    }

    await getDb()
      .update(user)
      .set({ skills, location, phone, bio, available, updatedAt: new Date() })
      .where(eq(user.id, current.id));

    metric("workconnect.profile.updated", 1, { role: current.role, outcome: "success" });
    revalidatePath("/dashboard");
    return { ok: true, message: "Profile updated." };
  } catch (err) {
    metric("workconnect.profile.updated", 1, { outcome: "error" });
    console.error("updateProfileAction error:", err);
    return { ok: false, message: "Could not update profile." };
  } finally {
    metric("workconnect.action.duration_ms", performance.now() - startedAt, { action: "profile" });
  }
}

export async function createJobAction(formData: FormData): Promise<ActionResult> {
  const startedAt = performance.now();
  try {
    const current = await getCurrentUser();
    if (!current || current.role !== "employer") {
      return { ok: false, message: "Only employers can post jobs." };
    }
    if (!current.verified) {
      return { ok: false, message: "Admin review required before posting jobs." };
    }

    const title = String(formData.get("title") ?? "").trim();
    const skills = String(formData.get("skills") ?? "").trim();
    const location = String(formData.get("location") ?? "").trim();
    const day = String(formData.get("day") ?? "").trim();
    const timing = String(formData.get("timing") ?? "").trim();
    const details = String(formData.get("details") ?? "").trim();
    const wage = Number.parseInt(String(formData.get("wage") ?? ""), 10);

    const today = new Date().toISOString().slice(0, 10);
    if (!title || !skills || !location || !day || !timing || !details || !Number.isFinite(wage) || wage <= 0) {
      return { ok: false, message: "Please complete all fields with a valid positive wage." };
    }
    if (day < today) {
      return { ok: false, message: "Job date must be today or a future date." };
    }

    await getDb().insert(jobs).values({
      employerId: current.id,
      title,
      skills,
      location,
      day,
      timing,
      wage,
      details,
      closed: false,
    });

    metric("workconnect.job.posted", 1, { outcome: "success" });
    revalidatePath("/dashboard");
    revalidatePath("/");
    return { ok: true, message: "Job published!" };
  } catch (err) {
    metric("workconnect.job.posted", 1, { outcome: "error" });
    console.error("createJobAction error:", err);
    return { ok: false, message: "Failed to publish job." };
  } finally {
    metric("workconnect.action.duration_ms", performance.now() - startedAt, { action: "create_job" });
  }
}

export async function applyJobAction(jobId: number): Promise<ActionResult> {
  const startedAt = performance.now();
  try {
    const current = await getCurrentUser();
    if (!current || current.role !== "worker") {
      return { ok: false, message: "Only workers can apply to jobs." };
    }
    if (!current.available) {
      return { ok: false, message: "Switch your profile to Available before applying." };
    }

    const db = getDb();
    const jobRows = await db
      .select({
        id: jobs.id,
        day: jobs.day,
        closed: jobs.closed,
        employerVerified: user.verified,
        employerBlocked: user.blocked,
      })
      .from(jobs)
      .innerJoin(user, eq(user.id, jobs.employerId))
      .where(eq(jobs.id, jobId))
      .limit(1);

    const job = jobRows[0];
    const today = new Date().toISOString().slice(0, 10);
    if (!job || job.closed || !job.employerVerified || job.employerBlocked || job.day < today) {
      return { ok: false, message: "This job is no longer accepting applications." };
    }

    const existing = await db
      .select({ id: applications.id })
      .from(applications)
      .where(and(eq(applications.jobId, jobId), eq(applications.workerId, current.id)))
      .limit(1);

    if (existing[0]) {
      return { ok: false, message: "You have already applied to this job." };
    }

    await db.insert(applications).values({
      jobId,
      workerId: current.id,
      status: "applied",
      paid: 0,
    });

    metric("workconnect.application.created", 1, { outcome: "success" });
    revalidatePath("/dashboard");
    return { ok: true, message: "Application sent!" };
  } catch (err) {
    metric("workconnect.application.created", 1, { outcome: "error" });
    console.error("applyJobAction error:", err);
    return { ok: false, message: "Could not submit application." };
  } finally {
    metric("workconnect.action.duration_ms", performance.now() - startedAt, { action: "apply" });
  }
}

export async function applicationAction(
  applicationId: number,
  action: "accept" | "reject" | "cancel" | "complete" | "pay" | "confirm"
): Promise<ActionResult> {
  const startedAt = performance.now();
  try {
    const current = await getCurrentUser();
    if (!current || (current.role !== "worker" && current.role !== "employer")) {
      return { ok: false, message: "Unauthorized." };
    }

    const db = getDb();
    const rows = await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        workerId: applications.workerId,
        status: applications.status,
        paid: applications.paid,
        employerId: jobs.employerId,
        closed: jobs.closed,
      })
      .from(applications)
      .innerJoin(jobs, eq(jobs.id, applications.jobId))
      .where(eq(applications.id, applicationId))
      .limit(1);

    const record = rows[0];
    if (!record || (current.id !== record.workerId && current.id !== record.employerId)) {
      return { ok: false, message: "Forbidden." };
    }

    const isEmployer = current.id === record.employerId;

    if (isEmployer && record.status === "applied" && action === "accept") {
      // Atomic single-hire lock via Neon HTTP SQL transaction
      const sql = getSql();
      const [closedRows] = await sql.transaction([
        sql`UPDATE jobs SET closed = true WHERE id = ${record.jobId} AND closed = false RETURNING id`,
      ]);
      if (!closedRows || closedRows.length === 0) {
        return { ok: false, message: "Another worker was already hired for this job." };
      }
      await db
        .update(applications)
        .set({ status: "rejected", updatedAt: new Date() })
        .where(
          and(
            eq(applications.jobId, record.jobId),
            ne(applications.id, applicationId),
            eq(applications.status, "applied")
          )
        );
      await db
        .update(applications)
        .set({ status: "accepted", updatedAt: new Date() })
        .where(eq(applications.id, applicationId));

      metric("workconnect.application.action", 1, { action: "accept", outcome: "success" });
      revalidatePath("/dashboard");
      revalidatePath("/");
      return { ok: true, message: "Worker hired and job closed to other applicants." };
    }

    let nextStatus: string | null = null;
    if (isEmployer && record.status === "applied" && action === "reject") {
      nextStatus = "rejected";
    } else if ((record.status === "applied" || record.status === "accepted") && action === "cancel") {
      nextStatus = "cancelled";
    } else if (!isEmployer && record.status === "accepted" && action === "complete") {
      nextStatus = "submitted";
    } else if (isEmployer && record.status === "submitted" && action === "complete") {
      nextStatus = "completed";
    }

    if (nextStatus) {
      await db
        .update(applications)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(eq(applications.id, applicationId));
      metric("workconnect.application.action", 1, { action, outcome: "success" });
      revalidatePath("/dashboard");
      return { ok: true, message: `Updated status to ${nextStatus}.` };
    }

    if (isEmployer && record.status === "completed" && action === "pay" && record.paid === 0) {
      await db
        .update(applications)
        .set({ paid: 1, updatedAt: new Date() })
        .where(eq(applications.id, applicationId));
      metric("workconnect.payment.recorded", 1, { outcome: "success" });
      revalidatePath("/dashboard");
      return { ok: true, message: "Payment recorded. Awaiting worker confirmation." };
    }

    if (!isEmployer && record.status === "completed" && action === "confirm" && record.paid === 1) {
      await db
        .update(applications)
        .set({ paid: 2, updatedAt: new Date() })
        .where(eq(applications.id, applicationId));
      metric("workconnect.payment.confirmed", 1, { outcome: "success" });
      revalidatePath("/dashboard");
      return { ok: true, message: "Payment receipt confirmed!" };
    }

    return { ok: false, message: "Invalid action for the current job state." };
  } catch (err) {
    metric("workconnect.application.action", 1, { action, outcome: "error" });
    console.error("applicationAction error:", err);
    return { ok: false, message: "Could not complete action." };
  } finally {
    metric("workconnect.action.duration_ms", performance.now() - startedAt, { action });
  }
}

export async function submitRatingAction(formData: FormData): Promise<ActionResult> {
  const startedAt = performance.now();
  try {
    const current = await getCurrentUser();
    if (!current || (current.role !== "worker" && current.role !== "employer")) {
      return { ok: false, message: "Unauthorized." };
    }

    const applicationId = Number.parseInt(String(formData.get("applicationId") ?? ""), 10);
    const stars = Number.parseInt(String(formData.get("stars") ?? ""), 10);
    const comment = String(formData.get("comment") ?? "").trim();

    if (!Number.isFinite(applicationId) || !Number.isFinite(stars) || stars < 1 || stars > 5) {
      return { ok: false, message: "Select a valid 1 to 5 star rating." };
    }

    const db = getDb();
    const rows = await db
      .select({
        id: applications.id,
        workerId: applications.workerId,
        status: applications.status,
        employerId: jobs.employerId,
      })
      .from(applications)
      .innerJoin(jobs, eq(jobs.id, applications.jobId))
      .where(eq(applications.id, applicationId))
      .limit(1);

    const record = rows[0];
    if (!record || record.status !== "completed") {
      return { ok: false, message: "Ratings are allowed only for completed jobs." };
    }
    if (current.id !== record.workerId && current.id !== record.employerId) {
      return { ok: false, message: "Forbidden." };
    }

    const targetId = current.id === record.employerId ? record.workerId : record.employerId;

    const existing = await db
      .select({ applicationId: ratings.applicationId })
      .from(ratings)
      .where(and(eq(ratings.applicationId, applicationId), eq(ratings.authorId, current.id)))
      .limit(1);

    if (existing[0]) {
      return { ok: false, message: "You already rated this completed job." };
    }

    await db.insert(ratings).values({
      applicationId,
      authorId: current.id,
      targetId,
      stars,
      comment,
    });

    metric("workconnect.rating.submitted", 1, { stars: String(stars), outcome: "success" });
    revalidatePath("/dashboard");
    return { ok: true, message: "Thank you for your feedback!" };
  } catch (err) {
    metric("workconnect.rating.submitted", 1, { outcome: "error" });
    console.error("submitRatingAction error:", err);
    return { ok: false, message: "Could not submit rating." };
  } finally {
    metric("workconnect.action.duration_ms", performance.now() - startedAt, { action: "rate" });
  }
}

export async function submitReportAction(formData: FormData): Promise<ActionResult> {
  const startedAt = performance.now();
  try {
    const current = await getCurrentUser();
    if (!current || (current.role !== "worker" && current.role !== "employer")) {
      return { ok: false, message: "Unauthorized." };
    }
    const category = String(formData.get("category") ?? "general").trim() || "general";
    const reason = String(formData.get("reason") ?? "").trim();
    if (!reason || reason.length < 5) {
      return { ok: false, message: "Please describe the issue (at least 5 characters)." };
    }

    await getDb().insert(reports).values({
      reporterId: current.id,
      category,
      reason,
      resolved: false,
    });

    metric("workconnect.report.submitted", 1, { category, outcome: "success" });
    revalidatePath("/dashboard");
    return { ok: true, message: "Report submitted to safety moderators." };
  } catch (err) {
    metric("workconnect.report.submitted", 1, { outcome: "error" });
    console.error("submitReportAction error:", err);
    return { ok: false, message: "Could not submit report." };
  } finally {
    metric("workconnect.action.duration_ms", performance.now() - startedAt, { action: "report" });
  }
}

export async function moderateUserAction(
  targetUserId: string,
  action: "verify" | "block"
): Promise<ActionResult> {
  try {
    const current = await getCurrentUser();
    if (!current || current.role !== "admin") {
      return { ok: false, message: "Admin privileges required." };
    }

    const db = getDb();
    const targetRows = await db
      .select()
      .from(user)
      .where(eq(user.id, targetUserId))
      .limit(1);

    const target = targetRows[0];
    if (!target || target.role === "admin") {
      return { ok: false, message: "User not found or cannot moderate admin." };
    }

    if (action === "verify") {
      await db
        .update(user)
        .set({ verified: !target.verified, updatedAt: new Date() })
        .where(eq(user.id, targetUserId));
    } else {
      await db
        .update(user)
        .set({ blocked: !target.blocked, updatedAt: new Date() })
        .where(eq(user.id, targetUserId));
    }

    metric("workconnect.admin.moderate", 1, { action, outcome: "success" });
    revalidatePath("/dashboard");
    return { ok: true, message: "User moderation status updated." };
  } catch (err) {
    console.error("moderateUserAction error:", err);
    return { ok: false, message: "Moderation failed." };
  }
}

export async function resolveReportAction(
  reportId: number,
  resolutionNote = ""
): Promise<ActionResult> {
  try {
    const current = await getCurrentUser();
    if (!current || current.role !== "admin") {
      return { ok: false, message: "Admin privileges required." };
    }

    await getDb()
      .update(reports)
      .set({ resolved: true, resolutionNote: resolutionNote.trim() })
      .where(eq(reports.id, reportId));

    metric("workconnect.admin.report_resolved", 1, { outcome: "success" });
    revalidatePath("/dashboard");
    return { ok: true, message: "Report marked resolved." };
  } catch (err) {
    console.error("resolveReportAction error:", err);
    return { ok: false, message: "Could not resolve report." };
  }
}
