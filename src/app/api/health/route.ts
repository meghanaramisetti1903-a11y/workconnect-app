import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { metric } from "@vercel/functions";
import { getDb } from "@/db";

export async function GET() {
  await connection();
  const startedAt = performance.now();
  try {
    await getDb().execute(sql`SELECT 1`);
    metric("workconnect.health.check", 1, { outcome: "ok" });
    return Response.json({ ok: true, database: "connected" });
  } catch (err) {
    metric("workconnect.health.check", 1, { outcome: "error" });
    console.error("Health check failed:", err);
    return Response.json({ ok: false, database: "error" }, { status: 500 });
  } finally {
    metric("workconnect.health.duration_ms", performance.now() - startedAt);
  }
}
