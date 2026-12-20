import { createUserClient } from '../services/profileService.js';

export async function requireAdmin(req, res, next) {
  const client = createUserClient(req.accessToken);
  const { data, error } = await client
    .from('admin_roles')
    .select('role')
    .eq('user_id', req.user.id)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: 'Unable to authorize administrator' });
  }
  if (!data) {
    return res.status(403).json({ error: 'Administrator access required' });
  }

  req.adminRole = data.role;
  return next();
}
