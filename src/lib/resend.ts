import { Resend } from "resend";

if (!process.env.RESEND_API_KEY) {
  throw new Error("RESEND_API_KEY environment variable is not set");
}

export const resend = new Resend(process.env.RESEND_API_KEY);

export interface OpportunitySummary {
  noticeId: string;
  title: string;
  solicitationNumber?: string | null;
  postedDate: string;
  naicsCode?: string | null;
  placeCity?: string | null;
  placeState?: string | null;
  uiLink?: string | null;
}

export interface DigestEmailProps {
  userName: string;
  orgName: string;
  items: Array<{
    watchlistName: string;
    opportunities: OpportunitySummary[];
  }>;
}

export interface ImmediateAlertEmailProps {
  userName: string;
  orgName: string;
  watchlistName: string;
  opportunity: OpportunitySummary;
}

/**
 * Send a digest email with multiple opportunities grouped by watchlist
 */
export async function sendDigestEmail(
  to: string,
  props: DigestEmailProps
): Promise<{ id: string; success: boolean; error?: string }> {
  try {
    const { DigestEmail } = await import("@/components/emails/DigestEmail");

    const { data, error } = await resend.emails.send({
      from: "SAM Bid Alerts <no-reply@e.teampulse.ai>",
      to,
      subject: `New SAM.gov opportunities from your watchlists`,
      react: DigestEmail(props),
    });

    if (error) {
      console.error("Error sending digest email:", error);
      return { id: "", success: false, error: error.message };
    }

    return { id: data?.id || "", success: true };
  } catch (error) {
    console.error("Error sending digest email:", error);
    return {
      id: "",
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Send an immediate alert email for a single opportunity
 */
export async function sendImmediateAlertEmail(
  to: string,
  props: ImmediateAlertEmailProps
): Promise<{ id: string; success: boolean; error?: string }> {
  try {
    const { ImmediateAlertEmail } = await import(
      "@/components/emails/ImmediateAlertEmail"
    );

    const { data, error } = await resend.emails.send({
      from: "SAM Bid Alerts <no-reply@e.teampulse.ai>",
      to,
      subject: `New opportunity: ${props.opportunity.title}`,
      react: ImmediateAlertEmail(props),
    });

    if (error) {
      console.error("Error sending immediate alert email:", error);
      return { id: "", success: false, error: error.message };
    }

    return { id: data?.id || "", success: true };
  } catch (error) {
    console.error("Error sending immediate alert email:", error);
    return {
      id: "",
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

