# Dialed

A mobile coffee dial-in journal built with Expo and React Native.

## Features

- Log bean name and roast level
- Record grinder, grind size, machine, input, and output
- Automatically calculate brew ratios
- Add tasting notes
- Browse recent dial-ins and saved beans
- Persist entries locally on the device
- View and delete individual entries
- Sign in with Supabase Auth, search community dials by bean, tasting notes, or brew ratio, and filter by machine, grinder, or roast level
- View only your own shared entries on the Shared tab

## Run locally

```bash
npm install
npm run start
```

## Supabase setup

1. Copy `.env.example` to `.env.local` and set your Supabase project URL and publishable key. Never put a `service_role` or secret key in the app.
2. Run `supabase/migrations/20261216163458_shared_dials_search.sql` in the Supabase SQL Editor to create the shared-dials table, search function, and row-level security policies.
3. Restart Expo after setting the environment variables.

Accounts and shared dials use Supabase. Private journal entries remain on-device; legacy local entries are assigned to the first Supabase account that opens this version.

Then scan the QR code with Expo Go, or run:

```bash
npm run android
npm run ios
npm run web
```
