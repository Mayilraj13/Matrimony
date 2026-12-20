import { useAuth } from '../context/AuthContext.jsx';

export default function AccountSettings() {
  const { signOut } = useAuth();
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Account and privacy</h1>
      <div className="mt-8 space-y-4">
        <section className="rounded-xl border bg-white p-5">
          <h2 className="font-bold">Profile visibility</h2>
          <p className="mt-2 text-sm text-gray-600">Use the profile editor to control whether registered users can view your profile.</p>
        </section>
        <section className="rounded-xl border bg-white p-5">
          <h2 className="font-bold">Sensitive documents</h2>
          <p className="mt-2 text-sm text-gray-600">Documents remain private unless you explicitly authorize access.</p>
        </section>
        <button onClick={signOut} className="rounded-lg border border-red-200 px-4 py-2 text-red-700">Sign out</button>
      </div>
    </main>
  );
}
