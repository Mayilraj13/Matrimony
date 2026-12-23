import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { supabaseAdmin } from '../config/supabase.js';

export const contentRoutes = Router();

function requireServiceRole() {
  if (!supabaseAdmin) {
    throw Object.assign(new Error('Server database role is not configured'), { statusCode: 503 });
  }
}

contentRoutes.get('/stories', async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('success_stories')
      .select('id,names,location,quote,display_order')
      .eq('is_published', true)
      .eq('consent_confirmed', true)
      .order('display_order', { ascending: true })
      .limit(50);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

contentRoutes.get('/announcements', async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('website_announcements')
      .select('id,title,body,starts_at,ends_at')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    const now = Date.now();
    res.json((data || []).filter((item) =>
      (!item.starts_at || Date.parse(item.starts_at) <= now) &&
      (!item.ends_at || Date.parse(item.ends_at) > now)
    ));
  } catch (error) {
    next(error);
  }
});

contentRoutes.get('/faqs', async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('faq_entries')
      .select('id,question,answer,display_order')
      .eq('is_published', true)
      .order('display_order', { ascending: true })
      .limit(100);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

contentRoutes.get('/categories', async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('profile_categories')
      .select('id,name,slug')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .limit(100);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

contentRoutes.post('/contact-messages', validateBody(z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(2).max(200),
  message: z.string().trim().min(10).max(4000)
}).strict()), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('contact_messages')
      .insert(req.validatedBody)
      .select('id,created_at')
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});
