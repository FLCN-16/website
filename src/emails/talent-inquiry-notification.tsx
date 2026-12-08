import { EmailDetails, EmailDivider, EmailLabel, EmailLayout, EmailText, EmailTitle } from "@/emails/email-layout"

interface TalentInquiryNotificationProps {
  email: string
  pitchText: string
  fileName: string | null
}

export function TalentInquiryNotification({ email, pitchText, fileName }: TalentInquiryNotificationProps) {
  return (
    <EmailLayout preview={`New talent inquiry from ${email}`} eyebrow="New talent inquiry">
      <EmailTitle>Talent inquiry</EmailTitle>
      <EmailDetails
        rows={[
          {
            label: "Email",
            value: (
              <a href={`mailto:${email}`} style={{ color: "#007a55", fontWeight: "600", textDecoration: "underline" }}>
                {email}
              </a>
            ),
          },
        ]}
      />

      {pitchText ? (
        <>
          <EmailDivider />
          <EmailLabel>Pitch / job description</EmailLabel>
          <EmailText style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}>{pitchText}</EmailText>
        </>
      ) : null}

      {fileName ? (
        <>
          <EmailDivider margin={pitchText ? "20px 0" : "22px 0"} />
          <EmailLabel>Attached file</EmailLabel>
          <EmailText style={{ marginBottom: 0, overflowWrap: "anywhere" }}>{fileName}</EmailText>
        </>
      ) : null}
    </EmailLayout>
  )
}
