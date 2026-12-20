import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext.jsx';

const profileSchema = z.object({
  full_name: z.string().min(2).max(100),
  date_of_birth: z.string().min(10),
  gender: z.enum(['female', 'male', 'non_binary', 'other', 'prefer_not_to_disclose']),
  marital_status: z.string().min(1),
  height_cm: z.coerce.number().optional(),
  mother_tongue: z.string().optional(),
  profile_created_by: z.string().optional()
});

const steps = ['Basic', 'Personal', 'Family', 'Culture', 'Preferences', 'Photos'];

export default function ProfileCreate() {
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const { session } = useAuth();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(profileSchema) });

  async function save(values) {
    setMessage('');
    const response = await fetch('/api/profiles/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token}`
      },
      body: JSON.stringify(values)
    });
    if (!response.ok) {
      const body = await response.json();
      return setMessage(body.error || 'Unable to save profile.');
    }
    setMessage('Profile saved.');
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Create your profile</h1>
      <div className="mt-6 grid grid-cols-6 gap-2" aria-label="Profile creation progress">
        {steps.map((label, index) => (
          <button key={label} type="button" onClick={() => setStep(index)}
            className={`rounded px-2 py-2 text-xs ${index <= step ? 'bg-brand-700 text-white' : 'bg-orange-100 text-gray-600'}`}>
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit(save)} className="mt-8 grid gap-5 rounded-2xl border border-orange-100 bg-white p-6">
        {step === 0 && (
          <>
            <label className="text-sm font-semibold">Full name
              <input {...register('full_name')} className="mt-2 w-full rounded-lg border px-3 py-3" />
              {errors.full_name && <span className="block text-red-600">{errors.full_name.message}</span>}
            </label>
            <label className="text-sm font-semibold">Date of birth
              <input type="date" {...register('date_of_birth')} className="mt-2 w-full rounded-lg border px-3 py-3" />
            </label>
            <label className="text-sm font-semibold">Gender
              <select {...register('gender')} className="mt-2 w-full rounded-lg border px-3 py-3">
                <option value="">Choose</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="non_binary">Non-binary</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_disclose">Prefer not to disclose</option>
              </select>
            </label>
            <label className="text-sm font-semibold">Marital status
              <input {...register('marital_status')} className="mt-2 w-full rounded-lg border px-3 py-3" />
            </label>
          </>
        )}
        {step > 0 && <p className="text-gray-600">This section is ready for your {steps[step].toLowerCase()} details. Save basic details first.</p>}
        <div className="flex justify-between">
          <button type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} className="rounded-lg border px-4 py-2">Back</button>
          {step < steps.length - 1
            ? <button type="button" onClick={() => setStep((value) => Math.min(steps.length - 1, value + 1))} className="rounded-lg bg-brand-700 px-4 py-2 text-white">Continue</button>
            : <button type="submit" className="rounded-lg bg-brand-700 px-4 py-2 text-white">Save profile</button>}
        </div>
        {message && <p className="rounded-lg bg-brand-50 p-3 text-sm">{message}</p>}
      </form>
    </main>
  );
}
