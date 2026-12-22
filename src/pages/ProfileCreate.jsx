import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../services/supabase.js';

const profileSchema = z.object({
  full_name: z.string().min(2).max(100),
  date_of_birth: z.string().min(10),
  gender: z.enum(['female', 'male', 'other']),
  marital_status: z.string().min(1),
  height_cm: z.coerce.number().optional(),
  mother_tongue: z.string().optional(),
  profile_created_by: z.string().optional()
});

const steps = ['Basic', 'Personal', 'Family', 'Culture', 'Preferences', 'Photos'];

function ProfilePhotoUpload({ session }) {
  const [file, setFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [localPreview, setLocalPreview] = useState('');
  const [status, setStatus] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const savedPhotoPath = session?.user?.user_metadata?.profile_photo_path;

  useEffect(() => {
    let active = true;

    async function loadSavedPhoto() {
      if (!savedPhotoPath || !supabase) {
        setPhotoUrl('');
        return;
      }

      try {
        const { data, error } = await supabase.storage
          .from('profile-photos')
          .createSignedUrl(savedPhotoPath, 3600);
        if (!active) return;
        if (error) {
          setStatus({ type: 'error', text: `Unable to load your saved photo: ${error.message}` });
          return;
        }
        setPhotoUrl(data.signedUrl);
      } catch (error) {
        if (active) {
          setStatus({
            type: 'error',
            text: error instanceof Error ? error.message : 'Unable to load your saved photo.'
          });
        }
      }
    }

    void loadSavedPhoto();
    return () => {
      active = false;
    };
  }, [savedPhotoPath]);

  useEffect(() => {
    if (!localPreview) return undefined;
    return () => URL.revokeObjectURL(localPreview);
  }, [localPreview]);

  function choosePhoto(event) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    setStatus(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selectedFile.type)) {
      setFile(null);
      setLocalPreview('');
      event.target.value = '';
      setStatus({ type: 'error', text: 'Choose a JPG, PNG, or WebP image.' });
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setFile(null);
      setLocalPreview('');
      event.target.value = '';
      setStatus({ type: 'error', text: 'The photo must be 5 MB or smaller.' });
      return;
    }

    const previewUrl = URL.createObjectURL(selectedFile);
    setFile(selectedFile);
    setLocalPreview(previewUrl);
  }

  async function uploadPhoto() {
    if (!file || !session?.user?.id || !supabase) {
      setStatus({ type: 'error', text: 'Sign in to upload a profile photo.' });
      return;
    }

    setIsUploading(true);
    setStatus(null);
    const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
    const path = `${session.user.id}/${window.crypto.randomUUID()}.${extension}`;
    const previousPath = savedPhotoPath;
    const bucket = supabase.storage.from('profile-photos');

    try {
      const { error: uploadError } = await bucket.upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false
      });
      if (uploadError) {
        setStatus({ type: 'error', text: `Photo upload failed: ${uploadError.message}` });
        return;
      }

      const { error: metadataError } = await supabase.auth.updateUser({
        data: { profile_photo_path: path }
      });
      if (metadataError) {
        const { error: cleanupError } = await bucket.remove([path]);
        const cleanupMessage = cleanupError ? ` The uploaded file could not be removed: ${cleanupError.message}` : '';
        setStatus({ type: 'error', text: `Could not save the photo to your account: ${metadataError.message}.${cleanupMessage}` });
        return;
      }

      let cleanupWarning = '';
      if (previousPath && previousPath !== path && previousPath.startsWith(`${session.user.id}/`)) {
        const { error: removeError } = await bucket.remove([previousPath]);
        if (removeError) {
          cleanupWarning = `Your new photo is saved, but the previous photo could not be removed: ${removeError.message}`;
        }
      }

      const { data, error: signedUrlError } = await bucket.createSignedUrl(path, 3600);
      if (signedUrlError) {
        setPhotoUrl(localPreview);
        setFile(null);
        setStatus({ type: 'error', text: `Your photo was uploaded, but its preview could not be loaded: ${signedUrlError.message}${cleanupWarning ? ` ${cleanupWarning}` : ''}` });
        return;
      }

      setPhotoUrl(data.signedUrl);
      setFile(null);
      setLocalPreview('');
      setStatus(cleanupWarning
        ? { type: 'error', text: cleanupWarning }
        : { type: 'success', text: 'Profile photo uploaded. It remains private by default.' });
    } catch (error) {
      setStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Photo upload failed. Please try again.'
      });
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <section className="rounded-xl border border-[#E5E4E2] p-5" aria-labelledby="profile-photo-heading">
      <h2 id="profile-photo-heading" className="text-xl font-semibold text-[#2E211A]">Add a profile photo</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#51443D]">
        Upload after verifying your email and signing in. Photos are stored in the private profile-photo bucket and are not public.
      </p>
      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex h-64 w-48 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E4E2] bg-[#F7F5F3] text-center text-sm text-[#62554D]">
          {localPreview || photoUrl
            ? <img src={localPreview || photoUrl} alt="Profile photo preview" className="h-full w-full object-cover" />
            : <span className="px-4">Your photo preview will appear here.</span>}
        </div>
        <div className="w-full max-w-md">
          <label className="block text-sm font-semibold text-[#2E211A]" htmlFor="profile-photo">
            Choose a photo
            <input
              id="profile-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={choosePhoto}
              className="mt-2 block w-full rounded-lg border border-[#CBC6C1] bg-white p-3 text-sm"
            />
          </label>
          <p className="mt-2 text-xs leading-5 text-[#62554D]">JPG, PNG, or WebP · maximum 5 MB.</p>
          <button
            type="button"
            onClick={uploadPhoto}
            disabled={!file || isUploading}
            className="mt-4 min-h-11 rounded-lg bg-[#6F4E37] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#523923] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUploading ? 'Uploading…' : 'Upload photo'}
          </button>
          {status && (
            <p role={status.type === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-lg p-3 text-sm ${status.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-[#F1EDF6] text-[#3F334B]'}`}>
              {status.text}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default function ProfileCreate() {
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const { session } = useAuth();
  const userMetadata = session?.user?.user_metadata ?? {};
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: userMetadata.full_name ?? '',
      date_of_birth: userMetadata.date_of_birth ?? '',
      gender: userMetadata.gender ?? '',
      marital_status: userMetadata.marital_status ?? ''
    }
  });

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
                <option value="other">Other</option>
              </select>
            </label>
            <label className="text-sm font-semibold">Marital status
              <input {...register('marital_status')} className="mt-2 w-full rounded-lg border px-3 py-3" />
            </label>
          </>
        )}
        {step > 0 && step < steps.length - 1 && <p className="text-gray-600">This section is ready for your {steps[step].toLowerCase()} details. Save basic details first.</p>}
        {step === steps.length - 1 && <ProfilePhotoUpload session={session} />}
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
