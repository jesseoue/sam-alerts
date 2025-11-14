"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Brain, CheckCircle2, Clock, Lightbulb, TrendingUp } from "lucide-react";
import { useState } from "react";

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

interface OpportunityInsightsProps {
  noticeId: string;
  title: string;
  insights: AIInsight | null;
  isAnalyzed: boolean;
}

export function OpportunityInsights({ noticeId, title, insights, isAnalyzed }: OpportunityInsightsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [currentInsights, setCurrentInsights] = useState<AIInsight | null>(insights);

  const handleAnalyze = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/opportunities/${noticeId}/analyze`, {
        method: "POST",
      });
      const data = await response.json();
      if (response.ok) {
        setCurrentInsights(data.insights);
      } else {
        console.error("Failed to analyze:", data.error);
      }
    } catch (error) {
      console.error("Error analyzing opportunity:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const getCompetitivenessColor = (level: string) => {
    switch (level) {
      case "low": return "text-green-600 bg-green-50 border-green-200";
      case "medium": return "text-yellow-600 bg-yellow-50 border-yellow-200";
      case "high": return "text-red-600 bg-red-50 border-red-200";
      default: return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getSuitabilityColor = (level: string) => {
    switch (level) {
      case "excellent": return "text-green-600 bg-green-50 border-green-200";
      case "good": return "text-blue-600 bg-blue-50 border-blue-200";
      case "fair": return "text-yellow-600 bg-yellow-50 border-yellow-200";
      case "poor": return "text-red-600 bg-red-50 border-red-200";
      default: return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  if (!currentInsights) {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-6 text-center">
          <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="font-semibold mb-2">AI Insights Available</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Get AI-powered analysis to help evaluate this opportunity
          </p>
          <Button onClick={handleAnalyze} disabled={isLoading} size="sm">
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="mr-2 h-4 w-4" />
                Analyze with AI
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <Card className="bg-gradient-to-br from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
        <CardHeader>
          <div className="flex items-start gap-3">
            <Brain className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <CardTitle className="text-base">AI Analysis Summary</CardTitle>
              <CardDescription className="mt-2">{currentInsights.summary}</CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">Competition Level</span>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className={`inline-flex items-center px-2.5 py-1 rounded-md border ${getCompetitivenessColor(currentInsights.competitiveness)}`}>
              <span className="text-xs font-semibold uppercase">{currentInsights.competitiveness}</span>
              <span className="ml-2 text-xs">({currentInsights.competitivenessScore}/100)</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">Small Business Fit</span>
              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className={`inline-flex items-center px-2.5 py-1 rounded-md border ${getSuitabilityColor(currentInsights.suitabilityForSmallBusiness)}`}>
              <span className="text-xs font-semibold uppercase">{currentInsights.suitabilityForSmallBusiness}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-muted-foreground">Prep Time</span>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="text-lg font-semibold">{currentInsights.estimatedBidPreparationTime}</div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Key Requirements */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              Key Requirements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {currentInsights.keyRequirements.map((req, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-green-600 mt-0.5">•</span>
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Potential Challenges */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              Challenges
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {currentInsights.potentialChallenges.map((challenge, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-yellow-600 mt-0.5">•</span>
                  <span>{challenge}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-blue-600" />
              Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {currentInsights.recommendations.map((rec, i) => (
                <li key={i} className="text-sm flex gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

