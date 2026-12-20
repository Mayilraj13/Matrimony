import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';
import { validateBody } from '../middleware/validate.js';
import { supabaseAdmin } from '../config/supabase.js';

export const adminRoutes = Router();
adminRoutes.use(requireAuth, requireAdmin);

adminRoutes.get('/users', async (req, res, next) => {
  try {
    if (!supabaseAdmin) throw Object.assign(new Error('Server database role is not configured'), { statusCode: 500 });
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id,user_id,full_name,verification_status,is_active,created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/profiles/:id/verification', validateBody(z.object({
  verification_status: z.enum(['pending', 'verified', 'rejected']),
  reason: z.string().trim().max(1000).optional()
}).strict()), async (req, res, next) => {
  try {
    if (!supabaseAdmin) throw Object.assign(new Error('Server database role is not configured'), { statusCode: 500 });
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ verification_status: req.validatedBody.verification_status })
      .eq('id', req.params.id)
      .select('*')
      .single();
    if (error) throw error;
    await supabaseAdmin.from('admin_audit_logs').insert({
      admin_user_id: req.user.id,
      action: 'profile_verification_updated',
      target_type: 'profile',
      target_id: req.params.id,
      metadata: req.validatedBody
    });
    res.json(data);
  } catch (error) {
    next(error);
  }
});
