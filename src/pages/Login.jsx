import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase.js';

const schema = z.object({
  email: z.email(),
  password: z.string().min(8)
});

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  async function submit(values) {
    setError('');
    if (!supabase) return setError('Supabase is not configured.');
    const { error: authError } = await supabase.auth.signInWithPassword(values);
    if (authError) return setError(authError.message);
    navigate('/dashboard');
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <form className="mt-8 space-y-5" onSubmit={handleSubmit(submit)} noValidate>
        <label className="block text-sm font-semibold">Email
          <input type="email" {...register('email')} className="mt-2 w-full rounded-lg border px-3 py-3" />
          {errors.email && <span className="mt-1 block text-sm text-red-600">{errors.email.message}</span>}
        </label>
        <label className="block text-sm font-semibold">Password
          <input type="password" {...register('password')} className="mt-2 w-full rounded-lg border px-3 py-3" />
          {errors.password && <span className="mt-1 block text-sm text-red-600">{errors.password.message}</span>}
        </label>
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={isSubmitting} className="w-full rounded-lg bg-brand-700 py-3 font-semibold text-white">
          {isSubmitting ? 'Signing in…' : 'Login'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-gray-600">New here? <Link className="font-semibold text-brand-700" to="/register">Create an account</Link></p>
    </main>
  );
}
