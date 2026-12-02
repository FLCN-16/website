import { describe, it, expect } from 'vitest'
import {
  normalizeProjectHighlights,
  projectCardPoints,
  projectCardTags,
  extraTagCount,
  differentiateProjects,
  normalizeText,
} from '../projects'
import type { ProjectEntry, WorkEntry } from '../types'

const description =
  'LangChain and Mastra AI agent that ingests a GitHub PR URL, performs structured code review, and posts inline comments via the GitHub API.'

describe('normalizeProjectHighlights', () => {
  it('drops a highlight that restates the description verbatim', () => {
    const result = normalizeProjectHighlights([description, 'Second point.'], description)
    expect(result).toEqual(['Second point.'])
  })

  it('drops a highlight that extends the description (prefix restatement)', () => {
    const extended = description + ' Resolved two open issues and merged into canary.'
    const result = normalizeProjectHighlights([extended, 'Second point.'], description)
    expect(result).toEqual(['Second point.'])
  })

  it('drops a highlight the description extends (description is a longer prefix)', () => {
    const shortened = description.slice(0, 80)
    const result = normalizeProjectHighlights([shortened, 'Second point.'], description)
    expect(result).toEqual(['Second point.'])
  })

  it('keeps highlights that merely share a short opening with the description', () => {
    const different = 'LangChain and Mastra AI power a different product entirely.'
    const result = normalizeProjectHighlights([different], description)
    expect(result).toEqual([different])
  })

  it('drops a highlight that restates the description modulo case and whitespace', () => {
    const noisy = '  ' + description.toUpperCase().replace(/a/g, 'A') + '  '
    const result = normalizeProjectHighlights([noisy, 'Second point.'], description)
    expect(result).toEqual(['Second point.'])
  })

  it('drops empty and whitespace-only highlights', () => {
    const result = normalizeProjectHighlights(['', '   ', 'Real point.'], undefined)
    expect(result).toEqual(['Real point.'])
  })

  it('dedupes repeated highlights', () => {
    const result = normalizeProjectHighlights(
      ['Same point.', 'Same point.', 'Other point.'],
      undefined
    )
    expect(result).toEqual(['Same point.', 'Other point.'])
  })

  it('keeps distinct highlights when there is no description', () => {
    const result = normalizeProjectHighlights(['One.', 'Two.'], undefined)
    expect(result).toEqual(['One.', 'Two.'])
  })
})

describe('projectCardPoints', () => {
  it('caps the card at two short points after cleanup', () => {
    const result = projectCardPoints(
      [description, 'One.', 'Two.', 'Three.'],
      description
    )
    expect(result).toEqual(['One.', 'Two.'])
  })

  it('returns an empty list when the only highlight is the description', () => {
    const result = projectCardPoints([description], description)
    expect(result).toEqual([])
  })
})

describe('projectCardTags / extraTagCount', () => {
  it('caps visible tags at three and reports the overflow', () => {
    const tags = ['Next.js', 'React', 'Razorpay', 'SEO', 'TypeScript']
    expect(projectCardTags(tags)).toEqual(['Next.js', 'React', 'Razorpay'])
    expect(extraTagCount(tags)).toBe(2)
  })

  it('reports no overflow at or below three tags', () => {
    expect(extraTagCount(['a', 'b'])).toBe(0)
    expect(extraTagCount(['a', 'b', 'c'])).toBe(0)
  })
})

const workEntry = (title: string): WorkEntry => ({
  id: `work-${title}`,
  slug: 'slug',
  title,
  category: 'Case Study',
  ord: '01',
  tags: [],
  description: 'Case study description.',
  briefing: { problem: '', approach: [], impact: '', quote: '' },
  stack: [],
})

const projectEntry = (title: string, id?: string): ProjectEntry => ({
  id: id ?? `project-${title}`,
  title,
  tags: [],
  highlights: [],
})

describe('differentiateProjects', () => {
  it('removes projects already presented as Selected Work case studies', () => {
    const work = [workEntry('Study.IQ')]
    const projects = [
      projectEntry('Study.IQ'),
      projectEntry('Kanban Tab'),
      projectEntry('GitHub PR Reviewer'),
    ]
    const result = differentiateProjects(projects, work)
    expect(result.map((p) => p.title)).toEqual(['Kanban Tab', 'GitHub PR Reviewer'])
  })

  it('matches titles case-insensitively and ignores extra whitespace', () => {
    const work = [workEntry('  study.iq  ')]
    const result = differentiateProjects([projectEntry('Study.IQ')], work)
    expect(result).toEqual([])
  })

  it('removes a project whose rendered case study adds a subtitle (production shape)', () => {
    const work = [
      workEntry('Study.IQ — EdTech Platform'),
      workEntry('Kanban Tab — Chrome Extension'),
    ]
    const result = differentiateProjects(
      [projectEntry('Study.IQ'), projectEntry('Kanban Tab'), projectEntry('GitHub PR Reviewer')],
      work
    )
    expect(result.map((p) => p.title)).toEqual(['GitHub PR Reviewer'])
  })

  it('removes only against the work entries it is given — the caller scopes the window', () => {
    // The homepage passes workEntries.slice(0, 3): a case study Selected Work
    // does not render must not remove the project. Unscoped matching (passing
    // the full work list) emptied the homepage section in production
    // (thefalcon.dev, 2026-12-02), so scoping lives at the call site.
    const work = [workEntry('Money Hive & Swallow Organics — Flutter Apps')]
    const result = differentiateProjects(
      [projectEntry('Money Hive & Swallow Organics')],
      work
    )
    expect(result).toEqual([])
  })

  it('removes a project when the work case study uses a colon-separated subtitle', () => {
    const work = [workEntry('Kanban Tab: New Tab Board')]
    const result = differentiateProjects([projectEntry('Kanban Tab')], work)
    expect(result).toEqual([])
  })

  it('keeps projects whose titles differ beyond a shared prefix', () => {
    const work = [workEntry('Kanban Tab — Chrome Extension')]
    const result = differentiateProjects([projectEntry('Kanban')], work)
    expect(result.map((p) => p.title)).toEqual(['Kanban'])
  })

  it('keeps every project when no work entry overlaps', () => {
    const projects = [projectEntry('Kanban Tab'), projectEntry('Guardian Services')]
    expect(differentiateProjects(projects, [])).toHaveLength(2)
  })
})

describe('normalizeText', () => {
  it('is stable across case, whitespace and trailing punctuation', () => {
    expect(normalizeText('Study.IQ')).toBe(normalizeText(' study.iq '))
    expect(normalizeText('Hello   World.')).toBe('hello world')
  })
})
