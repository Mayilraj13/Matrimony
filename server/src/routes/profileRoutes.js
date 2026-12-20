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
