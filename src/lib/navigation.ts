export const NAV_LINKS = [
  { num: "01", label: "ABOUT", href: "/" },
  { num: "02", label: "WORK", href: "/work" },
  { num: "03", label: "PROJECTS", href: "/projects" },
  { num: "04", label: "STACK", href: "/stack" },
  { num: "05", label: "WRITING", href: "/writing" },
  { num: "06", label: "CONTACT", href: "/contact" },
] as const;

/** Nav destinations offered as recovery links on error pages (home excluded — it's the primary action). */
export const RECOVERY_LINKS = NAV_LINKS.filter((link) => link.href !== "/");

export function isNavLinkActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(href + "/")
}

/** True for an individual article page (/writing/<slug>) — not the /writing list. */
export function isWritingDetailRoute(pathname: string): boolean {
  return /^\/writing\/[^/]+$/.test(pathname)
}
