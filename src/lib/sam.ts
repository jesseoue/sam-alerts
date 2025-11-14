import { opportunities, type Watchlist } from "@/db/schema";
import { format } from "date-fns";
import { and, eq, ilike, or, SQL } from "drizzle-orm";

// TypeScript interfaces for SAM.gov API response
export interface SamPlaceOfPerformance {
  city?: {
    code?: string;
    name?: string;
  };
  state?: {
    code?: string;
    name?: string;
  };
  zip?: string;
  country?: {
    code?: string;
    name?: string;
  };
}

export interface SamPointOfContact {
  fax?: string;
  type?: string;
  email?: string;
  phone?: string;
  title?: string;
  fullName?: string;
}

export interface SamAward {
  date?: string;
  number?: string;
  amount?: string;
}

export interface SamOpportunity {
  noticeId: string;
  title: string;
  solicitationNumber?: string | null;
  fullParentPathName?: string | null;
  fullParentPathCode?: string | null;
  postedDate: string;
  type: string;
  baseType?: string | null;
  archiveType?: string | null;
  archiveDate?: string | null;
  typeOfSetAsideDescription?: string | null;
  typeOfSetAside?: string | null;
  responseDeadLine?: string | null;
  naicsCode?: string | null;
  naicsCodes?: string[];
  classificationCode?: string | null;
  active: string;
  award?: SamAward | null;
  pointOfContact?: SamPointOfContact[];
  description?: string | null;
  organizationType?: string | null;
  officeAddress?: {
    zipcode?: string;
    city?: string;
    countryCode?: string;
    state?: string;
  } | null;
  placeOfPerformance?: SamPlaceOfPerformance | null;
  additionalInfoLink?: string | null;
  uiLink?: string | null;
  links?: Array<{
    rel?: string;
    href?: string;
  }>;
  resourceLinks?: string[] | null;
}

export interface SamApiResponse {
  totalRecords: number;
  limit: number;
  offset: number;
  opportunitiesData: SamOpportunity[];
  links?: Array<{
    rel?: string;
    href?: string;
  }>;
}

/**
 * Format a Date object to SAM.gov API date format (MM/dd/yyyy)
 */
export function formatSamDate(date: Date): string {
  return format(date, "MM/dd/yyyy");
}

/**
 * Fetch opportunities from SAM.gov API with pagination
 * Server-side only - uses SAM_API_KEY environment variable
 */
export async function fetchSamOpportunities(
  fromDate: Date,
  toDate: Date,
  extraParams?: Record<string, string>
): Promise<SamOpportunity[]> {
  const apiKey = process.env.SAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("SAM_API_KEY environment variable is not set");
  }

  const baseUrl = "https://api.sam.gov/opportunities/v2/search";
  const allOpportunities: SamOpportunity[] = [];
  let offset = 0;
  const limit = 1000; // Max allowed by SAM API

  const baseParams = {
    api_key: apiKey,
    postedFrom: formatSamDate(fromDate),
    postedTo: formatSamDate(toDate),
    limit: limit.toString(),
    ...extraParams,
  };

  while (true) {
    const params = new URLSearchParams({
      ...baseParams,
      offset: offset.toString(),
    });

    const url = `${baseUrl}?${params.toString()}`;

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(
          `SAM API error: ${response.status} ${response.statusText}`
        );
      }

      const data: SamApiResponse = await response.json();

      if (!data.opportunitiesData || data.opportunitiesData.length === 0) {
        break;
      }

      // Filter for active opportunities only
      const activeOpportunities = data.opportunitiesData.filter(
        (opp) => opp.active === "Yes"
      );

      allOpportunities.push(...activeOpportunities);

      // Check if there are more pages
      if (data.opportunitiesData.length < limit) {
        break;
      }

      offset += limit;

      // Add a small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    } catch (error) {
      console.error("Error fetching SAM opportunities:", error);
      throw error;
    }
  }

  return allOpportunities;
}

/**
 * Build SAM API query parameters from a watchlist for preview
 */
export function buildSamPreviewParams(
  watchlist: Watchlist,
  fromDate: Date,
  toDate: Date
): Record<string, string> {
  const params: Record<string, string> = {
    postedFrom: formatSamDate(fromDate),
    postedTo: formatSamDate(toDate),
  };

  if (watchlist.keywords) {
    params.title = watchlist.keywords;
  }

  if (watchlist.states && watchlist.states.length > 0) {
    params.state = watchlist.states.join(",");
  }

  if (watchlist.naicsCodes && watchlist.naicsCodes.length > 0) {
    params.ncode = watchlist.naicsCodes.join(",");
  }

  if (watchlist.procurementTypes && watchlist.procurementTypes.length > 0) {
    params.ptype = watchlist.procurementTypes.join(",");
  }

  if (watchlist.setAsideCodes && watchlist.setAsideCodes.length > 0) {
    params.typeOfSetAside = watchlist.setAsideCodes.join(",");
  }

  if (watchlist.orgNames && watchlist.orgNames.length > 0) {
    // SAM API supports organizationName parameter
    params.organizationName = watchlist.orgNames[0]; // Use first org name for simplicity
  }

  return params;
}

/**
 * Build Drizzle SQL filter for matching opportunities against a watchlist
 * This is used for querying the local opportunities table
 */
