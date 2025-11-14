import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { auth } from "@clerk/nextjs/server";
import { Bell, CheckCircle2, Filter, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function Home() {
  // If user is already signed in, redirect to dashboard
  const { userId } = await auth();

  if (userId) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-blue-600">
            SAM Bid Alerts
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/sign-in"
              className="text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              Sign in
            </Link>
            <Link href="/sign-up">
              <Button>Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-gradient-to-b from-blue-50 to-white py-20 px-4">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center space-y-6">
              <h1 className="text-5xl md:text-6xl font-bold text-gray-900">
                Never Miss a Federal Contract Opportunity
              </h1>
              <p className="text-xl md:text-2xl text-gray-600 max-w-3xl mx-auto">
                Automatically track and receive alerts for SAM.gov contract opportunities that match your business criteria
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-8">
                <Link href="/sign-up">
                  <Button size="lg" className="text-lg px-8 py-6">
                    Get Started Free
                  </Button>
                </Link>
                <Link href="/sign-in">
                  <Button size="lg" variant="outline" className="text-lg px-8 py-6">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 px-4">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Powerful Features for Government Contractors
            </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Everything you need to stay on top of federal contracting opportunities
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader>
                  <Filter className="w-10 h-10 text-blue-600 mb-2" />
                  <CardTitle>Custom Filters</CardTitle>
                  <CardDescription>
                    Create watchlists with NAICS codes, states, keywords, set-asides, and more
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Bell className="w-10 h-10 text-blue-600 mb-2" />
                  <CardTitle>Smart Notifications</CardTitle>
                  <CardDescription>
                    Choose immediate, daily, or weekly email digests for each watchlist
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <CheckCircle2 className="w-10 h-10 text-blue-600 mb-2" />
                  <CardTitle>Always Up-to-Date</CardTitle>
                  <CardDescription>
                    Automatic syncing with SAM.gov ensures you never miss new opportunities
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card>
                <CardHeader>
                  <Users className="w-10 h-10 text-blue-600 mb-2" />
                  <CardTitle>Multi-Tenant</CardTitle>
                  <CardDescription>
                    Perfect for agencies and teams managing multiple client watchlists
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20 px-4 bg-gray-50">
          <div className="container mx-auto max-w-6xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                How It Works
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  1
                </div>
                <h3 className="text-xl font-semibold mb-2">Create Watchlists</h3>
                <p className="text-gray-600">
                  Set up custom filters based on NAICS codes, location, keywords, and procurement types
                </p>
              </div>

              <div className="text-center">
                <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  2
                </div>
                <h3 className="text-xl font-semibold mb-2">Automatic Monitoring</h3>
                <p className="text-gray-600">
                  We continuously scan SAM.gov for new opportunities matching your criteria
                </p>
              </div>

              <div className="text-center">
                <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  3
                </div>
                <h3 className="text-xl font-semibold mb-2">Get Notified</h3>
                <p className="text-gray-600">
                  Receive email alerts with all the details you need to respond quickly
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 px-4 bg-blue-600 text-white">
          <div className="container mx-auto max-w-4xl text-center">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Win More Contracts?
            </h2>
            <p className="text-xl mb-8 opacity-90">
              Start tracking SAM.gov opportunities today. No credit card required.
            </p>
            <Link href="/sign-up">
              <Button size="lg" variant="secondary" className="text-lg px-8 py-6">
                Get Started Free
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-sm text-gray-600">
            <p>© 2024 SAM Bid Alerts. All rights reserved.</p>
            <p className="mt-2">
              Tracking federal contract opportunities from SAM.gov
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
