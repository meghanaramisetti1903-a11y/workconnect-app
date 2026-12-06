import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

function createAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET || process.env.AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    trustedOrigins: ["http://localhost:3000", "http://127.0.0.1:3000", "https://*.vercel.app"],
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema,
      transaction: false,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "worker",
          input: true,
        },
        skills: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        location: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        available: {
          type: "boolean",
          required: false,
          defaultValue: true,
          input: true,
        },
        verified: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
        blocked: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        bio: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (userData) => {
            const rawRole = typeof userData.role === "string" ? userData.role : "worker";
            const safeRole = rawRole === "employer" ? "employer" : "worker";
            return {
              data: {
                ...userData,
                role: safeRole,
                verified: false,
                blocked: false,
              },
            };
          },
        },
      },
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    plugins: [nextCookies()],
  });
}

let _auth: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  if (!_auth) {
    _auth = createAuth();
  }
  return _auth;
}
