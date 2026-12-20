import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function SearchProfiles() {
  const { session } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [filters, setFilters] = useState({});
  const [error, setError] = useState('');

  async function runSearch(event) {
    event?.preventDefault();
    setError('');
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value !== '')
    );
    const response = await fetch(`/api/search?${params}`, {
      headers: { Authorization: `Bearer ${session?.access_token}` }
    });
    if (!response.ok) {
      setError('Unable to search profiles.');
      return;
    }
    setProfiles(await response.json());
  }

  useEffect(() => {
    if (session) runSearch();
  }, [session]);

  async function shortlist(profileId) {
    await fetch('/api/social/shortlists', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token}`
      },
      body: JSON.stringify({ profile_id: profileId })
    });
  }

  async function sendInterest(profileId) {
    await fetch('/api/interests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token}`
      },
      body: JSON.stringify({ profile_id: profileId })
    });
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Find profiles</h1>
      <form onSubmit={runSearch} className="mt-6 grid gap-3 rounded-xl border border-orange-100 bg-white p-4 sm:grid-cols-3 lg:grid-cols-6">
        <input type="number" placeholder="Minimum age" onChange={(event) => updateFilter('min_age', event.target.value)} className="rounded-lg border px-3 py-2" />
        <input type="number" placeholder="Maximum age" onChange={(event) => updateFilter('max_age', event.target.value)} className="rounded-lg border px-3 py-2" />
        <input placeholder="Education" onChange={(event) => updateFilter('education', event.target.value)} className="rounded-lg border px-3 py-2" />
        <input placeholder="Occupation" onChange={(event) => updateFilter('occupation', event.target.value)} className="rounded-lg border px-3 py-2" />
        <input placeholder="Religion (optional)" onChange={(event) => updateFilter('religion', event.target.value)} className="rounded-lg border px-3 py-2" />
        <button className="flex items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2 text-white"><Search className="h-4 w-4" />Search</button>
      </form>
      {error && <p className="mt-5 text-red-600">{error}</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((profile) => (
          <article key={profile.id} className="rounded-2xl border border-orange-100 bg-white p-5">
            <h2 className="text-lg font-bold">{profile.full_name || 'Matrimony member'}</h2>
            <p className="mt-2 text-sm text-gray-600">{profile.marital_status || 'Marital status not shared'} · {profile.mother_tongue || 'Language not shared'}</p>
            <div className="mt-5 flex gap-2">
              <button onClick={() => shortlist(profile.id)} className="flex-1 rounded-lg border px-3 py-2">Shortlist</button>
              <button onClick={() => sendInterest(profile.id)} className="flex-1 rounded-lg bg-brand-700 px-3 py-2 text-white">Send interest</button>
            </div>
          </article>
        ))}
        {profiles.length === 0 && <p className="text-gray-500">No matching profiles yet.</p>}
      </div>
    </main>
  );
}
