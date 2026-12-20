create extension if not exists "pgcrypto";

create type public.profile_visibility as enum ('private', 'registered_users', 'public');
create type public.interest_status as enum ('pending', 'accepted', 'rejected', 'withdrawn');
create type public.report_status as enum ('pending', 'reviewed', 'resolved', 'dismissed');
create type public.membership_status as enum ('inactive', 'active', 'cancelled', 'expired');

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text,
  date_of_birth date,
  gender text,
  marital_status text,
  height_cm integer check (height_cm is null or height_cm between 100 and 250),
  mother_tongue text,
  profile_created_by text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected')),
  visibility public.profile_visibility not null default 'registered_users',
  completion_percent integer not null default 0 check (completion_percent between 0 and 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table public.personal_details (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  education text,
  qualification text,
  occupation text,
  company text,
  work_location text,
  annual_income text,
  country text,
  state text,
  city text,
  languages_known text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id)
);

create table public.family_details (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  father_details text,
  mother_details text,
  siblings text,
  family_type text,
  family_values text,
  family_location text,
  additional_information text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id)
);

create table public.cultural_details (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  religion text,
  community text,
  caste text,
  gothram text,
  star text,
  rasi text,
  lagnam text,
  family_deity text,
  other_cultural_details jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id)
);

create table public.horoscope_details (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  horoscope_details text,
  document_path text,
  is_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id)
);

create table public.partner_preferences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  min_age integer check (min_age is null or min_age between 18 and 100),
  max_age integer check (max_age is null or max_age between 18 and 100),
  education text[],
  occupation text[],
  locations text[],
  languages text[],
  religions text[],
  communities text[],
  other_preferences jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id),
  check (min_age is null or max_age is null or min_age <= max_age)
);

create table public.profile_photos (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  is_primary boolean not null default false,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.profile_documents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('biodata', 'horoscope', 'identity', 'other')),
  storage_path text not null,
  visibility public.profile_visibility not null default 'private',
  created_at timestamptz not null default now()
);

create table public.interests (
  id uuid primary key default gen_random_uuid(),
  sender_profile_id uuid not null references public.profiles(id) on delete cascade,
  receiver_profile_id uuid not null references public.profiles(id) on delete cascade,
  status public.interest_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (sender_profile_id <> receiver_profile_id),
  unique (sender_profile_id, receiver_profile_id)
);

create table public.shortlists (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  shortlisted_profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (profile_id <> shortlisted_profile_id),
  unique (profile_id, shortlisted_profile_id)
);

create table public.blocked_users (
  id uuid primary key default gen_random_uuid(),
  blocker_profile_id uuid not null references public.profiles(id) on delete cascade,
  blocked_profile_id uuid not null references public.profiles(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  check (blocker_profile_id <> blocked_profile_id),
  unique (blocker_profile_id, blocked_profile_id)
);

create table public.reported_profiles (
  id uuid primary key default gen_random_uuid(),
  reporter_profile_id uuid not null references public.profiles(id) on delete cascade,
  reported_profile_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  details text,
  status public.report_status not null default 'pending',
  resolution text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  plan_name text not null,
  status public.membership_status not null default 'inactive',
  started_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  membership_id uuid references public.memberships(id) on delete set null,
  provider text not null,
  provider_reference text,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'USD',
  status text not null,
  created_at timestamptz not null default now()
);

create table public.user_consents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  consent_type text not null,
  granted boolean not null,
  version text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references auth.users(id),
  action text not null,
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'support', 'moderator')),
  created_at timestamptz not null default now()
);

create index profiles_user_id_idx on public.profiles(user_id);
create index personal_profile_idx on public.personal_details(profile_id);
create index cultural_profile_idx on public.cultural_details(profile_id);
create index cultural_religion_idx on public.cultural_details(religion);
create index cultural_community_idx on public.cultural_details(community);
create index interests_sender_idx on public.interests(sender_profile_id);
create index interests_receiver_idx on public.interests(receiver_profile_id);
create index reports_status_idx on public.reported_profiles(status);
create index notifications_profile_idx on public.notifications(profile_id, is_read);
create index audit_created_idx on public.admin_audit_logs(created_at desc);

alter table public.profiles enable row level security;
alter table public.personal_details enable row level security;
alter table public.family_details enable row level security;
alter table public.cultural_details enable row level security;
alter table public.horoscope_details enable row level security;
alter table public.partner_preferences enable row level security;
alter table public.profile_photos enable row level security;
alter table public.profile_documents enable row level security;
alter table public.interests enable row level security;
alter table public.shortlists enable row level security;
alter table public.blocked_users enable row level security;
alter table public.reported_profiles enable row level security;
alter table public.notifications enable row level security;
alter table public.memberships enable row level security;
alter table public.payments enable row level security;
alter table public.user_consents enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.admin_roles enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = auth.uid()
  );
$$;

create or replace function public.owns_profile(profile_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = profile_id and user_id = auth.uid()
  );
$$;

create policy "profiles_select_visible" on public.profiles for select to authenticated using (
  user_id = auth.uid()
  or (visibility = 'registered_users' and is_active)
  or public.is_admin()
);

create policy "profiles_insert_owner" on public.profiles for insert to authenticated
  with check (user_id = auth.uid());
create policy "profiles_update_owner" on public.profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "profiles_delete_owner" on public.profiles for delete to authenticated
  using (user_id = auth.uid());

create policy "personal_owner_all" on public.personal_details for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "family_owner_all" on public.family_details for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "cultural_owner_all" on public.cultural_details for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "horoscope_owner_all" on public.horoscope_details for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "preferences_owner_all" on public.partner_preferences for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));

create policy "photos_owner_all" on public.profile_photos for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "documents_owner_all" on public.profile_documents for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "shortlists_owner_all" on public.shortlists for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "blocks_owner_all" on public.blocked_users for all to authenticated
  using (public.owns_profile(blocker_profile_id)) with check (public.owns_profile(blocker_profile_id));
create policy "consents_owner_all" on public.user_consents for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));
create policy "memberships_owner_select" on public.memberships for select to authenticated
  using (public.owns_profile(profile_id) or public.is_admin());
create policy "payments_owner_select" on public.payments for select to authenticated
  using (public.owns_profile(profile_id) or public.is_admin());

create policy "notifications_owner_all" on public.notifications for all to authenticated
  using (public.owns_profile(profile_id)) with check (public.owns_profile(profile_id));

create policy "interests_participants_select" on public.interests for select to authenticated
  using (
    public.owns_profile(sender_profile_id)
    or public.owns_profile(receiver_profile_id)
  );
create policy "interests_sender_insert" on public.interests for insert to authenticated
  with check (public.owns_profile(sender_profile_id));
create policy "interests_receiver_update" on public.interests for update to authenticated
  using (public.owns_profile(receiver_profile_id))
  with check (public.owns_profile(receiver_profile_id));
create policy "interests_sender_withdraw" on public.interests for delete to authenticated
  using (public.owns_profile(sender_profile_id));

create policy "reports_reporter_insert" on public.reported_profiles for insert to authenticated
  with check (public.owns_profile(reporter_profile_id));
create policy "reports_participant_select" on public.reported_profiles for select to authenticated
  using (
    public.owns_profile(reporter_profile_id)
    or public.owns_profile(reported_profile_id)
    or public.is_admin()
  );
create policy "reports_admin_update" on public.reported_profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "admin_audit_admin_all" on public.admin_audit_logs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin_roles_admin_select" on public.admin_roles for select to authenticated
  using (public.is_admin() or user_id = auth.uid());
