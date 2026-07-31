import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

/**
 * Tenant invitation email. Sent to a new tenant when the owner invites them
 * to claim their portal account. The link expires (see `InvitationToken`),
 * and the design follows the same "buku besar" voice as the app — hairline
 * rules, mono numbers, sentence case, no marketing fluff.
 */

export type InvitationEmailProps = {
  tenantName: string;
  orgName: string;
  inviteUrl: string;
  expiresInDays: number;
};

export function InvitationEmail({
  tenantName,
  orgName,
  inviteUrl,
  expiresInDays,
}: InvitationEmailProps) {
  return (
    <Html lang="id">
      <Head />
      <Preview>
        {`${tenantName}, Anda diundang ke portal penyewa ${orgName}`}
      </Preview>
      <Body
        style={{
          backgroundColor: "#ffffff",
          color: "#1a1a1a",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          margin: 0,
          padding: 0,
        }}
      >
        <Container
          style={{
            margin: "0 auto",
            maxWidth: "560px",
            padding: "32px 24px",
          }}
        >
          <Text
            style={{
              color: "#6b6b6b",
              fontSize: "12px",
              letterSpacing: "0.05em",
              margin: 0,
              textTransform: "uppercase",
            }}
          >
            Undangan portal penyewa
          </Text>

          <Heading
            as="h1"
            style={{
              fontSize: "22px",
              fontWeight: 600,
              lineHeight: 1.3,
              margin: "12px 0 16px",
            }}
          >
            {`Hai ${tenantName},`}
          </Heading>

          <Text
            style={{ fontSize: "15px", lineHeight: 1.55, margin: "0 0 16px" }}
          >
            {`${orgName} mengundang Anda untuk masuk ke portal penyewa. Lewat portal ini Anda bisa melihat tagihan dan mengirim bukti pembayaran.`}
          </Text>

          <Section
            style={{
              borderTop: "1px solid #e5e5e5",
              borderBottom: "1px solid #e5e5e5",
              margin: "24px 0",
              padding: "20px 0",
              textAlign: "center",
            }}
          >
            <Link
              href={inviteUrl}
              style={{
                backgroundColor: "#1a1a1a",
                color: "#ffffff",
                display: "inline-block",
                fontSize: "14px",
                fontWeight: 500,
                padding: "12px 24px",
                textDecoration: "none",
              }}
            >
              Terima undangan
            </Link>
          </Section>

          <Text
            style={{
              color: "#6b6b6b",
              fontSize: "13px",
              lineHeight: 1.5,
              margin: "0 0 8px",
            }}
          >
            Atau salin tautan berikut ke peramban Anda:
          </Text>
          <Text
            style={{
              fontSize: "12px",
              lineHeight: 1.5,
              margin: 0,
              wordBreak: "break-all",
            }}
          >
            <Link href={inviteUrl} style={{ color: "#1a1a1a" }}>
              {inviteUrl}
            </Link>
          </Text>

          <Text
            style={{
              color: "#6b6b6b",
              fontSize: "13px",
              lineHeight: 1.5,
              margin: "24px 0 0",
            }}
          >
            {`Tautan ini berlaku ${expiresInDays} hari. Setelah kedaluwarsa, minta pemilik kos untuk mengirim ulang.`}
          </Text>

          <Text
            style={{
              color: "#9a9a9a",
              fontSize: "12px",
              margin: "32px 0 0",
            }}
          >
            Kos Manager — kelola tagihan kos tanpa buku tulis.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default InvitationEmail;
