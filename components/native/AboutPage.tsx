import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { Section, Points, Faq, type Point, type FaqEntry } from "../../components/Layout";
import { Paragraphs } from "./Copy";
import { uiStringsFor } from "../../lib/ui-strings";
import { parseClips, computeTotals, formatMmSs, formatShare } from "../../lib/transition";
import type { NativeRouteProps } from "./registry";

type Item = { title?: string; body?: string };
type AboutSection = { id: string; title: string; body?: string; items?: Item[] };

const examples = [
  {
    input: "30\n45,2\n60",
    title: "Two seconds of shared clip time",
    detail: "45,2 means the last 2 seconds of clip 2 play alongside the first 2 seconds of clip 3. Count that overlap once.",
  },
  {
    input: "30\n45\n60",
    title: "Handles cover the crossfade",
    detail: "Extra frames outside the marked clips (handles) cover the entire effect. The marked timeline length stays unchanged, so enter 45 alone and subtract nothing.",
  },
];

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
                  {section.id === "worked-example" && examples.map(({ input, title, detail }) => {
                    const parsed = parseClips(input);
                    if (!parsed.ok) throw new Error("Invalid worked example");
                    const { clipSeconds, transitionSeconds, totalSeconds, share } = computeTotals(parsed.lines);
                    return (
                      <figure className="formula-figure" key={input}>
                        <figcaption><strong>{title}</strong></figcaption>
                        <p>{detail}</p>
                        <pre><code>{input}</code></pre>
                        <p>Runtime: {clipSeconds} − {transitionSeconds} = {totalSeconds} s <strong>({formatMmSs(totalSeconds).padStart(5, "0")})</strong>
                          {transitionSeconds === 2 && <> — <a href="/">try the 2-second overlap example</a></>}
                        </p>
                        <p>Counted share: {transitionSeconds}/{totalSeconds} {share ? "≈" : "="} {formatShare(share)}</p>
                      </figure>
                    );
                  })}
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
