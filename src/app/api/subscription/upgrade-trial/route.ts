import { db, getCurrentUserAndOrg } from "@/db";
import { subscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const { organization, subscription } = await getCurrentUserAndOrg();

    // Check if already on a paid plan
    if (subscription && subscription.plan !== "free") {
      return NextResponse.json(
        { error: "Already on a paid plan" },
        { status: 400 }
      );
    }

    // Upgrade to 7-day trial
    const trialEndDate = new Date();
    trialEndDate.setDate(trialEndDate.getDate() + 7);

    const [updatedSubscription] = await db
      .update(subscriptions)
      .set({
        plan: "starter",
        status: "trialing",
        currentPeriodStart: new Date(),
        currentPeriodEnd: trialEndDate,
        maxWatchlists: 20,
        maxDailyAlerts: 500,
        updatedAt: new Date(),
      })
      .where(eq(subscriptions.organizationId, organization.id))
      .returning();

    return NextResponse.json({
      success: true,
      subscription: {
        plan: updatedSubscription.plan,
        status: updatedSubscription.status,
        trialEndsAt: updatedSubscription.currentPeriodEnd,
      },
      message: "Welcome to your 7-day trial! 🎉",
    });
  } catch (error) {
    console.error("Error upgrading subscription:", error);
    return NextResponse.json(
      {
        error: "Failed to upgrade subscription",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

