import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";

if (!process.env.AI_GATEWAY_API_KEY) {
  throw new Error("AI_GATEWAY_API_KEY environment variable is not set");
}

// Configure OpenAI with Vercel AI Gateway
const aiModel = openai("gpt-4o-mini", {
  apiKey: process.env.AI_GATEWAY_API_KEY,
});

export interface OpportunityInsight {
  competitiveness: "low" | "medium" | "high";
  competitivenessScore: number; // 0-100
  suitabilityForSmallBusiness: "excellent" | "good" | "fair" | "poor";
  keyRequirements: string[];
  potentialChallenges: string[];
  recommendations: string[];
  estimatedBidPreparationTime: string;
  summary: string;
}

/**
 * Analyze a federal contract opportunity and generate insights for small businesses
 */
export async function analyzeOpportunity(opportunity: {
  title: string;
  type: string;
  department: string;
  naicsCode: string | null;
  setAside: string | null;
  placeState: string | null;
  description?: string;
}): Promise<OpportunityInsight> {
  const prompt = `Analyze this federal contract opportunity for a small business:

Title: ${opportunity.title}
Type: ${opportunity.type}
Department: ${opportunity.department}
NAICS Code: ${opportunity.naicsCode || "Not specified"}
Set-Aside: ${opportunity.setAside || "None"}
Location: ${opportunity.placeState || "Not specified"}

As an expert in federal contracting for small businesses, provide:
1. Competitiveness assessment (low/medium/high competition)
2. Competitiveness score (0-100, where 100 is extremely competitive)
3. Suitability for small businesses (excellent/good/fair/poor)
4. 3-5 key requirements small businesses should know
5. 3-5 potential challenges
6. 3-5 specific recommendations for winning this bid
7. Estimated time needed to prepare a competitive proposal
8. A 2-3 sentence executive summary

Respond in JSON format:
{
  "competitiveness": "low" | "medium" | "high",
  "competitivenessScore": number,
  "suitabilityForSmallBusiness": "excellent" | "good" | "fair" | "poor",
  "keyRequirements": string[],
  "potentialChallenges": string[],
  "recommendations": string[],
  "estimatedBidPreparationTime": string,
  "summary": string
}`;

  try {
    const { text } = await generateText({
      model: aiModel,
      prompt,
      temperature: 0.7,
      maxTokens: 1000,
    });

    // Parse the JSON response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Failed to parse AI response");
    }

    const insight = JSON.parse(jsonMatch[0]) as OpportunityInsight;
    return insight;
  } catch (error) {
    console.error("Error analyzing opportunity:", error);
    // Return a default insight if AI fails
    return {
      competitiveness: "medium",
      competitivenessScore: 50,
      suitabilityForSmallBusiness: "fair",
      keyRequirements: [
        "Review full solicitation requirements",
        "Ensure NAICS code alignment",
        "Verify set-aside eligibility",
      ],
      potentialChallenges: [
        "Competition from established contractors",
        "Technical requirements compliance",
      ],
      recommendations: [
        "Register in SAM.gov",
        "Build relationships with contracting officers",
        "Consider teaming with experienced partners",
      ],
      estimatedBidPreparationTime: "2-4 weeks",
      summary:
        "This opportunity requires careful evaluation of requirements and proper preparation to submit a competitive proposal.",
    };
  }
}

/**
 * Generate a batch of insights for multiple opportunities
 */
export async function analyzeOpportunitiesBatch(
  opportunities: Array<{
    noticeId: string;
    title: string;
    type: string;
    department: string;
    naicsCode: string | null;
    setAside: string | null;
    placeState: string | null;
  }>
): Promise<Map<string, OpportunityInsight>> {
  const results = new Map<string, OpportunityInsight>();

  // Process in parallel but limit concurrency to avoid rate limits
  const batchSize = 3;
  for (let i = 0; i < opportunities.length; i += batchSize) {
    const batch = opportunities.slice(i, i + batchSize);
    const batchPromises = batch.map(async (opp) => {
      const insight = await analyzeOpportunity(opp);
      return { noticeId: opp.noticeId, insight };
    });

    const batchResults = await Promise.all(batchPromises);
    batchResults.forEach(({ noticeId, insight }) => {
      results.set(noticeId, insight);
    });

    // Add a small delay between batches
    if (i + batchSize < opportunities.length) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }

  return results;
}

