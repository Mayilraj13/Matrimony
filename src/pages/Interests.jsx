import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Interests() {
  const { session } = useAuth();
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);

  useEffect(() => {
    if (!session) return;
    const headers = { Authorization: `Bearer ${session.access_token}` };
    Promise.all([
      fetch('/api/interests/received', { headers }).then((response) => response.ok ? response.json() : []),
      fetch('/api/interests/sent', { headers }).then((response) => response.ok ? response.json() : [])
    ]).then(([receivedData, sentData]) => {
      setReceived(receivedData);
      setSent(sentData);
    });
  }, [session]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold">Interests</h1>
      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="font-bold">Received</h2>
          <div className="mt-4 space-y-3">{received.map((item) => <p key={item.id} className="rounded-lg border p-4">Status: {item.status}</p>)}</div>
          {received.length === 0 && <p className="mt-4 text-gray-500">No interests received.</p>}
        </section>
        <section>
          <h2 className="font-bold">Sent</h2>
          <div className="mt-4 space-y-3">{sent.map((item) => <p key={item.id} className="rounded-lg border p-4">Status: {item.status}</p>)}</div>
          {sent.length === 0 && <p className="mt-4 text-gray-500">No interests sent.</p>}
        </section>
      </div>
    </main>
  );
}
