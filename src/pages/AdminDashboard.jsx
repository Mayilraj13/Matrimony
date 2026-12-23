import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const statCards = [
  ['Total registered users', 'totalUsers'],
  ['Bride profiles', 'brides'],
  ['Groom profiles', 'grooms'],
  ['Pending approvals', 'pendingApprovals'],
  ['Approved profiles', 'approvedProfiles'],
  ['Rejected profiles', 'rejectedProfiles'],
  ['Suspended accounts', 'suspendedAccounts'],
  ['Pending contact requests', 'pendingContactRequests'],
  ['Pending account requests', 'pendingAccountRequests'],
  ['Reported accounts', 'reportedAccounts'],
  ['Total admins', 'totalAdmins'],
  ['Active admins', 'activeAdmins']
];

const allPermissions = [
  'users.read', 'users.edit', 'users.suspend', 'profiles.approve', 'photos.approve',
  'users.delete',
  'reports.manage', 'contacts.manage', 'contacts.read', 'photos.read',
  'documents.read', 'content.manage', 'stats.read'
];

const contentTemplates = {
  stories: { names: '', location: '', quote: '', consent_confirmed: false, is_published: false, display_order: 0 },
  announcements: { title: '', body: '', is_published: false },
  faqs: { question: '', answer: '', is_published: false, display_order: 0 },
  categories: { name: '', slug: '', is_active: true, display_order: 0 }
};

