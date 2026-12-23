import { createUserClient } from '../services/profileService.js';

export async function requireAdmin(req, res, next) {
  try {
    const client = createUserClient(req.accessToken);
    const { data, error } = await client
      .from('admin_roles')
      .select('role,is_active')
      .eq('user_id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!data || !data.is_active) {
      return res.status(403).json({ error: 'Administrator access required' });
    }

    req.adminRole = data.role;
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireSuperAdmin(req, res, next) {
  if (req.adminRole !== 'super_admin') {
    return res.status(403).json({ error: 'Super administrator access required' });
  }
  return next();
}

export function requirePermission(permission) {
  return async (req, res, next) => {
    if (req.adminRole === 'super_admin') return next();

    try {
      const client = createUserClient(req.accessToken);
      const { data, error } = await client.rpc('has_admin_permission', {
        required_permission: permission
      });

      if (error) throw error;
      if (!data) {
        return res.status(403).json({ error: `Permission required: ${permission}` });
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
