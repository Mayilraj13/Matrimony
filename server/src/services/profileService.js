import { createClient } from '@supabase/supabase-js';

export function createUserClient(accessToken) {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Supabase configuration is missing');
  }
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${accessToken}` } }
    }
  );
}

export async function getProfileForUser(accessToken, userId) {
  const client = createUserClient(accessToken);
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function upsertOwnProfile(accessToken, userId, profile) {
  const dateOfBirth = new Date(`${profile.date_of_birth}T00:00:00Z`);
  const today = new Date();
  let age = today.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const birthdayPassed =
    today.getUTCMonth() > dateOfBirth.getUTCMonth() ||
    (today.getUTCMonth() === dateOfBirth.getUTCMonth() &&
      today.getUTCDate() >= dateOfBirth.getUTCDate());
  if (!birthdayPassed) age -= 1;
  if (!Number.isFinite(age) || age < 18) {
    throw Object.assign(new Error('You must be 18 or older'), { statusCode: 400 });
  }

  const client = createUserClient(accessToken);
  const { data, error } = await client
    .from('profiles')
    .upsert(
      { ...profile, date_of_birth: profile.date_of_birth, user_id: userId },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
