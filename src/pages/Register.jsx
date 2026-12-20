import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase.js';

const schema = z.object({
  email: z.email(),
  password: z.string().min(12, 'Use at least 12 characters'),
  consent: z.literal(true, { error: 'You must accept the terms and privacy policy' })
});

export default function Register() {
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(schema) });

  async function submit(values) {
    setMessage('');
    if (!supabase) return setMessage('Supabase is not configured.');
    const { error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password
    });
    if (error) return setMessage(error.message);
    setMessage('Check your email to verify your account.');
    setTimeout(() => navigate('/login'), 1500);
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-2 text-sm text-gray-600">You must be 18 or older to register.</p>
      <form className="mt-8 space-y-5" onSubmit={handleSubmit(submit)} noValidate>
        <label className="block text-sm font-semibold">Email
          <input type="email" {...register('email')} className="mt-2 w-full rounded-lg border px-3 py-3" />
          {errors.email && <span className="mt-1 block text-sm text-red-600">{errors.email.message}</span>}
        </label>
        <label className="block text-sm font-semibold">Password
          <input type="password" {...register('password')} className="mt-2 w-full rounded-lg border px-3 py-3" />
          {errors.password && <span className="mt-1 block text-sm text-red-600">{errors.password.message}</span>}
        </label>
        <label className="flex gap-3 text-sm">
          <input type="checkbox" {...register('consent')} />
          I am at least 18 and accept the Terms and Privacy Policy.
        </label>
        {errors.consent && <p className="text-sm text-red-600">{errors.consent.message}</p>}
        {message && <p className="rounded-lg bg-brand-50 p-3 text-sm">{message}</p>}
        <button disabled={isSubmitting} className="w-full rounded-lg bg-brand-700 py-3 font-semibold text-white">
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </main>
  );
}
