import type { Metadata } from 'next';
import { LegalPage } from '@/components/marketing/LegalPage';
import { LEGAL } from '@/lib/site';

export const metadata: Metadata = { title: 'Refund policy' };

export default function Page() {
  return (
    <LegalPage
      title="Refund and cancellation policy"
      intro="The Free plan costs nothing, so you can try TaskNiti before you pay. This policy applies to paid plans."
      sections={[
        {
          heading: 'Cancelling',
          body: ['You can cancel at any time. Your plan stays active until the end of the period you paid for, and it will not renew after that.'],
        },
        {
          heading: 'Monthly plans',
          body: ['Monthly payments are not refunded, including for a part of a month that was not used.'],
        },
        {
          heading: 'Yearly plans',
          body: ['If you ask within 7 days of your first yearly payment, we give a full refund. After 7 days, or on a renewal, yearly payments are not refunded.'],
        },
        {
          heading: 'Billing mistakes',
          body: ['If you were charged twice or charged the wrong amount, tell us within 30 days and we will refund the extra amount.'],
        },
        {
          heading: 'How refunds are paid',
          body: [`Write to ${LEGAL.contactEmail} from the company owner's email with your payment details. Approved refunds go back to the original payment method, usually within 5 to 10 working days, depending on your bank.`],
        },
      ]}
    />
  );
}
