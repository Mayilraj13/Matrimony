import { supabaseAdmin } from '../config/supabase.js';

export async function attachPublicProfilePhotos(profiles) {
  return Promise.all((profiles || []).map(async (profile) => {
    if (!profile.has_photo) return profile;
    if (!supabaseAdmin) {
      throw Object.assign(new Error('Server storage role is not configured for profile photos'), { statusCode: 503 });
    }

    const { data: photo, error: photoError } = await supabaseAdmin.from('profile_photos')
      .select('storage_path')
      .eq('profile_id', profile.id)
      .eq('is_primary', true)
      .eq('is_approved', true)
      .maybeSingle();
    if (photoError) throw photoError;
    if (!photo) return { ...profile, has_photo: false };

    const { data, error } = await supabaseAdmin.storage
      .from('profile-photos')
      .createSignedUrl(photo.storage_path, 120);
    if (error) throw error;
    return { ...profile, photo_url: data.signedUrl };
  }));
}
