import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { Section, Points, Faq, type Point, type FaqEntry } from "../../components/Layout";
import { Paragraphs } from "./Copy";
import { uiStringsFor } from "../../lib/ui-strings";
import ContactForm from "./ContactForm";
import type { NativeRouteProps } from "./registry";

type Item = { title?: string; body?: string };
type ContactSection = { id: string; title: string; body?: string; items?: Item[] };

export default function ContactPage({ content, config }: NativeRouteProps) {
  const page = content as unknown as {
    h1: string;
    heroText: string;
    ctas?: { label: string; href: string; primary?: boolean }[];
    sections: ContactSection[];
    faq?: { question: string; answer: string }[];
  };

  const points: Point[] = (page.sections.find((s) => s.id === "what-to-write-about")?.items ?? []).map((item, i) => ({
    key: `${i}`,
    title: item.title,
    text: item.body,
  }));
  const t = uiStringsFor("en");
  const faq: FaqEntry[] = (page.faq ?? []).map((f, i) => ({ key: `${i}`, question: f.question, answer: f.answer }));

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <div className="ss-lines">
          <div className="ss-container">
            <h1 className="tool-hero-title">{page.h1}</h1>
            <p className="tool-hero-lede">{page.heroText}</p>
            <ContactForm />
          </div>
        </div>
        {page.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? <Paragraphs text={section.body} /> : null}
            {section.id === "what-to-write-about" && points.length > 0 ? <Points items={points} /> : null}
          </Section>
        ))}
        {faq.length > 0 && (
          <Section id="contact-faq" title={t.contactFaqTitle}>
            <Faq items={faq} />
          </Section>
        )}
        <Section id="back-to-tool" title={page.ctas?.[0]?.label ?? "Back to the calculator"}>
          <p>
            <a className="btn-secondary" href={page.ctas?.[0]?.href ?? "/"}>
              {page.ctas?.[0]?.label ?? "Back to the calculator"}
            </a>
          </p>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
