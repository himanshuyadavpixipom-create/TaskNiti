import { LEGAL } from '@/lib/site';
import { MarketingPage } from './SiteChrome';

export interface LegalSection {
  heading: string;
  body: string[];
}

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  return (
    <MarketingPage>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {LEGAL.updated}</p>
        <p className="mt-6 text-body">{intro}</p>
        {sections.map((section, index) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg font-bold text-ink">
              {index + 1}. {section.heading}
            </h2>
            {section.body.map((text) => (
              <p key={text} className="mt-2 text-body">
                {text}
              </p>
            ))}
          </section>
        ))}
      </article>
    </MarketingPage>
  );
}
