import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db, getOrCreateUserAndOrg } from "@/db";
import { watchlists } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { Eye, Plus, Settings } from "lucide-react";
import Link from "next/link";

export default async function WatchlistsPage() {
  const { organization } = await getOrCreateUserAndOrg();

  const orgWatchlists = await db.query.watchlists.findMany({
    where: and(
      eq(watchlists.organizationId, organization.id),
      eq(watchlists.isActive, true)
    ),
    orderBy: (watchlists, { desc }) => [desc(watchlists.createdAt)],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Watchlists</h1>
          <p className="text-muted-foreground mt-1">
            Manage your SAM.gov opportunity watchlists
          </p>
        </div>
        <Link href="/dashboard/watchlists/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Watchlist
          </Button>
        </Link>
      </div>

      {orgWatchlists.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-muted-foreground text-center mb-4">
              You haven't created any watchlists yet.<br />
              Create your first watchlist to start tracking SAM.gov opportunities.
            </p>
            <Link href="/dashboard/watchlists/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create Your First Watchlist
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {orgWatchlists.map((watchlist) => (
            <Card key={watchlist.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle>{watchlist.name}</CardTitle>
                    <CardDescription className="mt-2">
                      <div className="flex flex-wrap gap-2">
                        {watchlist.states && watchlist.states.length > 0 && (
                          <Badge variant="secondary">
                            {watchlist.states.length} state{watchlist.states.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                        {watchlist.naicsCodes && watchlist.naicsCodes.length > 0 && (
                          <Badge variant="secondary">
                            {watchlist.naicsCodes.length} NAICS code{watchlist.naicsCodes.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                        {watchlist.procurementTypes && watchlist.procurementTypes.length > 0 && (
                          <Badge variant="secondary">
                            {watchlist.procurementTypes.length} procurement type{watchlist.procurementTypes.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                        <Badge variant="outline" className="capitalize">
                          {watchlist.notificationFrequency} alerts
                        </Badge>
                      </div>
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Link href={`/dashboard/watchlists/${watchlist.id}/results`}>
                    <Button variant="outline" size="sm">
                      <Eye className="mr-2 h-4 w-4" />
                      View Results
                    </Button>
                  </Link>
                  <Link href={`/dashboard/watchlists/${watchlist.id}`}>
                    <Button variant="outline" size="sm">
                      <Settings className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                  </Link>
                </div>
                {watchlist.lastCheckedAt && (
                  <p className="text-xs text-muted-foreground mt-3">
                    Last checked: {new Date(watchlist.lastCheckedAt).toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

