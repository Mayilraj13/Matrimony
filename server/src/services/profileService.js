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
  if (!data) return null;

  const detailTables = [
    ['personal_details', 'personal_details'],
    ['family_details', 'family_details'],
    ['cultural_details', 'cultural_details'],
    ['horoscope_details', 'horoscope_details'],
    ['partner_preferences', 'partner_preferences']
  ];
  const details = await Promise.all(detailTables.map(async ([table]) => {
    const { data: detail, error: detailError } = await client
      .from(table)
      .select('*')
      .eq('profile_id', data.id)
      .maybeSingle();
    if (detailError) throw detailError;
    return detail;
  }));
  return {
    ...data,
    personal_details: details[0],
    family_details: details[1],
    cultural_details: details[2],
    horoscope_details: details[3],
    partner_preferences: details[4]
  };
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

  const {
    personal_details: personalDetails,
    family_details: familyDetails,
    cultural_details: culturalDetails,
    horoscope_details: horoscopeDetails,
    partner_preferences: partnerPreferences,
    ...profileFields
  } = profile;
  const completionFields = [
    profileFields.full_name,
    profileFields.date_of_birth,
    profileFields.gender,
    profileFields.marital_status,
    profileFields.height_cm,
    profileFields.mother_tongue,
    ...Object.values(personalDetails || {}),
    ...Object.values(familyDetails || {}),
    ...Object.values(culturalDetails || {}),
    ...Object.values(horoscopeDetails || {}),
    ...Object.values(partnerPreferences || {})
  ];
  const filledFields = completionFields.filter((value) =>
    Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== ''
  ).length;
  const completionPercent = Math.min(100, Math.round((filledFields / 40) * 100));

  const client = createUserClient(accessToken);
  const { data: currentProfile, error: currentProfileError } = await client
    .from('profiles')
    .select('verification_status')
    .eq('user_id', userId)
    .maybeSingle();
  if (currentProfileError) throw currentProfileError;
  const moderationUpdate = currentProfile?.verification_status === 'verified'
    ? { verification_status: 'pending' }
    : {};

  const { data, error } = await client
    .from('profiles')
    .upsert(
      {
        ...profileFields,
        ...moderationUpdate,
        date_of_birth: profileFields.date_of_birth,
        completion_percent: completionPercent,
        user_id: userId
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();
  if (error) throw error;

  for (const [table, values] of [
    ['personal_details', personalDetails],
    ['family_details', familyDetails],
    ['cultural_details', culturalDetails],
    ['horoscope_details', horoscopeDetails],
    ['partner_preferences', partnerPreferences]
  ]) {
    if (!values) continue;
    const { data: existing, error: lookupError } = await client
      .from(table)
      .select('id')
      .eq('profile_id', data.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    const operation = existing
      ? client.from(table).update(values).eq('profile_id', data.id)
      : client.from(table).insert({ ...values, profile_id: data.id });
    const { error: saveError } = await operation;
    if (saveError) throw saveError;
  }

  return data;
}
