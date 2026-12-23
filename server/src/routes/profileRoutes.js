import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { profileSchema } from '../validations/profile.js';
import { getProfileForUser, upsertOwnProfile } from '../services/profileService.js';

export const profileRoutes = Router();
profileRoutes.use(requireAuth);

profileRoutes.get('/me', async (req, res, next) => {
  try {
    res.json(await getProfileForUser(req.accessToken, req.user.id));
  } catch (error) {
    next(error);
  }
});

profileRoutes.put('/me', validateBody(profileSchema), async (req, res, next) => {
  try {
    res.json(await upsertOwnProfile(req.accessToken, req.user.id, req.validatedBody));
  } catch (error) {
    next(error);
  }
});

profileRoutes.post('/me/submit', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const { data: current, error: lookupError } = await client
      .from('profiles')
      .select('id,verification_status,completion_percent')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!current) return res.status(404).json({ error: 'Save your profile before submitting it for review' });
    if (current.verification_status === 'pending') {
      return res.status(409).json({ error: 'Your profile is already awaiting review' });
    }

    const { data, error } = await client
      .from('profiles')
      .update({ verification_status: 'pending' })
      .eq('id', current.id)
      .select('id,verification_status,completion_percent')
      .single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});
