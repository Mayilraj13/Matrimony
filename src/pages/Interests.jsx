import { useCallback, useEffect, useState } from 'react';
import ProfileCard from '../components/ProfileCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Interests() {
  const { session } = useAuth();
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!session) return;
    setError('');
    try {
      const headers = { Authorization: `Bearer ${session.access_token}` };
      const [receivedResponse, sentResponse, contactsResponse] = await Promise.all([
        fetch('/api/interests/received', { headers }),
        fetch('/api/interests/sent', { headers }),
        fetch('/api/interests/contact-requests', { headers })
      ]);
      const responses = await Promise.all([receivedResponse, sentResponse, contactsResponse].map(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load your interests.');
        return data;
      }));
      setReceived(responses[0]);
      setSent(responses[1]);
      setContacts(responses[2]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => { loadData(); }, [loadData]);

  async function sendRequest(path, method, body) {
    setError('');
    try {
      const response = await fetch(path, {
        method,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      });
      const data = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(data?.error || 'The action could not be completed.');
      await loadData();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function renderInterest(item, direction) {
    const associatedContact = contacts.find((request) => request.interest_id === item.id);
    return (
      <ProfileCard key={item.id} profile={item.profile}>
        <p className="w-full text-sm font-semibold text-brand-800">Interest: {item.status}</p>
        {direction === 'received' && item.status === 'pending' && (
          <>
            <button onClick={() => sendRequest(`/api/interests/${item.id}`, 'PATCH', { status: 'accepted' })} className="flex-1 rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white">Accept</button>
            <button onClick={() => sendRequest(`/api/interests/${item.id}`, 'PATCH', { status: 'rejected' })} className="flex-1 rounded-lg border border-brand-700 px-3 py-2 text-sm font-semibold text-brand-800">Reject</button>
          </>
        )}
        {direction === 'sent' && item.status === 'pending' && (
          <button onClick={() => sendRequest(`/api/interests/${item.id}`, 'DELETE')} className="rounded-lg border border-brand-700 px-3 py-2 text-sm font-semibold text-brand-800">Cancel interest</button>
        )}
        {item.status === 'accepted' && !associatedContact && (
          <button onClick={() => sendRequest(`/api/interests/${item.id}/contact-request`, 'POST')} className="rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white">
            Request contact sharing
          </button>
        )}
        {associatedContact && <p className="w-full text-sm text-gray-700">Contact sharing: {associatedContact.status}</p>}
      </ProfileCard>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">Interests and contact requests</h1>
      <p className="mt-2 text-sm text-gray-700">Contact details remain private until both people explicitly consent. An accepted interest alone never shares contact details.</p>
      {error && <p role="alert" className="mt-5 text-red-700">{error}</p>}
      {loading && <p className="mt-5 text-gray-700">Loading requests…</p>}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="text-xl font-bold text-brand-900">Interest received</h2>
          <div className="mt-4 grid gap-4">
            {received.map((item) => renderInterest(item, 'received'))}
          </div>
          {!loading && received.length === 0 && <p className="mt-4 text-gray-600">No interests received.</p>}
        </section>
        <section>
          <h2 className="text-xl font-bold text-brand-900">Interest sent</h2>
          <div className="mt-4 grid gap-4">
            {sent.map((item) => renderInterest(item, 'sent'))}
          </div>
          {!loading && sent.length === 0 && <p className="mt-4 text-gray-600">No interests sent.</p>}
        </section>
      </div>
      <section className="mt-10">
        <h2 className="text-xl font-bold text-brand-900">Contact-sharing consent</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {contacts.map((request) => (
            <article key={request.id} className="rounded-xl border border-orange-200 bg-white p-5">
              <h3 className="font-bold text-brand-900">{request.profile?.display_name || 'Member'}</h3>
              <p className="mt-2 text-sm text-gray-700">Request status: {request.status}</p>
              {request.status === 'pending' && request.my_consent === null && (
                <div className="mt-4 flex gap-2">
                  <button onClick={() => sendRequest(`/api/interests/contact-requests/${request.id}/consent`, 'PATCH', { consented: true })} className="rounded-lg bg-brand-700 px-3 py-2 text-sm font-semibold text-white">I consent</button>
                  <button onClick={() => sendRequest(`/api/interests/contact-requests/${request.id}/consent`, 'PATCH', { consented: false })} className="rounded-lg border border-brand-700 px-3 py-2 text-sm font-semibold text-brand-800">I do not consent</button>
                </div>
              )}
              {request.status === 'pending' && request.my_consent !== null && <p className="mt-3 text-sm text-gray-700">Your consent has been recorded. Waiting for the other person.</p>}
              {request.is_requester && request.status === 'pending' && (
                <button onClick={() => sendRequest(`/api/interests/contact-requests/${request.id}/cancel`, 'POST')} className="mt-3 text-sm font-semibold text-brand-800 underline">Cancel request</button>
              )}
            </article>
          ))}
          {!loading && contacts.length === 0 && <p className="text-gray-600">No contact-sharing requests yet.</p>}
        </div>
      </section>
    </main>
  );
}
