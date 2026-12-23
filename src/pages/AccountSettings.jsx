import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../services/supabase.js';

const defaultPrivacy = {
  visibility: 'registered_users',
  show_religion: true,
  show_cultural_details: false,
  photo_visibility: false
};

export default function AccountSettings() {
  const { session, signOut } = useAuth();
  const [privacy, setPrivacy] = useState(defaultPrivacy);
  const [requests, setRequests] = useState([]);
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [requestType, setRequestType] = useState('deactivation');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadSettings = useCallback(async () => {
    if (!session) return;
    setError('');
    try {
      const headers = { Authorization: `Bearer ${session.access_token}` };
      const [privacyResponse, requestsResponse] = await Promise.all([
        fetch('/api/social/privacy', { headers }),
        fetch('/api/social/account-requests', { headers })
      ]);
      const [privacyData, requestData] = await Promise.all(
        [privacyResponse, requestsResponse].map(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || 'Unable to load account settings.');
          return data;
        })
      );
      setPrivacy(privacyData);
      setRequests(requestData);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [session]);

  useEffect(() => { loadSettings(); }, [loadSettings]);

  async function savePrivacy(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/social/privacy', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify(privacy)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save privacy settings.');
      setPrivacy(data);
      setMessage('Privacy settings saved.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function updateAuthSettings(event, changes, successMessage) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!supabase) {
      setError('Supabase authentication is not configured.');
      return;
    }
    try {
      const { error: updateError } = await supabase.auth.updateUser(changes);
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setPassword('');
      setMessage(successMessage);
    } catch (requestError) {
      setError(requestError.message || 'Unable to update account settings.');
    }
  }

  async function requestAccountChange(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/social/account-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify({ request_type: requestType })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to submit account request.');
      setMessage(`Your ${requestType} request was submitted for review.`);
      await loadSettings();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">Account and privacy</h1>
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {message && <p role="status" className="mt-5 rounded-lg bg-[#FAF6F0] p-3 text-brand-800">{message}</p>}
      <div className="mt-8 space-y-5">
        <form onSubmit={savePrivacy} className="space-y-4 rounded-xl border border-orange-200 bg-white p-5">
          <h2 className="font-bold text-brand-900">Profile privacy</h2>
          <label className="block text-sm font-semibold text-brand-900">
            Profile visibility
            <select value={privacy.visibility} onChange={(event) => setPrivacy({ ...privacy, visibility: event.target.value })} className="mt-2 block w-full rounded-lg border border-orange-200 p-3">
              <option value="private">Private</option>
              <option value="registered_users">Registered members</option>
              <option value="public">Public</option>
            </select>
          </label>
          {[
            ['show_religion', 'Show religion'],
            ['show_cultural_details', 'Show community, Rasi, and Star'],
            ['photo_visibility', 'Show my approved primary photo']
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm text-brand-900">
              <input type="checkbox" checked={privacy[key]} onChange={(event) => setPrivacy({ ...privacy, [key]: event.target.checked })} />
              {label}
            </label>
          ))}
          <p className="text-sm text-gray-700">Full name, email, phone, address, family details, and documents remain private.</p>
          <button className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white">Save privacy settings</button>
        </form>

        <form onSubmit={(event) => updateAuthSettings(event, { password }, 'Password updated.')} className="space-y-3 rounded-xl border border-orange-200 bg-white p-5">
          <h2 className="font-bold text-brand-900">Change password</h2>
          <input type="password" autoComplete="new-password" minLength="8" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="New password (at least 8 characters)" className="w-full rounded-lg border border-orange-200 p-3" />
          <button className="rounded-lg border border-brand-700 px-4 py-2 font-semibold text-brand-800">Update password</button>
        </form>

        <form onSubmit={(event) => updateAuthSettings(event, { email }, 'Check your email to confirm the new address.')} className="space-y-3 rounded-xl border border-orange-200 bg-white p-5">
          <h2 className="font-bold text-brand-900">Change email</h2>
          <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="New email address" className="w-full rounded-lg border border-orange-200 p-3" />
          <button className="rounded-lg border border-brand-700 px-4 py-2 font-semibold text-brand-800">Send verification email</button>
        </form>

        <form onSubmit={(event) => updateAuthSettings(event, { phone, options: { channel: 'sms' } }, 'A verification code was sent to the new phone number.')} className="space-y-3 rounded-xl border border-orange-200 bg-white p-5">
          <h2 className="font-bold text-brand-900">Change mobile number</h2>
          <input type="tel" autoComplete="tel" required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="New mobile number, including country code" className="w-full rounded-lg border border-orange-200 p-3" />
          <button className="rounded-lg border border-brand-700 px-4 py-2 font-semibold text-brand-800">Send verification code</button>
        </form>

        <form onSubmit={requestAccountChange} className="space-y-3 rounded-xl border border-orange-200 bg-white p-5">
          <h2 className="font-bold text-brand-900">Deactivate or delete account</h2>
          <p className="text-sm text-gray-700">Requests are reviewed by the administration team. Submitting a request does not immediately delete your account.</p>
          <select value={requestType} onChange={(event) => setRequestType(event.target.value)} className="w-full rounded-lg border border-orange-200 p-3">
            <option value="deactivation">Request deactivation</option>
            <option value="deletion">Request deletion</option>
          </select>
          <button className="rounded-lg border border-brand-700 px-4 py-2 font-semibold text-brand-800">Submit request</button>
          {requests.length > 0 && <ul className="space-y-2 text-sm text-gray-700">{requests.map((request) => <li key={request.id}>{request.request_type}: {request.status}</li>)}</ul>}
        </form>

        <button onClick={signOut} className="rounded-lg border border-red-200 px-4 py-2 font-semibold text-red-700">Sign out</button>
      </div>
    </main>
  );
}
