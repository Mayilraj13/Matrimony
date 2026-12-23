import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { requireAdmin, requirePermission, requireSuperAdmin } from '../middleware/admin.js';
import { validateBody } from '../middleware/validate.js';
import { supabaseAdmin } from '../config/supabase.js';
import { createUserClient } from '../services/profileService.js';

export const adminRoutes = Router();
adminRoutes.use(requireAuth, requireAdmin);

const permissions = [
  'users.read',
  'users.edit',
  'users.suspend',
  'users.delete',
  'profiles.approve',
  'photos.approve',
  'reports.manage',
  'contacts.manage',
  'contacts.read',
  'photos.read',
  'documents.read',
  'content.manage',
  'stats.read',
  'admins.manage'
];
const permissionSchema = z.enum(permissions);
const uuidSchema = z.string().uuid();

function requireServiceRole() {
  if (!supabaseAdmin) {
    throw Object.assign(new Error('Server database role is not configured'), { statusCode: 500 });
  }
}

function validateId(req, res, next) {
  if (!uuidSchema.safeParse(req.params.id).success) {
    return res.status(400).json({ error: 'Invalid resource ID' });
  }
  return next();
}

async function writeAudit(req, action, targetType, targetId, metadata = {}) {
  requireServiceRole();
  const { error } = await supabaseAdmin.from('admin_audit_logs').insert({
    admin_user_id: req.user.id,
    action,
    target_type: targetType,
    target_id: targetId,
    metadata
  });
  if (error) throw error;
}

async function countRows(table, filters = []) {
  let query = supabaseAdmin.from(table).select('id', { count: 'exact', head: true });
  for (const [field, value] of filters) query = query.eq(field, value);
  const { count, error } = await query;
  if (error) throw error;
  return count || 0;
}

const contentResources = {
  stories: {
    table: 'success_stories',
    columns: 'id,names,location,quote,consent_confirmed,is_published,display_order,created_at,updated_at',
    schema: z.object({
      names: z.string().trim().min(2).max(120),
      location: z.string().trim().max(120).optional(),
      quote: z.string().trim().min(10).max(1200),
      consent_confirmed: z.boolean().optional(),
      is_published: z.boolean().optional(),
      display_order: z.number().int().min(0).optional()
    }).strict()
  },
  announcements: {
    table: 'website_announcements',
    columns: 'id,title,body,is_published,starts_at,ends_at,created_at,updated_at',
    schema: z.object({
      title: z.string().trim().min(2).max(160),
      body: z.string().trim().min(2).max(2000),
      is_published: z.boolean().optional(),
      starts_at: z.string().datetime().nullable().optional(),
      ends_at: z.string().datetime().nullable().optional()
    }).strict()
  },
  faqs: {
    table: 'faq_entries',
    columns: 'id,question,answer,is_published,display_order,created_at,updated_at',
    schema: z.object({
      question: z.string().trim().min(3).max(300),
      answer: z.string().trim().min(3).max(3000),
      is_published: z.boolean().optional(),
      display_order: z.number().int().min(0).optional()
    }).strict()
  },
  categories: {
    table: 'profile_categories',
    columns: 'id,name,slug,is_active,display_order,created_at,updated_at',
    schema: z.object({
      name: z.string().trim().min(2).max(100),
      slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      is_active: z.boolean().optional(),
      display_order: z.number().int().min(0).optional()
    }).strict()
  }
};

function getContentResource(req, res) {
  const resource = contentResources[req.params.resource];
  if (!resource) {
    res.status(404).json({ error: 'Content type not found' });
    return null;
  }
  return resource;
}

