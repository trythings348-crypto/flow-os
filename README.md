# Flow OS

A personal Hebrew (RTL) app for work shifts and cash. React, Vite, Tailwind CSS, Supabase.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. With no Supabase settings, data stays in this browser (`localStorage`).

`npm test` checks the shift math, totals and calendar file. `npm run build` makes the production build.

## Cloud sync (Supabase)

1. Create a project at supabase.com.
2. Open **SQL Editor**, paste `supabase/schema.sql` and run it.
3. Copy `.env.example` to `.env.local` and fill in the project URL and the **publishable** key (or the legacy anon key). Never use the secret key.
4. Restart `npm run dev`. Whatever was already saved in that browser is uploaded.

Every change is saved on the device first and then uploaded, so the app also works offline.
If two devices edit the same entry, the last upload wins.

### Who can read the data

There is no login. The Supabase URL and key are part of the deployed site, so **anyone who has the site's address
can read and change the data**. Keep the address private. To close this gap, add Supabase Auth and limit the
policies in `schema.sql` to your user.

### Upgrading from v1.0

Run `supabase/migrations/v1.1.sql` in the SQL Editor **before** deploying the new code. It adds columns and a small settings
table, and gives existing expenses their new category. It deletes nothing, and the v1.0 name stays in `category_v1`.
If the code goes live first, new entries wait on the device and upload once the script has run.

## Deploy (GitHub and Vercel)

1. Push this folder to a **private** GitHub repository.
2. In Vercel: **Add New > Project**, and import the repository. The settings are detected from `vercel.json`.
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Environment Variables**. They are read at build time, so redeploy after changing them.
4. On the iPhone, open the site in Safari, then **Share > Add to Home Screen**.

Entries made in Safari before Supabase is connected do not carry over to the installed app, because iOS gives it separate storage.

## How it works

- **Shift hours** are real hours in Israel time. An end time earlier than the start time means the next day. On the two nights a year when the clock moves, the extra or missing hour is counted.
- **Categories** are fixed in `src/lib/constants.js`. Sub-tags are edited from the gear icon and sync between devices. Renaming one also renames it on past expenses.
- **פער / לא מתועד** (wallet reconciliation) stays outside the 4 categories and gets its own line, so the totals add up.
- **נטו עבודה** is all pay, tips included, minus cash expenses under עבודה.
- **Wallet balance** covers all months up to today. Entries dated in the future join it on their day.
- **ממוצע לשעה** is total pay, tips included, divided by hours.
- **Apple Calendar**: iOS opens its "Add Event" sheet for a real web address, not for a file made inside the page. The app therefore opens `/api/calendar`, a small Vercel function that receives the shift in the address and returns the `.ics`. It stores nothing, but the address can appear in your Vercel request logs. The app lives under `/app/` so that the installed version opens this address in a Safari sheet on top of itself.

- **Synced calendar**: Apple Calendar doesn't change an event when the same `.ics` is added again, so a file can't carry edits. **סנכרון אוטומטי ליומן אפל** in the עבודה tab subscribes to `/api/feed` instead, which returns every shift in Supabase. Adds, edits and deletes then follow by themselves, at the pace Apple Calendar refreshes. The feed uses the same two environment variables as the app. Like the rest of the site, anyone who has the address can read it.

## Structure

```
api/calendar.js        Returns a shift as an .ics file
api/feed.js            Returns every shift, for the synced calendar
public/                manifest.json, service worker, icons
src/App.jsx            Month, tabs, sheets, toast
src/tabs/              מזומן, עבודה, סיכום
src/sheets/            Bottom sheets: expense / cash-in, reconcile, sub-tags, shift, shift saved
src/components/        Sheet, tab bar, month selector and other shared parts
src/lib/constants.js   Categories, default sub-tags, v1.0 mapping
src/lib/store.js       Local data, outbox and Supabase sync
src/lib/update.js      Reloads an app left open when a new version is deployed
src/lib/shift.js       Hours and pay
src/lib/summary.js     Balance, monthly totals, summary text
src/lib/ics.js         RFC 5545 file
supabase/schema.sql    Tables, grants, RLS for a new project
supabase/migrations/   Upgrades for an existing project
tests/                 Unit tests
```
