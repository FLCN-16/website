// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { render, cleanup, within } from '@testing-library/react'
import { CtaBanner } from '../cta-banner'
import { ctaBannerCopy } from '@/lib/availability'

beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }),
    })
  }
  if (!('IntersectionObserver' in window)) {
    ;(window as unknown as Record<string, unknown>).IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    }
  }
})

const props = {
  body: "I'm selectively exploring senior full-stack and tech-lead roles at product companies. If you're building something ambitious and care about craft, let's talk.",
  primaryCta: { label: 'Get In Touch', href: '/contact' },
  secondaryCta: { label: 'View My Stack', href: '/stack' },
}

describe('CtaBanner availability states', () => {
  afterEach(cleanup)

  it('renders the open heading when available', () => {
    const { container } = render(
      <CtaBanner {...ctaBannerCopy(true)} {...props} />
    )
    expect(within(container).getByRole('heading', { level: 2 }).textContent).toBe(
      'Open to new opportunities'
    )
  })

  it('renders the neutral heading when unavailable', () => {
    const { container } = render(
      <CtaBanner {...ctaBannerCopy(false)} {...props} />
    )
    expect(within(container).getByRole('heading', { level: 2 }).textContent).toBe(
      "Let's work together"
    )
    expect(within(container).queryByText(/Open to new opportunities/i)).toBeNull()
  })
})
