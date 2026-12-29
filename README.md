# TaskNiti

Simple, affordable task management for teams of 5 to 50. The right way to work.

Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4. Login and company accounts run on Neon + Drizzle + Better Auth.

## Run locally

Requires Node.js 22+.

```
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run typecheck
```

Copy `.env.example` to `.env`, fill it in, then run `npm run db:migrate` and `npm run db:seed`. Open `/login`, enter a company name, then email, password and the OTP. In development the OTP is the value of `DEV_FIXED_OTP`.

## Responsive support

Phone (bottom tab bar + sheets), tablet portrait and landscape (icon rail), laptop, desktop and 4K (full sidebar). Safe-area insets, 16px inputs on touch (no iOS zoom), `dvh` units, touch drag with long-press on the board, keyboard shortcuts on desktop (`C` new task, `/` or Ctrl/Cmd+K search).

Tested in Chromium emulation (iPhone SE/14, Pixel 7, iPad portrait/landscape, MacBook 13", 1440, 1920, 2560): no horizontal overflow, no console errors. **Safari, Firefox, Edge and real iOS/iPadOS devices were not available during the build, so test those on real hardware before launch.**

## Structure

```
src/app/         Routes: (marketing), (auth), (app)/{home,tasks,inbox,review,team,reports,settings,spaces/[id]}
src/components/  brand, ui, shell, tasks, pages, marketing
src/lib/         types, seed, store (demo), filters, utils
```

