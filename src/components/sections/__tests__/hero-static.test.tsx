// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach } from 'vitest'
import { render, cleanup, within } from '@testing-library/react'
import { Hero } from '../hero'

// jsdom has neither API; the hero's hooks (useSectionInView, useReducedMotion) need them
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

const stats = [
  { value: '9+', label: 'Years Shipping' },
  { value: '1M+', label: 'Users Reached' },
]

const baseProps = {
  eyebrow: 'Technical Lead — Full Stack · Jalandhar, India',
  headline: 'Leading teams across the stack,\nshipping production systems.',
  subheadline: 'Full-Stack Technical Lead with 9+ years.',
  stats,
  primaryCta: { label: 'View My Work', href: '/work' },
  secondaryCta: { label: 'Get In Touch', href: '/contact' },
}

describe('Hero static markup (no JS)', () => {
  afterEach(cleanup)

  it('renders real stat values, not CountUp zeros', () => {
    const { container } = render(<Hero {...baseProps} status={{ available: false, label: '' }} />)
    const text = container.textContent ?? ''
    expect(text).toContain('9+')
    expect(text).toContain('1M+')
    expect(text).not.toContain('0M+')
    expect(text).not.toContain('0 Users')
  })

  it('shows the availability pill even when the flag is false (muted)', () => {
    const { container } = render(
      <Hero {...baseProps} status={{ available: false, label: 'OPEN TO ROLES' }} />
    )
    expect(within(container).getByText('OPEN TO ROLES')).toBeTruthy()
  })

  it('does not render an availability claim without a label', () => {
    const { container } = render(<Hero {...baseProps} status={{ available: false, label: '' }} />)
    expect(container.textContent).not.toContain('OPEN')
  })

  it('keeps a 4-column lg step and renders all cells for six stats', () => {
    const six = [
      ...stats,
      { value: '5', label: 'Extra Five' },
      { value: '6', label: 'Extra Six' },
      { value: '7', label: 'Extra Seven' },
      { value: '8', label: 'Extra Eight' },
    ]
    const { container } = render(
      <Hero {...baseProps} stats={six} status={{ available: false, label: '' }} />
    )
    const strip = container.querySelector('[class*="lg:grid-cols-4"]')
    expect(strip).toBeTruthy()
    expect(strip?.textContent).toContain('Extra Eight')
  })
})
