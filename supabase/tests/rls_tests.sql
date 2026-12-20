begin;

create extension if not exists pgtap;

prepare "owner can create profile" as
  select 1
  where exists (
    select 1
    from public.profiles
  );

select plan(6);

select has_table('public', 'profiles', 'profiles table exists');
select has_table('public', 'personal_details', 'personal_details table exists');
select has_table('public', 'family_details', 'family_details table exists');
select has_table('public', 'interests', 'interests table exists');
select has_table('public', 'reported_profiles', 'reported_profiles table exists');
select has_table('public', 'admin_audit_logs', 'admin_audit_logs table exists');

select * from finish();
rollback;
