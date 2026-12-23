import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { createUserClient } from '../services/profileService.js';
import { attachPublicProfilePhotos } from '../services/publicProfileService.js';

export const searchRoutes = Router();
searchRoutes.use(requireAuth);

const searchSchema = z.object({
  min_age: z.coerce.number().int().min(18).max(100).optional(),
  max_age: z.coerce.number().int().min(18).max(100).optional(),
  education: z.string().trim().max(100).optional(),
  occupation: z.string().trim().max(100).optional(),
  location: z.string().trim().max(100).optional(),
  mother_tongue: z.string().trim().max(100).optional(),
  marital_status: z.string().trim().max(100).optional(),
  religion: z.string().trim().max(100).optional(),
  community: z.string().trim().max(100).optional(),
  rasi: z.string().trim().max(100).optional(),
  star: z.string().trim().max(100).optional()
}).strict();

searchRoutes.get('/:id', async (req, res, next) => {
  try {
    if (!z.string().uuid().safeParse(req.params.id).success) {
      return res.status(400).json({ error: 'Invalid profile ID' });
    }
    const client = createUserClient(req.accessToken);
    const { data: profile, error } = await client
      .from('public_profile_cards')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (error) throw error;
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const { data: own, error: ownError } = await client
      .from('profiles')
      .select('id')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (ownError) throw ownError;
    if (own && own.id !== profile.id) {
      const { error: viewError } = await client.from('profile_views').insert({
        viewer_profile_id: own.id,
        viewed_profile_id: profile.id
      });
      if (viewError) throw viewError;
    }

    const [profileWithPhoto] = await attachPublicProfilePhotos([profile]);
    res.json(profileWithPhoto);
  } catch (error) {
    next(error);
  }
});

searchRoutes.get('/', async (req, res, next) => {
  try {
    const parsed = searchSchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid search parameters',
        details: parsed.error.flatten()
      });
    }
    const filters = parsed.data;
    const client = createUserClient(req.accessToken);
    const { data: own, error: ownError } = await client
      .from('profiles')
      .select('id')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (ownError) throw ownError;

    let query = client
      .from('public_profile_cards')
      .select('*')
      .order('age', { ascending: true })
      .limit(50);

    if (own) query = query.neq('id', own.id);
    if (filters.min_age) query = query.gte('age', filters.min_age);
    if (filters.max_age) query = query.lte('age', filters.max_age);
    if (filters.mother_tongue) query = query.ilike('mother_tongue', `%${filters.mother_tongue}%`);
    if (filters.marital_status) query = query.ilike('marital_status', `%${filters.marital_status}%`);
    if (filters.education) query = query.ilike('education', `%${filters.education}%`);
    if (filters.occupation) query = query.ilike('occupation', `%${filters.occupation}%`);
    if (filters.location) query = query.ilike('work_location', `%${filters.location}%`);
    if (filters.religion) query = query.ilike('religion', `%${filters.religion}%`);
    if (filters.community) query = query.ilike('community', `%${filters.community}%`);
    if (filters.rasi) query = query.ilike('rasi', `%${filters.rasi}%`);
    if (filters.star) query = query.ilike('star', `%${filters.star}%`);

    const { data, error } = await query;
    if (error) throw error;
    res.json(await attachPublicProfilePhotos(data || []));
  } catch (error) {
    next(error);
  }
});