export default function AdminDashboard() {
  const { session } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [reports, setReports] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [accountRequests, setAccountRequests] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [privateContacts, setPrivateContacts] = useState({});
  const [photos, setPhotos] = useState({});
  const [profileDetails, setProfileDetails] = useState({});
  const [documents, setDocuments] = useState({});
  const [contentType, setContentType] = useState('stories');
  const [contentEntries, setContentEntries] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [newContent, setNewContent] = useState(contentTemplates.stories);
  const [filters, setFilters] = useState({ q: '', gender: '', status: '' });
  const [appliedFilters, setAppliedFilters] = useState({ q: '', gender: '', status: '' });
  const [page, setPage] = useState(1);
  const [email, setEmail] = useState('');
  const [permissions, setPermissions] = useState(['users.read', 'profiles.approve', 'photos.approve', 'reports.manage', 'stats.read']);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${session?.access_token}` };

  const readApi = useCallback(async (path) => {
    const response = await fetch(path, { headers });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Unable to load administration data.');
    return data;
  }, [session]);

  const loadBase = useCallback(async () => {
    if (!session) return;
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '25' });
      if (appliedFilters.q) params.set('q', appliedFilters.q);
      if (appliedFilters.gender) params.set('gender', appliedFilters.gender);
      if (appliedFilters.status) params.set('status', appliedFilters.status);
      const [statsResult, usersResult] = await Promise.allSettled([
        readApi('/api/admin/stats'),
        readApi(`/api/admin/users?${params}`)
      ]);
      if (statsResult.status === 'fulfilled') setStats(statsResult.value);
      if (usersResult.status === 'fulfilled') {
        setUsers(usersResult.value.users);
        setTotalUsers(usersResult.value.total);
      }
      if (statsResult.status === 'rejected' && usersResult.status === 'rejected') {
        throw usersResult.reason;
      }
      if (statsResult.status === 'rejected') setError(statsResult.reason.message);
      if (usersResult.status === 'rejected') setError(usersResult.reason.message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [session, page, appliedFilters, readApi]);

  const loadSecondary = useCallback(async () => {
    if (!session) return;
    const [reportsData, contactsData, adminsData, accountRequestData, messagesData] = await Promise.allSettled([
      readApi('/api/admin/reports'),
      readApi('/api/admin/contact-requests'),
      readApi('/api/admin/admins'),
      readApi('/api/admin/account-requests'),
      readApi('/api/admin/contact-messages')
    ]);
    setReports(reportsData.status === 'fulfilled' ? reportsData.value : []);
    setContacts(contactsData.status === 'fulfilled' ? contactsData.value : []);
    setAdmins(adminsData.status === 'fulfilled' ? adminsData.value : []);
    setAccountRequests(accountRequestData.status === 'fulfilled' ? accountRequestData.value : []);
    setContactMessages(messagesData.status === 'fulfilled' ? messagesData.value : []);
  }, [session, readApi]);

  const loadContent = useCallback(async () => {
    if (!session) return;
    try {
      setContentEntries(await readApi(`/api/admin/content/${contentType}`));
    } catch (requestError) {
      setContentEntries([]);
      setError(requestError.message);
    }
  }, [session, contentType, readApi]);

  useEffect(() => { loadBase(); }, [loadBase]);
  useEffect(() => { loadSecondary(); }, [loadSecondary]);
  useEffect(() => { loadContent(); }, [loadContent]);

  async function mutate(path, method, body, successMessage) {
    setError('');
    setNotice('');
    try {
      const response = await fetch(path, {
        method,
        headers: {
          ...headers,
          ...(body ? { 'Content-Type': 'application/json' } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
      });
      const data = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(data?.error || 'The requested action failed.');
      setNotice(successMessage);
      await Promise.all([loadBase(), loadSecondary(), loadContent()]);
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    }
  }

  async function loadPhotos(profileId) {
    setError('');
    try {
      setPhotos((current) => ({ ...current, [profileId]: { loading: true, items: [] } }));
      const items = await readApi(`/api/admin/profiles/${profileId}/photos`);
      setPhotos((current) => ({ ...current, [profileId]: { loading: false, items } }));
    } catch (requestError) {
      setPhotos((current) => ({ ...current, [profileId]: { loading: false, items: [], error: requestError.message } }));
    }
  }

  async function loadPrivateContacts(requestId) {
    setError('');
    try {
      const data = await readApi(`/api/admin/contact-requests/${requestId}/private-information`);
      setPrivateContacts((current) => ({ ...current, [requestId]: data }));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function loadProfileDetails(profileId) {
    setError('');
    try {
      const data = await readApi(`/api/admin/profiles/${profileId}/details`);
      setProfileDetails((current) => ({ ...current, [profileId]: data }));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function loadDocuments(profileId) {
    setError('');
    try {
      setDocuments((current) => ({ ...current, [profileId]: { loading: true, items: [] } }));
      const items = await readApi(`/api/admin/profiles/${profileId}/documents`);
      setDocuments((current) => ({ ...current, [profileId]: { loading: false, items } }));
    } catch (requestError) {
      setDocuments((current) => ({ ...current, [profileId]: { loading: false, items: [], error: requestError.message } }));
    }
  }

  async function createContent(event) {
    event.preventDefault();
    const created = await mutate(`/api/admin/content/${contentType}`, 'POST', newContent, 'Content created.');
    if (created) setNewContent(contentTemplates[contentType]);
  }

  async function editContent(item) {
    const textFields = contentType === 'stories'
      ? ['names', 'location', 'quote']
      : contentType === 'announcements'
        ? ['title', 'body']
        : contentType === 'faqs'
          ? ['question', 'answer']
          : ['name', 'slug'];
    const updates = {};
    for (const field of textFields) {
      const value = window.prompt(`Update ${field}:`, item[field] || '');
      if (value === null) return;
      updates[field] = value;
    }
    if ('consent_confirmed' in item) updates.consent_confirmed = window.confirm('Has the member confirmed permission to publish this story?');
    await mutate(`/api/admin/content/${contentType}/${item.id}`, 'PATCH', updates, 'Content updated.');
  }

  async function editProfile(profileId) {
    setError('');
    try {
      const current = profileDetails[profileId] || await readApi(`/api/admin/profiles/${profileId}/details`);
      setProfileDetails((value) => ({ ...value, [profileId]: current }));
      const fullName = window.prompt('Correct legal name (private):', current.profile.full_name || '');
      if (fullName === null) return;
      const education = window.prompt('Education:', current.personal_details?.education || '');
      if (education === null) return;
      const occupation = window.prompt('Occupation:', current.personal_details?.occupation || '');
      if (occupation === null) return;
      await mutate(`/api/admin/profiles/${profileId}`, 'PATCH', {
        profile: { full_name: fullName },
        personal_details: { education, occupation }
      }, 'Profile details updated.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function recordContactAttempt(requestId, profileId) {
    const outcome = window.prompt('Attempt outcome: no_answer, reached, follow_up, or completed', 'reached');
    if (!outcome) return;
    if (!['no_answer', 'reached', 'follow_up', 'completed'].includes(outcome)) {
      setError('Choose a listed contact-attempt outcome.');
      return;
    }
    const channel = window.prompt('Contact channel: email, phone, whatsapp, or other', 'phone');
    if (!channel) return;
    if (!['email', 'phone', 'whatsapp', 'other'].includes(channel)) {
      setError('Choose a listed contact channel.');
      return;
    }
    const notes = window.prompt('Optional contact history notes:') || '';
    await mutate(`/api/admin/contact-requests/${requestId}/attempts`, 'POST', {
      contacted_profile_id: profileId,
      channel,
      outcome,
      notes
    }, 'Contact attempt recorded.');
  }

  async function createAdmin(event) {
    event.preventDefault();
    if (await mutate('/api/admin/admins', 'POST', { email, role: 'admin', permissions }, 'Administrator invitation sent.')) setEmail('');
  }

  function togglePermission(permission) {
    setPermissions((current) => current.includes(permission)
      ? current.filter((value) => value !== permission)
      : [...current, permission]);
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-brand-900">Administration</h1>
      <p className="mt-2 text-sm text-gray-700">Administrator access is limited to permissions assigned by the Super Admin. Private contact details are only available after mutual consent.</p>
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-lg bg-[#FAF6F0] p-3 text-brand-800">{notice}</p>}
      {loading && <p className="mt-5 text-gray-700">Loading administration data…</p>}

      <section aria-label="Administration statistics" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map(([label, key]) => (
          <div key={key} className="rounded-xl border border-orange-200 bg-white p-5">
            <p className="text-sm text-gray-700">{label}</p>
            <p className="mt-2 text-2xl font-bold text-brand-800">{stats?.[key] ?? '—'}</p>
          </div>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-brand-900">User and profile management</h2>
        <form onSubmit={(event) => { event.preventDefault(); setPage(1); setAppliedFilters(filters); }} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input value={filters.q} onChange={(event) => setFilters({ ...filters, q: event.target.value })} placeholder="Search profile ID or name" className="rounded-lg border border-orange-200 bg-white px-3 py-2" />
          <select value={filters.gender} onChange={(event) => setFilters({ ...filters, gender: event.target.value })} className="rounded-lg border border-orange-200 bg-white px-3 py-2">
            <option value="">All profiles</option><option value="female">Bride</option><option value="male">Groom</option>
          </select>
          <select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="rounded-lg border border-orange-200 bg-white px-3 py-2">
            <option value="">All statuses</option><option value="pending">Pending</option><option value="verified">Approved</option><option value="rejected">Rejected</option><option value="unverified">Unverified</option><option value="suspended">Suspended</option>
          </select>
          <button className="rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white">Search</button>
        </form>
        <div className="mt-4 overflow-x-auto rounded-xl border border-orange-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#FAF6F0] text-brand-900"><tr><th className="p-3">Profile</th><th className="p-3">Category</th><th className="p-3">Approval</th><th className="p-3">Account</th><th className="p-3">Actions</th></tr></thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-orange-100 align-top">
                  <td className="p-3"><strong>{user.full_name || 'Unnamed'}</strong><br /><span className="text-xs text-gray-600">{user.id}</span></td>
                  <td className="p-3">{user.gender || '—'}</td>
                  <td className="p-3">{user.verification_status === 'verified' ? 'Approved' : user.verification_status}</td>
                  <td className="p-3">{user.is_active ? 'Active' : 'Suspended'}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      {user.verification_status !== 'verified' && <button onClick={() => mutate(`/api/admin/profiles/${user.id}/verification`, 'PATCH', { verification_status: 'verified' }, 'Profile approved.')} className="rounded bg-brand-700 px-3 py-1.5 text-white">Approve</button>}
                      {user.verification_status !== 'rejected' && <button onClick={() => {
                        const reason = window.prompt('Reason for rejecting this profile:');
                        if (reason?.trim()) mutate(`/api/admin/profiles/${user.id}/verification`, 'PATCH', { verification_status: 'rejected', reason: reason.trim() }, 'Profile rejected.');
                      }} className="rounded border border-brand-700 px-3 py-1.5 text-brand-800">Reject</button>}
                      <button onClick={() => loadProfileDetails(user.id)} className="rounded border border-brand-700 px-3 py-1.5 text-brand-800">Private details</button>
                      <button onClick={() => editProfile(user.id)} className="rounded border border-brand-700 px-3 py-1.5 text-brand-800">Edit details</button>
                      <button onClick={() => loadPhotos(user.id)} className="rounded border border-brand-700 px-3 py-1.5 text-brand-800">Review photos</button>
                      <button onClick={() => loadDocuments(user.id)} className="rounded border border-brand-700 px-3 py-1.5 text-brand-800">View documents</button>
                      <button onClick={() => {
                        const is_active = !user.is_active;
                        if (window.confirm(`${is_active ? 'Restore' : 'Suspend'} this account?`)) {
                          mutate(`/api/admin/profiles/${user.id}/status`, 'PATCH', { is_active }, is_active ? 'Account restored.' : 'Account suspended.');
                        }
                      }} className="rounded border border-brand-700 px-3 py-1.5 text-brand-800">{user.is_active ? 'Suspend' : 'Restore'}</button>
                    </div>
                    {profileDetails[user.id] && (
                      <div className="mt-3 rounded-lg bg-[#FAF6F0] p-3 text-xs text-brand-900">
                        <p><strong>Legal name:</strong> {profileDetails[user.id].profile.full_name || 'Not provided'}</p>
                        <p><strong>Personal:</strong> {[profileDetails[user.id].personal_details?.education, profileDetails[user.id].personal_details?.occupation, profileDetails[user.id].personal_details?.city].filter(Boolean).join(' · ') || 'No details provided'}</p>
                        <p><strong>Family:</strong> {[profileDetails[user.id].family_details?.father_details, profileDetails[user.id].family_details?.mother_details, profileDetails[user.id].family_details?.family_location].filter(Boolean).join(' · ') || 'No details provided'}</p>
                        <p><strong>Culture:</strong> {[profileDetails[user.id].cultural_details?.religion, profileDetails[user.id].cultural_details?.community, profileDetails[user.id].cultural_details?.rasi, profileDetails[user.id].cultural_details?.star].filter(Boolean).join(' · ') || 'No details provided'}</p>
                      </div>
                    )}
                    {photos[user.id] && (
                      <div className="mt-3 flex flex-wrap gap-3">
                        {photos[user.id].loading && <span>Loading photos…</span>}
                        {photos[user.id].error && <span className="text-red-700">{photos[user.id].error}</span>}
                        {photos[user.id].items.map((photo) => (
                          <div key={photo.id} className="w-36 rounded border border-orange-200 p-2">
                            <img src={photo.photo_url} alt="Member-submitted profile" className="h-28 w-full object-cover" />
                            <p className="mt-1 text-xs">{photo.is_approved ? 'Approved' : 'Pending'}</p>
                            {!photo.is_approved && <>
                              <button onClick={() => mutate(`/api/admin/photos/${photo.id}/approval`, 'PATCH', { is_approved: true }, 'Photo approved.')} className="mt-2 text-xs font-semibold text-brand-800 underline">Approve photo</button>
                              <button onClick={() => {
                                const reason = window.prompt('Reason for rejecting this photo:');
                                if (reason?.trim()) mutate(`/api/admin/photos/${photo.id}/approval`, 'PATCH', { is_approved: false, reason: reason.trim() }, 'Photo rejected.');
                              }} className="ml-2 mt-2 text-xs font-semibold text-brand-800 underline">Reject</button>
                            </>}
                          </div>
                        ))}
                      </div>
                    )}
                    {documents[user.id] && (
                      <div className="mt-3 rounded-lg bg-[#FAF6F0] p-3 text-xs">
                        {documents[user.id].loading && <span>Loading documents…</span>}
                        {documents[user.id].error && <span className="text-red-700">{documents[user.id].error}</span>}
                        {documents[user.id].items.map((document) => <p key={document.id} className="mt-1"><a href={document.signed_url} target="_blank" rel="noreferrer" className="font-semibold text-brand-800 underline">{document.document_type} document</a> · {document.visibility}</p>)}
                        {documents[user.id].items.length === 0 && !documents[user.id].loading && <span>No documents provided.</span>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 && !loading && <tr><td colSpan="5" className="p-5 text-gray-600">No matching profiles.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm text-gray-700">
          <span>{totalUsers} profiles</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded border border-orange-200 px-3 py-1 disabled:opacity-50">Previous</button>
            <span className="px-2 py-1">Page {page}</span>
            <button disabled={page * 25 >= totalUsers} onClick={() => setPage((value) => value + 1)} className="rounded border border-orange-200 px-3 py-1 disabled:opacity-50">Next</button>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-brand-900">Reports</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {reports.map((report) => (
            <article key={report.id} className="rounded-xl border border-orange-200 bg-white p-4">
              <p className="font-semibold">{report.reason}</p>
              {report.details && <p className="mt-1 text-sm text-gray-700">{report.details}</p>}
              <p className="mt-2 text-xs text-gray-600">Status: {report.status}</p>
              {report.status === 'pending' && <button onClick={() => mutate(`/api/admin/reports/${report.id}`, 'PATCH', { status: 'resolved', resolution: 'Reviewed by administrator.' }, 'Report resolved.')} className="mt-3 rounded bg-brand-700 px-3 py-1.5 text-sm text-white">Resolve report</button>}
            </article>
          ))}
          {reports.length === 0 && <p className="text-sm text-gray-600">No reports available or permission not assigned.</p>}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-brand-900">Account deactivation and deletion requests</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {accountRequests.map((request) => (
            <article key={request.id} className="rounded-xl border border-orange-200 bg-white p-4">
              <p className="font-semibold">{request.profiles?.full_name || 'Member'} requested {request.request_type}</p>
              <p className="mt-1 text-sm text-gray-700">Status: {request.status}</p>
              {request.status === 'pending' && (
                <div className="mt-3 flex gap-2">
                  <button onClick={() => {
                    if (window.confirm(`Approve ${request.request_type} request? Deletion permanently removes the account and its data.`)) {
                      mutate(`/api/admin/account-requests/${request.id}`, 'PATCH', { status: 'approved' }, `${request.request_type} request approved.`);
                    }
                  }} className="rounded bg-brand-700 px-3 py-1.5 text-sm text-white">Approve</button>
                  <button onClick={() => mutate(`/api/admin/account-requests/${request.id}`, 'PATCH', { status: 'rejected' }, 'Account request rejected.')} className="rounded border border-brand-700 px-3 py-1.5 text-sm text-brand-800">Reject</button>
                </div>
              )}
            </article>
          ))}
          {accountRequests.length === 0 && <p className="text-sm text-gray-600">No requests available or permission not assigned.</p>}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-brand-900">Contact requests</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {contacts.map((request) => (
            <article key={request.id} className="rounded-xl border border-orange-200 bg-white p-4">
              <p className="font-semibold text-brand-900">Status: {request.status}</p>
              <p className="mt-1 text-sm text-gray-700">Mutual consent: {request.contact_consent.length === 2 && request.contact_consent.every((item) => item.consented) ? 'Yes' : 'Not yet'}</p>
              {['approved', 'completed'].includes(request.status) && <button onClick={() => loadPrivateContacts(request.id)} className="mt-3 rounded border border-brand-700 px-3 py-1.5 text-sm text-brand-800">View consented contact details</button>}
              {privateContacts[request.id]?.map((contact) => <div key={contact.profile_id} className="mt-2 text-sm"><p>{contact.name}: {contact.email || 'No email'} · {contact.phone || 'No phone'}</p><button onClick={() => recordContactAttempt(request.id, contact.profile_id)} className="mt-1 text-xs font-semibold text-brand-800 underline">Record contact attempt</button></div>)}
              {request.contact_attempts?.length > 0 && <ul className="mt-3 space-y-1 text-xs text-gray-700">{request.contact_attempts.map((attempt) => <li key={attempt.id}>{attempt.created_at}: {attempt.channel} — {attempt.outcome}{attempt.notes ? ` (${attempt.notes})` : ''}</li>)}</ul>}
            </article>
          ))}
          {contacts.length === 0 && <p className="text-sm text-gray-600">No contact requests available or permission not assigned.</p>}
        </div>
      </section>

      <section className="mt-10 rounded-xl border border-orange-200 bg-white p-5">
        <h2 className="text-xl font-bold text-brand-900">Website content</h2>
        <p className="mt-2 text-sm text-gray-700">Create and maintain published stories, announcements, FAQs, and profile categories.</p>
        <label className="mt-4 grid max-w-sm gap-1 text-sm font-medium">
          Content type
          <select value={contentType} onChange={(event) => {
            setContentType(event.target.value);
            setNewContent(contentTemplates[event.target.value]);
          }} className="rounded-lg border border-orange-200 px-3 py-2">
            <option value="stories">Success stories</option>
            <option value="announcements">Announcements</option>
            <option value="faqs">FAQs</option>
            <option value="categories">Profile categories</option>
          </select>
        </label>
        <form onSubmit={createContent} className="mt-4 grid gap-3 sm:grid-cols-2">
          {Object.entries(newContent).map(([field, value]) => (
            typeof value === 'boolean' ? (
              <label key={field} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={value} onChange={(event) => setNewContent({ ...newContent, [field]: event.target.checked })} />
                {field.replace(/_/g, ' ')}
              </label>
            ) : (
              <label key={field} className="grid gap-1 text-sm font-medium">
                {field.replace(/_/g, ' ')}
                {['quote', 'body', 'answer'].includes(field) ? (
                  <textarea required value={value} maxLength={field === 'answer' ? 3000 : field === 'quote' ? 1200 : 2000} onChange={(event) => setNewContent({ ...newContent, [field]: event.target.value })} rows="3" className="rounded-lg border border-orange-200 px-3 py-2" />
                ) : (
                  <input required={field !== 'location'} type={typeof value === 'number' ? 'number' : 'text'} min={typeof value === 'number' ? 0 : undefined} value={value} onChange={(event) => setNewContent({ ...newContent, [field]: typeof value === 'number' ? Number(event.target.value) : event.target.value })} className="rounded-lg border border-orange-200 px-3 py-2" />
                )}
              </label>
            )
          ))}
          <button className="w-fit rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white">Create content</button>
        </form>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {contentEntries.map((item) => {
            const title = item.names || item.title || item.question || item.name;
            const detail = item.quote || item.body || item.answer || item.slug;
            const visibilityField = contentType === 'categories' ? 'is_active' : 'is_published';
            const canPublish = contentType !== 'stories' || item.consent_confirmed;
            return (
              <article key={item.id} className="rounded-lg border border-orange-100 p-4">
                <h3 className="font-semibold text-brand-900">{title}</h3>
                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">{detail}</p>
                <p className="mt-2 text-xs text-gray-600">
                  {item[visibilityField] ? 'Published/active' : 'Unpublished/inactive'}
                  {contentType === 'stories' && ` · Consent ${item.consent_confirmed ? 'confirmed' : 'not confirmed'}`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => editContent(item)} className="rounded border border-brand-700 px-3 py-1 text-sm text-brand-800">Edit</button>
                  <button disabled={!canPublish && !item[visibilityField]} onClick={() => mutate(`/api/admin/content/${contentType}/${item.id}`, 'PATCH', { [visibilityField]: !item[visibilityField] }, 'Content visibility updated.')} className="rounded border border-brand-700 px-3 py-1 text-sm text-brand-800 disabled:opacity-50">
                    {item[visibilityField] ? 'Unpublish' : 'Publish/activate'}
                  </button>
                  <button onClick={() => {
                    if (window.confirm(`Permanently delete "${title}"?`)) mutate(`/api/admin/content/${contentType}/${item.id}`, 'DELETE', null, 'Content deleted.');
                  }} className="rounded border border-red-700 px-3 py-1 text-sm text-red-800">Delete</button>
                </div>
              </article>
            );
          })}
          {contentEntries.length === 0 && <p className="text-sm text-gray-600">No content found for this type, or content management permission is not assigned.</p>}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-brand-900">Contact messages</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {contactMessages.map((message) => (
            <article key={message.id} className="rounded-xl border border-orange-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="font-semibold text-brand-900">{message.subject}</h3><p className="text-sm">{message.name} · <a className="underline" href={`mailto:${message.email}`}>{message.email}</a></p></div>
                <select aria-label={`Status for ${message.subject}`} value={message.status} onChange={(event) => mutate(`/api/admin/contact-messages/${message.id}`, 'PATCH', { status: event.target.value }, 'Message status updated.')} className="rounded border border-orange-200 px-2 py-1 text-sm">
                  {['pending', 'in_review', 'resolved', 'dismissed'].map((status) => <option key={status} value={status}>{status.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700">{message.message}</p>
              {message.admin_notes && <p className="mt-2 text-sm text-gray-600">Admin notes: {message.admin_notes}</p>}
              <button onClick={() => {
                const notes = window.prompt('Internal notes:', message.admin_notes || '');
                if (notes !== null) mutate(`/api/admin/contact-messages/${message.id}`, 'PATCH', { admin_notes: notes }, 'Internal notes saved.');
              }} className="mt-3 rounded border border-brand-700 px-3 py-1 text-sm text-brand-800">Edit internal notes</button>
            </article>
          ))}
          {contactMessages.length === 0 && <p className="text-sm text-gray-600">No messages available or content management permission is not assigned.</p>}
        </div>
      </section>

      <section className="mt-10 rounded-xl border border-orange-200 bg-white p-5">
        <h2 className="text-xl font-bold text-brand-900">Super Admin controls</h2>
        <p className="mt-2 text-sm text-gray-700">Admin accounts and permissions are only manageable by an active Super Admin.</p>
        <form onSubmit={createAdmin} className="mt-4 grid gap-3">
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="New administrator email" className="rounded-lg border border-orange-200 px-3 py-2" />
          <div className="grid gap-2 sm:grid-cols-3">
            {allPermissions.map((permission) => (
              <label key={permission} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={permissions.includes(permission)} onChange={() => togglePermission(permission)} />
                {permission}
              </label>
            ))}
          </div>
          <button className="w-fit rounded-lg bg-brand-700 px-4 py-2 font-semibold text-white">Invite Admin</button>
        </form>
        {admins.length > 0 && <div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b"><th className="p-2">User ID</th><th className="p-2">Role</th><th className="p-2">Status</th><th className="p-2">Permissions</th><th className="p-2">Actions</th></tr></thead><tbody>{admins.map((admin) => <tr key={admin.user_id} className="border-b"><td className="p-2">{admin.user_id}</td><td className="p-2">{admin.role}</td><td className="p-2">{admin.is_active ? 'Active' : 'Inactive'}</td><td className="p-2">{admin.admin_permissions.filter((item) => item.enabled).map((item) => item.permission).join(', ')}</td><td className="p-2"><button onClick={() => mutate(`/api/admin/admins/${admin.user_id}`, 'PATCH', { is_active: !admin.is_active }, admin.is_active ? 'Administrator deactivated.' : 'Administrator activated.')} className="rounded border border-brand-700 px-2 py-1 text-brand-800">{admin.is_active ? 'Deactivate' : 'Activate'}</button><button onClick={() => { const current = admin.admin_permissions.filter((item) => item.enabled).map((item) => item.permission); const next = window.prompt('Enter comma-separated permissions', current.join(', ')); if (next !== null) mutate(`/api/admin/admins/${admin.user_id}`, 'PATCH', { permissions: next.split(',').map((item) => item.trim()).filter(Boolean) }, 'Administrator permissions updated.'); }} className="ml-2 rounded border border-brand-700 px-2 py-1 text-brand-800">Edit permissions</button></td></tr>)}</tbody></table></div>}
      </section>
    </main>
  );
}
