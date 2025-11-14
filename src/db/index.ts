import { auth } from "@clerk/nextjs/server";
import { Pool } from "@neondatabase/serverless";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });

/**
 * Get or create the current user and their organization based on Clerk auth
 * This should be called in server components and API routes
 */
export async function getOrCreateUserAndOrg() {
  const { userId: clerkUserId } = await auth();

  if (!clerkUserId) {
    throw new Error("Unauthorized: No Clerk user ID found");
  }

  // Get user info from Clerk if needed
  const { clerkClient } = await import("@clerk/nextjs/server");
  const clerkUser = await (await clerkClient()).users.getUser(clerkUserId);

  // Upsert user
  const [user] = await db
    .insert(schema.users)
    .values({
      clerkUserId,
      email: clerkUser.emailAddresses[0]?.emailAddress || "",
    })
    .onConflictDoUpdate({
      target: schema.users.clerkUserId,
      set: {
        email: clerkUser.emailAddresses[0]?.emailAddress || "",
        updatedAt: new Date(),
      },
    })
    .returning();

  // Check if user has an organization
  const existingMembership = await db.query.organizationMembers.findFirst({
    where: eq(schema.organizationMembers.userId, user.id),
    with: {
      organization: {
        with: {
          subscription: true,
        },
      },
    },
  });

  if (existingMembership) {
    return {
      user,
      organization: existingMembership.organization,
      subscription: existingMembership.organization.subscription!,
    };
  }

  // Create default organization for the user
  const orgSlug = `org-${user.id.substring(0, 8)}-${Date.now()}`;
  const [organization] = await db
    .insert(schema.organizations)
    .values({
      name: `${clerkUser.firstName || "User"}'s Organization`,
      slug: orgSlug,
    })
    .onConflictDoNothing({ target: schema.organizations.slug })
    .returning();

  // If organization wasn't created due to conflict, try to fetch existing one
  if (!organization) {
    const existingOrg = await db.query.organizationMembers.findFirst({
      where: eq(schema.organizationMembers.userId, user.id),
      with: {
        organization: {
          with: {
            subscription: true,
          },
        },
      },
    });

    if (existingOrg) {
      return {
        user,
        organization: existingOrg.organization,
        subscription: existingOrg.organization.subscription!,
      };
    }

    throw new Error("Failed to create or find organization");
  }

  // Create organization membership
  await db.insert(schema.organizationMembers).values({
    organizationId: organization.id,
    userId: user.id,
    role: "owner",
  });

  // Create default subscription
  const [subscription] = await db
    .insert(schema.subscriptions)
    .values({
      organizationId: organization.id,
      plan: "free",
      status: "active",
      maxWatchlists: 5,
      maxDailyAlerts: 100,
    })
    .returning();

  return {
    user,
    organization,
    subscription,
  };
}

/**
 * Get current user's organization context without creating anything
 * Throws if user doesn't exist or doesn't have an organization
 */
export async function getCurrentUserAndOrg() {
  const { userId: clerkUserId } = await auth();

  if (!clerkUserId) {
    throw new Error("Unauthorized: No Clerk user ID found");
  }

  const user = await db.query.users.findFirst({
    where: eq(schema.users.clerkUserId, clerkUserId),
  });

  if (!user) {
    throw new Error("User not found");
  }

  const membership = await db.query.organizationMembers.findFirst({
    where: eq(schema.organizationMembers.userId, user.id),
    with: {
      organization: {
        with: {
          subscription: true,
        },
      },
    },
  });

  if (!membership) {
    throw new Error("User is not a member of any organization");
  }

  return {
    user,
    organization: membership.organization,
    subscription: membership.organization.subscription!,
  };
}

