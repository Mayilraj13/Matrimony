import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProfileDetails() {
  const { id } = useParams();
  const { session } = useAuth();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const response = await fetch(`/api/search/${id}`, {
          headers: { Authorization: `Bearer ${session?.access_token}` }
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load this profile.');
        if (active) setProfile(data);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (session) loadProfile();
    return () => { active = false; };
  }, [id, session]);

  async function performAction(path, method = 'POST', body) {
    setError('');
    setMessage('');
    try {
      const response = await fetch(path, {
        method,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      });
      const result = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(result?.error || 'The action could not be completed.');
      setMessage('Your request was completed.');
      setReporting(false);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  if (loading) return <main className="mx-auto max-w-4xl px-4 py-10">Loading profile…</main>;
  if (error && !profile) return <main role="alert" className="mx-auto max-w-4xl px-4 py-10 text-red-700">{error}</main>;
  if (!profile) return null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <article className="overflow-hidden rounded-2xl border border-orange-200 bg-white shadow-sm">
        {profile.photo_url && <img src={profile.photo_url} alt={`${profile.display_name}'s profile`} className="max-h-[34rem] w-full object-cover" />}
        <div className="p-6 sm:p-8">
          <p className="text-sm font-bold uppercase tracking-wide text-brand-700">Verified profile</p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-brand-900">{profile.display_name}</h1>
          <p className="mt-3 text-gray-700">
            {[profile.age && `${profile.age} years`, profile.height_cm && `${profile.height_cm} cm`, profile.gender, profile.marital_status]
              .filter(Boolean).join(' · ')}
          </p>
          <dl className="mt-7 grid gap-4 sm:grid-cols-2">
            {[
              ['Mother tongue', profile.mother_tongue],
              ['Religion', profile.religion],
              ['Community', profile.community],
              ['Education', profile.education],
              ['Occupation', profile.occupation],
              ['Job location', profile.work_location],
              ['Rasi', profile.rasi],
              ['Star', profile.star]
            ].filter(([, value]) => value).map(([label, value]) => (
              <div key={label} className="rounded-xl bg-[#FAF6F0] p-4">
                <dt className="text-xs font-semibold uppercase tracking-wide text-brand-700">{label}</dt>
                <dd className="mt-1 text-brand-900">{value}</dd>
              </div>
            ))}
          </dl>
          {profile.public_intro && <p className="mt-6 leading-7 text-gray-700">{profile.public_intro}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            <button onClick={() => performAction('/api/social/shortlists', 'POST', { profile_id: profile.id })} className="rounded-lg border border-brand-700 px-4 py-2 font-semibold text-brand-800">
              Add to shortlist
            </button>
            <button onClick={() => performAction('/api/interests', 'POST', { profile_id: profile.id })} className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white">
              Send interest
            </button>
            <button onClick={() => setReporting((value) => !value)} className="rounded-lg border border-brand-700 px-4 py-2 font-semibold text-brand-800">
              Report profile
            </button>
          </div>
          {reporting && <form onSubmit={(event) => {
            event.preventDefault();
            performAction('/api/social/reports', 'POST', {
              profile_id: profile.id,
              reason: reportReason,
              details: reportDetails
            });
          }} className="mt-5 grid gap-3 rounded-xl bg-[#FAF6F0] p-4">
            <label className="text-sm font-semibold text-brand-900">Report reason
              <input required minLength="3" maxLength="500" value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="mt-2 w-full rounded-lg border border-orange-200 p-3" />
            </label>
            <label className="text-sm font-semibold text-brand-900">Details (optional)
              <textarea maxLength="2000" value={reportDetails} onChange={(event) => setReportDetails(event.target.value)} rows="3" className="mt-2 w-full rounded-lg border border-orange-200 p-3" />
            </label>
            <button className="w-fit rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white">Submit report</button>
          </form>}
          {message && <p role="status" className="mt-4 text-brand-800">{message}</p>}
          {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
        </div>
      </article>
      <p className="mt-5 text-sm text-gray-700">Contact details remain private. An accepted interest never shares contact information automatically.</p>
    </main>
  );
}
