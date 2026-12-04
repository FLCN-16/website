"use client"

import { useCallback, useRef, useState } from "react"

import Link from "next/link"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { submitContact } from "@/actions/contact"
import { FadeRise } from "@/components/anim/fade-rise"
import { useSiteIdentity } from "@/components/providers/site-identity-provider"
import { TurnstileField } from "@/components/site/turnstile-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { trackEvent } from "@/lib/analytics"
import { type ContactFormData, contactSchema, INQUIRY_OPTIONS } from "@/lib/schemas/contact"
import { cn } from "@/lib/utils"

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 font-mono text-xs text-destructive">{message}</p>
}

export function ContactFormSection() {
  const identity = useSiteIdentity()
  const [isPending, setIsPending] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const turnstileToken = useRef("")
  const setTurnstileToken = useCallback((token: string) => {
    turnstileToken.current = token
  }, [])

  const NODE_STATS = [
    { label: "LOCATION", value: identity.location },
    { label: "TIMEZONE", value: identity.timezone },
    // Not the nav badge: this row must stay truthful when the flag is off,
    // so it shows the CMS label only while available (the badge itself hides).
    {
      label: "STATUS",
      value: identity.status.available ? identity.status.label : "NOT AVAILABLE",
    },
    { label: "RESPONSE", value: "~24 hours" },
    { label: "PREFERRED", value: "Email / This form" },
  ] as const

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  })

  const messageValue = useWatch({ control, name: "message" }) ?? ""
  const CHAR_MAX = 2000
  const TOKEN_MAX = Math.round(CHAR_MAX / 4)
  const tokenCount = Math.round(messageValue.length / 4)
  const ctxPct = tokenCount > 0 ? ((tokenCount / TOKEN_MAX) * 100).toFixed(1) : "0.0"

  async function onSubmit(data: ContactFormData, token: string) {
    setIsPending(true)
    try {
      const result = await submitContact(data, token)
      if (result.ok) {
        trackEvent({
          event: "generate_lead",
          form_source: "contact",
          inquiry_type: data.inquiry,
        })
        toast.success("Message sent. I'll be in touch soon.")
        reset()
        // Increment key to remount the form — forces Radix Select back to placeholder
        setFormKey((k) => k + 1)
      } else {
        toast.error(result.error ?? "Something went wrong. Please try again.")
        trackEvent({
          event: "form_error",
          form_source: "contact",
          error_message: result.error ?? "Unknown error",
        })
      }
    } catch {
      toast.error("Network error. Please check your connection and try again.")
      trackEvent({
        event: "form_error",
        form_source: "contact",
        error_message: "Network error",
      })
    } finally {
      setIsPending(false)
      turnstileToken.current = ""
      setTurnstileKey((key) => key + 1)
    }
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    const token = turnstileToken.current
    void handleSubmit((data) => onSubmit(data, token))(event)
  }

  return (
    <FadeRise>
      <section className="py-16 md:py-28">
        {/* Header */}
        <div className="mb-12 md:mb-16">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-3">Get In Touch</p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4">Let&apos;s talk.</h1>
          <p className="text-muted-foreground text-base max-w-md">
            Have a project, role, or idea? Fill out the form and I&apos;ll get back within 24 hours.
          </p>
        </div>

        <div className="grid lg:grid-cols-[280px_1fr] xl:grid-cols-[280px_1fr_200px] gap-10 md:gap-16 items-start">
          {/* NODE_STATS panel — cut-corner border matching button aesthetic */}
          <aside className="relative font-mono text-sm order-last lg:order-first lg:sticky lg:top-24" aria-label="Contact details">
            {/* SVG border: top, left, right, bottom edges + diagonal cut at bottom-right */}
            <svg
              className="absolute inset-0 w-full h-full text-border pointer-events-none"
              viewBox="0 0 1 1"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                points="0,0 1,0 1,0.91 0.91,1 0,1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <div className="p-6">
              <p className="text-muted-foreground text-xs uppercase tracking-widest mb-5">Node Status</p>
              <div className="space-y-4">
                {NODE_STATS.map(({ label, value }) => (
                  <div key={label} className="flex flex-col gap-0.5">
                    <span className="text-muted-foreground/50 text-xs uppercase tracking-widest">{label}</span>
                    <span className="text-foreground text-sm">{value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-5 border-t border-border">
                <p className="text-muted-foreground/50 text-xs uppercase tracking-widest mb-1.5">Direct Email</p>
                <a href={`mailto:${identity.email}`} className="text-foreground text-sm hover:text-primary transition-colors break-all">
                  {identity.email}
                </a>
              </div>
            </div>
          </aside>

          {/* Form */}
          <form key={formKey} onSubmit={handleFormSubmit} noValidate className="space-y-5 order-first lg:order-last">
            {/* Honeypot — hidden from real users, visible to bots */}
            <div className="absolute -left-[9999px] -top-[9999px] overflow-hidden" aria-hidden="true">
              <input type="text" tabIndex={-1} autoComplete="off" {...register("_honeypot")} />
            </div>

            {/* Name + Email — side-by-side on xl */}
            <div className="grid xl:grid-cols-2 gap-5">
              <div>
                <Label htmlFor="name" className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">
                  Name
                </Label>
                <Input
                  id="name"
                  placeholder="Your name"
                  autoComplete="name"
                  aria-invalid={!!errors.name}
                  className="h-11 px-3 text-sm"
                  {...register("name")}
                />
                <FieldError message={errors.name?.message} />
              </div>

              <div>
                <Label htmlFor="email" className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  className="h-11 px-3 text-sm"
                  {...register("email")}
                />
                <FieldError message={errors.email?.message} />
              </div>
            </div>

            {/* Inquiry */}
            <div>
              <Label htmlFor="inquiry-trigger" className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">
                Inquiry
              </Label>
              <Controller
                name="inquiry"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger
                      id="inquiry-trigger"
                      className="w-full data-[size=default]:h-11 px-3 text-sm"
                      aria-invalid={!!errors.inquiry}
                    >
                      <SelectValue placeholder="Select inquiry type" />
                    </SelectTrigger>
                    <SelectContent>
                      {INQUIRY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.inquiry?.message} />
            </div>

            {/* Message */}
            <div>
              <Label htmlFor="message" className="font-mono text-xs uppercase tracking-widest text-muted-foreground mb-1.5 block">
                Message
              </Label>
              <Textarea
                id="message"
                placeholder="What's on your mind?"
                rows={14}
                aria-invalid={!!errors.message}
                className="px-3 py-2.5 text-sm resize-y min-h-[200px]"
                maxLength={CHAR_MAX}
                {...register("message")}
              />
              <div className="flex items-center justify-between mt-1">
                <FieldError message={errors.message?.message} />
                <p
                  className={cn(
                    "font-mono text-[10px] tabular-nums ml-auto",
                    tokenCount >= TOKEN_MAX
                      ? "text-destructive"
                      : tokenCount > TOKEN_MAX * 0.9
                        ? "text-amber-500"
                        : "text-muted-foreground/50",
                  )}
                >
                  ~{tokenCount} tok · {ctxPct}% of {TOKEN_MAX} tok
                </p>
              </div>
            </div>

            <TurnstileField key={turnstileKey} action="contact" onTokenChange={setTurnstileToken} />

            <div className="flex gap-3">
              <Button type="submit" disabled={isPending} size="lg" className="flex-1">
                {isPending ? "Sending…" : "Send Message"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={isPending}
                onClick={() => {
                  reset()
                  turnstileToken.current = ""
                  setFormKey((k) => k + 1)
                }}
              >
                Reset
              </Button>
            </div>

            <div className="border-t border-border pt-4">
              <p className="text-[11px] text-muted-foreground/60 leading-relaxed text-center">
                By sending, you agree to the{" "}
                <Link href="/legal/privacy" className="underline underline-offset-2 hover:text-muted-foreground transition-colors">
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link href="/legal/terms" className="underline underline-offset-2 hover:text-muted-foreground transition-colors">
                  Terms
                </Link>
                . Your information is only used to respond to your message.
              </p>
            </div>
          </form>
        </div>
      </section>
    </FadeRise>
  )
}
