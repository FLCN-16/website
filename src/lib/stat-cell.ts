/**
 * Hero stat-strip layout, derived from the stat count instead of hardcoded
 * four-stat border arithmetic. Grid: 2 columns below lg, 4 columns at lg+.
 */
export function statGridClasses(count: number): string {
  const base = "grid grid-cols-2 border-t border-b border-border"
  return count > 2 ? `${base} lg:grid-cols-4` : base
}

/**
 * Per-cell border/padding classes for the hero stat strip. Position derives
 * from the cell index, so 2, 3, 4, 5 or 6 stats from the CMS all render
 * correct dividers.
 */
export function statCellClasses(index: number): string {
  const classes = ["py-5", "px-5"]

  // 2-column layout (base and md)
  if (index % 2 === 0) classes.push("pl-0")
  if (index % 2 === 1) classes.push("border-l", "border-border")
  if (index >= 2) classes.push("border-t", "border-border")

  // 4-column layout (lg and up)
  if (index % 4 === 2) classes.push("lg:pl-5")
  if (index % 4 !== 0) classes.push("lg:border-l", "lg:border-border")
  if (index < 4) classes.push("lg:border-t-0")

  return classes.join(" ")
}
