import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createUserClient } from '../services/profileService.js';
import { attachPublicProfilePhotos } from '../services/publicProfileService.js';

export const socialRoutes = Router();
socialRoutes.use(requireAuth);

const profileIdSchema = z.object({ profile_id: z.string().uuid() }).strict();

async function ownProfileId(client, userId) {
  const { data, error } = await client.from('profiles').select('id').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) throw Object.assign(new Error('Create your profile before using this feature'), { statusCode: 404 });
  return data.id;
}

socialRoutes.post('/shortlists', validateBody(profileIdSchema), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const ownId = await ownProfileId(client, req.user.id);
    const { data, error } = await client.from('shortlists').insert({
      profile_id: ownId,
      shortlisted_profile_id: req.validatedBody.profile_id
    }).select('*').single();
    if (error?.code === '23505') return res.status(409).json({ error: 'Profile is already in your shortlist' });
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

socialRoutes.get('/shortlists', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const ownId = await ownProfileId(client, req.user.id);
    const { data, error } = await client.from('shortlists').select('*').eq('profile_id', ownId);
    if (error) throw error;
    const profileIds = (data || []).map((item) => item.shortlisted_profile_id);
    const { data: profiles, error: profilesError } = profileIds.length
      ? await client.from('public_profile_cards').select('*').in('id', profileIds)
      : { data: [], error: null };
    if (profilesError) throw profilesError;
    const visibleProfiles = await attachPublicProfilePhotos(profiles || []);
    const byId = new Map(visibleProfiles.map((profile) => [profile.id, profile]));
    res.json((data || []).map((item) => ({
      ...item,
      profile: byId.get(item.shortlisted_profile_id) || null
    })));
  } catch (error) {
    next(error);
  }
});

socialRoutes.delete('/shortlists/:id', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const ownId = await ownProfileId(client, req.user.id);
    const { error } = await client
      .from('shortlists')
      .delete()
      .eq('id', req.params.id)
      .eq('profile_id', ownId);
    if (error) throw error;
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

socialRoutes.get('/recently-viewed', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const { data: own, error: ownError } = await client.from('profiles')
      .select('id')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (ownError) throw ownError;
    if (!own) return res.json([]);
    const { data: views, error } = await client
      .from('profile_views')
      .select('id,viewed_profile_id,viewed_at')
      .eq('viewer_profile_id', own.id)
      .order('viewed_at', { ascending: false })
      .limit(30);
    if (error) throw error;

    const profileIds = [...new Set((views || []).map((item) => item.viewed_profile_id))];
    const { data: profiles, error: profilesError } = profileIds.length
      ? await client.from('public_profile_cards').select('*').in('id', profileIds)
      : { data: [], error: null };
    if (profilesError) throw profilesError;
    const visibleProfiles = await attachPublicProfilePhotos(profiles || []);
    const byId = new Map(visibleProfiles.map((profile) => [profile.id, profile]));
    res.json((views || []).map((item) => ({
      ...item,
      profile: byId.get(item.viewed_profile_id) || null
    })));
  } catch (error) {
    next(error);
  }
});

socialRoutes.get('/recommendations', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const { data: own, error: ownError } = await client.from('profiles')
      .select('id,gender')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (ownError) throw ownError;
    if (!own) return res.json([]);

    const { data: preferences, error: preferencesError } = await client.from('partner_preferences')
      .select('min_age,max_age,education,occupation,locations,languages,religions,communities')
      .eq('profile_id', own.id)
      .maybeSingle();
    if (preferencesError) throw preferencesError;

    let query = client.from('public_profile_cards').select('*').neq('id', own.id).limit(30);
    if (own.gender === 'female') query = query.eq('gender', 'male');
    else if (own.gender === 'male') query = query.eq('gender', 'female');
    if (preferences?.min_age) query = query.gte('age', preferences.min_age);
    if (preferences?.max_age) query = query.lte('age', preferences.max_age);
    if (preferences?.education?.length) query = query.in('education', preferences.education);
    if (preferences?.occupation?.length) query = query.in('occupation', preferences.occupation);
    if (preferences?.locations?.length) query = query.in('work_location', preferences.locations);
    if (preferences?.languages?.length) query = query.in('mother_tongue', preferences.languages);
    if (preferences?.religions?.length) query = query.in('religion', preferences.religions);
    if (preferences?.communities?.length) query = query.in('community', preferences.communities);

    const { data, error } = await query.order('age', { ascending: true });
    if (error) throw error;
    res.json(await attachPublicProfilePhotos(data || []));
  } catch (error) {
    next(error);
  }
});

socialRoutes.patch('/privacy', validateBody(z.object({
  visibility: z.enum(['private', 'registered_users', 'public']).optional(),
  show_religion: z.boolean().optional(),
  show_cultural_details: z.boolean().optional(),
  photo_visibility: z.boolean().optional()
}).strict().refine((value) => Object.keys(value).length > 0)), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const ownId = await ownProfileId(client, req.user.id);
    const { data, error } = await client
      .from('profiles')
      .update(req.validatedBody)
      .eq('id', ownId)
      .select('visibility,show_religion,show_cultural_details,photo_visibility')
      .single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

socialRoutes.get('/privacy', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const { data: own, error: ownError } = await client.from('profiles')
      .select('id')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (ownError) throw ownError;
    if (!own) return res.json({
      visibility: 'registered_users',
      show_religion: true,
      show_cultural_details: false,
      photo_visibility: false
    });
    const { data, error } = await client
      .from('profiles')
      .select('visibility,show_religion,show_cultural_details,photo_visibility')
      .eq('id', own.id)
      .single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

socialRoutes.get('/account-requests', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const { data: own, error: ownError } = await client.from('profiles')
      .select('id')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (ownError) throw ownError;
    if (!own) return res.json([]);
    const { data, error } = await client.from('account_requests')
      .select('id,request_type,status,reason,created_at')
      .eq('profile_id', own.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

socialRoutes.post('/account-requests', validateBody(z.object({
  request_type: z.enum(['deactivation', 'deletion']),
  reason: z.string().trim().max(1000).optional()
}).strict()), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const ownId = await ownProfileId(client, req.user.id);
    const { data, error } = await client.from('account_requests').insert({
      profile_id: ownId,
      request_type: req.validatedBody.request_type,
      reason: req.validatedBody.reason
    }).select('id,request_type,status,created_at').single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

socialRoutes.post('/blocks', validateBody(profileIdSchema.extend({
  reason: z.string().trim().max(500).optional()
}).strict()), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const ownId = await ownProfileId(client, req.user.id);
    const { data, error } = await client.from('blocked_users').insert({
      blocker_profile_id: ownId,
      blocked_profile_id: req.validatedBody.profile_id,
      reason: req.validatedBody.reason
    }).select('*').single();
    if (error?.code === '23505') return res.status(409).json({ error: 'Profile is already blocked' });
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

socialRoutes.post('/reports', validateBody(profileIdSchema.extend({
  reason: z.string().trim().min(3).max(500),
  details: z.string().trim().max(2000).optional()
}).strict()), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const ownId = await ownProfileId(client, req.user.id);
    const { data, error } = await client.from('reported_profiles').insert({
      reporter_profile_id: ownId,
      reported_profile_id: req.validatedBody.profile_id,
      reason: req.validatedBody.reason,
      details: req.validatedBody.details
    }).select('*').single();
    if (error?.code === '23505') return res.status(409).json({ error: 'You already have a pending report for this profile' });
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});
