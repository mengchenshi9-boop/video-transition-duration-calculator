import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { Section, Faq, type FaqEntry } from "../../components/Layout";
import { Paragraphs } from "./Copy";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

type PriceSection = {
  id: string;
  title: string;
  body?: string;
  example?: {
    inputLabel: string;
    input: string[];
    result: string;
    proKeeps: { title: string; body: string }[];
  };
  items?: { title: string; body: string }[];
  table?: {
    caption?: string;
    columns: string[];
    rows: { cells: string[] }[];
    lastCheckedAt?: string;
  };
};

// Sales are paused for this launch (publicSalesAllowed=false in the site
// configuration): the page presents the plans as information and carries no
// checkout control. When the owner turns sales on, each paid plan's action
// here becomes its own purchase link (product=pro).

export default function PricingPage({ content, config }: NativeRouteProps) {
  const page = content as unknown as {
    h1: string;
    heroText: string;
    sections: PriceSection[];
    faq?: { question: string; answer: string }[];
  };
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
          </div>
        </div>
        {page.sections.map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? <Paragraphs text={section.body} /> : null}
            {section.example ? (
              <div className="worked-example">
                <p>{section.example.inputLabel}</p>
                <pre className="ss-scroll" role="img" aria-label="Example transition list">
                  {section.example.input.join("\n")}
                </pre>
                <p>
                  <strong>{section.example.result}</strong>
                </p>
                <ul className="plan-list">
                  {section.example.proKeeps.map((item, i) => (
                    <li key={i} className="plan-card">
                      <h3>{item.title}</h3>
                      <Paragraphs text={item.body} />
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {section.items && section.items.length > 0 ? (
              <ul className="plan-list">
                {section.items.map((item, i) => (
                  <li key={i} className="plan-card">
                    <h3>{item.title}</h3>
                    <Paragraphs text={item.body} />
                  </li>
                ))}
              </ul>
            ) : null}
            {section.table ? (
              <>
                <table className="ss-table compare-table">
                  {section.table.caption ? <caption>{section.table.caption}</caption> : null}
                  <thead>
                    <tr>
                      {section.table.columns.map((col, i) => (
                        <th key={i} scope="col">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {section.table.rows.map((row, i) => (
                      <tr key={i} data-record-key={i === 0 ? "pricing-price" : undefined}>
                        {row.cells.map((cell, j) => (
                          <td key={j}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {section.table.lastCheckedAt ? (
                  <p className="status-line">
                    Figures checked <time dateTime={section.table.lastCheckedAt}>{section.table.lastCheckedAt}</time>
                  </p>
                ) : null}
              </>
            ) : null}
          </Section>
        ))}
        {faq.length > 0 && (
          <Section id="pricing-faq" title={t.pricingFaqTitle}>
            <Faq items={faq} />
          </Section>
        )}
        <Section id="try-free" title={t.closingTitle}>
          <p>
            <a className="btn-primary primary" href="/">
              Use the free calculator
            </a>
          </p>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
