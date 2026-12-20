export default function Dashboard() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold">Your dashboard</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Profile completion', '0%'],
          ['Profile views', '0'],
          ['Interests received', '0'],
          ['Interests sent', '0']
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-orange-100 bg-white p-5">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-brand-800">{value}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
