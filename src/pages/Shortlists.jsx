import { useCallback, useEffect, useState } from 'react';
import ProfileCard from '../components/ProfileCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Shortlists() {
  const { session } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  const loadShortlists = useCallback(async () => {
    if (!session) return;
    try {
      const response = await fetch('/api/social/shortlists', {
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load shortlists.');
      setItems(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [session]);

  useEffect(() => { loadShortlists(); }, [loadShortlists]);

  async function removeShortlist(id) {
    setError('');
    try {
      const response = await fetch(`/api/social/shortlists/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session.access_token}` }
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Unable to remove profile from shortlist.');
      }
      setItems((current) => current.filter((item) => item.id !== id));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">Shortlisted profiles</h1>
      {error && <p role="alert" className="mt-5 text-red-700">{error}</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <ProfileCard key={item.id} profile={item.profile}>
            <button onClick={() => removeShortlist(item.id)} className="w-full rounded-lg border border-brand-700 px-3 py-2 text-sm font-semibold text-brand-800">
              Remove from shortlist
            </button>
          </ProfileCard>
        ))}
      </div>
      {!error && items.length === 0 && <p className="mt-6 text-gray-600">No shortlisted profiles.</p>}
    </main>
  );
}
