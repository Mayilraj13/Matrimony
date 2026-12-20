import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createUserClient } from '../services/profileService.js';

export const socialRoutes = Router();
socialRoutes.use(requireAuth);

const profileIdSchema = z.object({ profile_id: z.string().uuid() }).strict();

async function ownProfileId(client, userId) {
  const { data, error } = await client.from('profiles').select('id').eq('user_id', userId).single();
  if (error) throw error;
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
    res.json(data);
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
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});
