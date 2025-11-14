import { db } from "@/db";
import { opportunities } from "@/db/schema";
import { analyzeOpportunity } from "@/lib/ai";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: { noticeId: string } }
) {
  try {
    const { noticeId } = params;

    // Get opportunity from database
    const opportunity = await db.query.opportunities.findFirst({
      where: eq(opportunities.noticeId, noticeId),
    });

    if (!opportunity) {
      return NextResponse.json(
        { error: "Opportunity not found" },
        { status: 404 }
      );
    }

    // Check if already analyzed recently (within last 24 hours)
    if (opportunity.aiAnalyzedAt) {
      const dayAgo = new Date();
      dayAgo.setDate(dayAgo.getDate() - 1);

      if (new Date(opportunity.aiAnalyzedAt) > dayAgo && opportunity.aiInsights) {
        return NextResponse.json({
          insights: opportunity.aiInsights,
          cached: true,
        });
      }
    }

    // Generate AI insights
    const insights = await analyzeOpportunity({
      title: opportunity.title,
      type: opportunity.type,
      department: opportunity.department || "Unknown",
      naicsCode: opportunity.naicsCode,
      setAside: opportunity.setAside,
      placeState: opportunity.placeState,
    });

    // Store insights in database
    await db
      .update(opportunities)
      .set({
        aiInsights: insights as unknown as Record<string, unknown>,
        aiAnalyzedAt: new Date(),
      })
      .where(eq(opportunities.noticeId, noticeId));

    return NextResponse.json({
      insights,
      cached: false,
    });
  } catch (error) {
    console.error("Error analyzing opportunity:", error);
    return NextResponse.json(
      {
        error: "Failed to analyze opportunity",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

