"use client"

import { useCallback, useRef, useState } from "react"

import Link from "next/link"

import { zodResolver } from "@hookform/resolvers/zod"
import { AtIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"

import { submitContact } from "@/actions/contact"
import { FadeRise } from "@/components/anim/fade-rise"
import { useSiteIdentity } from "@/components/providers/site-identity-provider"
import { TurnstileField } from "@/components/site/turnstile-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { trackEvent } from "@/lib/analytics"
import { type ContactFormData, contactSchema, INQUIRY_OPTIONS } from "@/lib/schemas/contact"

const CHAR_MAX = 2000
const CHARS_PER_TOKEN = 4
const TOKEN_MAX = CHAR_MAX / CHARS_PER_TOKEN

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} className="mt-1.5 text-xs text-destructive">
      {message}
    </p>
  )
}

export function ContactFormSection() {
  const identity = useSiteIdentity()
  const [isPending, setIsPending] = useState(false)
  const [turnstileKey, setTurnstileKey] = useState(0)
  const turnstileToken = useRef("")
  const setTurnstileToken = useCallback((token: string) => {
    turnstileToken.current = token
  }, [])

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
  const estimatedTokens = Math.round(messageValue.length / CHARS_PER_TOKEN)
  const percentUsed = ((messageValue.length / CHAR_MAX) * 100).toFixed(1)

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
      <section
        aria-labelledby="contact-title"
        className="grid items-start gap-9 py-2 md:py-6 xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] xl:gap-12"
      >
        <div className="contents xl:sticky xl:top-16 xl:block xl:min-w-0">
          <header>
            <h1 id="contact-title" className="text-6xl leading-none font-semibold tracking-tighter sm:text-7xl">
              Let&apos;s talk<span className="text-primary">.</span>
            </h1>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-muted-foreground">
              Have a project, a role, or an idea in mind? Drop me a line. I usually reply within 24 hours.
            </p>
          </header>
          <aside
            aria-label="Contact details"
            className="relative order-last overflow-hidden xl:mt-8 rounded-lg border border-primary/20 bg-primary/5 px-5 py-6 sm:p-7"
          >
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1 bg-[repeating-linear-gradient(125deg,var(--primary)_0_10px,transparent_10px_20px)] opacity-60"
            />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-xs text-muted-foreground">Direct email</p>
                <a
                  href={`mailto:${identity.email}`}
                  className="mt-2 inline-block break-all text-lg font-semibold tracking-tight underline decoration-primary/35 underline-offset-4 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {identity.email}
                </a>
              </div>
              <div
                aria-hidden="true"
                className="grid size-12 shrink-0 rotate-6 place-items-center border-2 border-dashed border-primary/50 bg-background text-primary"
              >
                <HugeiconsIcon icon={AtIcon} size={28} strokeWidth={2} />
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-primary/15 pt-4 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">Location</dt>
                <dd className="mt-1">{identity.location}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Time zone</dt>
                <dd className="mt-1">{identity.timezone}</dd>
              </div>
              {identity.status.available && (
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground">Availability</dt>
                  <dd className="mt-1">{identity.status.label}</dd>
                </div>
              )}
            </dl>
          </aside>
        </div>

        <form
          onSubmit={handleFormSubmit}
          noValidate
          aria-labelledby="contact-form-title"
          className="relative min-w-0 space-y-5 rounded-xl border border-border bg-card p-5 shadow-sm sm:p-8"
        >
          <h2 id="contact-form-title" className="border-b border-border pb-5 text-2xl font-semibold tracking-tight">
            Send a message
          </h2>
          {/* Honeypot — hidden from real users, visible to bots */}
          <div className="absolute -left-[9999px] -top-[9999px] overflow-hidden" aria-hidden="true">
            <input type="text" tabIndex={-1} autoComplete="off" {...register("_honeypot")} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="name" className="mb-2 block text-sm font-medium">
                Name
              </Label>
              <Input
                id="name"
                placeholder="Your name"
                autoComplete="name"
                aria-describedby={errors.name ? "name-error" : undefined}
                aria-invalid={!!errors.name}
                className="h-11 px-3 text-base sm:text-sm"
                {...register("name")}
              />
              <FieldError id="name-error" message={errors.name?.message} />
            </div>

            <div>
              <Label htmlFor="email" className="mb-2 block text-sm font-medium">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                aria-describedby={errors.email ? "email-error" : undefined}
                aria-invalid={!!errors.email}
                className="h-11 px-3 text-base sm:text-sm"
                {...register("email")}
              />
              <FieldError id="email-error" message={errors.email?.message} />
            </div>
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-medium">What&apos;s it about?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {INQUIRY_OPTIONS.map(({ value, label }) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md border border-input px-3 py-2.5 text-sm hover:border-primary/50 has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:outline-2 has-focus-visible:outline-ring"
                >
                  <input
                    type="radio"
                    value={value}
                    className="size-4 shrink-0 appearance-none rounded-full border border-muted-foreground/60 bg-background checked:border-[5px] checked:border-primary checked:bg-foreground dark:checked:bg-background forced-colors:appearance-auto"
                    aria-describedby={errors.inquiry ? "inquiry-error" : undefined}
                    {...register("inquiry")}
                  />
                  {label}
                </label>
              ))}
            </div>
            <FieldError id="inquiry-error" message={errors.inquiry?.message} />
          </fieldset>

          {/* Message */}
          <div>
            <Label htmlFor="message" className="mb-2 block text-sm font-medium">
              Message
            </Label>
            <Textarea
              id="message"
              placeholder="What's on your mind?"
              rows={5}
              aria-describedby={errors.message ? "message-error" : undefined}
              aria-invalid={!!errors.message}
              className="min-h-32 resize-y px-3 py-2.5 text-base sm:text-sm"
              maxLength={CHAR_MAX}
              {...register("message")}
            />
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3">
              <FieldError id="message-error" message={errors.message?.message} />
              <p className="ml-auto shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                ~{estimatedTokens} tok · {percentUsed}% of {TOKEN_MAX} tok
              </p>
            </div>
          </div>

          <TurnstileField key={turnstileKey} action="contact" onTokenChange={setTurnstileToken} />

          <div className="flex gap-3">
            <Button type="submit" disabled={isPending} size="lg">
              {isPending ? "Sending…" : "Send Message"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              disabled={isPending}
              onClick={() => {
                reset()
                turnstileToken.current = ""
                setTurnstileKey((key) => key + 1)
              }}
            >
              Reset
            </Button>
          </div>

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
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
      </section>
    </FadeRise>
  )
}
