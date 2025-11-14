/**
 * Fetch and ingest REAL historical opportunities from SAM.gov API
 * Run with: npx tsx scripts/ingest-real-opportunities.ts
 */

import { format, subDays } from "date-fns";
import { db } from "../src/db";
import { opportunities } from "../src/db/schema";
import { fetchSamOpportunities, samOpportunityToDb } from "../src/lib/sam";

async function ingestHistoricalOpportunities() {
  console.log("🌐 Fetching REAL historical opportunities from SAM.gov API...\n");
  console.log("=".repeat(80));

  const totalDaysToFetch = 30; // Fetch last 30 days of data (reduced from 90)
  const batchSizeDays = 1; // Fetch 1 day at a time to minimize rate limit issues

  let totalFetched = 0;
  let totalInserted = 0;
  let totalUpdated = 0;
  let totalErrors = 0;

  console.log(`⏱️  Configuration:`);
  console.log(`   - Fetching ${totalDaysToFetch} days of data`);
  console.log(`   - ${batchSizeDays} day(s) per batch`);
  console.log(`   - 30 second delay between batches`);
  console.log(`   - 60 second delay on errors`);
  console.log(`   - Estimated time: ~${Math.ceil(totalDaysToFetch / batchSizeDays) * 30 / 60} minutes (without errors)\n`);

  // Initial delay to let API rate limits reset
  console.log(`⏳ Waiting 10 seconds before starting to let API rate limits reset...`);
  await new Promise(resolve => setTimeout(resolve, 10000));
  console.log(`✓ Starting data ingestion...\n`);

  // Fetch in batches going backwards in time
  for (let daysAgo = 0; daysAgo < totalDaysToFetch; daysAgo += batchSizeDays) {
    const toDate = subDays(new Date(), daysAgo);
    const fromDate = subDays(toDate, batchSizeDays);

    console.log(`\n📅 Fetching opportunities from ${format(fromDate, "MM/dd/yyyy")} to ${format(toDate, "MM/dd/yyyy")}`);
    console.log("-".repeat(80));

    try {
      // Fetch opportunities from SAM.gov
      const samOpportunities = await fetchSamOpportunities(fromDate, toDate);

      console.log(`✓ Fetched ${samOpportunities.length} opportunities from SAM.gov`);
      totalFetched += samOpportunities.length;

      if (samOpportunities.length === 0) {
        console.log("  No opportunities found for this period, continuing...");
        continue;
      }

      // Process each opportunity
      let batchInserted = 0;
      let batchUpdated = 0;
      let batchErrors = 0;

      for (const samOpp of samOpportunities) {
        try {
          const dbData = samOpportunityToDb(samOpp);

          // Check if opportunity already exists
          const existing = await db.query.opportunities.findFirst({
            where: (opportunities, { eq }) => eq(opportunities.noticeId, samOpp.noticeId),
          });

          if (existing) {
            // Update existing opportunity
            await db
              .update(opportunities)
              .set({
                ...dbData,
                lastSeenAt: new Date(),
                firstSeenAt: existing.firstSeenAt, // Keep original
                aiInsights: existing.aiInsights, // Keep existing AI insights
                aiAnalyzedAt: existing.aiAnalyzedAt,
              })
              .where((opportunities, { eq }) => eq(opportunities.noticeId, samOpp.noticeId));
            batchUpdated++;
          } else {
            // Insert new opportunity
            await db.insert(opportunities).values({
              ...dbData,
              firstSeenAt: new Date(),
              lastSeenAt: new Date(),
            });
            batchInserted++;
          }
        } catch (error) {
          console.error(`  ✗ Error processing ${samOpp.noticeId}:`, error instanceof Error ? error.message : error);
          batchErrors++;
        }
      }

      totalInserted += batchInserted;
      totalUpdated += batchUpdated;
      totalErrors += batchErrors;

      console.log(`  ✓ Inserted: ${batchInserted} | Updated: ${batchUpdated} | Errors: ${batchErrors}`);

      // Add delay between batches to respect rate limits
      if (daysAgo + batchSizeDays < totalDaysToFetch) {
        const delaySeconds = 30;
        console.log(`  ⏳ Waiting ${delaySeconds} seconds before next batch to respect rate limits...`);
        await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000));
      }

    } catch (error) {
      console.error(`\n❌ Error fetching batch:`, error instanceof Error ? error.message : error);

      // Wait even longer on error (likely rate limit)
      const errorDelaySeconds = 60;
      console.log(`  ⏳ Waiting ${errorDelaySeconds} seconds after error (rate limit recovery)...`);
      console.log(`  Continuing with next batch...\n`);
      await new Promise(resolve => setTimeout(resolve, errorDelaySeconds * 1000));
    }
  }

  // Final summary
  console.log("\n" + "=".repeat(80));
  console.log("✅ Historical data ingestion complete!");
  console.log("=".repeat(80));

  console.log(`\n📊 Final Statistics:`);
  console.log(`   - Total fetched from SAM.gov: ${totalFetched}`);
  console.log(`   - New opportunities inserted: ${totalInserted}`);
  console.log(`   - Existing opportunities updated: ${totalUpdated}`);
  console.log(`   - Errors encountered: ${totalErrors}`);
  console.log(`   - Success rate: ${((totalInserted + totalUpdated) / totalFetched * 100).toFixed(1)}%`);

  // Get database statistics
  try {
    const stats = await db.query.opportunities.findMany({
      columns: {
        noticeId: true,
        department: true,
        naicsCode: true,
        placeState: true,
        setAside: true,
      },
      where: (opportunities, { eq }) => eq(opportunities.active, true),
    });

    const uniqueDepartments = new Set(stats.map(o => o.department).filter(Boolean)).size;
    const uniqueNaics = new Set(stats.map(o => o.naicsCode).filter(Boolean)).size;
    const uniqueStates = new Set(stats.map(o => o.placeState).filter(Boolean)).size;
    const uniqueSetAsides = new Set(stats.map(o => o.setAside).filter(Boolean)).size;

    console.log(`\n📈 Database Contents:`);
    console.log(`   - Total active opportunities: ${stats.length}`);
    console.log(`   - Unique departments: ${uniqueDepartments}`);
    console.log(`   - Unique NAICS codes: ${uniqueNaics}`);
    console.log(`   - Unique states: ${uniqueStates}`);
    console.log(`   - Unique set-aside types: ${uniqueSetAsides}`);

    // Top departments
    const deptCounts = stats.reduce((acc, o) => {
      if (o.department) {
        acc[o.department] = (acc[o.department] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    const topDepts = Object.entries(deptCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    console.log(`\n🏛️  Top 5 Departments:`);
    topDepts.forEach(([dept, count]) => {
      console.log(`   - ${dept}: ${count} opportunities`);
    });

    // Set-aside distribution
    const setAsideCounts = stats.reduce((acc, o) => {
      const setAside = o.setAside || "None";
      acc[setAside] = (acc[setAside] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    console.log(`\n🏷️  Set-Aside Distribution:`);
    Object.entries(setAsideCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .forEach(([type, count]) => {
        console.log(`   - ${type}: ${count} (${(count / stats.length * 100).toFixed(1)}%)`);
      });

  } catch (error) {
    console.error("Error fetching database statistics:", error);
  }

  console.log(`\n🎯 Next Steps:`);
  console.log(`   1. Visit http://localhost:3000/dashboard`);
  console.log(`   2. Browse ${totalInserted + totalUpdated} REAL federal contract opportunities`);
  console.log(`   3. Create watchlists based on actual NAICS codes and locations`);
  console.log(`   4. Use AI analysis to evaluate real opportunities`);
  console.log(`   5. Test the 7-day trial upgrade flow\n`);
}

// Run the ingestion
ingestHistoricalOpportunities()
  .then(() => {
    console.log("✅ Script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Fatal error:", error);
    process.exit(1);
  });

