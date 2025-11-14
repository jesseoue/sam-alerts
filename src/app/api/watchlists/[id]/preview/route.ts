import { db, getOrCreateUserAndOrg } from "@/db";
import { watchlists } from "@/db/schema";
import { buildSamPreviewParams, fetchSamOpportunities } from "@/lib/sam";
import { subDays } from "date-fns";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { organization } = await getOrCreateUserAndOrg();

    // Verify ownership and get watchlist
    const watchlist = await db.query.watchlists.findFirst({
      where: and(
        eq(watchlists.id, id),
        eq(watchlists.organizationId, organization.id)
      ),
    });

    if (!watchlist) {
      return NextResponse.json(
        { error: "Watchlist not found" },
        { status: 404 }
      );
    }

    // Run preview query for last 7 days
    const fromDate = subDays(new Date(), 7);
    const toDate = new Date();

    const queryParams = buildSamPreviewParams(watchlist, fromDate, toDate);
    const opportunities = await fetchSamOpportunities(
      fromDate,
      toDate,
      queryParams
    );

    return NextResponse.json({
      opportunities,
      count: opportunities.length,
      fromDate: fromDate.toISOString(),
      toDate: toDate.toISOString(),
    });
  } catch (error) {
    console.error("Error previewing watchlist:", error);
    return NextResponse.json(
      {
        error: "Failed to preview watchlist",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

