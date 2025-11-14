import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NewWatchlistPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/watchlists"
          className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Watchlists
        </Link>
        <h1 className="text-3xl font-bold">Create New Watchlist</h1>
        <p className="text-muted-foreground">
          Set up a new SAM.gov watchlist to receive alerts for matching opportunities
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Watchlist Details</CardTitle>
          <CardDescription>
            Configure your search criteria and notification preferences
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Watchlist Name *</Label>
              <Input
                id="name"
                name="name"
                placeholder="e.g., IT Services - Department of Defense"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="keywords">Keywords</Label>
              <Input
                id="keywords"
                name="keywords"
                placeholder="e.g., software development, cloud computing"
              />
              <p className="text-sm text-muted-foreground">
                Comma-separated keywords to search for in opportunity titles and descriptions
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="naicsCodes">NAICS Codes</Label>
              <Input
                id="naicsCodes"
                name="naicsCodes"
                placeholder="e.g., 541511, 541512"
              />
              <p className="text-sm text-muted-foreground">
                Comma-separated NAICS codes to filter opportunities
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="agencies">Agencies</Label>
              <Input
                id="agencies"
                name="agencies"
                placeholder="e.g., Department of Defense, NASA"
              />
              <p className="text-sm text-muted-foreground">
                Comma-separated agency names to filter opportunities
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="setAsides">Set-Asides</Label>
              <Input
                id="setAsides"
                name="setAsides"
                placeholder="e.g., SBA, 8(a), SDVOSB"
              />
              <p className="text-sm text-muted-foreground">
                Comma-separated set-aside types (e.g., SBA, 8(a), SDVOSB, WOSB)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="noticeTypes">Notice Types</Label>
              <Input
                id="noticeTypes"
                name="noticeTypes"
                placeholder="e.g., Presolicitation, Combined Synopsis/Solicitation"
              />
              <p className="text-sm text-muted-foreground">
                Comma-separated notice types to filter opportunities
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="placeOfPerformance">Place of Performance</Label>
              <Input
                id="placeOfPerformance"
                name="placeOfPerformance"
                placeholder="e.g., California, Virginia"
              />
              <p className="text-sm text-muted-foreground">
                Location where work will be performed
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="additionalFilters">Additional Filters (JSON)</Label>
              <Textarea
                id="additionalFilters"
                name="additionalFilters"
                placeholder='{"minValue": 100000, "maxValue": 1000000}'
                rows={3}
              />
              <p className="text-sm text-muted-foreground">
                Advanced filters in JSON format (optional)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notificationFrequency">Notification Frequency *</Label>
              <Select name="notificationFrequency" defaultValue="daily" required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="immediate">Immediate (as they appear)</SelectItem>
                  <SelectItem value="daily">Daily Digest</SelectItem>
                  <SelectItem value="weekly">Weekly Digest</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-4">
              <Button type="submit">Create Watchlist</Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/dashboard/watchlists">Cancel</Link>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preview Matching Opportunities</CardTitle>
          <CardDescription>
            Test your criteria to see what opportunities would match
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" type="button">
            Preview Results
          </Button>
          <div className="mt-4 p-4 bg-muted rounded-md">
            <p className="text-sm text-muted-foreground">
              Preview will show here when you click the button above
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

