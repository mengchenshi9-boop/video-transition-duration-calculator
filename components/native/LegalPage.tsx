import { SiteHeader, SiteFooter } from "../site/SiteChrome";
import { uiStringsFor } from "../../lib/ui-strings";
import { Paragraphs } from "./Copy";
import type { NativeRouteProps } from "./registry";

type LegalSection = { id: string; title: string; body: string };
type LegalContent = {
  h1: string;
  heroText: string;
  sections: LegalSection[];
  schema?: { dateModified?: string };
};

export default function LegalPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const page = content as unknown as LegalContent;
  const modified = page.schema?.dateModified;

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="legal-page">
        <div className="ss-lines">
          <div className="ss-container">
            <h1 className="tool-hero-title">{page.h1}</h1>
            <p className="tool-hero-lede">{page.heroText}</p>
          </div>
        </div>
        {page.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="ss-section ss-lines">
            <div className="ss-container legal-body">
              <h2 id={`${section.id}-title`}>{section.title}</h2>
              <Paragraphs text={section.body} />
            </div>
          </section>
        ))}
        {modified && (
          <section className="ss-section ss-lines">
            <div className="ss-container">
              <p className="status-line">
                {t.lastUpdatedLabel} <time dateTime={modified}>{modified}</time>
              </p>
            </div>
          </section>
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
