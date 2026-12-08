import { EmailLayout, EmailText, EmailTitle } from "@/emails/email-layout"

interface ContactConfirmationProps {
  name: string
}

export function ContactConfirmation({ name }: ContactConfirmationProps) {
  return (
    <EmailLayout preview={`Thanks for reaching out, ${name}`} eyebrow="Message received">
      <EmailTitle>Thanks for reaching out, {name}.</EmailTitle>
      <EmailText>I read every message and will get back to you within a day or two, usually sooner.</EmailText>
      <EmailText style={{ marginBottom: "22px" }}>
        If it&apos;s urgent, you can reach me directly at{" "}
        <a href="mailto:hello@thefalcon.dev" style={{ color: "#007a55", fontWeight: "600", textDecoration: "underline" }}>
          hello@thefalcon.dev
        </a>
        .
      </EmailText>
      <EmailText style={{ color: "#111111", fontWeight: "600", marginBottom: 0 }}>Rishabh</EmailText>
    </EmailLayout>
  )
}
