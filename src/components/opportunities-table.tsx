"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import confetti from "canvas-confetti";
import { formatDistance } from "date-fns";
import { Brain, ChevronDown, ChevronUp, ExternalLink, Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OpportunityInsights } from "./opportunity-insights";

interface AIInsight {
  competitiveness: "low" | "medium" | "high";
  competitivenessScore: number;
  suitabilityForSmallBusiness: "excellent" | "good" | "fair" | "poor";
  keyRequirements: string[];
  potentialChallenges: string[];
  recommendations: string[];
  estimatedBidPreparationTime: string;
  summary: string;
}

interface OpportunitiesTableProps {
  opportunities: {
    noticeId: string;
    title: string;
    solicitationNumber: string | null;
    postedDate: string;
    type: string;
    department: string | null;
    placeState: string | null;
    naicsCode: string | null;
    setAside: string | null;
    uiLink: string | null;
    firstSeenAt: Date;
    aiInsights: AIInsight | null;
    aiAnalyzedAt: Date | null;
  }[];
  isFreePlan: boolean;
}

export function OpportunitiesTable({ opportunities, isFreePlan }: OpportunitiesTableProps) {
  const router = useRouter();
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // Trigger confetti celebration
  const triggerConfetti = () => {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    function randomInRange(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    const interval: NodeJS.Timeout = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);

      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);
  };

  // Handle upgrade button click
  const handleUpgrade = async () => {
    setIsUpgrading(true);
    try {
      const response = await fetch("/api/subscription/upgrade-trial", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (response.ok) {
        // Show celebration
        setShowCelebration(true);
        triggerConfetti();

        // Wait for celebration, then refresh
        setTimeout(() => {
          router.refresh();
        }, 3000);
      } else {
        console.error("Upgrade failed:", data.error);
        alert(data.error || "Failed to upgrade. Please try again.");
        setIsUpgrading(false);
      }
    } catch (error) {
      console.error("Error upgrading:", error);
      alert("Something went wrong. Please try again.");
      setIsUpgrading(false);
    }
  };

  return (
    <Card className="relative overflow-hidden">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              Recent Opportunities
              {isFreePlan && (
                <Lock className="h-4 w-4 text-muted-foreground" />
              )}
            </CardTitle>
            <CardDescription>
              Latest federal contract opportunities from SAM.gov {opportunities.length > 0 && `(${opportunities.length} shown)`}
            </CardDescription>
          </div>
          {opportunities.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {opportunities.length} available
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="relative">
        {/* Blurred content for free users */}
        <div className={isFreePlan ? "blur-sm select-none pointer-events-none" : ""}>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>NAICS</TableHead>
                  <TableHead>Set-Aside</TableHead>
                  <TableHead>Posted</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {opportunities.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No opportunities available yet. Check back soon for the latest federal contract opportunities.
                    </TableCell>
                  </TableRow>
                ) : (
                  opportunities.map((opp) => {
                    const isExpanded = expandedRow === opp.noticeId;
                    return (
                      <>
                        <TableRow key={opp.noticeId} className={isExpanded ? "border-b-0" : ""}>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setExpandedRow(isExpanded ? null : opp.noticeId)}
                              className="h-6 w-6 p-0"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </Button>
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="flex items-center gap-2">
                              <div className="flex-1">
                                <div className="font-medium truncate">{opp.title}</div>
                                {opp.solicitationNumber && (
                                  <div className="text-xs text-muted-foreground">
                                    {opp.solicitationNumber}
                                  </div>
                                )}
                              </div>
                              {opp.aiInsights && (
                                <Badge variant="secondary" className="text-xs gap-1">
                                  <Brain className="h-3 w-3" />
                                  AI
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm max-w-[150px] truncate">
                              {opp.department || "—"}
                            </div>
                          </TableCell>
                          <TableCell>
                            {opp.placeState ? (
                              <Badge variant="outline" className="text-xs">
                                {opp.placeState}
                              </Badge>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell>
                            {opp.naicsCode ? (
                              <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                                {opp.naicsCode}
                              </code>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell>
                            {opp.setAside ? (
                              <Badge variant="secondary" className="text-xs max-w-[120px] truncate">
                                {opp.setAside}
                              </Badge>
                            ) : (
                              "—"
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatDistance(new Date(opp.firstSeenAt), new Date(), {
                              addSuffix: true,
                            })}
                          </TableCell>
                          <TableCell className="text-right">
                            {opp.uiLink ? (
                              <Link
                                href={opp.uiLink}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <Button variant="ghost" size="sm">
                                  <ExternalLink className="h-4 w-4" />
                                </Button>
                              </Link>
                            ) : (
                              <Button variant="ghost" size="sm" disabled>
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                        {isExpanded && (
                          <TableRow key={`${opp.noticeId}-insights`}>
                            <TableCell colSpan={8} className="bg-muted/30 p-6">
                              <OpportunityInsights
                                noticeId={opp.noticeId}
                                title={opp.title}
                                insights={opp.aiInsights}
                                isAnalyzed={!!opp.aiAnalyzedAt}
                              />
                            </TableCell>
                          </TableRow>
                        )}
                      </>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Upgrade overlay for free users */}
        {isFreePlan && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[2px]">
            {showCelebration ? (
              <Card className="max-w-md mx-4 shadow-lg border-2 bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
                    <Sparkles className="h-8 w-8 text-white" />
                  </div>
                  <CardTitle className="text-3xl">🎉 Welcome to Starter!</CardTitle>
                  <CardDescription className="text-lg mt-2 font-medium">
                    Your 7-day trial has started!
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                  <p className="text-sm text-muted-foreground mb-4">
                    Enjoy full access to all features. We'll redirect you in a moment...
                  </p>
                  <div className="flex justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="max-w-md mx-4 shadow-lg border-2">
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4">
                    <Sparkles className="h-6 w-6 text-white" />
                  </div>
                  <CardTitle className="text-2xl">Unlock Full Access</CardTitle>
                  <CardDescription className="text-base mt-2">
                    Start your 7-day free trial to view all opportunities
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      View full opportunity details
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      Create up to 20 watchlists
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      500 daily email alerts
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                      Priority support
                    </li>
                  </ul>
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={handleUpgrade}
                    disabled={isUpgrading}
                  >
                    {isUpgrading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Starting Trial...
                      </>
                    ) : (
                      "Start 7-Day Free Trial"
                    )}
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    No credit card required • Cancel anytime
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

