import { db, getOrCreateUserAndOrg } from "@/db";
import { watchlists } from "@/db/schema";
import { updateWatchlistSchema } from "@/lib/validators";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { organization } = await getOrCreateUserAndOrg();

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

    return NextResponse.json({ watchlist });
  } catch (error) {
    console.error("Error fetching watchlist:", error);
    return NextResponse.json(
      { error: "Failed to fetch watchlist" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { organization } = await getOrCreateUserAndOrg();

    // Verify ownership
    const existing = await db.query.watchlists.findFirst({
      where: and(
        eq(watchlists.id, id),
        eq(watchlists.organizationId, organization.id)
      ),
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Watchlist not found" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const validatedData = updateWatchlistSchema.parse(body);

    const [updatedWatchlist] = await db
      .update(watchlists)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(watchlists.id, id))
      .returning();

    return NextResponse.json({
      watchlist: updatedWatchlist,
      message: "Watchlist updated successfully",
    });
  } catch (error) {
    console.error("Error updating watchlist:", error);
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Invalid watchlist data", details: error },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update watchlist" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { organization } = await getOrCreateUserAndOrg();

    // Verify ownership
    const existing = await db.query.watchlists.findFirst({
      where: and(
        eq(watchlists.id, id),
        eq(watchlists.organizationId, organization.id)
      ),
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Watchlist not found" },
        { status: 404 }
      );
    }

    // Soft delete - set isActive to false
    await db
      .update(watchlists)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(watchlists.id, id));

    return NextResponse.json({
      message: "Watchlist deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting watchlist:", error);
    return NextResponse.json(
      { error: "Failed to delete watchlist" },
      { status: 500 }
    );
  }
}

