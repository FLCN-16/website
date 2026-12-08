import { EmailDetails, EmailDivider, EmailLabel, EmailLayout, EmailText, EmailTitle } from "@/emails/email-layout"

interface DataRequestNotificationProps {
  name: string
  email: string
  requestType: string
  details: string
}

export function DataRequestNotification({ name, email, requestType, details }: DataRequestNotificationProps) {
  return (
    <EmailLayout
      preview={`Data request (${requestType}) from ${name}`}
      eyebrow="Data subject request"
      footerNote="The requester confirmed they are the data subject or authorised to act on their behalf. Respond within 30 days per GDPR Art. 12."
    >
      <EmailTitle>{requestType} request</EmailTitle>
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
          { label: "Request type", value: requestType },
        ]}
      />
      <EmailDivider />
      <EmailLabel>Details</EmailLabel>
      <EmailText style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>{details}</EmailText>
    </EmailLayout>
  )
}
