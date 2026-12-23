import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../services/supabase.js';

function calculateAge(dateOfBirth) {
  const birth = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())) age -= 1;
  return age;
}

export default function ProfilePreview() {
  const { session } = useAuth();
  const [profile, setProfile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const response = await fetch('/api/profiles/me', {
          headers: { Authorization: `Bearer ${session?.access_token}` }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load your profile preview.');
        if (!data) {
          if (active) setError('Create your profile before previewing it.');
          return;
        }
        if (!active) return;
        setProfile(data);

        if (data.photo_visibility && data.verification_status === 'verified' && supabase) {
          const { data: photo, error: photoError } = await supabase.from('profile_photos')
            .select('storage_path')
            .eq('profile_id', data.id)
            .eq('is_primary', true)
            .eq('is_approved', true)
            .limit(1)
            .maybeSingle();
          if (photoError) throw photoError;
          if (photo) {
            const { data: signedPhoto, error: signedError } = await supabase.storage
              .from('profile-photos')
              .createSignedUrl(photo.storage_path, 120);
            if (signedError) throw signedError;
            if (active) setPhotoUrl(signedPhoto.signedUrl);
          }
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (session) loadProfile();
    return () => { active = false; };
  }, [session]);

  if (loading) return <main className="mx-auto max-w-3xl px-4 py-10">Loading preview…</main>;
  if (error) return <main role="alert" className="mx-auto max-w-3xl px-4 py-10 text-red-700">{error}</main>;
  if (!profile) return null;

  const displayName = profile.public_display_name?.trim() || `Member-${profile.id.slice(0, 6).toUpperCase()}`;
  const age = profile.date_of_birth ? calculateAge(profile.date_of_birth) : null;
  const cultural = profile.show_cultural_details ? profile.cultural_details : null;

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="mb-5 rounded-xl bg-[#FAF6F0] p-4 text-sm text-brand-900">
        Preview of permitted public information. Your profile status is <strong>{profile.verification_status}</strong>
        {profile.verification_status !== 'verified' && '; it is not visible to other members until approved.'}
      </p>
      <article className="overflow-hidden rounded-2xl border border-orange-200 bg-white">
        {photoUrl && <img src={photoUrl} alt="Your approved public profile photo" className="max-h-[34rem] w-full object-cover" />}
        <div className="p-6 sm:p-8">
          <h1 className="font-display text-4xl font-semibold text-brand-900">{displayName}</h1>
          <p className="mt-3 text-gray-700">
            {[age && `${age} years`, profile.height_cm && `${profile.height_cm} cm`, profile.gender, profile.marital_status]
              .filter(Boolean).join(' · ')}
          </p>
          <p className="mt-2 text-sm text-gray-700">
            {[profile.mother_tongue, profile.show_religion ? profile.cultural_details?.religion : null, cultural?.community]
              .filter(Boolean).join(' · ')}
          </p>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {[
              ['Education', profile.personal_details?.education],
              ['Occupation', profile.personal_details?.occupation],
              ['Job location', profile.personal_details?.work_location],
              ['Rasi', cultural?.rasi],
              ['Star', cultural?.star]
            ].filter(([, value]) => value).map(([label, value]) => (
              <div key={label} className="rounded-xl bg-[#FAF6F0] p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-brand-700">{label}</dt>
                <dd className="mt-1 text-brand-900">{value}</dd>
              </div>
            ))}
          </dl>
          {profile.public_intro && <p className="mt-6 leading-7 text-gray-700">{profile.public_intro}</p>}
        </div>
      </article>
      <p className="mt-5 text-sm text-gray-700">Contact details, legal name, address, family details, and documents are not displayed.</p>
      <Link to="/profiles/create" className="mt-5 inline-block font-semibold text-brand-800 underline">Edit profile</Link>
    </main>
  );
}
