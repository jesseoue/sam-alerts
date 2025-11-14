# AI-Powered Opportunity Analysis

## Overview

Integrated Vercel AI Gateway with OpenAI GPT-4o-mini to automatically analyze federal contract opportunities and provide actionable insights for small businesses.

## Features Implemented

### 1. AI Analysis Engine

**File**: `src/lib/ai.ts`

**Capabilities**:

- Analyzes opportunity competitiveness (low/medium/high)
- Scores competition level (0-100)
- Evaluates small business suitability (excellent/good/fair/poor)
- Identifies 3-5 key requirements
- Lists potential challenges
- Provides specific recommendations
- Estimates bid preparation time
- Generates executive summary

**Model Configuration**:

```typescript
const aiModel = openai('gpt-4o-mini', {
  apiKey: process.env.AI_GATEWAY_API_KEY,
});
```

### 2. API Endpoint

**Path**: `/api/opportunities/[noticeId]/analyze`

**Features**:

- POST endpoint for on-demand analysis
- Caches results for 24 hours
- Returns cached insights if available
- Stores analysis in database

**Response Format**:

```json
{
  "insights": {
    "competitiveness": "medium",
    "competitivenessScore": 65,
    "suitabilityForSmallBusiness": "good",
    "keyRequirements": [...],
    "potentialChallenges": [...],
    "recommendations": [...],
    "estimatedBidPreparationTime": "2-4 weeks",
    "summary": "..."
  },
  "cached": false
}
```

### 3. Database Schema Updates

Added to `opportunities` table:

- `ai_insights` (JSONB) - Stores full AI analysis
- `ai_analyzed_at` (TIMESTAMP) - Tracks when analysis was performed

### 4. UI Components

#### OpportunityInsights Component

**File**: `src/components/opportunity-insights.tsx`

**Features**:

- Beautiful card-based layout
- Color-coded competitiveness indicator
- Small business suitability badge
- Time estimate display
- Three-column grid for:
  - ✅ Key Requirements (green)
  - ⚠️ Challenges (yellow)
  - 💡 Recommendations (blue)
- "Analyze with AI" button for un-analyzed opportunities
- Loading states with spinner

#### Enhanced Opportunities Table

**File**: `src/components/opportunities-table.tsx`

**New Features**:

- Expandable rows with chevron icons
- "AI" badge for analyzed opportunities
- Click to expand/collapse insights
- Smooth expand/collapse transitions
- Insights displayed in shaded row

## User Experience Flow

### For Unanalyzed Opportunities

1. User clicks chevron to expand row
2. Sees "AI Insights Available" card
3. Clicks "Analyze with AI" button
4. Loading spinner shows: "Analyzing..."
5. AI analysis appears with full insights
6. Analysis cached for 24 hours

### For Analyzed Opportunities

1. User sees "AI" badge next to opportunity title
2. Clicks chevron to expand row
3. Insights immediately display (cached)
4. No loading required

## Visual Design

### Color Coding

**Competitiveness**:

- 🟢 Low: Green (good opportunity)
- 🟡 Medium: Yellow (moderate competition)
- 🔴 High: Red (very competitive)

**Small Business Suitability**:

- 🟢 Excellent: Green
- 🔵 Good: Blue
- 🟡 Fair: Yellow
- 🔴 Poor: Red

### Layout Sections

1. **Summary Card** - Executive summary with brain icon
2. **Key Metrics** - 3 metric cards in row:
   - Competition Level with score
   - Small Business Fit rating
   - Estimated Prep Time
3. **Detailed Insights** - 3 cards in grid:
   - Key Requirements list
   - Potential Challenges list
   - Recommendations list

## Performance Optimizations

### Caching Strategy

- Analysis cached in database for 24 hours
- Reduces API calls to Vercel AI Gateway
- Instant display for previously analyzed opportunities

### Batch Processing Support

Function `analyzeOpportunitiesBatch()` supports:

- Parallel processing in batches of 3
- Rate limiting protection
- 1-second delay between batches

## Security & Privacy

- API endpoint protected by Clerk authentication
- API key stored in environment variables
- No PII sent to AI model
- Only opportunity metadata analyzed

## Cost Management

**AI Gateway Benefits**:

- Usage tracking and monitoring
- Request caching at edge
- Rate limiting built-in
- Cost optimization through Vercel infrastructure

**Model Selection**:

- Using GPT-4o-mini for cost efficiency
- ~1000 tokens per analysis
- Temperature: 0.7 for balanced creativity/consistency

## Future Enhancements

### Phase 2 - Auto-Analysis

- Automatically analyze new opportunities on ingest
- Background job to analyze unanalyzed opportunities
- Email notifications with AI insights

### Phase 3 - Personalized Insights

- Analyze based on company profile
- Past performance tracking
- Win probability scoring
- Competitive intelligence

### Phase 4 - Advanced Features

- Team collaboration on analysis
- Custom analysis parameters
- Export insights to PDF
- Integration with bid management tools

## Testing

### Manual Test Steps

1. Visit dashboard: http://localhost:3000/dashboard
2. Click chevron icon on any opportunity
3. Verify:
   - Insights card displays
   - "Analyze with AI" button works
   - Loading state shows
   - Analysis appears after completion
   - Data persists on page refresh
   - "AI" badge appears on analyzed opportunities

### Database Verification

```sql
-- Check analyzed opportunities
SELECT notice_id, title, ai_analyzed_at,
       jsonb_pretty(ai_insights) as insights
FROM opportunities
WHERE ai_insights IS NOT NULL;
```

## Environment Variables

Required in `.env.local`:

```bash
AI_GATEWAY_API_KEY=vck_76rScGfQWerCatph6iJqS2sonDDUY32gH3MLAzBo0v7g2iiWDx1ZBQeq
```

## Dependencies Added

```json
{
  "@ai-sdk/openai": "^2.0.62",
  "ai": "^5.0.87"
}
```

## API Usage

### Example: Analyze Single Opportunity

```typescript
const response = await fetch(`/api/opportunities/${noticeId}/analyze`, {
  method: 'POST',
});
const { insights, cached } = await response.json();
```

### Example: Use in Code

```typescript
import { analyzeOpportunity } from '@/lib/ai';

const insights = await analyzeOpportunity({
  title: 'IT Support Services',
  type: 'Solicitation',
  department: 'Department of Defense',
  naicsCode: '541512',
  setAside: 'SBA',
  placeState: 'DC',
});
```

## Key Benefits for Users

1. **Time Savings** - Instant analysis vs hours of manual research
2. **Competitive Intelligence** - Understand competition level before bidding
3. **Risk Assessment** - Identify challenges upfront
4. **Success Tips** - Actionable recommendations for winning
5. **Resource Planning** - Know time commitment before starting

## Success Metrics to Track

- % of opportunities analyzed
- User engagement with insights
- Conversion rate (view → bid)
- Time saved per analysis
- User satisfaction scores

---

**Status**: ✅ Fully Implemented
**Ready for**: Production deployment with Vercel AI Gateway
