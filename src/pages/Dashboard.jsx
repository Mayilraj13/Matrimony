import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProfileCard from '../components/ProfileCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Dashboard() {
  const { session } = useAuth();
  const [profile, setProfile] = useState(null);
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    if (!session) return;
    setError('');
    try {
      const headers = { Authorization: `Bearer ${session.access_token}` };
      const paths = [
        '/api/profiles/me',
        '/api/interests/received',
        '/api/interests/sent',
        '/api/social/recommendations',
        '/api/social/recently-viewed'
      ];
      const responses = await Promise.all(paths.map((path) => fetch(path, { headers })));
      const data = await Promise.all(responses.map(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load your dashboard.');
        return result;
      }));
      setProfile(data[0]);
      setReceived(data[1]);
      setSent(data[2]);
      setRecommendations(data[3].slice(0, 3));
      setRecent(data[4].slice(0, 3));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  if (loading) return <main className="mx-auto max-w-7xl px-4 py-10">Loading dashboard…</main>;

  const completion = profile?.completion_percent || 0;
  const profileStatus = profile?.verification_status === 'verified'
    ? 'Approved'
    : profile?.verification_status === 'rejected'
      ? 'Rejected'
      : profile?.verification_status === 'pending'
        ? 'Pending review'
        : 'Not submitted';

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brand-900">Your dashboard</h1>
          <p className="mt-2 text-gray-700">Your personal matrimonial profile and activity.</p>
        </div>
        <Link to="/profiles/create" className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white">Edit my profile</Link>
      </div>
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Profile completion', `${completion}%`],
          ['Profile status', profileStatus],
          ['Interests received', received.length],
          ['Interests sent', sent.length]
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-orange-200 bg-white p-5">
            <p className="text-sm text-gray-700">{label}</p>
            <p className="mt-2 text-2xl font-bold text-brand-800">{value}</p>
          </div>
        ))}
      </div>

      {!profile && <p className="mt-8 rounded-xl bg-[#FAF6F0] p-5 text-brand-900">Create your profile to start connecting with approved members.</p>}

      <section className="mt-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-brand-900">Recommended profiles</h2>
          <Link to="/search" className="text-sm font-semibold text-brand-800 underline">Search all profiles</Link>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recommendations.map((item) => <ProfileCard key={item.id} profile={item} />)}
        </div>
        {recommendations.length === 0 && <p className="mt-4 text-sm text-gray-600">Recommendations appear as approved profiles matching your preferences become available.</p>}
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-brand-900">Recently viewed</h2>
          <Link to="/recently-viewed" className="text-sm font-semibold text-brand-800 underline">View all</Link>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recent.map((item) => <ProfileCard key={item.id} profile={item.profile} />)}
        </div>
        {recent.length === 0 && <p className="mt-4 text-sm text-gray-600">Profiles you visit will appear here.</p>}
      </section>
    </main>
  );
}
