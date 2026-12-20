import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { createUserClient } from '../services/profileService.js';

export const searchRoutes = Router();
searchRoutes.use(requireAuth);

const searchSchema = z.object({
  min_age: z.coerce.number().int().min(18).max(100).optional(),
  max_age: z.coerce.number().int().min(18).max(100).optional(),
  education: z.string().trim().max(100).optional(),
  occupation: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  mother_tongue: z.string().trim().max(100).optional(),
  marital_status: z.string().trim().max(100).optional(),
  religion: z.string().trim().max(100).optional(),
  community: z.string().trim().max(100).optional()
}).strict();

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
    let query = client
      .from('profiles')
      .select('id, full_name, date_of_birth, gender, marital_status, mother_tongue, height_cm, visibility, personal_details(education,occupation,country,state,city), cultural_details(religion,community)')
      .eq('is_active', true)
      .neq('user_id', req.user.id);

    if (filters.mother_tongue) query = query.eq('mother_tongue', filters.mother_tongue);
    if (filters.marital_status) query = query.eq('marital_status', filters.marital_status);
    if (filters.education) query = query.eq('personal_details.education', filters.education);
    if (filters.occupation) query = query.eq('personal_details.occupation', filters.occupation);
    if (filters.country) query = query.eq('personal_details.country', filters.country);
    if (filters.religion) query = query.eq('cultural_details.religion', filters.religion);
    if (filters.community) query = query.eq('cultural_details.community', filters.community);

    const { data, error } = await query.limit(50);
    if (error) throw error;

    const now = new Date();
    const results = (data || []).filter((profile) => {
      if (!profile.date_of_birth) return true;
      const birth = new Date(`${profile.date_of_birth}T00:00:00Z`);
      let age = now.getUTCFullYear() - birth.getUTCFullYear();
      if (
        now.getUTCMonth() < birth.getUTCMonth() ||
        (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())
      ) age -= 1;
      return (!filters.min_age || age >= filters.min_age) &&
        (!filters.max_age || age <= filters.max_age);
    });

    res.json(results);
  } catch (error) {
    next(error);
  }
});
