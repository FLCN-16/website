import { EmailDetails, EmailDivider, EmailLabel, EmailLayout, EmailText, EmailTitle } from "@/emails/email-layout"

interface ContactNotificationProps {
  name: string
  email: string
  inquiry: string
  message: string
}

export function ContactNotification({ name, email, inquiry, message }: ContactNotificationProps) {
  return (
    <EmailLayout preview={`New ${inquiry} inquiry from ${name}`} eyebrow="New contact inquiry">
      <EmailTitle>{inquiry} inquiry</EmailTitle>
      <EmailDetails
        rows={[
          { label: "From", value: name },
          {
            label: "Email",
            value: (
              <a href={`mailto:${email}`} style={{ color: "#007a55", fontWeight: "600", textDecoration: "underline" }}>
                {email}
              </a>
            ),
          },
          { label: "Type", value: inquiry },
        ]}
      />
      <EmailDivider />
      <EmailLabel>Message</EmailLabel>
      <EmailText style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>{message}</EmailText>
    </EmailLayout>
  )
}
