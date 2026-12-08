import type { CSSProperties, ReactNode } from "react"

import { Body, Container, Head, Heading, Hr, Html, Preview, Section, Text } from "react-email"

const FONT_SANS = "Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const FONT_MONO = "'JetBrains Mono', 'Fira Mono', ui-monospace, monospace"

const colors = {
  background: "#f4f5f3",
  surface: "#ffffff",
  ink: "#111111",
  body: "#404040",
  muted: "#737373",
  faint: "#a3a3a3",
  border: "#e5e7e5",
  accent: "#007a55",
}

interface EmailLayoutProps {
  preview: string
  eyebrow: string
  children: ReactNode
  footerNote?: string
}

export function EmailLayout({ preview, eyebrow, children, footerNote }: EmailLayoutProps) {
  return (
    <Html>
      <Head>
        <style>{`
          @media screen and (max-width: 480px) {
            .email-header { padding: 16px 20px !important; }
            .email-content { padding: 24px 20px !important; }
            .email-footer { padding: 14px 20px 16px !important; }
          }
        `}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{
          fontFamily: FONT_SANS,
          backgroundColor: colors.background,
          margin: 0,
          padding: "32px 12px",
        }}
      >
        <Container
          style={{
            width: "100%",
            maxWidth: "600px",
            margin: "0 auto",
            backgroundColor: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: "6px",
            overflow: "hidden",
          }}
        >
          <Section className="email-header" style={{ backgroundColor: colors.ink, padding: "18px 28px" }}>
            <Text
              style={{
                color: "#ffffff",
                fontFamily: FONT_MONO,
                fontSize: "12px",
                fontWeight: "600",
                letterSpacing: "0.1em",
                margin: 0,
              }}
            >
              THEFALCON.DEV
            </Text>
          </Section>

          <Section className="email-content" style={{ padding: "32px 32px 30px" }}>
            <Text
              style={{
                color: colors.accent,
                fontFamily: FONT_MONO,
                fontSize: "11px",
                fontWeight: "600",
                letterSpacing: "0.12em",
                lineHeight: "1.5",
                margin: "0 0 10px",
                textTransform: "uppercase",
              }}
            >
              {eyebrow}
            </Text>
            {children}
          </Section>

          <Section className="email-footer" style={{ borderTop: `1px solid ${colors.border}`, padding: "16px 32px 18px" }}>
            <Text style={{ color: colors.faint, fontFamily: FONT_MONO, fontSize: "11px", lineHeight: "1.6", margin: 0 }}>
              thefalcon.dev · Jalandhar, India
            </Text>
            {footerNote ? (
              <Text style={{ color: colors.muted, fontFamily: FONT_SANS, fontSize: "12px", lineHeight: "1.6", margin: "6px 0 0" }}>
                {footerNote}
              </Text>
            ) : null}
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export function EmailTitle({ children }: { children: ReactNode }) {
  return (
    <Heading
      style={{
        color: colors.ink,
        fontFamily: FONT_SANS,
        fontSize: "23px",
        fontWeight: "650",
        letterSpacing: "-0.025em",
        lineHeight: "1.3",
        margin: "0 0 16px",
      }}
    >
      {children}
    </Heading>
  )
}

export function EmailText({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <Text
      style={{
        color: colors.body,
        fontFamily: FONT_SANS,
        fontSize: "15px",
        lineHeight: "1.7",
        margin: "0 0 16px",
        ...style,
      }}
    >
      {children}
    </Text>
  )
}

export function EmailDivider({ margin = "22px 0" }: { margin?: string } = {}) {
  return <Hr style={{ borderColor: colors.border, margin }} />
}

export function EmailLabel({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        color: colors.muted,
        fontFamily: FONT_MONO,
        fontSize: "11px",
        fontWeight: "600",
        letterSpacing: "0.1em",
        lineHeight: "1.5",
        margin: "0 0 8px",
        textTransform: "uppercase",
      }}
    >
      {children}
    </Text>
  )
}

export function EmailDetails({ rows }: { rows: Array<{ label: string; value: ReactNode }> }) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <tbody>
        {rows.map(({ label, value }, index) => (
          <tr key={label}>
            <td
              style={{
                borderBottom: index === rows.length - 1 ? "none" : `1px solid ${colors.border}`,
                color: colors.muted,
                fontFamily: FONT_MONO,
                fontSize: "11px",
                fontWeight: "600",
                letterSpacing: "0.07em",
                padding: "10px 14px 10px 0",
                verticalAlign: "top",
                width: "112px",
              }}
            >
              {label}
            </td>
            <td
              style={{
                borderBottom: index === rows.length - 1 ? "none" : `1px solid ${colors.border}`,
                color: colors.ink,
                fontFamily: FONT_SANS,
                fontSize: "14px",
                lineHeight: "1.55",
                overflowWrap: "anywhere",
                padding: "10px 0",
                verticalAlign: "top",
              }}
            >
              {value}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
