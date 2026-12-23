begin;

create extension if not exists pgtap;

prepare "owner can create profile" as
  select 1
  where exists (
    select 1
    from public.profiles
  );

select plan(20);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'personal_details', 'personal_details table exists');
select has_table('public', 'family_details', 'family_details table exists');
select has_table('public', 'interests', 'interests table exists');
select has_table('public', 'reported_profiles', 'reported_profiles table exists');
select has_table('public', 'admin_audit_logs', 'admin_audit_logs table exists');
select has_table('public', 'admin_permissions', 'admin permissions table exists');
select has_table('public', 'profile_views', 'profile view history table exists');
select has_table('public', 'contact_requests', 'contact request table exists');
select has_table('public', 'contact_consent', 'contact consent table exists');
select has_table('public', 'account_requests', 'account request table exists');
select has_table('public', 'contact_attempts', 'contact attempt history table exists');
select has_table('public', 'success_stories', 'success stories table exists');
select has_table('public', 'website_announcements', 'website announcements table exists');
select has_table('public', 'faq_entries', 'FAQ entries table exists');
select has_table('public', 'profile_categories', 'profile categories table exists');
select has_table('public', 'contact_messages', 'contact messages table exists');
select has_view('public', 'public_profile_cards', 'public profile projection exists');
select ok(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'public_profile_cards'
      and column_name in ('full_name', 'date_of_birth', 'user_id')
  ),
  'public profile projection excludes private identity fields'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'row level security is enabled for profiles'
);

select * from finish();
rollback;
