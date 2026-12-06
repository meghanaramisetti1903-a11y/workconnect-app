import { cache } from "react";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/db";
import { user, type DbUser } from "@/db/schema";

export const getCurrentUser = cache(async (): Promise<DbUser | null> => {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });
  if (!session?.user?.id) {
    return null;
  }
  const rows = await getDb()
    .select()
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  const current = rows[0];
  if (!current || current.blocked) {
    return null;
  }
  return current;
});
