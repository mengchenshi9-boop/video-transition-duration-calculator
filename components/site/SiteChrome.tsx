"use client";

// The site's own chrome: a thin header (mark + name left, links grouped close,
// the menu at the far right) and a footer (the site's groups, the owner's
// smallprint). Every top-level page is reachable from one of the two. Header
// and footer sit on the layout kit's lines grid so the brand edge, the page's
// sections and the footer share one left edge.

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { SiteEvents } from "../SiteEvents";
import { uiStringsFor } from "../../lib/ui-strings";

const t = uiStringsFor("en"); // chrome words kept in ui-strings by key

function BrandMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" focusable="false">
      <rect x="1" y="6" width="15" height="14" rx="2" fill="var(--surface-alt)" stroke="var(--line)" strokeWidth="1.5" />
      <rect x="10" y="4" width="15" height="14" rx="2" fill="var(--accent)" />
      <rect x="13" y="9" width="9" height="4" rx="1" fill="var(--on-accent)" opacity="0.85" />
    </svg>
  );
}

function trimSlash(p: string) {
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

const legalLinks = [
  { label: "Contact", href: "/contact/" },
  { label: "Privacy Policy", href: "/privacy/" },
  { label: "Terms of Service", href: "/terms/" },
  { label: "Cookie Policy", href: "/cookies/" },
];

export function SiteHeader({
  config,
  currentPath,
}: {
  config: SiteConfig;
  currentPath?: string;
}) {
  const routePath = usePathname();
  const path = trimSlash(currentPath ?? routePath ?? "/");
  const [open, setOpen] = useState(false);
  const nav = config.nav ?? [];

  return (
    <header className="site-header">
      <SiteEvents />
      <a href="#calculator" className="skip-link">{t.skipToTool}</a>
      <div className="ss-lines header-lines">
        <div className="ss-container header-inner">
          <a href="/" className="brand" aria-label={`${config.brandName} home`}>
            {config.brandLogo ? (
              <img className="brand-logo" src={config.brandLogo} alt="" width={26} height={26} />
            ) : (
              <BrandMark />
            )}
            <span className="brand-name">{config.brandName}</span>
          </a>
          <nav className="header-nav" aria-label="Main">
            {nav.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={path === trimSlash(item.href) ? "page" : undefined}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="header-end">
            <button
              type="button"
              className="menu-btn"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? t.headerMenuClose : t.headerMenu}
            </button>
          </div>
        </div>
      </div>
      {open && (
        <div id="mobile-menu" className="mobile-menu">
          {[...nav, ...legalLinks].map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  const note = config.footerNote;
  return (
    <footer className="site-footer">
      <div className="ss-lines footer-lines">
        <div className="ss-container footer-inner">
          {groups.map((group) => (
            <div key={group.title} className="footer-group">
              <h2 className="footer-heading">{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {note && (
        <div className="ss-lines footer-note-lines">
          <div className="ss-container">
            <p className="footer-note">{note}</p>
          </div>
        </div>
      )}
    </footer>
  );
}
