import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createUserClient } from '../services/profileService.js';

export const interestRoutes = Router();
interestRoutes.use(requireAuth);

const profileIdSchema = z.object({ profile_id: z.string().uuid() }).strict();

interestRoutes.post('/', validateBody(profileIdSchema), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const sender = await client.from('profiles').select('id').eq('user_id', req.user.id).single();
    if (sender.error) throw sender.error;
    const { data, error } = await client.from('interests').insert({
      sender_profile_id: sender.data.id,
      receiver_profile_id: req.validatedBody.profile_id
    }).select('*').single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

interestRoutes.patch('/:id', validateBody(z.object({
  status: z.enum(['accepted', 'rejected'])
}).strict()), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const { data, error } = await client
      .from('interests')
      .update({ status: req.validatedBody.status })
      .eq('id', req.params.id)
      .select('*')
      .single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

interestRoutes.get('/received', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).single();
    if (own.error) throw own.error;
    const { data, error } = await client.from('interests').select('*').eq('receiver_profile_id', own.data.id);
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

interestRoutes.get('/sent', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).single();
    if (own.error) throw own.error;
    const { data, error } = await client.from('interests').select('*').eq('sender_profile_id', own.data.id);
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});
