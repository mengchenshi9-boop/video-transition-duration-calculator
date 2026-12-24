import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { Section, Points, Faq, type Point, type FaqEntry } from "../../components/Layout";
import { Paragraphs } from "./Copy";
import { uiStringsFor } from "../../lib/ui-strings";
import { parseClips, computeTotals, formatMmSs, formatShare } from "../../lib/transition";
import type { NativeRouteProps } from "./registry";

type Item = { title?: string; body?: string };
type AboutSection = { id: string; title: string; body?: string; items?: Item[] };

// The worked example is computed by the same canonical model the tool uses,
// never by hand: 30 + (45 with a 2 s cross) + 60.
const example = parseClips("30\n45,2\n60");
const exampleResult = example.ok ? computeTotals(example.lines) : null;

export default function AboutPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const page = content as unknown as {
    h1: string;
    heroText: string;
    ctas?: { label: string; href: string; primary?: boolean }[];
    sections: AboutSection[];
    faq?: { question: string; answer: string }[];
  };

  const faq: FaqEntry[] = (page.faq ?? []).map((f, i) => ({ key: `${i}`, question: f.question, answer: f.answer }));

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-lines">
          <div className="ss-container">
            <h1 className="tool-hero-title">{page.h1}</h1>
            <p className="tool-hero-lede">{page.heroText}</p>
          </div>
        </div>
        {page.sections.map((section) => {
          const points: Point[] = (section.items ?? []).map((item, i) => ({
            key: `${i}`,
            title: item.title,
            text: item.body,
          }));
          return (
            <Section key={section.id} id={section.id} title={section.title}>
              {section.body ? (
                <div className="section-body">
                  <Paragraphs text={section.body} />
                  {section.id === "worked-example" && example.ok && exampleResult && (
                    <figure className="formula-figure">
                      <code>total = clip₁ + clip₂ + … − overlaps at seams</code>
                      <table className="ss-table formula-table">
                        <caption>Worked example: 30 s + 45 s + 60 s with one 2 s crossfade</caption>
                        <tbody>
                          <tr><th scope="row">Clips</th><td>30 s, 45 s, 60 s</td></tr>
                          <tr><th scope="row">Overlap at the seam</th><td>−2 s</td></tr>
                          <tr><th scope="row">Total runtime</th><td>{formatMmSs(exampleResult.totalSeconds)}</td></tr>
                          <tr><th scope="row">Transition share</th><td>{formatShare(exampleResult.share)}</td></tr>
                        </tbody>
                      </table>
                    </figure>
                  )}
                </div>
              ) : null}
              {points.length > 0 ? <Points items={points} /> : null}
            </Section>
          );
        })}
        {faq.length > 0 && (
          <Section id="about-faq" title={t.faqTitle}>
            <Faq items={faq} />
          </Section>
        )}
        <Section id="back-to-tool" title="Back to the calculator">
          <p>
            <a className="btn-primary primary" href={page.ctas?.[0]?.href ?? "/"}>
              {page.ctas?.[0]?.label ?? "Open the calculator"}
            </a>
          </p>
          {page.ctas && page.ctas.length > 1 && (
            <p>
              <a className="btn-secondary" href={page.ctas[1].href}>
                {page.ctas[1].label}
              </a>
            </p>
          )}
          <p>
            What the free launch covers today, and what paid plans will add, is on the{" "}
            <a href="/pricing/">plans and pricing</a> page.
          </p>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
