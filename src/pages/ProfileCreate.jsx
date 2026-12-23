import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../services/supabase.js';

const text = (max = 200) => z.string().trim().max(max);
const ageValue = z.preprocess(
  (value) => value === '' || value === undefined ? undefined : Number(value),
  z.number().int().min(18).max(100).optional()
);
const listValue = z.string().max(500);

const profileSchema = z.object({
  full_name: z.string().min(2).max(100),
  date_of_birth: z.string().date(),
  gender: z.enum(['female', 'male', 'non_binary', 'other', 'prefer_not_to_disclose']),
  marital_status: z.string().min(1).max(50),
  height_cm: z.preprocess((value) => value === '' || value === undefined ? undefined : Number(value), z.number().int().min(100).max(250).optional()),
  mother_tongue: text(100),
  profile_created_by: text(100),
  public_display_name: text(80),
  public_intro: text(500),
  visibility: z.enum(['private', 'registered_users', 'public']),
  show_religion: z.boolean(),
  show_cultural_details: z.boolean(),
  photo_visibility: z.boolean(),
  personal_details: z.object({
    education: text(),
    qualification: text(),
    occupation: text(),
    company: text(),
    work_location: text(),
    annual_income: text(100),
    country: text(100),
    state: text(100),
    city: text(100),
    languages_known: listValue
  }),
  family_details: z.object({
    father_details: text(500),
    mother_details: text(500),
    siblings: text(500),
    family_type: text(100),
    family_values: text(300),
    family_location: text(200),
    additional_information: text(1000)
  }),
  cultural_details: z.object({
    religion: text(100),
    community: text(100),
    caste: text(100),
    gothram: text(100),
    star: text(100),
    rasi: text(100),
    lagnam: text(100),
    family_deity: text(100)
  }),
  horoscope_details: z.object({
    horoscope_details: text(2000),
    is_visible: z.boolean()
  }),
  partner_preferences: z.object({
    min_age: ageValue,
    max_age: ageValue,
    education: listValue,
    occupation: listValue,
    locations: listValue,
    languages: listValue,
    religions: listValue,
    communities: listValue
  })
});

const steps = ['Basic', 'Personal', 'Family', 'Culture', 'Preferences', 'Photos'];
const emptyProfile = {
  full_name: '',
  date_of_birth: '',
  gender: '',
  marital_status: '',
  height_cm: '',
  mother_tongue: '',
  profile_created_by: '',
  public_display_name: '',
  public_intro: '',
  visibility: 'registered_users',
  show_religion: true,
  show_cultural_details: false,
  photo_visibility: false,
  personal_details: {
    education: '', qualification: '', occupation: '', company: '', work_location: '',
    annual_income: '', country: '', state: '', city: '', languages_known: ''
  },
  family_details: {
    father_details: '', mother_details: '', siblings: '', family_type: '',
    family_values: '', family_location: '', additional_information: ''
  },
  cultural_details: {
    religion: '', community: '', caste: '', gothram: '', star: '',
    rasi: '', lagnam: '', family_deity: ''
  },
  horoscope_details: { horoscope_details: '', is_visible: false },
  partner_preferences: {
    min_age: '', max_age: '', education: '', occupation: '', locations: '',
    languages: '', religions: '', communities: ''
  }
};

