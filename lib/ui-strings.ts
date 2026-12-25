// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Header / chrome
  headerMenu: "Menu",
  headerMenuClose: "Close",
  skipToTool: "Skip to content",
  footerHeadingMore: "Site",
  footerHeadingLegal: "Legal",

  // Tool: transition-runtime
  toolClipsLabel: "Clips and seams",
  toolClipsHint: "One clip per line: its length in seconds, then the transition at its right seam — 45,2 is a 45-second clip with a 2-second transition.",
  toolClipsPlaceholder: "45\n45,2\n60",
  toolCalculate: "Calculate runtime",
  toolAddClip: "Add a clip",
  toolResultLabel: "Total runtime",
  toolResultSeconds: "{sec} s of video in total",
  toolResultFootage: "{sec} s of clips",
  toolResultTransitions: "− {sec} s of transitions",
  toolResultAlone: "{sec} s of the runtime sits outside the transitions",
  toolResultShare: "{share} of the runtime is transition time",
  toolOverlapWarning: "Warning: the overlaps before and after clip {n} add up to more than the clip's own length — the model still subtracts both, so check this seam in your editor.",
  toolExampleNote: "One 2 s crossfade between the 45 s and 60 s clips. Edit the lines for your own cut.",
  toolExample: "Try this example",
  toolCopy: "Copy result",
  toolCopied: "Copied",
  toolIdleHint: "Add a clip",
  toolErrNumber: "Use plain numbers of seconds, one clip per line — for example 45 or 45,2.",
  toolErrLonger: "A transition can't be longer than the shorter clip it joins — trim the transition or lengthen the clip.",
  toolErrTotal: "The transitions together are longer than the clips, so the cut has no runtime left.",
  toolErrEmpty: "Add a clip",

  // Contact form
  contactNameLabel: "Your name",
  contactEmailLabel: "Reply address",
  contactMessageLabel: "Your message",
  contactSubmit: "Send message",
  contactSending: "Sending…",
  contactEmpty: "Enter your message and the address you want the reply at.",
  contactSent: "Message sent — thank you. We read every message and reply by email.",
  contactStored: "Message stored — thank you. We read every message and reply by email.",
  contactFailed: "The message could not be sent. Check your connection and try again.",
  contactRetention: "Messages are kept for 90 days, then deleted.",
  contactTopicLabel: "Subject (optional)",

  // Page furniture
  workedExampleLabel: "Worked example — computed by the same formula as the tool",
  workedExampleStripLabel: "Seam strip: three clips with a 2-second crossfade notched at the seam between the second and third clips",
  ariaSeamStrip: "Seam strip: clips in sequence with each transition notched",
  faqTitle: "Questions people ask",
  contactFaqTitle: "Before you write",
  pricingFaqTitle: "Questions about the plans",
  closingTitle: "Time your next cut",
  closingLine: "Enter your clips and seams and see the runtime, transition share and seam strip instantly — nothing leaves your browser.",
  closingAction: "Calculate a runtime",
  lastUpdatedLabel: "Last updated",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolResultSeconds, { sec: "2" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
