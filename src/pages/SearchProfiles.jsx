import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import ProfileCard from '../components/ProfileCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const initialFilters = {
  min_age: '',
  max_age: '',
  education: '',
  occupation: '',
  location: '',
  mother_tongue: '',
  religion: '',
  community: '',
  rasi: '',
  star: ''
};

export default function SearchProfiles() {
  const { session } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [filters, setFilters] = useState(initialFilters);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function runSearch(event) {
    event?.preventDefault();
    if (!session) return;
    setError('');
    setLoading(true);
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value !== '')
    );
    try {
      const response = await fetch(`/api/search?${params}`, {
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to search profiles.');
      setProfiles(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (session) runSearch();
  }, [session]);

  async function performAction(path, profileId) {
    setError('');
    setMessage('');
    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ profile_id: profileId })
      });
      const data = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(data?.error || 'The action could not be completed.');
      setMessage('Your request was completed.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">Find profiles</h1>
      <p className="mt-2 text-sm text-gray-700">Only approved profiles and privacy-permitted details are shown.</p>
      <form onSubmit={runSearch} className="mt-6 grid gap-3 rounded-xl border border-orange-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input type="number" min="18" max="100" placeholder="Minimum age" value={filters.min_age} onChange={(event) => updateFilter('min_age', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input type="number" min="18" max="100" placeholder="Maximum age" value={filters.max_age} onChange={(event) => updateFilter('max_age', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Education" value={filters.education} onChange={(event) => updateFilter('education', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Occupation" value={filters.occupation} onChange={(event) => updateFilter('occupation', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Job location" value={filters.location} onChange={(event) => updateFilter('location', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Mother tongue" value={filters.mother_tongue} onChange={(event) => updateFilter('mother_tongue', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Religion (optional)" value={filters.religion} onChange={(event) => updateFilter('religion', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Community (optional)" value={filters.community} onChange={(event) => updateFilter('community', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Rasi (optional)" value={filters.rasi} onChange={(event) => updateFilter('rasi', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <input placeholder="Star (optional)" value={filters.star} onChange={(event) => updateFilter('star', event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2" />
        <button disabled={loading} className="flex items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-2 text-white disabled:opacity-60">
          <Search className="h-4 w-4" />{loading ? 'Searching…' : 'Search'}
        </button>
      </form>
      {error && <p role="alert" className="mt-5 text-red-700">{error}</p>}
      {message && <p role="status" className="mt-5 text-brand-800">{message}</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((profile) => (
          <ProfileCard key={profile.id} profile={profile}>
            <button onClick={() => performAction('/api/social/shortlists', profile.id)} className="flex-1 rounded-lg border border-brand-700 px-3 py-2 text-sm font-semibold text-brand-800">
              Shortlist
            </button>
            <button onClick={() => performAction('/api/interests', profile.id)} className="flex-1 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white">
              Send interest
            </button>
          </ProfileCard>
        ))}
        {!loading && profiles.length === 0 && !error && <p className="text-gray-600">No matching approved profiles yet.</p>}
      </div>
    </main>
  );
}
