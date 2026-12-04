// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useSectionInView } from "../use-section-in-view"

const observers: MockIntersectionObserver[] = []

class MockIntersectionObserver {
  observe = vi.fn()
  disconnect = vi.fn()

  constructor(readonly callback: IntersectionObserverCallback) {
    observers.push(this)
  }

  unobserve() {}
  takeRecords() {
    return []
  }
}

describe("useSectionInView", () => {
  afterEach(() => {
    observers.length = 0
    Object.defineProperty(window, "IntersectionObserver", {
      configurable: true,
      value: MockIntersectionObserver,
    })
  })

  it("disconnects the observer when its node unmounts", () => {
    Object.defineProperty(window, "IntersectionObserver", {
      configurable: true,
      value: MockIntersectionObserver,
    })

    const { result, unmount } = renderHook(() => useSectionInView())
    const node = document.createElement("div")

    act(() => result.current.ref(node))
    expect(observers[0].observe).toHaveBeenCalledWith(node)

    unmount()
    expect(observers[0].disconnect).toHaveBeenCalled()
  })

  it("disconnects the old observer when the observed node changes", () => {
    Object.defineProperty(window, "IntersectionObserver", {
      configurable: true,
      value: MockIntersectionObserver,
    })

    const { result } = renderHook(() => useSectionInView())
    const firstNode = document.createElement("div")
    const secondNode = document.createElement("div")

    act(() => result.current.ref(firstNode))
    act(() => result.current.ref(secondNode))

    expect(observers[0].disconnect).toHaveBeenCalled()
    expect(observers[1].observe).toHaveBeenCalledWith(secondNode)
  })
})
