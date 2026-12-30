# TaskNiti

Simple, affordable task management for teams of 5 to 50. The right way to work.

TaskNiti is a self-hostable task and workspace management application built with Next.js, React, TypeScript, Tailwind CSS, Neon Postgres, Drizzle ORM and Better Auth.

## Features

- Company workspaces and role-based access for owners, managers, members and clients
- Project spaces, task lists and drag-and-drop boards
- Task assignments, comments, subtasks and review workflows
- Team invitations, notifications and reporting views
- Email-based authentication, two-factor login, and password reset
- Responsive interface with light and dark themes

## Local setup

Prerequisites: Node.js 22+, npm, a separate development Neon Postgres database, and optional Mailpit for development emails.

```bash
npm ci
```

Copy `.env.example` to `.env`. Set `DATABASE_URL` to your development database, set a unique `BETTER_AUTH_SECRET` (at least 32 characters), and configure the application URL. For local email testing, start Mailpit on port 1025, or deliberately configure a six-digit `DEV_FIXED_OTP` for development only.

```bash
npm run db:migrate
npm run dev
```

Open http://localhost:3000. To load demo data, set `SEED_USER_PASSWORD` to a development-only password and run `npm run db:seed` on an empty database. Use the demo company's name, sample account email, password and login code to sign in.

**Never run the seed or integration tests on a production database.** For a production build, leave `DEV_FIXED_OTP` empty and configure a verified email provider and HTTPS base URL.

## Email and deployment configuration

For a self-hosted deployment, set `APP_URL` and `BETTER_AUTH_URL` to the instance's HTTPS URL, use a unique `BETTER_AUTH_SECRET`, and configure a dedicated database. Apply migrations before starting the server.

Choose one email transport:

- **Resend:** set `RESEND_API_KEY` and `EMAIL_FROM` to a verified sender.
- **Gmail SMTP:** enable two-step verification for the sender account, create an app password, and set `GMAIL_SMTP_USER`, `GMAIL_SMTP_APP_PASSWORD` and `EMAIL_FROM` (the sender's address). Use a dedicated mailbox for testing or small deployments. Resend takes precedence if both providers are configured.
- **Mailpit:** for local development only, use SMTP on localhost port 1025.

Keep all credentials in your hosting provider's secret settings or an ignored local environment file. Do not put private data in the repository, examples, logs or screenshots. Leave `DEV_FIXED_OTP` unset in any deployed instance.

The MIT license covers the source code and documentation, not the terms of any independently operated hosted service. Before running a public hosted service, configure its actual support contact, business details, data location, retention and pricing policies; the bundled marketing pages are not a completed compliance or billing setup.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Unit tests run without a database. For optional database isolation, permission and server-action integration tests, set `TASKNITI_TEST_DATABASE_URL` to a separate disposable database with schema migrations applied. These tests insert and remove temporary data.

## Project structure

```
src/app/         Public, authentication and workspace routes
src/components/  UI components, shells, task views and marketing
src/db/          Database schema and workspace-scoped data access
src/lib/         Shared permissions, authentication and utilities
src/server/      Server actions and workspace data loading
drizzle/         Database migrations
```

## Project status

Under active development. Automated checks are available in GitHub Actions. Live database, email delivery, cross-browser accessibility and production deployment require environment-specific verification.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

Original source code and documentation are released under the [MIT License](LICENSE). Bundled fonts have separate licenses listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
