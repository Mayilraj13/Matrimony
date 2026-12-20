import { z } from 'zod';

export const profileSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  date_of_birth: z.string().date(),
  gender: z.enum(['female', 'male', 'non_binary', 'other', 'prefer_not_to_disclose']),
  marital_status: z.string().trim().min(1).max(50),
  height_cm: z.number().int().min(100).max(250).optional(),
  mother_tongue: z.string().trim().max(100).optional(),
  profile_created_by: z.string().trim().max(100).optional(),
  visibility: z.enum(['private', 'registered_users', 'public']).default('registered_users')
}).strict();
