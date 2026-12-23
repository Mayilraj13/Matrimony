import { useEffect, useState } from 'react';
import ProfileCard from '../components/ProfileCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function RecentlyViewed() {
  const { session } = useAuth();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!session) return undefined;
    fetch('/api/social/recently-viewed', {
      headers: { Authorization: `Bearer ${session.access_token}` }
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load recently viewed profiles.');
      if (active) setItems(data);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    });
    return () => { active = false; };
  }, [session]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">Recently viewed</h1>
      {error && <p role="alert" className="mt-5 text-red-700">{error}</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => <ProfileCard key={item.id} profile={item.profile} />)}
      </div>
      {!error && items.length === 0 && <p className="mt-6 text-gray-600">Profiles you visit will appear here.</p>}
    </main>
  );
}
