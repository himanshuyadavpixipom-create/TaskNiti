import type { Metadata } from 'next';
import { LegalPage } from '@/components/marketing/LegalPage';
import { LEGAL } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy policy' };

export default function Page() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This policy explains what information TaskNiti collects, why we collect it, and the choices you have. It is written with India's Digital Personal Data Protection Act, 2023 in mind."
      sections={[
        {
          heading: 'What we collect',
          body: [
            'Account details: your name, work email, company name, job title, role and password. Passwords are stored only in hashed form.',
            'Work content: tasks, subtasks, comments and other content you or your team add.',
            'Technical details: IP address, browser details, login sessions and basic records of actions, used to keep accounts secure.',
          ],
        },
        {
          heading: 'Why we use it',
          body: [
            'We use this information to create and secure accounts, run the service, send login codes, invitations, password resets and task alerts, answer support requests, and meet legal duties.',
            'We do not sell your personal information, and we do not use your work content for advertising.',
          ],
        },
        {
          heading: 'Who can see it',
          body: [
            'People in your company can see your name, email, job title and the work shared with them. The company owner and managers control who is in the company.',
            'We share data only with service providers who help us run TaskNiti, such as database hosting, web hosting and email delivery, and when the law requires it. Our database is hosted in Singapore, so your data may be processed outside India.',
          ],
        },
        {
          heading: 'Cookies and browser storage',
          body: [
            'We use cookies that are needed to keep you logged in, remember your company at login, and remember a trusted device if you choose that option. We also store your theme and view choices in your browser. We do not use advertising cookies.',
          ],
        },
        {
          heading: 'How long we keep it',
          body: [
            'We keep your information while your account is active. When a company account is closed, we delete or anonymise its data within 90 days, except where the law requires us to keep records such as invoices.',
          ],
        },
        {
          heading: 'Your rights',
          body: [
            `You can see and correct your name and job title in Settings. You can also ask us for a summary of your data, correct it, or delete it, and you can withdraw consent. Write to ${LEGAL.contactEmail}. Work content belongs to your company, so some requests may need the company owner.`,
          ],
        },
        {
          heading: 'Security',
          body: ['We use encrypted connections, hashed passwords, email login codes and strict separation between companies. No system is fully secure, so please keep your login details private and tell us at once if you suspect misuse.'],
        },
        {
          heading: 'Children',
          body: ['TaskNiti is for work use and is not meant for anyone under 18.'],
        },
        {
          heading: 'Changes and complaints',
          body: [`We will show the new date on this page when this policy changes. For questions or complaints, contact our grievance officer at ${LEGAL.contactEmail}.`],
        },
      ]}
    />
  );
}
