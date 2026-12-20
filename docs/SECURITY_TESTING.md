# Security Testing Checklist

## Authentication

- Unauthenticated requests are denied for `/api/profiles/me`.
- Invalid and expired bearer tokens are denied.
- Email verification and password-reset flows use Supabase Auth.
- Passwords are never stored or logged by this application.

## Authorization

- A user can read, create, update, and delete only their own profile records.
- A user changing another user's profile ID receives no data or update.
- The receiver of an interest can accept or reject it; the sender cannot.
- A blocked or reported user cannot bypass report and block protections.
- Admin routes require `admin_roles` membership checked on the backend.
- Every admin action creates an audit-log entry.

## Storage

- Private buckets reject anonymous object access.
- Upload paths must begin with the authenticated user's UUID.
- Upload MIME types and sizes are restricted.
- Signed document URLs expire and are issued only after authorization.
- Cross-user object access is denied.

## Data protection

- Public profile reads expose only permitted summary fields.
- Email, phone, exact address, identity documents, and horoscope documents are not public.
- Account deletion removes profile records through cascading foreign keys.
- Sensitive administrative actions are auditable.

## Verification commands

- `npm run test:server`
- `npm run build`
- `npm audit --omit=dev`
- `supabase test db`
