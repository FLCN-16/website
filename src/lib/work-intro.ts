/**
 * /work page intro copy. Count-neutral on purpose: the page renders every
 * work entry, so the copy must stay true whether there is 1 entry or 15.
 */
export function workIntroCopy(count: number): string {
  const noun = count === 1 ? "case study" : "case studies"
  return `In-depth ${noun} spanning platform architecture, design systems, and data visualisation: each one a lesson in trade-offs, leadership, and craft.`
}
