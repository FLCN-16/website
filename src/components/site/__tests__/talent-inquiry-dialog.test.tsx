// @vitest-environment jsdom
import { StrictMode } from "react"

import { usePathname } from "next/navigation"

import type { Form } from "@payloadcms/plugin-form-builder/types"
import { act, cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, it, vi } from "vitest"

import { ClientOverlays } from "../client-overlays"
import { TalentInquiryDialog } from "../talent-inquiry-dialog"

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }))
vi.mock("@/actions/talent-inquiry", () => ({ submitTalentInquiry: vi.fn() }))
vi.mock("@/components/site/turnstile-field", () => ({ TurnstileField: () => null }))

const form: Form = { id: "talent", title: "Talent inquiry", fields: [], confirmationType: "message", emails: [] }

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

it.each(["/writing", "/writing/an-article", "/contact", "/projects"])("skips homepage overlays on %s", (pathname) => {
  vi.mocked(usePathname).mockReturnValue(pathname)
  const { container } = render(<ClientOverlays form={form} />)
  expect(container.firstChild).toBeNull()
  expect(localStorage.getItem("talent_popup_seen")).toBeNull()
})

it("opens after the delay on the first homepage visit only", () => {
  const firstVisit = render(
    <StrictMode>
      <TalentInquiryDialog form={form} />
    </StrictMode>,
  )
  act(() => vi.advanceTimersByTime(14_999))
  expect(screen.queryByRole("dialog")).toBeNull()
  act(() => vi.advanceTimersByTime(1))
  expect(screen.getByRole("dialog")).toBeTruthy()
  firstVisit.unmount()
  render(<TalentInquiryDialog form={form} />)
  act(() => vi.advanceTimersByTime(15_000))
  expect(screen.queryByRole("dialog")).toBeNull()
})

it("skips the prompt if the visitor leaves the homepage before the delay", () => {
  const firstVisit = render(<TalentInquiryDialog form={form} />)
  firstVisit.unmount()
  render(<TalentInquiryDialog form={form} />)
  act(() => vi.advanceTimersByTime(15_000))
  expect(screen.queryByRole("dialog")).toBeNull()
})
