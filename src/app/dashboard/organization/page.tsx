import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getOrCreateUserAndOrg } from "@/db";

export default async function OrganizationPage() {
  const { organization, subscription } = await getOrCreateUserAndOrg();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Organization</h1>
        <p className="text-muted-foreground mt-1">
          Manage your organization settings and subscription
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organization Details</CardTitle>
          <CardDescription>Your organization information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Name</label>
            <p className="text-lg">{organization.name}</p>
          </div>
          <div>
            <label className="text-sm font-medium">Slug</label>
            <p className="text-muted-foreground">{organization.slug}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
          <CardDescription>Your current plan and limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">Current Plan</label>
              <p className="text-lg capitalize">{subscription.plan}</p>
            </div>
            <Badge variant={subscription.status === "active" ? "default" : "secondary"} className="capitalize">
              {subscription.status}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Max Watchlists</label>
              <p className="text-2xl font-bold">{subscription.maxWatchlists}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Max Daily Alerts</label>
              <p className="text-2xl font-bold">{subscription.maxDailyAlerts}</p>
            </div>
          </div>

          {subscription.currentPeriodEnd && (
            <div className="pt-4 border-t">
              <label className="text-sm font-medium text-muted-foreground">Period Ends</label>
              <p>{new Date(subscription.currentPeriodEnd).toLocaleDateString()}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

