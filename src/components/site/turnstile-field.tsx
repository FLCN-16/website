"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import Script from "next/script"

const SITE_KEY = "0x4AAAAAAGfVkS0tmRBXD0yY"

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      action: string
      callback: (token: string) => void
      "expired-callback": () => void
      "error-callback": () => void
    },
  ) => string
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

interface TurnstileFieldProps {
  action: string
  onTokenChange?: (token: string) => void
}

export function TurnstileField({ action, onTokenChange }: TurnstileFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  const renderWidget = useCallback(() => {
    if (!containerRef.current || !window.turnstile || widgetIdRef.current) return

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: SITE_KEY,
      action,
      callback: (token) => {
        setUnavailable(false)
        onTokenChange?.(token)
      },
      "expired-callback": () => onTokenChange?.(""),
      "error-callback": () => {
        setUnavailable(true)
        onTokenChange?.("")
      },
    })
  }, [action, onTokenChange])

  useEffect(() => {
    renderWidget()
    return () => {
      if (widgetIdRef.current) {
        window.turnstile?.remove(widgetIdRef.current)
        widgetIdRef.current = null
      }
    }
  }, [renderWidget])

  return (
    <div>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={renderWidget}
        onError={() => setUnavailable(true)}
      />
      <div ref={containerRef} />
      {unavailable && (
        <p role="alert" className="mt-2 font-mono text-xs text-destructive">
          Security verification is unavailable. Please try again later.
        </p>
      )}
    </div>
  )
}
