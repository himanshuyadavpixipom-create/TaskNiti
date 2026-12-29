import type { Metadata } from 'next';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { MarketingPage } from '@/components/marketing/SiteChrome';
import { PRICING } from '@/lib/site';

export const metadata: Metadata = { title: 'Pricing', description: 'Simple pricing in rupees for teams of 5 to 50.' };

const CORE = ['List and board views', 'Built-in review step', 'Roles for owner, manager, employee and client', 'Notifications and email alerts'];

function Plan({ name, price, note, features, cta }: { name: string; price: string; note: string; features: string[]; cta: string }) {
  return (
    <section aria-label={`${name} plan`} className="flex flex-col rounded-2xl border border-line bg-surface p-6 shadow-sm">
      <h2 className="text-lg font-bold text-ink">{name}</h2>
      <p className="mt-3 text-4xl font-extrabold tracking-tight text-ink">{price}</p>
      <p className="mt-1 text-sm text-muted">{note}</p>
      <ul className="mt-6 flex-1 space-y-2.5">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-[15px] text-body">
            <Check size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-accent" /> {feature}
          </li>
        ))}
      </ul>
      <Link href="/signup" className="mt-6 inline-flex h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:bg-surface-hover">
        {cta}
      </Link>
    </section>
  );
}

export default function Page() {
  return (
    <MarketingPage>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="text-center text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Simple pricing in rupees</h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-body">Start free. Pay only when your team grows.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Plan name="Free" price="₹0" note={`Up to ${PRICING.freeSeats} people`} features={CORE} cta="Start free" />
          <Plan
            name="Team"
            price={`₹${PRICING.monthly}`}
            note={`Per person, per month. ₹${PRICING.yearlyPerMonth} per month when billed yearly (₹${(PRICING.yearlyPerMonth * 12).toLocaleString('en-IN')} a year).`}
            features={[...CORE, `More than ${PRICING.freeSeats} people`]}
            cta="Start free"
          />
        </div>
        <p className="mt-6 text-center text-sm text-muted">Prices exclude GST. No credit card needed to start.</p>
      </div>
    </MarketingPage>
  );
}
