"use client";

// The site's own chrome: a thin header (mark + name left, links grouped, the
// account at the far right) and a footer (the site's groups, the owner's
// smallprint). Every top-level page is reachable from one of the two.

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "../../lib/site-config";
import { SiteEvents } from "../SiteEvents";
import { AccountArea } from "../AccountArea";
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

export function SiteHeader({ config }: { config: SiteConfig }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const nav = (config as any).nav as { label: string; href: string }[] | undefined;
  const brandName = (config as any).brandName as string;
  const legal = [
    { label: "Contact", href: "/contact/" },
    { label: "Privacy Policy", href: "/privacy/" },
    { label: "Terms of Service", href: "/terms/" },
    { label: "Cookies", href: "/cookies/" },
  ];

  return (
    <header className="site-header">
      <SiteEvents />
      <a href="#calculator" className="skip-link">{t.skipToTool}</a>
      <div className="header-inner">
        <a href="/" className="brand" aria-label={`${brandName} home`}>
          <BrandMark />
          <span className="brand-name">{brandName}</span>
        </a>
        <nav className="header-nav" aria-label="Main">
          {(nav ?? []).map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="header-end">
          <AccountArea />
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
      {open && (
        <div id="mobile-menu" className="mobile-menu">
          {[...(nav ?? []), ...legal].map((item) => (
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
  const groups = (config as any).footerGroups as
    | { title: string; links: { label: string; href: string }[] }[]
    | undefined;
  const note = (config as any).footerNote as string | undefined;
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        {groups?.map((group) => (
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
      {note && <p className="footer-note">{note}</p>}
    </footer>
  );
}
