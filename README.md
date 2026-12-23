# Saathi Matrimony Platform

Saathi is an inclusive, privacy-focused matrimonial platform built with React, Vite, Tailwind CSS, Express, and Supabase.

## Prerequisites

- Node.js 20 or newer
- A Supabase project
- Supabase CLI for migrations and tests

## Local setup

1. Copy `.env.example` to `.env` and configure it.
2. Run `npm install`.
3. Create the Supabase schema:
   `supabase db push`
4. Start both applications:
   `npm run dev`
5. Open `http://localhost:5173`.


## Supabase setup

- Apply SQL files in `supabase/migrations` in filename order.
- Private buckets are `profile-photos` and `profile-documents`.
- Use the publishable key in React and the publishable key with RLS in the API.
- Keep privileged operations and service-role credentials in the Express backend.
- Admin role grants must be applied only by a trusted database administrator.

### Role-based administration bootstrap

- Apply all migrations, including `20261223000000_role_based_management.sql`, before starting the API.
- Create the initial owner account through Supabase Auth. A trusted database owner must then grant that account the first Super Admin role in the Supabase SQL editor:

  ```sql
  insert into public.admin_roles (user_id, role, is_active)
  values ('<auth.users UUID>', 'super_admin', true)
  on conflict (user_id) do update set role = 'super_admin', is_active = true;
  ```

- Never add role assignment to public signup or frontend code. Admin invitations and permission changes are handled server-side by an active Super Admin.
- Public member listings use `public.public_profile_cards`; private identity, family details, documents, and contact details are excluded from that projection.
- Contact details are accessible to administrators only for a contact request with recorded consent from both members. Profile photos and documents remain in private storage and are returned through short-lived signed URLs after authorization.
- Set `SUPABASE_SERVICE_ROLE_KEY` only in the Express server environment. Admin operations, signed media access, account deletions, and audit records require it.
- The role-based migration also adds editable stories, announcements, FAQs, profile categories, and public contact-message submissions. Content management and message review require the `content.manage` permission; success stories are only public after consent is confirmed.

### Signup verification email

- In Supabase Dashboard → Authentication → Email Templates → Confirm signup, set the subject to `Confirm your Saathi email address` and use `supabase/templates/confirm-signup.html` as the message body.
- Keep email confirmation enabled and allow the local and production app URLs in Authentication → URL Configuration.
- The default Supabase email service is for testing and is restricted to project team addresses. For member signups, configure custom SMTP with a verified sender domain and use `Saathi` as the sender name. Keep SMTP credentials in Supabase settings, never in this repository.

## Commands

- `npm run dev` - run frontend and backend
- `npm run build` - build frontend
- `npm run test:server` - run API tests
- `supabase test db` - run database tests

## API

| Method | Path | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | API health |
| GET | `/api/profiles/me` | Bearer token | Get own profile |
| PUT | `/api/profiles/me` | Bearer token | Create or update own profile |

The API validates the access token with Supabase and enforces age 18+ on profile updates. Database operations use a user-scoped Supabase client, so RLS remains the authorization boundary.

## Security checklist

- Keep every public table protected by RLS.
- Test owner and cross-user denied access.
- Use private Supabase Storage buckets.
- Restrict uploaded MIME types and sizes.
- Issue signed URLs only after authorization.
- Configure `TRUSTED_CORS_ORIGIN` to exact frontend origins.
- Never log bearer tokens or service-role credentials.
- Review admin actions through `admin_audit_logs`.
- Remove deleted account data and revoke sessions.

## Deployment

- Deploy the Vite frontend as static files.
- Deploy Express to a Node.js host with the backend environment variables.
- Set `TRUSTED_CORS_ORIGIN` to the production frontend origin.
- Set `VITE_API_URL` to the public API origin.
- Configure Supabase Auth redirect URLs and email templates.
- Run migrations and database tests before production traffic.
