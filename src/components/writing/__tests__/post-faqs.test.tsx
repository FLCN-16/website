// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it } from "vitest"

import { PostFaqs } from "@/components/writing/post-faqs"

const faqs = [
  { question: "First?", answer: "One." },
  { question: "Second?", answer: "Two." },
]

const isOpen = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-expanded")

describe("PostFaqs", () => {
  afterEach(cleanup)

  it("keeps closed answers in the server HTML", () => {
    const html = renderToStaticMarkup(<PostFaqs faqs={faqs} />)
    expect(html).toContain("One.")
    expect(html).toContain("Two.")
  })

  it("opens one question at a time", () => {
    render(<PostFaqs faqs={faqs} />)
    fireEvent.click(screen.getByRole("button", { name: "First?" }))
    fireEvent.click(screen.getByRole("button", { name: "Second?" }))
    expect([isOpen("First?"), isOpen("Second?")]).toEqual(["false", "true"])
    // happy-dom has no layout, so pin the class that stops the measured (0px) height clipping the answer.
    expect(screen.getByText("Two.").className).toContain("h-auto")
    expect(screen.getByText("Two.").className).not.toContain("accordion-content-height")
  })
})
