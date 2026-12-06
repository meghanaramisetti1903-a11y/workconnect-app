import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { applications, jobs, ratings, reports, user } from "./schema";
import { getAuth } from "../lib/auth";

async function ensureDemoUser(params: {
  name: string;
  email: string;
  password: string;
  role: "worker" | "employer" | "admin";
  skills: string;
  location: string;
  bio: string;
}) {
  const db = getDb();
  const existing = await db
    .select()
    .from(user)
    .where(eq(user.email, params.email))
    .limit(1);

  if (existing[0]) {
    await db
      .update(user)
      .set({
        role: params.role,
        skills: params.skills,
        location: params.location,
        bio: params.bio,
        verified: true,
        blocked: false,
        available: true,
      })
      .where(eq(user.id, existing[0].id));
    return existing[0].id;
  }

  const created = await getAuth().api.signUpEmail({
    body: {
      name: params.name,
      email: params.email,
      password: params.password,
      role: params.role,
      skills: params.skills,
      location: params.location,
      bio: params.bio,
      available: true,
      phone: "",
    },
  });

  const createdId = created.user.id;
  await db
    .update(user)
    .set({
      role: params.role,
      verified: true,
      blocked: false,
    })
    .where(eq(user.id, createdId));

  return createdId;
}

function futureDay(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const workerId = await ensureDemoUser({
    name: "Raju Kumar (Demo Worker)",
    email: "worker@demo.local",
    password: "Demo12345",
    role: "worker",
    skills: "painting, cleaning, masonry",
    location: "Hyderabad",
    bio: "Experienced interior painter and site helper available for daily-wage assignments across Hyderabad.",
  });

  const employerId = await ensureDemoUser({
    name: "Suresh Builders (Demo Employer)",
    email: "employer@demo.local",
    password: "Demo12345",
    role: "employer",
    skills: "",
    location: "Hyderabad",
    bio: "Local residential renovation & maintenance contractor committed to transparent, same-day upfront wages.",
  });

  const employer2Id = await ensureDemoUser({
    name: "Lakshmi Logistics",
    email: "lakshmi@demo.local",
    password: "Demo12345",
    role: "employer",
    skills: "",
    location: "Secunderabad",
    bio: "Warehouse loading, packing, and event setup crew coordinator.",
  });

  await ensureDemoUser({
    name: "WorkConnect Admin",
    email: "admin@demo.local",
    password: "Demo12345",
    role: "admin",
    skills: "",
    location: "Hyderabad",
    bio: "Platform safety reviewer and dispute moderator.",
  });

  const db = getDb();
  const existingJobs = await db.select().from(jobs).limit(1);

  if (existingJobs.length === 0) {
    const insertedJobs = await db
      .insert(jobs)
      .values([
        {
          employerId,
          title: "Interior Wall Painting (2BHK Flat)",
          skills: "painting, putty",
          location: "Hyderabad",
          day: futureDay(3),
          timing: "9:00 AM – 5:00 PM",
          wage: 900,
          details:
            "Primer and two coats of emulsion paint. Rollers, brushes, drinking water, and lunch break provided. Upfront cash/UPI at 5 PM.",
          closed: false,
        },
        {
          employerId,
          title: "Post-Renovation Deep Cleaning",
          skills: "cleaning, painting",
          location: "Hyderabad",
          day: futureDay(5),
          timing: "8:30 AM – 4:30 PM",
          wage: 750,
          details:
            "Floor scrubbing, window glass wipe-down, and debris bagging. Gloves and masks provided on site.",
          closed: false,
        },
        {
          employerId,
          title: "Compound Wall Plastering & Repair",
          skills: "masonry, plastering",
          location: "Hyderabad",
          day: futureDay(7),
          timing: "8:00 AM – 4:00 PM",
          wage: 1100,
          details:
            "Small brick repair and cement plaster finish. Shade cover and safety boots required (provided if needed).",
          closed: false,
        },
        {
          employerId: employer2Id,
          title: "Warehouse Carton Loading & Sorting",
          skills: "loading, packing",
          location: "Secunderabad",
          day: futureDay(4),
          timing: "10:00 AM – 6:00 PM",
          wage: 800,
          details:
            "Sorting and stacking light retail cartons inside covered warehouse. Tea breaks and direct UPI payout after shift.",
          closed: false,
        },
        {
          employerId: employer2Id,
          title: "Garden & Courtyard Clearing",
          skills: "gardening, cleaning",
          location: "Hyderabad",
          day: futureDay(2),
          timing: "7:30 AM – 2:30 PM",
          wage: 700,
          details:
            "Trimming hedges, sweeping leaves, and bagging garden waste. Tools supplied at gate.",
          closed: false,
        },
        {
          employerId,
          title: "Completed Sample: Kitchen Tile Grouting",
          skills: "masonry, tiling",
          location: "Hyderabad",
          day: futureDay(-2),
          timing: "9:00 AM – 5:00 PM",
          wage: 950,
          details: "Sample completed job demonstrating verified wage confirmation and two-way ratings.",
          closed: true,
        },
      ])
      .returning();

    const completedJob = insertedJobs[insertedJobs.length - 1];
    if (completedJob) {
      const [appRow] = await db
        .insert(applications)
        .values({
          jobId: completedJob.id,
          workerId,
          status: "completed",
          paid: 2,
        })
        .returning();

      if (appRow) {
        await db.insert(ratings).values([
          {
            applicationId: appRow.id,
            authorId: employerId,
            targetId: workerId,
            stars: 5,
            comment: "Punctual, clean tile grouting work, and careful around cabinets.",
          },
          {
            applicationId: appRow.id,
            authorId: workerId,
            targetId: employerId,
            stars: 5,
            comment: "Clear instructions and full ₹950 paid on time via UPI.",
          },
        ]);
      }
    }

    await db.insert(reports).values({
      reporterId: workerId,
      category: "general",
      reason: "Sample safety check: Please confirm safety gear checklist on Madhapur site listings.",
      resolved: false,
    });
  }

  console.log("WorkConnect Neon database seeded! Demo accounts (password: Demo12345):");
  console.log("- worker@demo.local");
  console.log("- employer@demo.local");
  console.log("- admin@demo.local");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
