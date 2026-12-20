import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Shortlists() {
  const { session } = useAuth();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!session) return;
    fetch('/api/social/shortlists', {
      headers: { Authorization: `Bearer ${session.access_token}` }
    }).then((response) => response.ok ? response.json() : []).then(setItems);
  }, [session]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold">Shortlisted profiles</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {items.map((item) => <article key={item.id} className="rounded-xl border bg-white p-5">Profile ID: {item.shortlisted_profile_id}</article>)}
      </div>
      {items.length === 0 && <p className="mt-6 text-gray-500">No shortlisted profiles.</p>}
    </main>
  );
}
