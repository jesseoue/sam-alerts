import { OpportunitiesTable } from "@/components/opportunities-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db, getOrCreateUserAndOrg } from "@/db";
import { opportunities, usageEvents, userOpportunityNotifications, watchlists } from "@/db/schema";
import { subDays } from "date-fns";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { Plus } from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const { organization } = await getOrCreateUserAndOrg();

  // Get subscription plan
  const subscription = await db.query.subscriptions.findFirst({
    where: (subscriptions, { eq }) => eq(subscriptions.organizationId, organization.id),
  });
  const isFreePlan = !subscription || subscription.plan === "free";

  // Get total active watchlists
  const totalWatchlists = await db
    .select({ count: sql<number>`count(*)` })
    .from(watchlists)
    .where(
      and(
        eq(watchlists.organizationId, organization.id),
        eq(watchlists.isActive, true)
      )
    );

  // Get opportunities matched in last 7 days
  const sevenDaysAgo = subDays(new Date(), 7);
  const recentMatches = await db
    .select({ count: sql<number>`count(*)` })
    .from(userOpportunityNotifications)
    .where(
      and(
        eq(userOpportunityNotifications.organizationId, organization.id),
        gte(userOpportunityNotifications.firstNotifiedAt, sevenDaysAgo)
      )
    );

  // Get emails sent this period
  const emailsSent = await db
    .select({ count: sql<number>`count(*)` })
    .from(usageEvents)
    .where(
      and(
        eq(usageEvents.organizationId, organization.id),
        eq(usageEvents.eventType, "email_sent"),
        gte(usageEvents.occurredAt, sevenDaysAgo)
      )
    );

  // Get recent watchlists
  const recentWatchlists = await db.query.watchlists.findMany({
    where: and(
      eq(watchlists.organizationId, organization.id),
      eq(watchlists.isActive, true)
    ),
    orderBy: (watchlists, { desc }) => [desc(watchlists.createdAt)],
    limit: 5,
  });

  // Get total opportunities matched (all time)
  const totalOpportunitiesMatched = await db
    .select({ count: sql<number>`count(distinct ${userOpportunityNotifications.noticeId})` })
    .from(userOpportunityNotifications)
    .where(eq(userOpportunityNotifications.organizationId, organization.id));

  // Get recent opportunities (all active opportunities, not just matched ones)
  const recentOpportunities = await db
    .select({
      noticeId: opportunities.noticeId,
      title: opportunities.title,
      solicitationNumber: opportunities.solicitationNumber,
      postedDate: opportunities.postedDate,
      type: opportunities.type,
      department: opportunities.department,
      placeState: opportunities.placeState,
      naicsCode: opportunities.naicsCode,
      setAside: opportunities.setAside,
      uiLink: opportunities.uiLink,
      firstSeenAt: opportunities.firstSeenAt,
      aiInsights: opportunities.aiInsights,
      aiAnalyzedAt: opportunities.aiAnalyzedAt,
    })
    .from(opportunities)
    .where(eq(opportunities.active, true))
    .orderBy(desc(opportunities.firstSeenAt))
    .limit(20);

  const watchlistCount = Number(totalWatchlists[0]?.count || 0);
  const matchCount = Number(recentMatches[0]?.count || 0);
  const emailCount = Number(emailsSent[0]?.count || 0);
  const totalMatchedCount = Number(totalOpportunitiesMatched[0]?.count || 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back to SAM Bid Alerts
          </p>
        </div>
        <Link href="/dashboard/watchlists/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Watchlist
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Watchlists</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{watchlistCount}</div>
            <p className="text-xs text-muted-foreground">
              Monitoring SAM.gov opportunities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Opportunities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalMatchedCount}</div>
            <p className="text-xs text-muted-foreground">
              All time matched opportunities
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Matches (7d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{matchCount}</div>
            <p className="text-xs text-muted-foreground">
              Opportunities in the last 7 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alerts Sent (7d)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{emailCount}</div>
            <p className="text-xs text-muted-foreground">
              Email notifications sent
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Opportunities Table */}
      <OpportunitiesTable
        opportunities={recentOpportunities.map(opp => ({
          ...opp,
          aiInsights: opp.aiInsights as any,
        }))}
        isFreePlan={isFreePlan}
      />

      {/* Recent Watchlists */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Watchlists</CardTitle>
          <CardDescription>
            Your most recently created watchlists
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentWatchlists.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">
                You haven't created any watchlists yet
              </p>
              <Link href="/dashboard/watchlists/new">
                <Button>Create Your First Watchlist</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {recentWatchlists.map((watchlist) => (
                <div
                  key={watchlist.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <h3 className="font-medium">{watchlist.name}</h3>
                    <div className="flex items-center gap-2 mt-2">
                      {watchlist.states && watchlist.states.length > 0 && (
                        <Badge variant="secondary">
                          {watchlist.states.length} state(s)
                        </Badge>
                      )}
                      {watchlist.naicsCodes && watchlist.naicsCodes.length > 0 && (
                        <Badge variant="secondary">
                          {watchlist.naicsCodes.length} NAICS
                        </Badge>
                      )}
                      <Badge variant="outline" className="capitalize">
                        {watchlist.notificationFrequency}
                      </Badge>
                    </div>
                  </div>
                  <Link href={`/dashboard/watchlists/${watchlist.id}`}>
                    <Button variant="outline" size="sm">
                      View
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

