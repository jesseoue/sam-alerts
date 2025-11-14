import { db } from "@/db";
import {
  emailLogs,
  opportunities,
  usageEvents,
  userOpportunityNotifications,
  users,
  watchlists,
} from "@/db/schema";
import { buildWatchlistSqlFilter } from "@/lib/sam";
import { subDays, subHours, subWeeks } from "date-fns";
import { and, eq, gte, isNull, lt, notExists, or } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    // Verify cron secret
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("Starting watchlist matching job...");

    const now = new Date();
    let watchlistsProcessed = 0;
    let opportunitiesMatched = 0;
    let emailsSent = 0;

    // Load all active watchlists that need checking
    const activeWatchlists = await db.query.watchlists.findMany({
      where: and(
        eq(watchlists.isActive, true),
        or(
          // Never checked
          isNull(watchlists.lastCheckedAt),
          // Immediate: > 1 hour ago
          and(
            eq(watchlists.notificationFrequency, "immediate"),
            lt(watchlists.lastCheckedAt, subHours(now, 1))
          ),
          // Daily: > 24 hours ago
          and(
            eq(watchlists.notificationFrequency, "daily"),
            lt(watchlists.lastCheckedAt, subDays(now, 1))
          ),
          // Weekly: > 7 days ago
          and(
            eq(watchlists.notificationFrequency, "weekly"),
            lt(watchlists.lastCheckedAt, subWeeks(now, 1))
          )
        )
      ),
      with: {
        user: true,
        organization: true,
      },
    });

    console.log(`Found ${activeWatchlists.length} watchlists to process`);

    // Group new matches by user for batched emails
    const userMatches = new Map<
      string,
      {
        user: typeof users.$inferSelect;
        organization: { id: string; name: string };
        watchlistMatches: Array<{
          watchlist: typeof watchlists.$inferSelect;
          opportunities: Array<typeof opportunities.$inferSelect>;
        }>;
      }
    >();

    for (const watchlist of activeWatchlists) {
      try {
        console.log(`Processing watchlist: ${watchlist.name} (${watchlist.id})`);

        // Determine the date window for this watchlist
        const fromDate = watchlist.lastCheckedAt || subDays(now, 7);

        // Build SQL filter for this watchlist
        const watchlistFilter = buildWatchlistSqlFilter(watchlist);

        if (!watchlistFilter) {
          console.log(`Watchlist ${watchlist.id} has no filters, skipping`);
          continue;
        }

        // Find matching opportunities that:
        // 1. Match the watchlist filters
        // 2. Were posted after lastCheckedAt
        // 3. Haven't been notified to this user/watchlist combo yet
        const matchingOpportunities = await db.query.opportunities.findMany({
          where: and(
            watchlistFilter,
            gte(opportunities.postedDate, fromDate.toISOString().split("T")[0]),
            notExists(
              db
                .select()
                .from(userOpportunityNotifications)
                .where(
                  and(
                    eq(userOpportunityNotifications.watchlistId, watchlist.id),
                    eq(
                      userOpportunityNotifications.noticeId,
                      opportunities.noticeId
                    )
                  )
                )
            )
          ),
          limit: 100, // Limit per watchlist to avoid overwhelming
        });

        console.log(
          `Found ${matchingOpportunities.length} new matches for watchlist ${watchlist.id}`
        );

        if (matchingOpportunities.length > 0) {
          // Insert notification records
          for (const opportunity of matchingOpportunities) {
            await db.insert(userOpportunityNotifications).values({
              organizationId: watchlist.organizationId,
              userId: watchlist.userId,
              watchlistId: watchlist.id,
              noticeId: opportunity.noticeId,
              status: "sent", // Will update after email sent
            });

            // Log usage event
            await db.insert(usageEvents).values({
              organizationId: watchlist.organizationId,
              userId: watchlist.userId,
              eventType: "opportunity_matched",
              metadata: {
                watchlistId: watchlist.id,
                noticeId: opportunity.noticeId,
              },
            });

            opportunitiesMatched++;
          }

          // Group matches by user for batched email
          const userKey = watchlist.userId;
          if (!userMatches.has(userKey)) {
            userMatches.set(userKey, {
              user: watchlist.user,
              organization: watchlist.organization,
              watchlistMatches: [],
            });
          }

          userMatches.get(userKey)!.watchlistMatches.push({
            watchlist,
            opportunities: matchingOpportunities,
          });
        }

        // Update lastCheckedAt
        await db
          .update(watchlists)
          .set({ lastCheckedAt: now })
          .where(eq(watchlists.id, watchlist.id));

        watchlistsProcessed++;
      } catch (error) {
        console.error(`Error processing watchlist ${watchlist.id}:`, error);
        // Continue with next watchlist
      }
    }

    // Send email notifications
    // For now, just log the emails to send
    // The actual email sending will be implemented with Resend in the next step
    for (const [userId, userData] of userMatches) {
      try {
        console.log(
          `Sending notification to user ${userId} for ${userData.watchlistMatches.length} watchlists`
        );

        // TODO: Send actual email via Resend
        // For now, just create email log entries
        for (const match of userData.watchlistMatches) {
          for (const opportunity of match.opportunities) {
            await db.insert(emailLogs).values({
              organizationId: userData.organization.id,
              userId: userData.user.id,
              watchlistId: match.watchlist.id,
              noticeId: opportunity.noticeId,
              resendMessageId: null,
              subject: `New opportunity: ${opportunity.title}`,
              toEmail: userData.user.email,
              status: "queued", // Will be "sent" after actual send
            });
          }
        }

        emailsSent++;
      } catch (error) {
        console.error(`Error sending email to user ${userId}:`, error);
      }
    }

    console.log(
      `Watchlist matching complete: ${watchlistsProcessed} processed, ${opportunitiesMatched} matched, ${emailsSent} emails queued`
    );

    return NextResponse.json({
      success: true,
      summary: {
        watchlistsProcessed,
        opportunitiesMatched,
        emailsQueued: emailsSent,
        timestamp: now.toISOString(),
      },
    });
  } catch (error) {
    console.error("Error in watchlist matching job:", error);
    return NextResponse.json(
      {
        error: "Watchlist matching job failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

