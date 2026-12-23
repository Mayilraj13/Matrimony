alter table public.admin_roles
  drop constraint if exists admin_roles_role_check;

alter table public.admin_roles
  add constraint admin_roles_role_check
  check (role in ('admin', 'support', 'moderator', 'super_admin'));

alter table public.admin_roles
  add column if not exists is_active boolean not null default true;

alter table public.profiles
  add column if not exists public_display_name text,
  add column if not exists public_intro text,
  add column if not exists show_religion boolean not null default true,
  add column if not exists show_cultural_details boolean not null default false,
  add column if not exists photo_visibility boolean not null default false,
  add column if not exists moderation_reason text;

alter table public.profile_photos
  add column if not exists moderation_reason text;

create table if not exists public.admin_permissions (
  user_id uuid not null references public.admin_roles(user_id) on delete cascade,
  permission text not null check (permission in (
    'users.read',
    'users.edit',
    'users.suspend',
    'users.delete',
    'profiles.approve',
    'photos.approve',
    'reports.manage',
    'contacts.manage',
    'contacts.read',
    'photos.read',
    'documents.read',
    'content.manage',
    'stats.read',
    'admins.manage'
  )),
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (user_id, permission)
);

create table if not exists public.profile_views (
  id uuid primary key default gen_random_uuid(),
  viewer_profile_id uuid not null references public.profiles(id) on delete cascade,
  viewed_profile_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  check (viewer_profile_id <> viewed_profile_id)
);

create index if not exists profile_views_viewer_recent_idx
  on public.profile_views(viewer_profile_id, viewed_at desc);

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  requester_profile_id uuid not null references public.profiles(id) on delete cascade,
  recipient_profile_id uuid not null references public.profiles(id) on delete cascade,
  interest_id uuid not null references public.interests(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled', 'completed')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_profile_id <> recipient_profile_id),
  unique (interest_id)
);

