import { EmailLayout, EmailText, EmailTitle } from "@/emails/email-layout"

interface DataRequestConfirmationProps {
  name: string
  requestType: string
}

export function DataRequestConfirmation({ name, requestType }: DataRequestConfirmationProps) {
  return (
    <EmailLayout preview="Your data request has been received" eyebrow="Request received">
      <EmailTitle>{name}, your request is in.</EmailTitle>
      <EmailText>
        I&apos;ve received your <strong style={{ color: "#111111" }}>{requestType}</strong> data subject request. I&apos;ll respond within{" "}
        <strong style={{ color: "#111111" }}>30 days</strong>, as required by GDPR Art. 12.
      </EmailText>
      <EmailText>
        In some cases, I may need to verify your identity before fulfilling the request. If so, I&apos;ll be in touch to confirm a few
        details.
      </EmailText>
      <EmailText style={{ marginBottom: "22px" }}>
        If you have questions, email me at{" "}
        <a href="mailto:hello@thefalcon.dev" style={{ color: "#007a55", fontWeight: "600", textDecoration: "underline" }}>
          hello@thefalcon.dev
        </a>
        . You can also lodge a complaint with your local data protection supervisory authority at any time.
      </EmailText>
      <EmailText style={{ color: "#111111", fontWeight: "600", marginBottom: 0 }}>Rishabh</EmailText>
    </EmailLayout>
  )
}
