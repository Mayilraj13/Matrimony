import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createUserClient } from '../services/profileService.js';

export const uploadRoutes = Router();
uploadRoutes.use(requireAuth);

const signedUrlSchema = z.object({
  bucket: z.enum(['profile-photos', 'profile-documents']),
  path: z.string().trim().min(3).max(500),
  expires_seconds: z.number().int().min(30).max(300).optional()
}).strict();

uploadRoutes.post('/signed-url', validateBody(signedUrlSchema), async (req, res, next) => {
  try {
    const path = req.validatedBody.path;
    if (!path.startsWith(`${req.user.id}/`)) {
      return res.status(403).json({ error: 'File path must belong to the authenticated user' });
    }

    const client = createUserClient(req.accessToken);
    const { data, error } = await client.storage
      .from(req.validatedBody.bucket)
      .createSignedUrl(path, req.validatedBody.expires_seconds || 120);
    if (error) throw error;
    res.json({ signedUrl: data.signedUrl, expiresIn: req.validatedBody.expires_seconds || 120 });
  } catch (error) {
    next(error);
  }
});