export function buildWatchlistSqlFilter(watchlist: Watchlist): SQL | undefined {
  const conditions: SQL[] = [];

  // Filter for active opportunities
  conditions.push(eq(opportunities.active, true));

  // Keywords - search in title
  if (watchlist.keywords) {
    const keywords = watchlist.keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    if (keywords.length > 0) {
      const keywordConditions = keywords.map((keyword) =>
        ilike(opportunities.title, `%${keyword}%`)
      );
      conditions.push(or(...keywordConditions)!);
    }
  }

  // States - match place_state
  if (watchlist.states && watchlist.states.length > 0) {
    const stateConditions = watchlist.states.map((state) =>
      eq(opportunities.placeState, state)
    );
    conditions.push(or(...stateConditions)!);
  }

  // NAICS codes - exact match
  if (watchlist.naicsCodes && watchlist.naicsCodes.length > 0) {
    const naicsConditions = watchlist.naicsCodes.map((code) =>
      eq(opportunities.naicsCode, code)
    );
    conditions.push(or(...naicsConditions)!);
  }

  // Procurement types - match type field
  if (watchlist.procurementTypes && watchlist.procurementTypes.length > 0) {
    const typeConditions = watchlist.procurementTypes.map((type) =>
      eq(opportunities.type, type)
    );
    conditions.push(or(...typeConditions)!);
  }

  // Set-aside codes - match set_aside field
  if (watchlist.setAsideCodes && watchlist.setAsideCodes.length > 0) {
    const setAsideConditions = watchlist.setAsideCodes.map((code) =>
      eq(opportunities.setAside, code)
    );
    conditions.push(or(...setAsideConditions)!);
  }

  // Organization names - search in department, subtier, or office
  if (watchlist.orgNames && watchlist.orgNames.length > 0) {
    const orgConditions = watchlist.orgNames.flatMap((orgName) => [
      ilike(opportunities.department, `%${orgName}%`),
      ilike(opportunities.subtier, `%${orgName}%`),
      ilike(opportunities.office, `%${orgName}%`),
    ]);
    conditions.push(or(...orgConditions)!);
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

/**
 * Convert SAM opportunity to our database format
 */
export function samOpportunityToDb(samOpp: SamOpportunity) {
  return {
    noticeId: samOpp.noticeId,
    title: samOpp.title,
    solicitationNumber: samOpp.solicitationNumber || null,
    postedDate: samOpp.postedDate,
    type: samOpp.type,
    baseType: samOpp.baseType || null,
    naicsCode: samOpp.naicsCode || null,
    classificationCode: samOpp.classificationCode || null,
    setAside: samOpp.typeOfSetAside || null,
    active: samOpp.active === "Yes",
    department: samOpp.fullParentPathName?.split(".")[0] || null,
    subtier: samOpp.fullParentPathName?.split(".")[1] || null,
    office: samOpp.fullParentPathName?.split(".")[2] || null,
    placeCity: samOpp.placeOfPerformance?.city?.name || samOpp.officeAddress?.city || null,
    placeState: samOpp.placeOfPerformance?.state?.code || samOpp.officeAddress?.state || null,
    placeZip: samOpp.placeOfPerformance?.zip || samOpp.officeAddress?.zipcode || null,
    uiLink: samOpp.uiLink || `https://sam.gov/opp/${samOpp.noticeId}/view`,
    descriptionUrl: samOpp.description || null,
    raw: samOpp as unknown as Record<string, unknown>,
  };
}

/**
 * SAM.gov procurement types mapping
 */
export const PROCUREMENT_TYPES = {
  o: "Solicitation",
  p: "Pre-solicitation",
  a: "Award Notice",
  r: "Sources Sought",
  s: "Special Notice",
  g: "Sale of Surplus Property",
  k: "Combined Synopsis/Solicitation",
  i: "Intent to Bundle Requirements (DoD-Funded)",
  u: "Justification (J&A)",
} as const;

/**
 * SAM.gov set-aside codes mapping
 */
export const SET_ASIDE_CODES = {
  SBA: "Small Business Set-Aside",
  SBP: "Small Business Set-Aside (FAR 19.5)",
  "8A": "8(a) Set-Aside",
  "8AN": "8(a) Competed",
  HZC: "HUBZone Set-Aside",
  HZS: "HUBZone Sole Source",
  SDVOSBC: "Service-Disabled Veteran-Owned Small Business (SDVOSB) Set-Aside",
  SDVOSBS: "Service-Disabled Veteran-Owned Small Business (SDVOSB) Sole Source",
  WOSB: "Women-Owned Small Business (WOSB) Program Set-Aside",
  WOSBSS: "Women-Owned Small Business (WOSB) Program Sole Source",
  EDWOSB: "Economically Disadvantaged WOSB (EDWOSB) Set-Aside",
  EDWOSBSS: "Economically Disadvantaged WOSB (EDWOSB) Sole Source",
  LAS: "Local Area Set-Aside",
  IEE: "Indian Economic Enterprise Set-Aside",
  ISBEE: "Indian Small Business Economic Enterprise Set-Aside",
  BICiv: "Buy Indian Set-Aside",
  VSA: "Veteran-Owned Small Business Set-Aside",
  VSS: "Veteran-Owned Small Business Sole Source",
} as const;

/**
 * US State codes
 */
export const US_STATES = [
  { code: "AL", name: "Alabama" },
  { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" },
  { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" },
  { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" },
  { code: "DE", name: "Delaware" },
  { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" },
  { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" },
  { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" },
  { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" },
  { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" },
  { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" },
  { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" },
  { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" },
  { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" },
  { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" },
  { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" },
  { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" },
  { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" },
  { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" },
  { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" },
  { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" },
  { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" },
  { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" },
  { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" },
  { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" },
  { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
  { code: "DC", name: "District of Columbia" },
] as const;

