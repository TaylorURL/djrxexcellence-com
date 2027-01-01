# Project

A real estate agent's site: listings, buyer accounts and an agent dashboard. React on Supabase, deployed on Vercel. Every public route is also written out as static HTML at build time.

## Data and access

- Give each Supabase table one module in `src/services/`. Pages never query the database directly.
- A profile is either a member or the agent. `RequireAuth` keeps members out of `/admin`, but it is only navigation. The database is the security.
- Row-level security decides which rows each role sees. Role checks inside policies go through the `security definer` functions `is_agent()` and `profile_role()`, because a policy on `profiles` that reads `profiles` is rejected as recursive. The same check stops a user from promoting themselves.
- `anon` and `authenticated` hold only the grants each role uses. Never grant `TRUNCATE`.
- `npm run verify:policies` checks those rules against a live project as a visitor, a member and the agent.

## Cold visits

- Most visitors never sign in, so the Supabase SDK stays unloaded for them. `mayHaveSession()` looks for a stored session, a pending sign-in or an auth link in the URL. With none, the public reads go straight to PostgREST as plain `GET`s.
- `scripts/PrerenderService.js` renders each public page to HTML after the build, through `src/services/pages/PageRenderService.jsx`. It reads listings at build time, the same set the sitemap publishes, so every sitemap URL has a real document.
- An address the app does not know answers 404 from `404.html`. A new private route needs its path in the `vercel.json` rewrites. `middleware.js` answers 404 for a listing that is not published.

## Local commands

Needs Node 22 and a Supabase project.

```bash
npm install
cp .env.example .env.local
npm run dev
npm test
npm run lint && npm run format:check && npm run build
```

| Variable                                          | What it's for                                                   |
| :------------------------------------------------ | :-------------------------------------------------------------- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`     | The Supabase project the site reads                             |
| `SEED_AGENT_*`, `SEED_MEMBER_*` (email, password) | Test accounts used only by `npm run seed` and `verify:policies` |

Without the Supabase values the site still builds, and pages that need the database say it isn't set up.

Read `Database.md` before changing Supabase settings, policies, seed data, photos or the placeholder values in `SiteConfig.js`.
