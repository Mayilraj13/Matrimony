import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminDashboard() {
  const { session } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!session) return;
    fetch('/api/admin/users', {
      headers: { Authorization: `Bearer ${session.access_token}` }
    }).then(async (response) => {
      if (!response.ok) {
        setError('Administrator access is required.');
        return;
      }
      setUsers(await response.json());
    });
  }, [session]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Administration</h1>
      {error && <p className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      <div className="mt-8 overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left">
          <thead><tr className="border-b"><th className="p-4">Name</th><th className="p-4">Verification</th><th className="p-4">Status</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b">
                <td className="p-4">{user.full_name || 'Unnamed profile'}</td>
                <td className="p-4">{user.verification_status}</td>
                <td className="p-4">{user.is_active ? 'Active' : 'Suspended'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