function ProfilePhotoUpload({ session }) {
  const [file, setFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState('');
  const [localPreview, setLocalPreview] = useState('');
  const [status, setStatus] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [savedPhotoPath, setSavedPhotoPath] = useState('');

  useEffect(() => {
    let active = true;

    async function loadSavedPhoto() {
      if (!session?.user?.id || !supabase) {
        setPhotoUrl('');
        return;
      }

      try {
        const { data: profile, error: profileError } = await supabase.from('profiles')
          .select('id')
          .eq('user_id', session.user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (!profile) {
          setPhotoUrl('');
          return;
        }
        const { data: photo, error: photoError } = await supabase.from('profile_photos')
          .select('storage_path')
          .eq('profile_id', profile.id)
          .eq('is_primary', true)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (photoError) throw photoError;
        if (!photo) {
          setPhotoUrl('');
          setSavedPhotoPath('');
          return;
        }
        setSavedPhotoPath(photo.storage_path);
        const { data, error } = await supabase.storage
          .from('profile-photos')
          .createSignedUrl(photo.storage_path, 3600);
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
  }, [session?.user?.id]);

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
    const bucket = supabase.storage.from('profile-photos');

    try {
      const { data: profile, error: profileError } = await supabase.from('profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        setStatus({ type: 'error', text: 'Save your profile before uploading a photo.' });
        return;
      }

      const { data: previousPhotos, error: previousPhotosError } = await supabase.from('profile_photos')
        .select('id,storage_path,is_primary')
        .eq('profile_id', profile.id);
      if (previousPhotosError) throw previousPhotosError;

      const { error: uploadError } = await bucket.upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false
      });
      if (uploadError) {
        setStatus({ type: 'error', text: `Photo upload failed: ${uploadError.message}` });
        return;
      }

      const { error: unprimaryError } = await supabase.from('profile_photos')
        .update({ is_primary: false })
        .eq('profile_id', profile.id);
      if (unprimaryError) {
        const { error: cleanupError } = await bucket.remove([path]);
        const cleanupMessage = cleanupError ? ` Uploaded file cleanup failed: ${cleanupError.message}` : '';
        setStatus({ type: 'error', text: `Could not update existing photo records: ${unprimaryError.message}.${cleanupMessage}` });
        return;
      }

      const { error: insertError } = await supabase.from('profile_photos').insert({
        profile_id: profile.id,
        storage_path: path,
        is_primary: true
      });
      if (insertError) {
        const previousPrimaryIds = (previousPhotos || []).filter((photo) => photo.is_primary).map((photo) => photo.id);
        let restoreMessage = '';
        if (previousPrimaryIds.length) {
          const { error: restoreError } = await supabase.from('profile_photos')
            .update({ is_primary: true })
            .in('id', previousPrimaryIds);
          if (restoreError) restoreMessage = ` Previous photo state could not be restored: ${restoreError.message}`;
        }
        const { error: cleanupError } = await bucket.remove([path]);
        const cleanupMessage = cleanupError ? ` Uploaded file cleanup failed: ${cleanupError.message}` : '';
        setStatus({ type: 'error', text: `Could not save photo metadata: ${insertError.message}.${restoreMessage}${cleanupMessage}` });
        return;
      }

      const oldPaths = (previousPhotos || []).map((photo) => photo.storage_path).filter((oldPath) => oldPath !== path);
      if (oldPaths.length) {
        const { error: deleteMetadataError } = await supabase.from('profile_photos')
          .delete()
          .eq('profile_id', profile.id)
          .neq('storage_path', path);
        if (deleteMetadataError) {
          setStatus({ type: 'error', text: `Photo saved, but old photo records could not be removed: ${deleteMetadataError.message}` });
          return;
        }
        const { error: removeError } = await bucket.remove(oldPaths);
        if (removeError) {
          setStatus({ type: 'error', text: `Photo saved, but previous files could not be removed: ${removeError.message}` });
          return;
        }
      }

      const { data, error: signedUrlError } = await bucket.createSignedUrl(path, 3600);
      if (signedUrlError) {
        setPhotoUrl(localPreview);
        setFile(null);
        setStatus({ type: 'error', text: `Your photo was uploaded, but its preview could not be loaded: ${signedUrlError.message}` });
        return;
      }

      setPhotoUrl(data.signedUrl);
      setSavedPhotoPath(path);
      setFile(null);
      setLocalPreview('');
      setStatus({ type: 'success', text: 'Photo uploaded for approval. It remains private until approved and enabled in privacy settings.' });
    } catch (error) {
      setStatus({
        type: 'error',
        text: error instanceof Error ? error.message : 'Photo upload failed. Please try again.'
      });
    } finally {
      setIsUploading(false);
    }
  }

  async function deletePhoto() {
    if (!savedPhotoPath || !supabase || !session?.user?.id) return;
    setIsUploading(true);
    setStatus(null);
    try {
      const { data: profile, error: profileError } = await supabase.from('profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) throw new Error('Profile not found.');
      const { error: removeError } = await supabase.storage.from('profile-photos').remove([savedPhotoPath]);
      if (removeError) throw removeError;
      const { error: rowError } = await supabase.from('profile_photos')
        .delete()
        .eq('profile_id', profile.id)
        .eq('storage_path', savedPhotoPath);
      if (rowError) throw rowError;
      setSavedPhotoPath('');
      setPhotoUrl('');
      setStatus({ type: 'success', text: 'Profile photo deleted.' });
    } catch (error) {
      setStatus({ type: 'error', text: error instanceof Error ? error.message : 'Unable to delete profile photo.' });
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <section className="rounded-xl border border-[#FAF6F0] p-5" aria-labelledby="profile-photo-heading">
      <h2 id="profile-photo-heading" className="text-xl font-semibold text-[#4B111A]">Add a profile photo</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6B1D2A]">
        Upload after verifying your email and signing in. Photos are stored in the private profile-photo bucket and are not public.
      </p>
      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex h-64 w-48 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#FAF6F0] bg-[#FAF6F0] text-center text-sm text-[#6B1D2A]">
          {localPreview || photoUrl
            ? <img src={localPreview || photoUrl} alt="Profile photo preview" className="h-full w-full object-cover" />
            : <span className="px-4">Your photo preview will appear here.</span>}
        </div>
        <div className="w-full max-w-md">
          <label className="block text-sm font-semibold text-[#4B111A]" htmlFor="profile-photo">
            Choose a photo
            <input
              id="profile-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={choosePhoto}
              className="mt-2 block w-full rounded-lg border border-[#C5A059] bg-white p-3 text-sm"
            />
          </label>
          <p className="mt-2 text-xs leading-5 text-[#6B1D2A]">JPG, PNG, or WebP · maximum 5 MB.</p>
          <button
            type="button"
            onClick={uploadPhoto}
            disabled={!file || isUploading}
            className="mt-4 min-h-11 rounded-lg bg-[#6B1D2A] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#4B111A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUploading ? 'Uploading…' : 'Upload photo'}
          </button>
          {savedPhotoPath && <button type="button" onClick={deletePhoto} disabled={isUploading} className="ml-3 mt-4 min-h-11 rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700">Delete photo</button>}
          {status && (
            <p role={status.type === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-lg p-3 text-sm ${status.type === 'error' ? 'bg-red-50 text-red-800' : 'bg-[#FAF6F0] text-[#6B1D2A]'}`}>
              {status.text}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function ProfileDocumentUpload({ session }) {
  const [file, setFile] = useState(null);
  const [documentType, setDocumentType] = useState('biodata');
  const [documents, setDocuments] = useState([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const loadDocuments = async () => {
    if (!session?.user?.id || !supabase) return;
    const { data: profile, error: profileError } = await supabase.from('profiles')
      .select('id')
      .eq('user_id', session.user.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!profile) return;
    const { data, error } = await supabase.from('profile_documents')
      .select('id,document_type,storage_path,created_at')
      .eq('profile_id', profile.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    setDocuments(data || []);
  };

  useEffect(() => {
    let active = true;
    loadDocuments().catch((error) => {
      if (active) setStatus(error.message);
    });
    return () => { active = false; };
  }, [session?.user?.id]);

  async function uploadDocument(event) {
    event.preventDefault();
    if (!file || !supabase || !session?.user?.id) return;
    setBusy(true);
    setStatus('');
    const extension = file.name.split('.').pop()?.toLowerCase();
    const path = `${session.user.id}/${window.crypto.randomUUID()}.${extension}`;
    try {
      const { data: profile, error: profileError } = await supabase.from('profiles')
        .select('id')
        .eq('user_id', session.user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) throw new Error('Save your profile before uploading documents.');
      const { error: uploadError } = await supabase.storage.from('profile-documents').upload(path, file, {
        contentType: file.type,
        upsert: false
      });
      if (uploadError) throw uploadError;
      const { error: insertError } = await supabase.from('profile_documents').insert({
        profile_id: profile.id,
        document_type: documentType,
        storage_path: path,
        visibility: 'private'
      });
      if (insertError) {
        const { error: cleanupError } = await supabase.storage.from('profile-documents').remove([path]);
        const cleanupMessage = cleanupError ? ` File cleanup failed: ${cleanupError.message}` : '';
        throw new Error(`Could not save document record: ${insertError.message}.${cleanupMessage}`);
      }
      setFile(null);
      await loadDocuments();
      setStatus('Private document uploaded.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to upload document.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteDocument(document) {
    setBusy(true);
    setStatus('');
    try {
      const { error: removeError } = await supabase.storage.from('profile-documents').remove([document.storage_path]);
      if (removeError) throw removeError;
      const { error } = await supabase.from('profile_documents').delete().eq('id', document.id);
      if (error) throw error;
      setDocuments((current) => current.filter((item) => item.id !== document.id));
      setStatus('Private document deleted.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Unable to delete document.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-5 rounded-xl border border-orange-200 p-5">
      <h2 className="text-xl font-semibold text-brand-900">Private documents</h2>
      <p className="mt-2 text-sm text-gray-700">Documents are private to you and authorized administrators. Maximum file size is 10 MB.</p>
      <form onSubmit={uploadDocument} className="mt-4 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
        <select value={documentType} onChange={(event) => setDocumentType(event.target.value)} className="rounded-lg border border-orange-200 px-3 py-2">
          <option value="biodata">Biodata</option><option value="horoscope">Horoscope</option><option value="identity">Identity</option><option value="other">Other</option>
        </select>
        <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => {
          const selected = event.target.files?.[0];
          setStatus('');
          if (selected && !['application/pdf', 'image/jpeg', 'image/png'].includes(selected.type)) {
            setFile(null);
            setStatus('Choose a PDF, JPG, or PNG document.');
            event.target.value = '';
          } else if (selected && selected.size > 10 * 1024 * 1024) {
            setFile(null);
            setStatus('The document must be 10 MB or smaller.');
            event.target.value = '';
          } else {
            setFile(selected || null);
          }
        }} className="rounded-lg border border-orange-200 p-2" />
        <button disabled={!file || busy} className="rounded-lg bg-brand-700 px-4 py-2 text-white disabled:opacity-50">{busy ? 'Working…' : 'Upload'}</button>
      </form>
      {documents.length > 0 && <ul className="mt-4 divide-y divide-orange-100">{documents.map((document) => (
        <li key={document.id} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span>{document.document_type} · {new Date(document.created_at).toLocaleDateString()}</span>
          <button type="button" disabled={busy} onClick={() => deleteDocument(document)} className="font-semibold text-red-700 underline">Delete</button>
        </li>
      ))}</ul>}
      {status && <p role="status" className="mt-3 text-sm text-brand-800">{status}</p>}
    </section>
  );
}

export default function ProfileCreate() {
  const [step, setStep] = useState(0);
  const [message, setMessage] = useState('');
  const [profileStatus, setProfileStatus] = useState('unverified');
  const [moderationReason, setModerationReason] = useState('');
  const { session } = useAuth();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: emptyProfile
  });

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const response = await fetch('/api/profiles/me', {
          headers: { Authorization: `Bearer ${session?.access_token}` }
        });
        const profile = await response.json();
        if (!response.ok) throw new Error(profile.error || 'Unable to load your profile.');
        if (!active || !profile) return;
        setProfileStatus(profile.verification_status);
        setModerationReason(profile.moderation_reason || '');
        const preferences = profile.partner_preferences || {};
        reset({
          ...emptyProfile,
          ...profile,
          personal_details: {
            ...emptyProfile.personal_details,
            ...profile.personal_details,
            languages_known: (profile.personal_details?.languages_known || []).join(', ')
          },
          family_details: { ...emptyProfile.family_details, ...profile.family_details },
          cultural_details: { ...emptyProfile.cultural_details, ...profile.cultural_details },
          horoscope_details: { ...emptyProfile.horoscope_details, ...profile.horoscope_details },
          partner_preferences: {
            ...emptyProfile.partner_preferences,
            ...preferences,
            education: (preferences.education || []).join(', '),
            occupation: (preferences.occupation || []).join(', '),
            locations: (preferences.locations || []).join(', '),
            languages: (preferences.languages || []).join(', '),
            religions: (preferences.religions || []).join(', '),
            communities: (preferences.communities || []).join(', ')
          }
        });
      } catch (requestError) {
        if (active) setMessage(requestError.message);
      }
    }
    if (session) loadProfile();
    return () => { active = false; };
  }, [session?.user?.id, reset]);

  async function save(values) {
    setMessage('');
    const asList = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);
    const payload = {
      ...values,
      personal_details: {
        ...values.personal_details,
        languages_known: asList(values.personal_details.languages_known)
      },
      partner_preferences: Object.fromEntries(
        Object.entries(values.partner_preferences).map(([key, value]) => [
          key,
          ['education', 'occupation', 'locations', 'languages', 'religions', 'communities'].includes(key)
            ? asList(value)
            : value
        ])
      )
    };
    try {
      const response = await fetch('/api/profiles/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`
        },
        body: JSON.stringify(payload)
      });
      const body = await response.json();
      if (!response.ok) {
        setMessage(body.error || 'Unable to save profile.');
        return false;
      }
      setMessage('Profile saved.');
      setProfileStatus(body.verification_status);
      setModerationReason(body.moderation_reason || '');
      return true;
    } catch (requestError) {
      setMessage(requestError.message || 'Unable to save profile.');
      return false;
    }
  }

  async function submitForReview(values) {
    if (!await save(values)) return;
    try {
      const response = await fetch('/api/profiles/me/submit', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session?.access_token}` }
      });
      const result = await response.json();
      if (!response.ok && response.status !== 409) {
        setMessage(result.error || 'Unable to submit profile for review.');
        return;
      }
      setMessage(response.status === 409
        ? 'Your profile is already awaiting review.'
        : 'Profile submitted for administrator review.');
    } catch (requestError) {
      setMessage(requestError.message || 'Unable to submit profile for review.');
    }
  }

  const field = (label, name, type = 'text', placeholder = '') => (
    <label key={name} className="block text-sm font-semibold text-brand-900">
      {label}
      <input type={type} placeholder={placeholder} {...register(name)} className="mt-2 w-full rounded-lg border border-orange-200 px-3 py-3 font-normal" />
    </label>
  );
  const listField = (label, name) => field(`${label} (comma separated)`, name, 'text', 'Example: item one, item two');

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">My profile</h1>
      <p className="mt-2 text-sm text-gray-700">Personal, family, and horoscope information is private to you and authorized administrators.</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF6F0] p-4">
        <p className="text-sm text-brand-900">Profile status: <strong>{profileStatus === 'verified' ? 'Approved' : profileStatus}</strong>{moderationReason ? ` — ${moderationReason}` : ''}</p>
        <Link to="/profiles/preview" className="text-sm font-semibold text-brand-800 underline">Preview public profile</Link>
      </div>
      <div className="mt-6 grid grid-cols-6 gap-2" aria-label="Profile creation progress">
        {steps.map((label, index) => (
          <button key={label} type="button" onClick={handleSubmit(async (values) => { if (await save(values)) setStep(index); })}
            className={`rounded px-2 py-2 text-xs ${index === step ? 'bg-brand-700 text-white' : 'bg-orange-100 text-gray-700'}`}>
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit(submitForReview)} className="mt-8 grid gap-5 rounded-2xl border border-orange-200 bg-white p-6">
        {step === 0 && (
          <>
            {field('Full legal name (private)', 'full_name')}
            {field('Date of birth', 'date_of_birth', 'date')}
            <label className="block text-sm font-semibold text-brand-900">Gender
              <select {...register('gender')} className="mt-2 w-full rounded-lg border border-orange-200 px-3 py-3">
                <option value="">Choose</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="non_binary">Non-binary</option>
                <option value="other">Other</option>
                <option value="prefer_not_to_disclose">Prefer not to disclose</option>
              </select>
            </label>
            {field('Marital status', 'marital_status')}
            {field('Height (cm)', 'height_cm', 'number')}
            {field('Mother tongue', 'mother_tongue')}
            {field('Profile created by', 'profile_created_by')}
            {field('Public display name (optional)', 'public_display_name')}
            <label className="block text-sm font-semibold text-brand-900">Short public introduction
              <textarea {...register('public_intro')} rows="3" className="mt-2 w-full rounded-lg border border-orange-200 px-3 py-3 font-normal" />
            </label>
            <p className="text-sm text-gray-700">Your legal name is never shown on public profile cards. Use a display name you are comfortable sharing.</p>
          </>
        )}
        {step === 1 && (
          <>
            <h2 className="text-xl font-bold text-brand-900">Education and career</h2>
            {field('Education', 'personal_details.education')}
            {field('Qualification', 'personal_details.qualification')}
            {field('Occupation', 'personal_details.occupation')}
            {field('Company', 'personal_details.company')}
            {field('Job location', 'personal_details.work_location')}
            {field('Annual income (optional)', 'personal_details.annual_income')}
            {field('Country', 'personal_details.country')}
            {field('State or region', 'personal_details.state')}
            {field('City', 'personal_details.city')}
            {listField('Languages known', 'personal_details.languages_known')}
          </>
        )}
        {step === 2 && (
          <>
            <h2 className="text-xl font-bold text-brand-900">Family details (private)</h2>
            {field('Father details', 'family_details.father_details')}
            {field('Mother details', 'family_details.mother_details')}
            {field('Siblings', 'family_details.siblings')}
            {field('Family type', 'family_details.family_type')}
            {field('Family values', 'family_details.family_values')}
            {field('Family location', 'family_details.family_location')}
            <label className="block text-sm font-semibold text-brand-900">Additional private information
              <textarea {...register('family_details.additional_information')} rows="3" className="mt-2 w-full rounded-lg border border-orange-200 px-3 py-3 font-normal" />
            </label>
          </>
        )}
        {step === 3 && (
          <>
            <h2 className="text-xl font-bold text-brand-900">Culture and horoscope</h2>
            {field('Religion', 'cultural_details.religion')}
            {field('Community', 'cultural_details.community')}
            {field('Caste (optional)', 'cultural_details.caste')}
            {field('Gothram', 'cultural_details.gothram')}
            {field('Rasi', 'cultural_details.rasi')}
            {field('Star', 'cultural_details.star')}
            {field('Lagnam', 'cultural_details.lagnam')}
            {field('Family deity', 'cultural_details.family_deity')}
            <label className="block text-sm font-semibold text-brand-900">Horoscope notes (private)
              <textarea {...register('horoscope_details.horoscope_details')} rows="3" className="mt-2 w-full rounded-lg border border-orange-200 px-3 py-3 font-normal" />
            </label>
          </>
        )}
        {step === 4 && (
          <>
            <h2 className="text-xl font-bold text-brand-900">Partner preferences</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {field('Minimum age', 'partner_preferences.min_age', 'number')}
              {field('Maximum age', 'partner_preferences.max_age', 'number')}
            </div>
            {listField('Preferred education', 'partner_preferences.education')}
            {listField('Preferred occupations', 'partner_preferences.occupation')}
            {listField('Preferred locations', 'partner_preferences.locations')}
            {listField('Preferred languages', 'partner_preferences.languages')}
            {listField('Preferred religions', 'partner_preferences.religions')}
            {listField('Preferred communities', 'partner_preferences.communities')}
          </>
        )}
        {step === steps.length - 1 && <>
          <ProfilePhotoUpload session={session} />
          <ProfileDocumentUpload session={session} />
        </>}
        <div className="flex justify-between">
          <button type="button" onClick={() => setStep((value) => Math.max(0, value - 1))} className="rounded-lg border border-orange-200 px-4 py-2">Back</button>
          {step < steps.length - 1
            ? <button type="button" onClick={handleSubmit(async (values) => { if (await save(values)) setStep((value) => Math.min(steps.length - 1, value + 1)); })} className="rounded-lg bg-brand-700 px-4 py-2 text-white">Save and continue</button>
            : <button type="submit" className="rounded-lg bg-brand-700 px-4 py-2 text-white">Submit for approval</button>}
        </div>
        {errors.full_name && <p role="alert" className="text-sm text-red-700">{errors.full_name.message}</p>}
        {errors.date_of_birth && <p role="alert" className="text-sm text-red-700">Enter a valid date of birth. You must be 18 or older.</p>}
        {errors.marital_status && <p role="alert" className="text-sm text-red-700">Enter your marital status.</p>}
        {message && <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">{message}</p>}
      </form>
    </main>
  );
}
