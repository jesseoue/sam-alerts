import type { DigestEmailProps } from "@/lib/resend";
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

export const DigestEmail = ({ userName, orgName, items }: DigestEmailProps) => {
  const totalOpportunities = items.reduce(
    (sum, item) => sum + item.opportunities.length,
    0
  );

  return (
    <Html>
      <Head />
      <Preview>
        You have {String(totalOpportunities)} new federal contract opportunities
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>SAM Bid Alerts</Heading>
          <Text style={text}>Hi {userName},</Text>
          <Text style={text}>
            You have <strong>{String(totalOpportunities)} new opportunities</strong>{" "}
            from your SAM.gov watchlists at {orgName}.
          </Text>

          {items.map((item, idx) => (
            <Section key={idx} style={watchlistSection}>
              <Heading as="h2" style={h2}>
                {item.watchlistName}
              </Heading>
              <Text style={subtext}>
                {String(item.opportunities.length)} new{" "}
                {item.opportunities.length === 1
                  ? "opportunity"
                  : "opportunities"}
              </Text>

              {item.opportunities.map((opp, oppIdx) => (
                <Section key={oppIdx} style={opportunityCard}>
                  <Heading as="h3" style={h3}>
                    {opp.title}
                  </Heading>
                  {opp.solicitationNumber && (
                    <Text style={detail}>
                      <strong>Solicitation #:</strong> {opp.solicitationNumber}
                    </Text>
                  )}
                  <Text style={detail}>
                    <strong>Posted:</strong>{" "}
                    {new Date(opp.postedDate).toLocaleDateString()}
                  </Text>
                  {opp.naicsCode && (
                    <Text style={detail}>
                      <strong>NAICS:</strong> {opp.naicsCode}
                    </Text>
                  )}
                  {(opp.placeCity || opp.placeState) && (
                    <Text style={detail}>
                      <strong>Location:</strong>{" "}
                      {[opp.placeCity, opp.placeState]
                        .filter(Boolean)
                        .join(", ")}
                    </Text>
                  )}
                  {opp.uiLink && (
                    <Link href={opp.uiLink} style={button}>
                      View on SAM.gov →
                    </Link>
                  )}
                </Section>
              ))}
            </Section>
          ))}

          <Hr style={hr} />

          <Text style={footer}>
            You're receiving this email because you have active watchlists on
            SAM Bid Alerts.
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

export default DigestEmail;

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
};

const h1 = {
  color: "#1f2937",
  fontSize: "32px",
  fontWeight: "bold",
  margin: "40px 0",
  padding: "0 40px",
};

const h2 = {
  color: "#374151",
  fontSize: "24px",
  fontWeight: "600",
  margin: "30px 0 10px",
};

const h3 = {
  color: "#1f2937",
  fontSize: "18px",
  fontWeight: "600",
  margin: "0 0 10px",
};

const text = {
  color: "#374151",
  fontSize: "16px",
  lineHeight: "26px",
  padding: "0 40px",
};

const subtext = {
  color: "#6b7280",
  fontSize: "14px",
  marginTop: "-5px",
  marginBottom: "15px",
};

const watchlistSection = {
  padding: "20px 40px",
  borderTop: "1px solid #e5e7eb",
};

const opportunityCard = {
  backgroundColor: "#f9fafb",
  borderRadius: "8px",
  padding: "20px",
  marginBottom: "15px",
  border: "1px solid #e5e7eb",
};

const detail = {
  color: "#4b5563",
  fontSize: "14px",
  lineHeight: "20px",
  margin: "5px 0",
};

const button = {
  backgroundColor: "#2563eb",
  borderRadius: "6px",
  color: "#fff",
  fontSize: "14px",
  textDecoration: "none",
  textAlign: "center" as const,
  display: "inline-block",
  padding: "10px 20px",
  marginTop: "10px",
};

const hr = {
  borderColor: "#e5e7eb",
  margin: "30px 0",
};

const footer = {
  color: "#6b7280",
  fontSize: "12px",
  lineHeight: "18px",
  padding: "0 40px",
};

const link = {
  color: "#2563eb",
  textDecoration: "underline",
};

