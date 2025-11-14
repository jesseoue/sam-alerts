import type { ImmediateAlertEmailProps } from "@/lib/resend";
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

export const ImmediateAlertEmail = ({
  userName,
  orgName,
  watchlistName,
  opportunity,
}: ImmediateAlertEmailProps) => {
  return (
    <Html>
      <Head />
      <Preview>New opportunity: {opportunity.title}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>SAM Bid Alerts</Heading>
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>
            A new opportunity matching your watchlist <strong>{watchlistName}</strong>{" "}
            has been posted on SAM.gov.
          </Text>

          <Section style={opportunityCard}>
            <Heading as="h2" style={h2}>
              {opportunity.title}
            </Heading>
            {opportunity.solicitationNumber && (
              <Text style={detail}>
                <strong>Solicitation #:</strong> {opportunity.solicitationNumber}
              </Text>
            )}
            <Text style={detail}>
              <strong>Posted:</strong>{" "}
              {new Date(opportunity.postedDate).toLocaleDateString()}
            </Text>
            {opportunity.naicsCode && (
              <Text style={detail}>
                <strong>NAICS Code:</strong> {opportunity.naicsCode}
              </Text>
            )}
            {(opportunity.placeCity || opportunity.placeState) && (
              <Text style={detail}>
                <strong>Place of Performance:</strong>{" "}
                {[opportunity.placeCity, opportunity.placeState]
                  .filter(Boolean)
                  .join(", ")}
              </Text>
            )}
          </Section>

          {opportunity.uiLink && (
            <Section style={buttonContainer}>
              <Link href={opportunity.uiLink} style={button}>
                View Full Details on SAM.gov →
              </Link>
            </Section>
          )}

          <Hr style={hr} />

          <Text style={footer}>
            You're receiving this immediate alert because your watchlist{" "}
            <strong>{watchlistName}</strong> is set to immediate notifications.
            <br />
            <br />
            Organization: {orgName}
            <br />
            <Link
              href={`${process.env.NEXT_PUBLIC_APP_URL}/dashboard/watchlists`}
              style={link}
            >
              Manage your watchlists
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
};

export default ImmediateAlertEmail;

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "20px 0 48px",
  marginBottom: "64px",
  maxWidth: "600px",
};

const h1 = {
  color: "#1f2937",
  fontSize: "32px",
  fontWeight: "bold",
  margin: "40px 0",
  padding: "0 40px",
};

const h2 = {
  color: "#1f2937",
  fontSize: "22px",
  fontWeight: "600",
  margin: "0 0 15px",
};

const text = {
  color: "#374151",
  fontSize: "16px",
  lineHeight: "26px",
  padding: "0 40px",
  margin: "10px 0",
};

const opportunityCard = {
  backgroundColor: "#f0f9ff",
  borderRadius: "8px",
  padding: "24px",
  margin: "20px 40px",
  border: "2px solid #3b82f6",
};

const detail = {
  color: "#1f2937",
  fontSize: "15px",
  lineHeight: "22px",
  margin: "8px 0",
};

const buttonContainer = {
  textAlign: "center" as const,
  margin: "20px 0",
};

const button = {
  backgroundColor: "#2563eb",
  borderRadius: "6px",
  color: "#fff",
  fontSize: "16px",
  fontWeight: "600",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "14px 28px",
};

const hr = {
  borderColor: "#e5e7eb",
  margin: "30px 40px",
};

const footer = {
  color: "#6b7280",
  fontSize: "13px",
  lineHeight: "20px",
  padding: "0 40px",
};

const link = {
  color: "#2563eb",
  textDecoration: "underline",
};

