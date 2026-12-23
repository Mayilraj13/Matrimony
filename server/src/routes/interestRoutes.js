import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createUserClient } from '../services/profileService.js';
import { attachPublicProfilePhotos } from '../services/publicProfileService.js';

export const interestRoutes = Router();
interestRoutes.use(requireAuth);

const profileIdSchema = z.object({ profile_id: z.string().uuid() }).strict();

async function attachOtherProfiles(client, interests, ownField) {
  const otherIds = [...new Set((interests || []).map((item) =>
    item[ownField === 'sender_profile_id' ? 'receiver_profile_id' : 'sender_profile_id']
  ))];
  const { data: profiles, error } = otherIds.length
    ? await client.from('public_profile_cards').select('*').in('id', otherIds)
    : { data: [], error: null };
  if (error) throw error;

  const visibleProfiles = await attachPublicProfilePhotos(profiles || []);
  const byId = new Map(visibleProfiles.map((profile) => [profile.id, profile]));
  return (interests || []).map((item) => {
    const otherId = item[ownField === 'sender_profile_id' ? 'receiver_profile_id' : 'sender_profile_id'];
    return { ...item, profile: byId.get(otherId) || null };
  });
}

interestRoutes.get('/contact-requests', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).maybeSingle();
    if (own.error) throw own.error;
    if (!own.data) return res.json([]);

    const { data: requests, error } = await client.from('contact_requests')
      .select('id,requester_profile_id,recipient_profile_id,interest_id,status,created_at')
      .or(`requester_profile_id.eq.${own.data.id},recipient_profile_id.eq.${own.data.id}`)
      .order('created_at', { ascending: false });
    if (error) throw error;

    const requestIds = (requests || []).map((request) => request.id);
    const counterpartIds = [...new Set((requests || []).map((request) =>
      request.requester_profile_id === own.data.id ? request.recipient_profile_id : request.requester_profile_id
    ))];
    const [{ data: consents, error: consentError }, { data: profiles, error: profilesError }] = await Promise.all([
      requestIds.length
        ? client.from('contact_consent').select('contact_request_id,consented').eq('profile_id', own.data.id).in('contact_request_id', requestIds)
        : Promise.resolve({ data: [], error: null }),
      counterpartIds.length
        ? client.from('public_profile_cards').select('*').in('id', counterpartIds)
        : Promise.resolve({ data: [], error: null })
    ]);
    if (consentError) throw consentError;
    if (profilesError) throw profilesError;
    const consentById = new Map((consents || []).map((item) => [item.contact_request_id, item.consented]));
    const profileById = new Map((profiles || []).map((profile) => [profile.id, profile]));
    res.json((requests || []).map((request) => {
      const otherProfileId = request.requester_profile_id === own.data.id
        ? request.recipient_profile_id
        : request.requester_profile_id;
      return {
        ...request,
        is_requester: request.requester_profile_id === own.data.id,
        my_consent: consentById.get(request.id) ?? null,
        profile: profileById.get(otherProfileId) || null
      };
    }));
  } catch (error) {
    next(error);
  }
});

interestRoutes.post('/', validateBody(profileIdSchema), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const sender = await client.from('profiles').select('id').eq('user_id', req.user.id).maybeSingle();
    if (sender.error) throw sender.error;
    if (!sender.data) return res.status(404).json({ error: 'Profile not found' });
    const { data, error } = await client.from('interests').insert({
      sender_profile_id: sender.data.id,
      receiver_profile_id: req.validatedBody.profile_id
    }).select('*').single();
    if (error?.code === '23505') return res.status(409).json({ error: 'You already sent an interest to this profile' });
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

interestRoutes.delete('/:id', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).maybeSingle();
    if (own.error) throw own.error;
    if (!own.data) return res.status(404).json({ error: 'Profile not found' });
    const { data, error } = await client
      .from('interests')
      .delete()
      .eq('id', req.params.id)
      .eq('sender_profile_id', own.data.id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) return res.status(409).json({ error: 'Only pending interests can be cancelled' });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

interestRoutes.post('/:id/contact-request', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).maybeSingle();
    if (own.error) throw own.error;
    if (!own.data) return res.status(404).json({ error: 'Profile not found' });
    const { data: interest, error: interestError } = await client
      .from('interests')
      .select('id,sender_profile_id,receiver_profile_id,status')
      .eq('id', req.params.id)
      .eq('status', 'accepted')
      .maybeSingle();
    if (interestError) throw interestError;
    if (!interest || ![interest.sender_profile_id, interest.receiver_profile_id].includes(own.data.id)) {
      return res.status(404).json({ error: 'Accepted interest not found' });
    }

    const recipientId = interest.sender_profile_id === own.data.id
      ? interest.receiver_profile_id
      : interest.sender_profile_id;
    const { data, error } = await client.from('contact_requests').insert({
      requester_profile_id: own.data.id,
      recipient_profile_id: recipientId,
      interest_id: interest.id
    }).select('id,status,created_at').single();
    if (error?.code === '23505') return res.status(409).json({ error: 'A contact request already exists for this interest' });
    if (error) throw error;
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
});

interestRoutes.patch('/contact-requests/:id/consent', validateBody(z.object({
  consented: z.boolean()
}).strict()), async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).maybeSingle();
    if (own.error) throw own.error;
    if (!own.data) return res.status(404).json({ error: 'Profile not found' });
    const { data, error } = await client
      .from('contact_consent')
      .upsert({
        contact_request_id: req.params.id,
        profile_id: own.data.id,
        consented: req.validatedBody.consented,
        decided_at: new Date().toISOString()
      }, { onConflict: 'contact_request_id,profile_id' })
      .select('id,contact_request_id,profile_id,consented,decided_at')
      .single();
    if (error) throw error;
    res.json(data);
  } catch (error) {
    next(error);
  }
});

interestRoutes.post('/contact-requests/:id/cancel', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const { error } = await client.rpc('cancel_contact_request', { request_id: req.params.id });
    if (error) throw error;
    res.status(204).end();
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
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).maybeSingle();
    if (own.error) throw own.error;
    if (!own.data) return res.json([]);
    const { data, error } = await client.from('interests').select('*').eq('receiver_profile_id', own.data.id);
    if (error) throw error;
    res.json(await attachOtherProfiles(client, data, 'receiver_profile_id'));
  } catch (error) {
    next(error);
  }
});

interestRoutes.get('/sent', async (req, res, next) => {
  try {
    const client = createUserClient(req.accessToken);
    const own = await client.from('profiles').select('id').eq('user_id', req.user.id).maybeSingle();
    if (own.error) throw own.error;
    if (!own.data) return res.json([]);
    const { data, error } = await client.from('interests').select('*').eq('sender_profile_id', own.data.id);
    if (error) throw error;
    res.json(await attachOtherProfiles(client, data, 'sender_profile_id'));
  } catch (error) {
    next(error);
  }
});
