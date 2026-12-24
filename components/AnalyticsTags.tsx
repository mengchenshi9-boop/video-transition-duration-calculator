"use client";
// Loads the owner's analytics tags from lib/site-config.json (analyticsTags)
// on the production build only. Renders nothing: in a useEffect it writes the
// vendors' bootstrap as ordinary code (never script text) and appends each
// tag's script to document.head. Skipped entirely on preview and dev builds.
import { useEffect } from "react";
import siteConfig from "../lib/site-config.json";

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

function load(tag: string, attributes: Record<string, string>): void {
  const script = document.createElement("script");
  script.src = tag;
  script.async = true;
  for (const [name, value] of Object.entries(attributes)) {
    script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

export function AnalyticsTags(): null {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags) return;
    const w = window as any;
    if (tags.ga4 && /^[A-Z0-9-]+$/.test(tags.ga4)) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () {
        w.dataLayer.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      load(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`, {});
    }
    if (tags.clarity && /^[A-Za-z0-9]+$/.test(tags.clarity)) {
      w.clarity =
        w.clarity ||
        function (...args: unknown[]) {
          (w.clarity.q = w.clarity.q || []).push(args);
        };
      load(`https://www.clarity.ms/tag/${tags.clarity}`, {});
    }
    if (tags.gtm && /^[A-Z0-9-]+$/.test(tags.gtm)) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`, {});
    }
    if (tags.cloudflare && /^[A-Za-z0-9]+$/.test(tags.cloudflare)) {
      load("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }
    if (tags.plausible?.src && tags.plausible.domain) {
      try {
        if (new URL(tags.plausible.src).protocol === "https:") {
          load(tags.plausible.src, { "data-domain": tags.plausible.domain });
        }
      } catch {
        /* an invalid URL is skipped */
      }
    }
  }, []);
  return null;
}
