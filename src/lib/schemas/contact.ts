import { z } from "zod"

export const INQUIRY_OPTIONS = [
  { value: "project", label: "Project Enquiry" },
  { value: "consulting", label: "Collaboration" },
  { value: "fulltime", label: "Open Role" },
  { value: "other", label: "Something Else" },
] as const

// The name is echoed in a confirmation email to an unverified address, so it must not carry links.
export const personName = z
  .string()
  .min(2, "Name must be at least 2 characters")
  .max(100, "Name must be under 100 characters")
  .refine((name) => !/[/@<>]|www\./i.test(name), "Name can't contain links or / @ < >")

export const contactSchema = z.object({
  name: personName,
  email: z.email("Invalid email address"),
  inquiry: z.enum(["project", "consulting", "fulltime", "other"], {
    error: "Please select an inquiry type",
  }),
  message: z.string().min(20, "Message must be at least 20 characters").max(2000, "Message must be under 2000 characters"),
  _honeypot: z.string().max(255).optional(),
})

export type ContactFormData = z.infer<typeof contactSchema>
