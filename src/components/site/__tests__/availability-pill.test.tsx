// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { AvailabilityPill } from '../availability-pill'

afterEach(cleanup)

describe('AvailabilityPill', () => {
  it('renders the CMS label when available', () => {
    const { container } = render(<AvailabilityPill available label="OPEN TO ROLES" />)
    expect(container.textContent).toContain('OPEN TO ROLES')
  })

  it('renders nothing when the CMS availability flag is off', () => {
    // Regression: the pill used to render muted instead of unmounting, so the
    // CMS toggle changed only its color and never its visibility.
    const { container } = render(<AvailabilityPill available={false} label="OPEN TO ROLES" />)
    expect(container.firstChild).toBeNull()
  })

  it('renders nothing when the CMS supplies no label', () => {
    const { container } = render(<AvailabilityPill available label="" />)
    expect(container.firstChild).toBeNull()
  })
})
