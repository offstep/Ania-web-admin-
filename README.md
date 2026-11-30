# LURANIA Admin

Separate administration interface for the LURANIA storefront.

## Stack
- React + Vite
- Supabase Auth
- Supabase Edge Function: `admin-overview`

## Local setup
1. Copy `.env.example` to `.env.local`.
2. Set the LURANIA Supabase URL and publishable key.
3. Run `npm install` then `npm run dev`.

Only users whose trusted JWT claim `app_metadata.role` is `admin` can access the dashboard. Never place a Supabase service-role/secret key in this frontend.

## Deployment
Build with `npm run build`; publish the `dist` directory. Configure the same two Vite environment variables in the hosting provider.
