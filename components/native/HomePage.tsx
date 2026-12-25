import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { Section, Points, Faq, Closing, type Point, type FaqEntry } from "../../components/Layout";
import { uiStringsFor } from "../../lib/ui-strings";
import { Paragraphs } from "./Copy";
import TransitionTool from "./TransitionTool";
import { parseClips, computeTotals, formatPrecise, formatShare, seamSegments } from "../../lib/transition";
import type { NativeRouteProps } from "./registry";

type SectionItem = { title?: string; body?: string };
type HomeSection = {
  id: string;
  title: string;
  body?: string;
  items?: SectionItem[];
  steps?: SectionItem[];
  table?: unknown;
};

function toPoints(items: SectionItem[] | undefined): Point[] {
  return (items ?? []).map((item, i) => ({ key: `${i}`, title: item.title, text: item.body }));
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const home = content as typeof content & {
    h1: string;
    heroText: string;
    sections: HomeSection[];
    faq?: { question: string; answer: string }[];
    hint?: string;
  };

  // The worked example is computed by the same canonical model the tool uses,
  // never by hand: 30 + (45 with a 2 s cross) + 60.
  const example = parseClips("30\n45,2\n60");
  const exampleResult = example.ok ? computeTotals(example.lines) : null;
  const exampleSegments = example.ok ? seamSegments(example.lines) : [];

  const faq: FaqEntry[] = (home.faq ?? []).map((f, i) => ({ key: `${i}`, question: f.question, answer: f.answer }));

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="tool-hero ss-lines">
          <div className="ss-container">
            <h1 className="tool-hero-title">{home.h1}</h1>
            <p className="tool-hero-lede">{home.heroText}</p>
            {home.hint ? <p className="field-hint tool-hero-hint">{home.hint}</p> : null}
            <TransitionTool t={t} />
            {example.ok && exampleResult && (
              <div className="worked-sample" data-shipsite-sample="worked-example">
                <p className="worked-sample-label">{t.workedExampleLabel}</p>
                <div className="worked-sample-io">
                  <code className="worked-sample-in">30 &nbsp;45,2 &nbsp;60</code>
                  <span className="worked-sample-arrow" aria-hidden="true">
                    →
                  </span>
                  <span className="worked-sample-out">
                    <strong>{formatPrecise(exampleResult.totalSeconds)}</strong> · {formatShare(exampleResult.share)}
                  </span>
                </div>
                <div className="seam-strip" role="img" aria-label={t.workedExampleStripLabel}>
                  {exampleSegments.map((seg, i) => (
                    <span key={i} className={seg.kind === "overlap" ? "overlap" : "clip-seg"} style={{ flexGrow: seg.weight }} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {home.sections.map((section) => {
          const items = toPoints(section.items ?? section.steps);
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              {section.body ? (
                <div className="section-body">
                  <Paragraphs text={section.body} />
                  {section.id === "worked-example" && example.ok && exampleResult && (
                    <div className="worked-sample-io">
                      <code className="worked-sample-in">30 &nbsp;45,2 &nbsp;60</code>
                      <span className="worked-sample-arrow" aria-hidden="true">→</span>
                      <span className="worked-sample-out">
                        <strong>{formatPrecise(exampleResult.totalSeconds)}</strong> · {formatShare(exampleResult.share)}
                      </span>
                    </div>
                  )}
                  {section.id === "clock-durations" && (
                    <table className="ss-table">
                      <caption>Converting clock timestamps to seconds</caption>
                      <thead>
                        <tr><th scope="col">Timestamp</th><th scope="col">Working</th><th scope="col">Seconds</th></tr>
                      </thead>
                      <tbody>
                        <tr><th scope="row">04:30</th><td>4 × 60 + 30</td><td>270</td></tr>
                        <tr><th scope="row">12:45</th><td>12 × 60 + 45</td><td>765</td></tr>
                        <tr><th scope="row">01:04:30</th><td>3600 + 240 + 30</td><td>3870</td></tr>
                        <tr><th scope="row">02:00:45</th><td>7200 + 0 + 45</td><td>7245</td></tr>
                      </tbody>
                    </table>
                  )}
                  {section.id === "podcast-example" && (
                    <table className="ss-table">
                      <caption>Three podcast segments, converted and totalled</caption>
                      <thead>
                        <tr><th scope="col">Segment</th><th scope="col">Timestamp</th><th scope="col">Working</th><th scope="col">Seconds</th></tr>
                      </thead>
                      <tbody>
                        <tr><th scope="row">1</th><td>00:45:30</td><td>45 × 60 + 30</td><td>2730</td></tr>
                        <tr><th scope="row">2</th><td>01:10:00</td><td>3600 + 600 + 0</td><td>4200</td></tr>
                        <tr><th scope="row">3</th><td>00:35:15</td><td>2100 + 15</td><td>2115</td></tr>
                        <tr><th scope="row">Total</th><td>—</td><td>2730 + 4200 + 2115</td><td>9045 s = 2:30:45</td></tr>
                      </tbody>
                    </table>
                  )}
                  {section.id === "how-it-works" && (
                    <figure className="formula-figure">
                      <img
                        src="/images/seam-overlap.png"
                        alt="Diagram of three clips on one timeline: a 30 second intro, a 45 second middle and a 60 second close, with a 2 second crossfade overlapping the seam before the close"
                        width={900}
                        height={300}
                        loading="lazy"
                      />
                      <code>total = clip₁ + clip₂ + … − overlaps at seams</code>
                      <table className="ss-table formula-table">
                        <caption>Worked example: 30 s + 45 s + 60 s with one 2 s crossfade at the seam between clips 2 and 3</caption>
                        <tbody>
                          <tr><th scope="row">Clips</th><td>30 s, 45 s, 60 s</td></tr>
                          <tr><th scope="row">Overlap at the seam (45,2 line)</th><td>−2 s</td></tr>
                          <tr><th scope="row">Total runtime</th><td>{example.ok && exampleResult ? formatPrecise(exampleResult.totalSeconds) : ""}</td></tr>
                        </tbody>
                      </table>
                    </figure>
                  )}
                </div>
              ) : null}
              {section.id === "how-it-works" && (
                <p>
                  The full derivation, a worked example you can check by hand and the limits of the model are on the{" "}
                  <a href="/about/">About this calculator</a> page.
                </p>
              )}
              {items.length > 0 ? <Points items={items} ordered={Boolean(section.steps)} /> : null}
            </Section>
          );
        })}

        {faq.length > 0 && (
          <Section id="faq" title={t.faqTitle}>
            <span id="keep-your-work" className="anchor-target" aria-hidden="true" />
            <Faq items={faq} />
          </Section>
        )}

        <Closing
          id="get-your-runtime"
          title={t.closingTitle}
          line={t.closingLine}
          action={
            <a className="btn-primary primary" href="#calculator">
              {t.closingAction}
            </a>
          }
        />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
