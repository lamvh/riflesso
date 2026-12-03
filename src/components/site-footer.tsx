import Link from "next/link"

import { getSiteSettings } from "@/lib/content/public-site-content"
import { isPartShown, type HideablePart } from "@/lib/content/site-visibility"

type FooterLink = { label: string; href: string }

/** Every footer line — links and copyright — shares this bold sans type. */
const BOLD_TEXT = "font-sans text-[14px] leading-[94%] font-bold tracking-[-0.5px]"
const BOLD_LINK = `${BOLD_TEXT} hover:underline`

/** Each page link leaves the footer when its page is hidden. */
const PAGE_LINKS: (FooterLink & { part: HideablePart })[] = [
  { label: "About", href: "/about", part: "page:about" },
  { label: "Contact", href: "/contact", part: "page:contact" },
]

/*
 * Terms, privacy and cookies are sections of the one /policy page; the anchors
 * are the slugs of its default headings (site-policy.ts). They leave the
 * footer with the page.
 */
const LEGAL_LINKS: (FooterLink & { part?: HideablePart })[] = [
  { label: "Terms of Use", href: "/policy#terms-of-use", part: "page:policy" },
]

const POLICY_LINKS: (FooterLink & { part?: HideablePart })[] = [
  { label: "Privacy Policy", href: "/policy#privacy", part: "page:policy" },
  { label: "Cookie Policy", href: "/policy#cookies", part: "page:policy" },
]

function FooterColumn({
  links,
  linkClassName,
  align = "left",
  className = "",
  children,
}: {
  links: FooterLink[]
  linkClassName: string
  align?: "left" | "right"
  /** Desktop order: the phone stacks group the columns differently (see SiteFooter). */
  className?: string
  children?: React.ReactNode
}) {
  /* An empty column (social off, a page hidden) leaves no gap behind it. */
  if (links.length === 0 && !children) return null
  return (
    <ul
      className={`m-0 flex list-none flex-col gap-[12px] p-0 sm:gap-[9px] ${className} ${
        align === "right" ? "sm:text-right" : ""
      }`}
    >
      {links.map((link) => (
        <li key={link.label}>
          {link.href.startsWith("/") ? (
            <Link href={link.href} className={linkClassName}>
              {link.label}
            </Link>
          ) : (
            <a href={link.href} className={linkClassName}>
              {link.label}
            </a>
          )}
        </li>
      ))}
      {children}
    </ul>
  )
}

/**
 * One margin for every screen, as the merged design specifies. Social links
 * and the copyright line come from Site settings.
 *
 * From `sm` up the four columns spread across one row, the copyright closing
 * the right-hand one. On a phone they run as two lists side by side — pages
 * then legal on the left, social then policy on the right — so a hidden or
 * empty column closes up instead of leaving a hole in a fixed grid, and the
 * copyright takes its own line under a hairline. The stacks dissolve
 * (`sm:contents`) so the desktop row is unchanged.
 */
export async function SiteFooter() {
  const settings = await getSiteSettings()
  const { socialLinks, copyright } = settings
  const shown = (link: { part?: HideablePart }) => !link.part || isPartShown(settings, link.part)
  const pageLinks = PAGE_LINKS.filter(shown)
  const socialShown = isPartShown(settings, "footer:social") ? socialLinks : []
  const policyLinks = POLICY_LINKS.filter(shown)
  /* A phone stack: its lists read as one, spaced like the links within them. */
  const STACK = "flex flex-col gap-[12px] sm:contents"

  return (
    <footer className="mt-[72px] grid grid-cols-2 items-start gap-x-6 gap-y-8 px-5 pb-[calc(32px+env(safe-area-inset-bottom))] sm:mt-[110px] sm:flex sm:flex-wrap sm:justify-between sm:gap-10 sm:pb-10">
      <div className={STACK}>
        <FooterColumn links={pageLinks} linkClassName={BOLD_LINK} className="sm:order-1" />
        <FooterColumn links={LEGAL_LINKS.filter(shown)} linkClassName={BOLD_LINK} className="sm:order-3" />
      </div>
      <div className={STACK}>
        <FooterColumn links={socialShown} linkClassName={BOLD_LINK} className="sm:order-2" />
        <FooterColumn links={policyLinks} linkClassName={BOLD_LINK} align="right" className="sm:order-4">
          {copyright && (
            <li className="hidden sm:list-item">
              <p className={BOLD_TEXT}>{copyright}</p>
            </li>
          )}
        </FooterColumn>
      </div>
      {copyright && (
        <p className={`col-span-2 border-t border-black/10 pt-5 ${BOLD_TEXT} sm:hidden`}>
          {copyright}
        </p>
      )}
    </footer>
  )
}
