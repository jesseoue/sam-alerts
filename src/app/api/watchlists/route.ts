import { db, getOrCreateUserAndOrg } from "@/db";
import { usageEvents, watchlists } from "@/db/schema";
import { watchlistSchema } from "@/lib/validators";
import { subDays } from "date-fns";
import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { user, organization } = await getOrCreateUserAndOrg();

    // Get all watchlists for the organization
    const orgWatchlists = await db.query.watchlists.findMany({
      where: and(
        eq(watchlists.organizationId, organization.id),
        eq(watchlists.isActive, true)
      ),
      orderBy: (watchlists, { desc }) => [desc(watchlists.createdAt)],
    });

    // Get match counts for last 7 days for each watchlist
    const sevenDaysAgo = subDays(new Date(), 7);
    const watchlistsWithCounts = await Promise.all(
      orgWatchlists.map(async (watchlist) => {
        const matchCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(sql`user_opportunity_notifications`)
          .where(
            and(
              sql`watchlist_id = ${watchlist.id}`,
              sql`first_notified_at >= ${sevenDaysAgo.toISOString()}`
            )
          );

        return {
          ...watchlist,
          matchCount: Number(matchCount[0]?.count || 0),
        };
      })
    );

    return NextResponse.json({
      watchlists: watchlistsWithCounts,
    });
  } catch (error) {
    console.error("Error fetching watchlists:", error);
    return NextResponse.json(
      { error: "Failed to fetch watchlists" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { user, organization, subscription } = await getOrCreateUserAndOrg();

    // Check if organization has reached watchlist limit
    const existingWatchlists = await db
      .select({ count: sql<number>`count(*)` })
      .from(watchlists)
      .where(
        and(
          eq(watchlists.organizationId, organization.id),
          eq(watchlists.isActive, true)
        )
      );

    const watchlistCount = Number(existingWatchlists[0]?.count || 0);
    if (watchlistCount >= subscription.maxWatchlists) {
      return NextResponse.json(
        {
          error: `Watchlist limit reached. Your ${subscription.plan} plan allows ${subscription.maxWatchlists} watchlists.`,
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const validatedData = watchlistSchema.parse(body);

    // Create watchlist
    const [newWatchlist] = await db
      .insert(watchlists)
      .values({
        organizationId: organization.id,
        userId: user.id,
        name: validatedData.name,
        keywords: validatedData.keywords || null,
        states: validatedData.states || [],
        naicsCodes: validatedData.naicsCodes || [],
        procurementTypes: validatedData.procurementTypes || [],
        setAsideCodes: validatedData.setAsideCodes || [],
        orgNames: validatedData.orgNames || [],
        notificationFrequency: validatedData.notificationFrequency,
        isActive: true,
      })
      .returning();

    // Log usage event
    await db.insert(usageEvents).values({
      organizationId: organization.id,
      userId: user.id,
      eventType: "watchlist_created",
      metadata: { watchlistId: newWatchlist.id },
    });

    return NextResponse.json(
      {
        watchlist: newWatchlist,
        message: "Watchlist created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating watchlist:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Invalid watchlist data", details: error },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create watchlist" },
      { status: 500 }
    );
  }
}

