import type { Metadata } from 'next';
import { LegalPage } from '@/components/marketing/LegalPage';
import { LEGAL } from '@/lib/site';

export const metadata: Metadata = { title: 'Terms of service' };

export default function Page() {
  return (
    <LegalPage
      title="Terms of service"
      intro={`These terms apply when you or your company use TaskNiti, a task management service run by ${LEGAL.businessName}. By creating an account you agree to them.`}
      sections={[
        {
          heading: 'Accounts and companies',
          body: [
            'You must give correct details and keep your password and login codes private. You are responsible for activity under your account.',
            'Each company on TaskNiti has an owner account. The owner decides who is a manager and who can stay in the company. Managers can add, approve and remove employees and clients.',
            'If you create a company, you confirm that you are allowed to act for it. If two people dispute who controls a company, we may ask for proof before making a change.',
          ],
        },
        {
          heading: 'Acceptable use',
          body: [
            'Do not use TaskNiti to break the law, store content you have no right to use, send spam, or harm other people.',
            'Do not try to reach data of another company, break our security, overload the service, or copy or resell it without our written permission.',
          ],
        },
        {
          heading: 'Plans and payment',
          body: [
            'The Free plan is for small teams, up to the limit shown on our pricing page. Paid plans are charged per person, monthly or yearly, as shown on that page. Prices exclude GST and other taxes.',
            'Paid plans renew for the same period until cancelled. We will tell you before any price change takes effect, and it applies from your next renewal. Refunds follow our refund policy.',
          ],
        },
        {
          heading: 'Your data',
          body: [
            'Your company owns the tasks, comments and other content it puts in TaskNiti. You allow us to store and process that content only to run the service for you.',
            'Our privacy policy explains how we handle personal information.',
          ],
        },
        {
          heading: 'Service availability',
          body: [
            'We work to keep TaskNiti running and your data safe, but we do not promise it will be free of errors or always available. We may change features over time, and will give notice of a major change that affects paid plans.',
            'Keep your own copy of anything critical to your business.',
          ],
        },
        {
          heading: 'Suspension and closing an account',
          body: [
            'You can stop using TaskNiti at any time. The owner can ask us to close the company account.',
            'We may suspend or close an account that breaks these terms or leaves a payment unpaid. Where we reasonably can, we will warn you first.',
          ],
        },
        {
          heading: 'Limit of liability',
          body: [
            'To the extent the law allows, TaskNiti is provided as it is, and we are not liable for indirect losses such as lost profit or lost business. Our total liability for a claim is limited to what you paid us in the 12 months before that claim.',
          ],
        },
        {
          heading: 'Governing law',
          body: ['These terms are governed by the laws of India. Courts in India have jurisdiction over any dispute.'],
        },
        {
          heading: 'Changes and contact',
          body: [`We may update these terms and will show the new date on this page. For a major change we will notify the company owner. Questions: ${LEGAL.contactEmail}.`],
        },
      ]}
    />
  );
}
