import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { env } from "@/env";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { organization, type user } from "@/lib/db/schema";

/**
 * Better Auth server configuration.
 *
 * Security model (see task-3 brief):
 * - Email + password only.
 * - `role` is an additional user field that is NEVER accepted from client
 *   input (`input: false`). Public sign-up therefore always yields role
 *   "owner" (the default). Role "tenant" can only be created server-side via
 *   `createTenantUser` (used by the invitation flow in Phase 3.3).
 * - On owner creation we automatically create exactly one `organization` row
 *   owned by that user. This is done in a server-side database hook — never
 *   in client code — reading the "nama usaha" (businessName) from the
 *   sign-up request body.
 */
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    // Owners land straight in the dashboard after sign-up.
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        // CRITICAL: never accept role from the client. Public sign-up always
        // defaults to "owner"; "tenant" is set server-side only.
        input: false,
        defaultValue: "owner",
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (createdUser, context) => {
          // Only owners get an auto-created organization. Tenant users
          // (created via createTenantUser) must never own an org.
          if ((createdUser as { role?: string }).role !== "owner") {
            return;
          }

          const rawName =
            (context?.body?.businessName as string | undefined)?.trim() || "";
          const orgName =
            rawName.length > 0 ? rawName : `Usaha ${createdUser.name}`;

          await db.insert(organization).values({
            name: orgName,
            ownerUserId: createdUser.id,
          });
        },
      },
    },
  },
  plugins: [
    // Keeps Set-Cookie headers working from Next.js server actions.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;

/**
 * Creates a Better Auth user with role "tenant" and an email/password
 * credential, WITHOUT creating an organization. Intended for the invitation
 * acceptance flow (Phase 3.3) only. Never call this from unauthenticated
 * client-facing code paths.
 *
 * @returns the created user's id.
 */
export async function createTenantUser(input: {
  email: string;
  password: string;
  name: string;
}): Promise<string> {
  const ctx = await auth.$context;

  const created = await ctx.internalAdapter.createUser({
    email: input.email.toLowerCase(),
    name: input.name,
    emailVerified: false,
    // Server-trusted role assignment — this is the only path to a tenant user.
    role: "tenant",
  } as typeof user.$inferInsert);

  if (!created) {
    throw new Error("Gagal membuat akun penyewa.");
  }

  const hash = await ctx.password.hash(input.password);
  await ctx.internalAdapter.linkAccount({
    userId: created.id,
    providerId: "credential",
    accountId: created.id,
    password: hash,
  });

  return created.id;
}
