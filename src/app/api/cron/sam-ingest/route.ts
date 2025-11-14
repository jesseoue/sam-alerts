import { db } from "@/db";
import { opportunities } from "@/db/schema";
import { fetchSamOpportunities, samOpportunityToDb } from "@/lib/sam";
import { subDays } from "date-fns";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    // Verify cron secret
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("Starting SAM.gov ingest job...");

    // Check for days parameter in request body for seeding
    const body = await req.json().catch(() => ({ days: 1 }));
    const daysToFetch = body.days || 1;

    // Fetch opportunities from specified days (default 1 day)
    const fromDate = subDays(new Date(), daysToFetch);
    const toDate = new Date();

    console.log(`Fetching opportunities from ${fromDate} to ${toDate} (${daysToFetch} days)`);

    const samOpportunities = await fetchSamOpportunities(fromDate, toDate);

    console.log(`Fetched ${samOpportunities.length} opportunities from SAM.gov`);

    let insertedCount = 0;
    let updatedCount = 0;

    // Upsert opportunities into database
    for (const samOpp of samOpportunities) {
      try {
        const dbData = samOpportunityToDb(samOpp);

        // Check if opportunity already exists
        const existing = await db.query.opportunities.findFirst({
          where: eq(opportunities.noticeId, samOpp.noticeId),
        });

        if (existing) {
          // Update existing opportunity
          await db
            .update(opportunities)
            .set({
              ...dbData,
              lastSeenAt: new Date(),
              firstSeenAt: existing.firstSeenAt, // Keep original firstSeenAt
            })
            .where(eq(opportunities.noticeId, samOpp.noticeId));
          updatedCount++;
        } else {
          // Insert new opportunity
          await db.insert(opportunities).values({
            ...dbData,
            firstSeenAt: new Date(),
            lastSeenAt: new Date(),
          });
          insertedCount++;
        }
      } catch (error) {
        console.error(
          `Error processing opportunity ${samOpp.noticeId}:`,
          error
        );
        // Continue with next opportunity
      }
    }

    console.log(
      `SAM ingest complete: ${insertedCount} inserted, ${updatedCount} updated`
    );

    return NextResponse.json({
      success: true,
      summary: {
        fetched: samOpportunities.length,
        inserted: insertedCount,
        updated: updatedCount,
        fromDate: fromDate.toISOString(),
        toDate: toDate.toISOString(),
      },
    });
  } catch (error) {
    console.error("Error in SAM ingest job:", error);
    return NextResponse.json(
      {
        error: "SAM ingest job failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