create table if not exists public.contact_consent (
  id uuid primary key default gen_random_uuid(),
  contact_request_id uuid not null references public.contact_requests(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  consented boolean not null,
  decided_at timestamptz not null default now(),
  unique (contact_request_id, profile_id)
);

create table if not exists public.account_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('deactivation', 'deletion')),
  status text not null default 'pending'
    check (status in ('pending', 'reviewed', 'approved', 'rejected')),
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_attempts (
  id uuid primary key default gen_random_uuid(),
  contact_request_id uuid not null references public.contact_requests(id) on delete cascade,
  admin_user_id uuid not null references auth.users(id),
  contacted_profile_id uuid not null references public.profiles(id) on delete cascade,
  channel text not null check (channel in ('email', 'phone', 'whatsapp', 'other')),
  outcome text not null check (outcome in ('no_answer', 'reached', 'follow_up', 'completed')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.success_stories (
  id uuid primary key default gen_random_uuid(),
  names text not null check (length(trim(names)) between 2 and 120),
  location text not null default '',
  quote text not null check (length(trim(quote)) between 10 and 1200),
  is_published boolean not null default false,
  consent_confirmed boolean not null default false,
  display_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.website_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 2 and 160),
  body text not null check (length(trim(body)) between 2 and 2000),
  is_published boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create table if not exists public.faq_entries (
  id uuid primary key default gen_random_uuid(),
  question text not null check (length(trim(question)) between 3 and 300),
  answer text not null check (length(trim(answer)) between 3 and 3000),
  is_published boolean not null default false,
  display_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profile_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  is_active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  email text not null check (length(trim(email)) between 5 and 254),
  subject text not null check (length(trim(subject)) between 2 and 200),
  message text not null check (length(trim(message)) between 10 and 4000),
  status text not null default 'pending'
    check (status in ('pending', 'in_review', 'resolved', 'dismissed')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contact_requests_status_idx
  on public.contact_requests(status, created_at desc);
create unique index if not exists reported_profiles_one_pending_per_pair_idx
  on public.reported_profiles(reporter_profile_id, reported_profile_id)
  where status = 'pending';
create index if not exists account_requests_status_idx
  on public.account_requests(status, created_at desc);
create unique index if not exists account_requests_one_pending_per_profile_idx
  on public.account_requests(profile_id)
  where status = 'pending';

alter table public.admin_permissions enable row level security;
alter table public.profile_views enable row level security;
alter table public.contact_requests enable row level security;
alter table public.contact_consent enable row level security;
alter table public.account_requests enable row level security;
alter table public.contact_attempts enable row level security;
alter table public.success_stories enable row level security;
alter table public.website_announcements enable row level security;
alter table public.faq_entries enable row level security;
alter table public.profile_categories enable row level security;
alter table public.contact_messages enable row level security;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_roles
    where user_id = auth.uid()
      and role = 'super_admin'
      and is_active
  );
$$;

create or replace function public.has_admin_permission(required_permission text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_super_admin()
    or exists (
      select 1
      from public.admin_permissions ap
      join public.admin_roles ar on ar.user_id = ap.user_id
      where ap.user_id = auth.uid()
        and ap.permission = required_permission
        and ap.enabled
        and ar.is_active
    );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_roles
    where user_id = auth.uid()
      and is_active
  );
$$;

create or replace view public.public_profile_cards
with (security_barrier = true, security_invoker = false)
as
select
  p.id,
  coalesce(nullif(trim(p.public_display_name), ''), 'Member-' || upper(substr(p.id::text, 1, 6))) as display_name,
  date_part('year', age(current_date, p.date_of_birth))::integer as age,
  p.gender,
  p.marital_status,
  p.height_cm,
  p.mother_tongue,
  p.public_intro,
  pd.education,
  pd.occupation,
  pd.work_location,
  case when p.show_religion then cd.religion else null end as religion,
  case when p.show_cultural_details then cd.community else null end as community,
  case when p.show_cultural_details then cd.rasi else null end as rasi,
  case when p.show_cultural_details then cd.star else null end as star,
  p.photo_visibility and exists (
    select 1
    from public.profile_photos photo
    where photo.profile_id = p.id and photo.is_approved and photo.is_primary
  ) as has_photo
from public.profiles p
left join public.personal_details pd on pd.profile_id = p.id
left join public.cultural_details cd on cd.profile_id = p.id
where p.is_active
  and p.verification_status = 'verified'
  and p.date_of_birth <= current_date - interval '18 years'
  and p.visibility in ('registered_users', 'public');

grant select on public.public_profile_cards to authenticated;

drop policy if exists "profiles_select_visible" on public.profiles;
drop policy if exists "profiles_select_owner" on public.profiles;
create policy "profiles_select_owner" on public.profiles for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "reports_reporter_insert" on public.reported_profiles;
create policy "reports_reporter_insert" on public.reported_profiles for insert to authenticated
  with check (
    public.owns_profile(reporter_profile_id)
    and reporter_profile_id <> reported_profile_id
    and exists (
      select 1 from public.public_profile_cards
      where id = reported_profile_id
    )
  );
drop policy if exists "reports_participant_select" on public.reported_profiles;
create policy "reports_reporter_select" on public.reported_profiles for select to authenticated
  using (public.owns_profile(reporter_profile_id));
drop policy if exists "reports_admin_update" on public.reported_profiles;

drop policy if exists "admin_audit_admin_all" on public.admin_audit_logs;
create policy "admin_audit_select_own_or_super" on public.admin_audit_logs for select to authenticated
  using (admin_user_id = auth.uid() or public.is_super_admin());
drop policy if exists "admin_roles_admin_select" on public.admin_roles;
create policy "admin_roles_select_own_or_super" on public.admin_roles for select to authenticated
  using (user_id = auth.uid() or public.is_super_admin());

drop policy if exists "memberships_owner_select" on public.memberships;
create policy "memberships_owner_or_authorized_admin_select" on public.memberships for select to authenticated
  using (public.owns_profile(profile_id) or public.has_admin_permission('users.read'));
drop policy if exists "payments_owner_select" on public.payments;
create policy "payments_owner_or_authorized_admin_select" on public.payments for select to authenticated
  using (public.owns_profile(profile_id) or public.has_admin_permission('users.read'));

drop policy if exists "interests_sender_insert" on public.interests;
create policy "interests_sender_insert" on public.interests for insert to authenticated
  with check (
    status = 'pending'
    and public.owns_profile(sender_profile_id)
    and exists (
      select 1 from public.public_profile_cards
      where id = receiver_profile_id
    )
  );

drop policy if exists "interests_receiver_update" on public.interests;
create policy "interests_receiver_update" on public.interests for update to authenticated
  using (public.owns_profile(receiver_profile_id) and status = 'pending')
  with check (public.owns_profile(receiver_profile_id) and status in ('accepted', 'rejected'));

drop policy if exists "interests_sender_withdraw" on public.interests;
create policy "interests_sender_withdraw" on public.interests for delete to authenticated
  using (public.owns_profile(sender_profile_id) and status = 'pending');

drop policy if exists "shortlists_owner_all" on public.shortlists;
create policy "shortlists_owner_select" on public.shortlists for select to authenticated
  using (public.owns_profile(profile_id));
create policy "shortlists_owner_insert" on public.shortlists for insert to authenticated
  with check (
    public.owns_profile(profile_id)
    and exists (
      select 1 from public.public_profile_cards
      where id = shortlisted_profile_id
    )
  );
create policy "shortlists_owner_delete" on public.shortlists for delete to authenticated
  using (public.owns_profile(profile_id));

create or replace function public.protect_profile_moderation_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.date_of_birth is null
      or new.date_of_birth > current_date - interval '18 years' then
      raise exception 'Profiles are available only to people aged 18 or older';
    end if;

    if tg_op = 'INSERT' and (
      new.verification_status <> 'unverified'
      or new.is_active is distinct from true
    ) then
      raise exception 'Profile moderation fields are managed by administrators';
    end if;

    if tg_op = 'UPDATE' and new.is_active is distinct from old.is_active then
      raise exception 'Profile moderation fields are managed by administrators';
    end if;

    if tg_op = 'UPDATE'
      and new.verification_status is distinct from old.verification_status
      and not (
        new.verification_status = 'pending'
        and old.verification_status in ('unverified', 'rejected', 'verified')
        and new.user_id = auth.uid()
      ) then
      raise exception 'Only administrators can approve or reject a profile';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.protect_interest_mutations()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.sender_profile_id is distinct from old.sender_profile_id
      or new.receiver_profile_id is distinct from old.receiver_profile_id then
      raise exception 'Interest participants cannot be changed';
    end if;

    if old.status <> 'pending'
      or new.status not in ('accepted', 'rejected')
      or not public.owns_profile(old.receiver_profile_id) then
      raise exception 'Only the recipient can accept or reject a pending interest';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists interests_protect_mutations on public.interests;
create trigger interests_protect_mutations
  before update on public.interests
  for each row execute function public.protect_interest_mutations();

drop trigger if exists profiles_protect_moderation_fields on public.profiles;
create trigger profiles_protect_moderation_fields
  before insert or update on public.profiles
  for each row execute function public.protect_profile_moderation_fields();

create or replace function public.protect_profile_photo_approval()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if tg_op = 'INSERT' and new.is_approved then
      raise exception 'Photo approval is managed by administrators';
    end if;
    if tg_op = 'UPDATE' and new.is_approved is distinct from old.is_approved then
      raise exception 'Photo approval is managed by administrators';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profile_photos_protect_approval on public.profile_photos;
create trigger profile_photos_protect_approval
  before insert or update on public.profile_photos
  for each row execute function public.protect_profile_photo_approval();

create policy "admin_permissions_super_admin_all" on public.admin_permissions
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "profile_views_owner_read" on public.profile_views
  for select to authenticated
  using (public.owns_profile(viewer_profile_id));
create policy "profile_views_owner_insert" on public.profile_views
  for insert to authenticated
  with check (
    public.owns_profile(viewer_profile_id)
    and exists (
      select 1 from public.public_profile_cards
      where id = viewed_profile_id
    )
  );
create policy "profile_views_owner_delete" on public.profile_views
  for delete to authenticated
  using (public.owns_profile(viewer_profile_id));

create policy "contact_requests_participant_read" on public.contact_requests
  for select to authenticated
  using (
    public.owns_profile(requester_profile_id)
    or public.owns_profile(recipient_profile_id)
  );
create policy "contact_requests_accepted_interest_insert" on public.contact_requests
  for insert to authenticated
  with check (
    status = 'pending'
    and public.owns_profile(requester_profile_id)
    and exists (
      select 1 from public.interests i
      where i.id = interest_id
        and i.status = 'accepted'
        and (
          (i.sender_profile_id = requester_profile_id and i.receiver_profile_id = recipient_profile_id)
          or (i.receiver_profile_id = requester_profile_id and i.sender_profile_id = recipient_profile_id)
        )
    )
  );
create or replace function public.cancel_contact_request(request_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.contact_requests
  set status = 'cancelled', updated_at = now()
  where id = request_id
    and status = 'pending'
    and exists (
      select 1 from public.profiles
      where id = requester_profile_id
        and user_id = auth.uid()
    );

  if not found then
    raise exception 'Pending contact request not found';
  end if;
end;
$$;

revoke all on function public.cancel_contact_request(uuid) from public;
grant execute on function public.cancel_contact_request(uuid) to authenticated;

create policy "contact_consent_participant_read" on public.contact_consent
  for select to authenticated
  using (
    public.owns_profile(profile_id)
    and exists (
      select 1 from public.contact_requests cr
      where cr.id = contact_request_id
        and profile_id in (cr.requester_profile_id, cr.recipient_profile_id)
    )
  );
create policy "contact_consent_owner_insert" on public.contact_consent
  for insert to authenticated
  with check (
    public.owns_profile(profile_id)
    and exists (
      select 1 from public.contact_requests cr
      where cr.id = contact_request_id
        and cr.status = 'pending'
        and profile_id in (cr.requester_profile_id, cr.recipient_profile_id)
    )
  );
create policy "contact_consent_owner_update" on public.contact_consent
  for update to authenticated
  using (
    public.owns_profile(profile_id)
    and exists (
      select 1 from public.contact_requests cr
      where cr.id = contact_request_id
        and cr.status = 'pending'
        and profile_id in (cr.requester_profile_id, cr.recipient_profile_id)
    )
  )
  with check (
    public.owns_profile(profile_id)
    and exists (
      select 1 from public.contact_requests cr
      where cr.id = contact_request_id
        and cr.status = 'pending'
        and profile_id in (cr.requester_profile_id, cr.recipient_profile_id)
    )
  );

create policy "account_requests_owner_read" on public.account_requests
  for select to authenticated
  using (public.owns_profile(profile_id));
create policy "account_requests_owner_insert" on public.account_requests
  for insert to authenticated
  with check (
    status = 'pending'
    and public.owns_profile(profile_id)
  );

create policy "published_success_stories_public_read" on public.success_stories
  for select to anon, authenticated using (is_published and consent_confirmed);
create policy "current_announcements_public_read" on public.website_announcements
  for select to anon, authenticated using (
    is_published
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );
create policy "published_faqs_public_read" on public.faq_entries
  for select to anon, authenticated using (is_published);
create policy "active_categories_public_read" on public.profile_categories
  for select to anon, authenticated using (is_active);
create policy "public_contact_messages_insert" on public.contact_messages
  for insert to anon, authenticated with check (
    status = 'pending'
    and length(trim(name)) between 2 and 120
    and length(trim(email)) between 5 and 254
    and length(trim(subject)) between 2 and 200
    and length(trim(message)) between 10 and 4000
  );

create or replace function public.update_contact_request_consent_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  consent_count integer;
  declined_count integer;
  required_count integer;
begin
  select count(*), count(*) filter (where consented = false)
  into consent_count, declined_count
  from public.contact_consent
  where contact_request_id = new.contact_request_id;

  select 2 into required_count;

  if declined_count > 0 then
    update public.contact_requests
    set status = 'rejected', updated_at = now()
    where id = new.contact_request_id and status = 'pending';
  elsif consent_count = required_count then
    update public.contact_requests
    set status = 'approved', updated_at = now()
    where id = new.contact_request_id and status = 'pending';
  end if;

  return new;
end;
$$;

drop trigger if exists contact_consent_updates_request on public.contact_consent;
create trigger contact_consent_updates_request
  after insert or update on public.contact_consent
  for each row execute function public.update_contact_request_consent_status();

drop policy if exists "profile photos owner read" on storage.objects;
create policy "profile_photos_owner_read_only"
on storage.objects for select to authenticated
using (
  bucket_id = 'profile-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "profile documents owner or admin read" on storage.objects;
create policy "profile_documents_owner_read_only"
on storage.objects for select to authenticated
using (
  bucket_id = 'profile-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);
