# Database

## Environment

Put the project URL and the publishable anon key in `.env.local`:

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-key>
```

Set the same two values in the Vercel project for every environment, and in CryptoFort.

## Grants and policies

- `anon` holds only the four reads the public pages make and the insert the contact form makes.
- `authenticated` holds select, insert, update and delete. The policies narrow each one to the caller's own rows.
- No browser role holds `TRUNCATE` or `REFERENCES`: neither one consults a policy.
- Trigger functions, and `public.rls_auto_enable()`, are not executable by the browser roles. PostgREST would otherwise expose them as RPC endpoints.
- Security definer functions pin their search path.
- Only the agent may delete a lead. A delete with no policy behind it matches nothing and still reports success.
- The photo bucket has an update policy, because an upsert upload needs one.

Keep `public.is_agent()` and `public.profile_role()` executable by `anon` and `authenticated`. Policies run as the querying role, so revoking execute breaks every policy that reads them. Both answer only about the caller.

## Auth settings

Email confirmation is off, so a sign-up session is live at once. Set the site URL to the deployed origin and add `http://localhost:5173` as an extra redirect URL.

## Promote the agent account

Every sign-up lands as `member`. Make the agent's account the agent once, after it has signed up:

```sql
update public.profiles
set role = 'agent'
where email = '<agent-email>';
```

`public.is_agent()` reads that column, and every write policy on listings, photos, leads and testimonials goes through it.

## Check the policies

Run `npm run verify:policies`. It signs in as the agent and the member, runs its assertions through the same browser client and publishable key a visitor uses, and removes everything it wrote. It needs these beyond `.env.local`:

```
SEED_AGENT_EMAIL=
SEED_AGENT_PASSWORD=
SEED_MEMBER_EMAIL=
SEED_MEMBER_PASSWORD=
```

It proves that:

- a draft listing is hidden from everyone but the agent;
- a member can favorite, comment, save a search and edit its own profile;
- a member cannot create a listing, read a lead, read another profile, write to the photo bucket, publish a testimonial, favorite on another account, or promote itself;
- a comment carries its author's name for every reader, and the agent's reply is stamped as the agent;
- a hidden comment disappears for everyone else;
- anyone can submit a lead, and only the agent can read one.

## Seed the sample inventory

```bash
npm run seed                # eight listings across the service areas, five photos each
npm run seed -- --teardown  # removes them and their photos
```

Seeded listings carry a `SAMPLE-` MLS number. Teardown matches on it. Remove them before the site goes public, or publish real inventory over them.

`scripts/seed-images.js` draws the photos instead of downloading any, so no sample photo claims to show a real house. The output depends only on the listing index, so a rerun gives the same set. It renders through `sharp`, which is why that is a dev dependency.

## Photos

Listing photos live in the `listing-photos` bucket: anyone can read it, only the agent can write. Objects are keyed `<listing-id>/<timestamp>-<name>` and referenced from `listing_images.storage_path`. Deleting a photo in the editor deletes the object along with the row.

## Placeholder values

`src/constants/site/SiteConfig.js` ships with tokens in place of values the office has to supply. `resolved()` treats them as missing, so no token is ever printed and every screen falls back to the office line.

| Token                                                   | Where it shows                                           |
| ------------------------------------------------------- | -------------------------------------------------------- |
| `TREC_LICENSE_NUMBER`                                   | About page, footer                                       |
| `AGENT_EMAIL`                                           | Contact, About, privacy and accessibility contact routes |
| `AGENT_CELL`                                            | Every call and text link                                 |
| `SOCIAL_FACEBOOK_URL` and the other four social handles | Footer, and the `sameAs` on the agent JSON-LD            |

The headshot lives in `public/agent/`, as a JPEG with WebP siblings that `AgentPortrait` serves through a `<picture>` srcset. If the file is removed, the portrait shows the monogram.

## Seed accounts

`seed-agent@djrxexcellence.com` (holds the `agent` role and owns the sample photos) and `seed-member@djrxexcellence.com` are throwaways. Once the real agent account is promoted, delete both in the Supabase auth dashboard. Delete the agent first: that sets `created_by` to null on the sample listings instead of removing them.