adminRoutes.get('/content/:resource', requirePermission('content.manage'), async (req, res, next) => {
  try {
    requireServiceRole();
    const resource = getContentResource(req, res);
    if (!resource) return;
    const { data, error } = await supabaseAdmin.from(resource.table)
      .select(resource.columns)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

adminRoutes.post('/content/:resource', requirePermission('content.manage'), async (req, res, next) => {
  try {
    requireServiceRole();
    const resource = getContentResource(req, res);
    if (!resource) return;
    const parsed = resource.schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid content data' });
    await writeAudit(req, 'content_creation_requested', req.params.resource, null, {
      fields: Object.keys(parsed.data)
    });
    const { data, error } = await supabaseAdmin.from(resource.table)
      .insert({ ...parsed.data, created_by: req.user.id })
      .select(resource.columns)
      .single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/content/:resource/:id', validateId, requirePermission('content.manage'), async (req, res, next) => {
  try {
    requireServiceRole();
    const resource = getContentResource(req, res);
    if (!resource) return;
    const parsed = resource.schema.partial().strict().safeParse(req.body);
    if (!parsed.success || !Object.keys(parsed.data || {}).length) {
      return res.status(400).json({ error: 'Invalid content update' });
    }
    await writeAudit(req, 'content_update_requested', req.params.resource, req.params.id, {
      fields: Object.keys(parsed.data)
    });
    const { data, error } = await supabaseAdmin.from(resource.table)
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select(resource.columns)
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Content item not found' });
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.delete('/content/:resource/:id', validateId, requirePermission('content.manage'), async (req, res, next) => {
  try {
    requireServiceRole();
    const resource = getContentResource(req, res);
    if (!resource) return;
    await writeAudit(req, 'content_deletion_requested', req.params.resource, req.params.id);
    const { error, count } = await supabaseAdmin.from(resource.table)
      .delete({ count: 'exact' })
      .eq('id', req.params.id);
    if (error) throw error;
    if (!count) return res.status(404).json({ error: 'Content item not found' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/contact-messages', requirePermission('content.manage'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('contact_messages')
      .select('id,name,email,subject,message,status,admin_notes,created_at,updated_at')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/contact-messages/:id', validateId, requirePermission('content.manage'), validateBody(z.object({
  status: z.enum(['pending', 'in_review', 'resolved', 'dismissed']).optional(),
  admin_notes: z.string().trim().max(2000).nullable().optional()
}).strict().refine((value) => Object.keys(value).length > 0)), async (req, res, next) => {
  try {
    requireServiceRole();
    await writeAudit(req, 'contact_message_update_requested', 'contact_message', req.params.id, {
      status: req.validatedBody.status,
      notes_updated: Object.prototype.hasOwnProperty.call(req.validatedBody, 'admin_notes')
    });
    const { data, error } = await supabaseAdmin.from('contact_messages')
      .update({ ...req.validatedBody, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select('id,status,admin_notes,updated_at')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Contact message not found' });
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/stats', requirePermission('stats.read'), async (req, res, next) => {
  try {
    requireServiceRole();
    const [
      totalUsers,
      brides,
      grooms,
      pendingApprovals,
      approvedProfiles,
      rejectedProfiles,
      suspendedAccounts,
      pendingContactRequests,
      pendingAccountRequests,
      reportedAccounts,
      totalAdmins,
      activeAdmins
    ] = await Promise.all([
      countRows('profiles'),
      countRows('profiles', [['gender', 'female']]),
      countRows('profiles', [['gender', 'male']]),
      countRows('profiles', [['verification_status', 'pending']]),
      countRows('profiles', [['verification_status', 'verified']]),
      countRows('profiles', [['verification_status', 'rejected']]),
      countRows('profiles', [['is_active', false]]),
      countRows('contact_requests', [['status', 'pending']]),
      countRows('account_requests', [['status', 'pending']]),
      countRows('reported_profiles', [['status', 'pending']]),
      countRows('admin_roles'),
      countRows('admin_roles', [['is_active', true]])
    ]);

    res.json({
      totalUsers,
      brides,
      grooms,
      pendingApprovals,
      approvedProfiles,
      rejectedProfiles,
      verifiedProfiles: approvedProfiles,
      suspendedAccounts,
      pendingContactRequests,
      pendingAccountRequests,
      reportedAccounts,
      totalAdmins,
      activeAdmins
    });
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/users', requirePermission('users.read'), async (req, res, next) => {
  try {
    requireServiceRole();
    const parsed = z.object({
      q: z.string().trim().max(100).optional(),
      gender: z.enum(['female', 'male', 'non_binary', 'other', 'prefer_not_to_disclose']).optional(),
      status: z.enum(['pending', 'verified', 'rejected', 'unverified', 'suspended']).optional(),
      page: z.coerce.number().int().min(1).default(1),
      per_page: z.coerce.number().int().min(1).max(100).default(25)
    }).strict().safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid user filters' });

    const { q, gender, status, page, per_page: perPage } = parsed.data;
    let query = supabaseAdmin
      .from('profiles')
      .select('id,user_id,full_name,gender,verification_status,is_active,created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);
    if (q) {
      const search = q.replace(/[%_]/g, '');
      if (uuidSchema.safeParse(search).success) query = query.eq('id', search);
      else if (search) query = query.ilike('full_name', `%${search}%`);
    }
    if (gender) query = query.eq('gender', gender);
    if (status === 'suspended') query = query.eq('is_active', false);
    else if (status) query = query.eq('verification_status', status);

    const { data, count, error } = await query;
    if (error) throw error;
    res.json({ users: data || [], total: count || 0, page, perPage });
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/profiles/:id/details', validateId, requirePermission('users.edit'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data: profile, error: profileError } = await supabaseAdmin.from('profiles')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    const tables = ['personal_details', 'family_details', 'cultural_details', 'horoscope_details', 'partner_preferences'];
    const details = await Promise.all(tables.map(async (table) => {
      const { data, error } = await supabaseAdmin.from(table).select('*').eq('profile_id', profile.id).maybeSingle();
      if (error) throw error;
      return data;
    }));
    await writeAudit(req, 'private_profile_details_accessed', 'profile', profile.id);
    res.json({
      profile,
      personal_details: details[0],
      family_details: details[1],
      cultural_details: details[2],
      horoscope_details: details[3],
      partner_preferences: details[4]
    });
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/profiles/:id/verification', validateId, requirePermission('profiles.approve'), validateBody(z.object({
  verification_status: z.enum(['pending', 'verified', 'rejected']),
  reason: z.string().trim().max(1000).optional()
}).strict().superRefine((value, context) => {
  if (value.verification_status === 'rejected' && !value.reason) {
    context.addIssue({ code: 'custom', path: ['reason'], message: 'A rejection reason is required' });
  }
})), async (req, res, next) => {
  try {
    requireServiceRole();
    await writeAudit(req, 'profile_verification_update_requested', 'profile', req.params.id, {
      fields: Object.keys(req.validatedBody)
    });
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({
        verification_status: req.validatedBody.verification_status,
        moderation_reason: req.validatedBody.reason || null
      })
      .eq('id', req.params.id)
      .select('id,user_id,verification_status,moderation_reason')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Profile not found' });
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/profiles/:id/status', validateId, requirePermission('users.suspend'), validateBody(z.object({
  is_active: z.boolean()
}).strict()), async (req, res, next) => {
  try {
    requireServiceRole();
    await writeAudit(req, req.validatedBody.is_active ? 'profile_restore_requested' : 'profile_suspend_requested', 'profile', req.params.id);
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ is_active: req.validatedBody.is_active })
      .eq('id', req.params.id)
      .select('id,user_id,is_active')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Profile not found' });
    res.json(data);
  } catch (error) {
    next(error);
  }
});

const profilePatchSchema = z.object({
  profile: z.object({
    full_name: z.string().trim().min(2).max(100).optional(),
    date_of_birth: z.string().date().optional(),
    gender: z.enum(['female', 'male', 'non_binary', 'other', 'prefer_not_to_disclose']).optional(),
    marital_status: z.string().trim().max(50).optional(),
    height_cm: z.number().int().min(100).max(250).nullable().optional(),
    mother_tongue: z.string().trim().max(100).nullable().optional(),
    public_display_name: z.string().trim().max(80).nullable().optional(),
    public_intro: z.string().trim().max(500).nullable().optional(),
    visibility: z.enum(['private', 'registered_users', 'public']).optional()
  }).strict().optional(),
  personal_details: z.object({
    education: z.string().trim().max(200).nullable().optional(),
    qualification: z.string().trim().max(200).nullable().optional(),
    occupation: z.string().trim().max(200).nullable().optional(),
    company: z.string().trim().max(200).nullable().optional(),
    work_location: z.string().trim().max(200).nullable().optional(),
    annual_income: z.string().trim().max(100).nullable().optional(),
    country: z.string().trim().max(100).nullable().optional(),
    state: z.string().trim().max(100).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional()
  }).strict().optional(),
  family_details: z.object({
    father_details: z.string().trim().max(500).nullable().optional(),
    mother_details: z.string().trim().max(500).nullable().optional(),
    siblings: z.string().trim().max(500).nullable().optional(),
    family_type: z.string().trim().max(100).nullable().optional(),
    family_values: z.string().trim().max(300).nullable().optional(),
    family_location: z.string().trim().max(200).nullable().optional(),
    additional_information: z.string().trim().max(1000).nullable().optional()
  }).strict().optional(),
  cultural_details: z.object({
    religion: z.string().trim().max(100).nullable().optional(),
    community: z.string().trim().max(100).nullable().optional(),
    caste: z.string().trim().max(100).nullable().optional(),
    gothram: z.string().trim().max(100).nullable().optional(),
    star: z.string().trim().max(100).nullable().optional(),
    rasi: z.string().trim().max(100).nullable().optional(),
    lagnam: z.string().trim().max(100).nullable().optional(),
    family_deity: z.string().trim().max(100).nullable().optional()
  }).strict().optional()
}).strict().refine((value) =>
  Object.values(value).some((section) => section && Object.keys(section).length > 0)
);

async function updateDetails(table, profileId, values) {
  if (!values || Object.keys(values).length === 0) return;
  const { data: existing, error: lookupError } = await supabaseAdmin
    .from(table)
    .select('id')
    .eq('profile_id', profileId)
    .maybeSingle();
  if (lookupError) throw lookupError;

  const query = existing
    ? supabaseAdmin.from(table).update(values).eq('profile_id', profileId)
    : supabaseAdmin.from(table).insert({ ...values, profile_id: profileId });
  const { error } = await query;
  if (error) throw error;
}

adminRoutes.patch('/profiles/:id', validateId, requirePermission('users.edit'), validateBody(profilePatchSchema), async (req, res, next) => {
  try {
    requireServiceRole();
    const profileId = req.params.id;
    const { profile, personal_details: personalDetails, family_details: familyDetails, cultural_details: culturalDetails } = req.validatedBody;
    await writeAudit(req, 'profile_details_update_requested', 'profile', profileId, {
      fields: Object.keys(req.validatedBody)
    });
    if (profile && Object.keys(profile).length) {
      const { data, error } = await supabaseAdmin.from('profiles')
        .update(profile)
        .eq('id', profileId)
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ error: 'Profile not found' });
    } else {
      const { data, error } = await supabaseAdmin.from('profiles').select('id').eq('id', profileId).maybeSingle();
      if (error) throw error;
      if (!data) return res.status(404).json({ error: 'Profile not found' });
    }

    await updateDetails('personal_details', profileId, personalDetails);
    await updateDetails('family_details', profileId, familyDetails);
    await updateDetails('cultural_details', profileId, culturalDetails);
    res.json({ id: profileId, updated: true });
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/profiles/:id/photos', validateId, requirePermission('photos.approve'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data: photos, error } = await supabaseAdmin.from('profile_photos')
      .select('id,storage_path,is_primary,is_approved,moderation_reason,created_at')
      .eq('profile_id', req.params.id)
      .order('created_at', { ascending: false });
    if (error) throw error;

    const reviewedPhotos = await Promise.all((photos || []).map(async (photo) => {
      const { data, error: signedUrlError } = await supabaseAdmin.storage
        .from('profile-photos')
        .createSignedUrl(photo.storage_path, 120);
      if (signedUrlError) throw signedUrlError;
      return {
        id: photo.id,
        is_primary: photo.is_primary,
        is_approved: photo.is_approved,
        moderation_reason: photo.moderation_reason,
        created_at: photo.created_at,
        photo_url: data.signedUrl
      };
    }));
    await writeAudit(req, 'profile_photos_reviewed', 'profile', req.params.id, { count: reviewedPhotos.length });
    res.json(reviewedPhotos);
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/profiles/:id/documents', validateId, requirePermission('documents.read'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data: documents, error } = await supabaseAdmin.from('profile_documents')
      .select('id,document_type,storage_path,visibility,created_at')
      .eq('profile_id', req.params.id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    const signedDocuments = await Promise.all((documents || []).map(async (document) => {
      const { data, error: signedError } = await supabaseAdmin.storage
        .from('profile-documents')
        .createSignedUrl(document.storage_path, 120);
      if (signedError) throw signedError;
      return {
        id: document.id,
        document_type: document.document_type,
        visibility: document.visibility,
        created_at: document.created_at,
        signed_url: data.signedUrl
      };
    }));
    await writeAudit(req, 'private_profile_documents_accessed', 'profile', req.params.id, { count: signedDocuments.length });
    res.json(signedDocuments);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/photos/:id/approval', validateId, requirePermission('photos.approve'), validateBody(z.object({
  is_approved: z.boolean(),
  reason: z.string().trim().max(1000).optional()
}).strict().superRefine((value, context) => {
  if (!value.is_approved && !value.reason) {
    context.addIssue({ code: 'custom', path: ['reason'], message: 'A rejection reason is required' });
  }
})), async (req, res, next) => {
  try {
    requireServiceRole();
    await writeAudit(req, req.validatedBody.is_approved ? 'profile_photo_approval_requested' : 'profile_photo_rejection_requested', 'profile_photo', req.params.id, {
      is_approved: req.validatedBody.is_approved
    });
    const { data, error } = await supabaseAdmin.from('profile_photos')
      .update({
        is_approved: req.validatedBody.is_approved,
        moderation_reason: req.validatedBody.reason || null
      })
      .eq('id', req.params.id)
      .select('id,profile_id,is_approved,moderation_reason')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Photo not found' });
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/reports', requirePermission('reports.manage'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('reported_profiles')
      .select('id,reporter_profile_id,reported_profile_id,reason,details,status,resolution,created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/reports/:id', validateId, requirePermission('reports.manage'), validateBody(z.object({
  status: z.enum(['reviewed', 'resolved', 'dismissed']),
  resolution: z.string().trim().max(1000).optional()
}).strict()), async (req, res, next) => {
  try {
    requireServiceRole();
    await writeAudit(req, 'report_status_update_requested', 'report', req.params.id, {
      status: req.validatedBody.status
    });
    const { data, error } = await supabaseAdmin.from('reported_profiles')
      .update({ status: req.validatedBody.status, resolution: req.validatedBody.resolution || null })
      .eq('id', req.params.id)
      .select('id,status,resolution')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Report not found' });
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/account-requests', requirePermission('users.suspend'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('account_requests')
      .select('id,profile_id,request_type,status,reason,created_at,profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/account-requests/:id', validateId, requirePermission('users.suspend'), validateBody(z.object({
  status: z.enum(['approved', 'rejected'])
}).strict()), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data: accountRequest, error: requestError } = await supabaseAdmin.from('account_requests')
      .select('id,profile_id,request_type,status')
      .eq('id', req.params.id)
      .maybeSingle();
    if (requestError) throw requestError;
    if (!accountRequest) return res.status(404).json({ error: 'Account request not found' });
    if (accountRequest.status !== 'pending') return res.status(409).json({ error: 'Account request has already been processed' });

    if (accountRequest.request_type === 'deletion' && req.validatedBody.status === 'approved' && req.adminRole !== 'super_admin') {
      const client = createUserClient(req.accessToken);
      const { data: hasPermission, error } = await client.rpc('has_admin_permission', {
        required_permission: 'users.delete'
      });
      if (error) throw error;
      if (!hasPermission) return res.status(403).json({ error: 'Permission required: users.delete' });
    }

    const { data: profile, error: profileError } = await supabaseAdmin.from('profiles')
      .select('id,user_id')
      .eq('id', accountRequest.profile_id)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    await writeAudit(req, `account_${accountRequest.request_type}_${req.validatedBody.status}`, 'profile', profile.id, {
      request_id: accountRequest.id
    });

    if (accountRequest.request_type === 'deletion' && req.validatedBody.status === 'approved') {
      const [
        { data: photos, error: photosError },
        { data: documents, error: documentsError },
        { data: authUser, error: authError }
      ] = await Promise.all([
        supabaseAdmin.from('profile_photos').select('storage_path').eq('profile_id', profile.id),
        supabaseAdmin.from('profile_documents').select('storage_path').eq('profile_id', profile.id),
        supabaseAdmin.auth.admin.getUserById(profile.user_id)
      ]);
      if (photosError) throw photosError;
      if (documentsError) throw documentsError;
      if (authError) throw authError;

      const photoPaths = (photos || []).map((photo) => photo.storage_path);
      const legacyPhotoPath = authUser.user?.user_metadata?.profile_photo_path;
      if (legacyPhotoPath?.startsWith(`${profile.user_id}/`)) photoPaths.push(legacyPhotoPath);
      const documentPaths = (documents || []).map((document) => document.storage_path);
      if (photoPaths.length) {
        const { error } = await supabaseAdmin.storage.from('profile-photos').remove([...new Set(photoPaths)]);
        if (error) throw error;
      }
      if (documentPaths.length) {
        const { error } = await supabaseAdmin.storage.from('profile-documents').remove(documentPaths);
        if (error) throw error;
      }
      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(profile.user_id);
      if (deleteError) throw deleteError;
      return res.json({ id: accountRequest.id, status: 'approved', deleted: true });
    }

    const { error: requestUpdateError } = await supabaseAdmin.from('account_requests')
      .update({ status: req.validatedBody.status, updated_at: new Date().toISOString() })
      .eq('id', accountRequest.id);
    if (requestUpdateError) throw requestUpdateError;
    if (accountRequest.request_type === 'deactivation' && req.validatedBody.status === 'approved') {
      const { error: suspendError } = await supabaseAdmin.from('profiles')
        .update({ is_active: false })
        .eq('id', profile.id);
      if (suspendError) throw suspendError;
    }
    res.json({ id: accountRequest.id, status: req.validatedBody.status });
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/contact-requests', requirePermission('contacts.manage'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('contact_requests')
      .select('id,requester_profile_id,recipient_profile_id,interest_id,status,admin_notes,created_at,contact_consent(profile_id,consented,decided_at),contact_attempts(id,contacted_profile_id,channel,outcome,notes,created_at)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

adminRoutes.post('/contact-requests/:id/attempts', validateId, requirePermission('contacts.manage'), validateBody(z.object({
  contacted_profile_id: z.string().uuid(),
  channel: z.enum(['email', 'phone', 'whatsapp', 'other']),
  outcome: z.enum(['no_answer', 'reached', 'follow_up', 'completed']),
  notes: z.string().trim().max(2000).optional()
}).strict()), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data: contactRequest, error: requestError } = await supabaseAdmin.from('contact_requests')
      .select('id,requester_profile_id,recipient_profile_id,status')
      .eq('id', req.params.id)
      .maybeSingle();
    if (requestError) throw requestError;
    if (!contactRequest) return res.status(404).json({ error: 'Contact request not found' });
    if (!['approved', 'completed'].includes(contactRequest.status)) {
      return res.status(403).json({ error: 'Both members must consent before contact attempts are recorded' });
    }
    if (![contactRequest.requester_profile_id, contactRequest.recipient_profile_id].includes(req.validatedBody.contacted_profile_id)) {
      return res.status(400).json({ error: 'Contact target must be a participant in this request' });
    }
    await writeAudit(req, 'contact_attempt_creation_requested', 'contact_request', contactRequest.id, {
      contacted_profile_id: req.validatedBody.contacted_profile_id,
      channel: req.validatedBody.channel,
      outcome: req.validatedBody.outcome
    });
    const { data, error } = await supabaseAdmin.from('contact_attempts').insert({
      contact_request_id: contactRequest.id,
      admin_user_id: req.user.id,
      ...req.validatedBody
    }).select('id,contacted_profile_id,channel,outcome,notes,created_at').single();
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/contact-requests/:id', validateId, requirePermission('contacts.manage'), validateBody(z.object({
  admin_notes: z.string().trim().max(2000).optional(),
  status: z.enum(['completed', 'rejected']).optional()
}).strict().refine((value) => Object.keys(value).length > 0)), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data: current, error: lookupError } = await supabaseAdmin.from('contact_requests')
      .select('id,status')
      .eq('id', req.params.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!current) return res.status(404).json({ error: 'Contact request not found' });
    if (req.validatedBody.status === 'completed' && current.status !== 'approved') {
      return res.status(409).json({ error: 'Only mutually approved contact requests can be completed' });
    }

    await writeAudit(req, 'contact_request_update_requested', 'contact_request', req.params.id, req.validatedBody);
    const { data, error } = await supabaseAdmin.from('contact_requests')
      .update(req.validatedBody)
      .eq('id', req.params.id)
      .select('id,status,admin_notes')
      .single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

adminRoutes.get('/contact-requests/:id/private-information', validateId, requirePermission('contacts.read'), async (req, res, next) => {
  try {
    requireServiceRole();
    const { data: request, error: requestError } = await supabaseAdmin.from('contact_requests')
      .select('id,requester_profile_id,recipient_profile_id,status,contact_consent(profile_id,consented)')
      .eq('id', req.params.id)
      .maybeSingle();
    if (requestError) throw requestError;
    if (!request) return res.status(404).json({ error: 'Contact request not found' });
    const mutualConsent = request.contact_consent.length === 2 &&
      request.contact_consent.every((consent) => consent.consented);
    if (!mutualConsent || !['approved', 'completed'].includes(request.status)) {
      return res.status(403).json({ error: 'Both members must explicitly consent before contact details are available' });
    }

    const profileIds = [request.requester_profile_id, request.recipient_profile_id];
    const { data: profiles, error: profilesError } = await supabaseAdmin.from('profiles')
      .select('id,user_id,full_name')
      .in('id', profileIds);
    if (profilesError) throw profilesError;
    const contacts = await Promise.all((profiles || []).map(async (profile) => {
      const { data, error } = await supabaseAdmin.auth.admin.getUserById(profile.user_id);
      if (error) throw error;
      return {
        profile_id: profile.id,
        name: profile.full_name,
        email: data.user?.email || null,
        phone: data.user?.phone || null
      };
    }));

    await writeAudit(req, 'contact_private_information_accessed', 'contact_request', req.params.id, {
      profile_ids: profileIds
    });
    res.json(contacts);
  } catch (error) {
    next(error);
  }
});

const defaultAdminPermissions = ['users.read', 'profiles.approve', 'photos.approve', 'reports.manage', 'stats.read'];
const adminSchema = z.object({
  email: z.string().trim().email().max(254),
  role: z.enum(['admin', 'support', 'moderator']).default('admin'),
  permissions: z.array(permissionSchema).max(permissions.length).default(defaultAdminPermissions)
}).strict();

adminRoutes.get('/admins', requireSuperAdmin, async (req, res, next) => {
  try {
    requireServiceRole();
    const { data, error } = await supabaseAdmin.from('admin_roles')
      .select('user_id,role,is_active,created_at,admin_permissions(permission,enabled,updated_at)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    next(error);
  }
});

adminRoutes.post('/admins', requireSuperAdmin, validateBody(adminSchema), async (req, res, next) => {
  try {
    requireServiceRole();
    const { email, role, permissions: assignedPermissions } = req.validatedBody;
    await writeAudit(req, 'administrator_invitation_requested', 'admin', null, { email, role, permissions: assignedPermissions });
    const { data: invitation, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email);
    if (inviteError) throw inviteError;
    if (!invitation.user) throw new Error('Supabase did not return the invited user');

    const userId = invitation.user.id;
    const { error: roleError } = await supabaseAdmin.from('admin_roles').insert({
      user_id: userId,
      role,
      is_active: true
    });
    if (roleError) {
      const { error: cleanupError } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (cleanupError) {
        throw new Error(`Could not assign administrator role; invited account cleanup failed: ${cleanupError.message}`);
      }
      throw roleError;
    }

    if (assignedPermissions.length) {
      const { error: permissionError } = await supabaseAdmin.from('admin_permissions').insert(
        assignedPermissions.map((permission) => ({ user_id: userId, permission, enabled: true }))
      );
      if (permissionError) {
        await supabaseAdmin.from('admin_roles').delete().eq('user_id', userId);
        const { error: cleanupError } = await supabaseAdmin.auth.admin.deleteUser(userId);
        if (cleanupError) {
          throw new Error(`Could not assign administrator permissions; invited account cleanup failed: ${cleanupError.message}`);
        }
        throw permissionError;
      }
    }

    res.status(201).json({ user_id: userId, role, is_active: true, permissions: assignedPermissions });
  } catch (error) {
    next(error);
  }
});

adminRoutes.patch('/admins/:id', validateId, requireSuperAdmin, validateBody(z.object({
  role: z.enum(['admin', 'support', 'moderator']).optional(),
  is_active: z.boolean().optional(),
  permissions: z.array(permissionSchema).max(permissions.length).optional()
}).strict().refine((value) => Object.keys(value).length > 0)), async (req, res, next) => {
  try {
    requireServiceRole();
    if (req.params.id === req.user.id) {
      return res.status(400).json({ error: 'Super Admin cannot modify their own access' });
    }
    const { data: existing, error: lookupError } = await supabaseAdmin.from('admin_roles')
      .select('user_id,role')
      .eq('user_id', req.params.id)
      .maybeSingle();
    if (lookupError) throw lookupError;
    if (!existing) return res.status(404).json({ error: 'Administrator not found' });
    if (existing.role === 'super_admin') {
      return res.status(403).json({ error: 'Super Admin access must be managed outside this endpoint' });
    }

    const { permissions: assignedPermissions, ...roleUpdates } = req.validatedBody;
    await writeAudit(req, 'administrator_access_update_requested', 'admin', req.params.id, req.validatedBody);
    if (Object.keys(roleUpdates).length) {
      const { error } = await supabaseAdmin.from('admin_roles')
        .update(roleUpdates)
        .eq('user_id', req.params.id);
      if (error) throw error;
    }
    if (assignedPermissions) {
      const { error: deleteError } = await supabaseAdmin.from('admin_permissions')
        .delete()
        .eq('user_id', req.params.id);
      if (deleteError) throw deleteError;
      if (assignedPermissions.length) {
        const { error } = await supabaseAdmin.from('admin_permissions').insert(
          assignedPermissions.map((permission) => ({ user_id: req.params.id, permission, enabled: true }))
        );
        if (error) throw error;
      }
    }

    res.json({ user_id: req.params.id, ...req.validatedBody });
  } catch (error) {
    next(error);
  }
});
