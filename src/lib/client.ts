'use client';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export type Notice = { id: string; message: string; kind: 'success' | 'error' | 'warning' | 'loading' };
let serial = 0;
export function notify(message: string, kind: Notice['kind'] = 'success', id = `nw-${++serial}`) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<Notice>('nw:notice', { detail: { id, message, kind } }));
  return id;
}
export function dismissNotice(id: string) { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('nw:dismiss', { detail: id })); }
async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const mutation = options.method && options.method !== 'GET';
  const id = mutation ? notify('Processing…', 'loading') : '';
  try {
    const res = await fetch(url, { ...options, headers: { ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...(options.headers ?? {}) } });
    const data = res.headers.get('content-type')?.includes('application/json') ? await res.json().catch(() => ({})) : null;
    if (!res.ok) throw new ApiError(res.status, data?.error || `Request failed (${res.status}).`);
    if (id) dismissNotice(id);
    if (mutation && url.includes('/reminders/preview')) notify('Recipient preview ready.');
    if (mutation && !url.includes('/auth/') && !url.includes('/reminders/preview')) {
      if (data?.emailStatus === 'failed') notify(data.created ? 'Exhibitor created. Email failed; resend from the account.' : url.includes('/approval') ? 'Review saved. Email failed.' : 'Email failed. Check the delivery log.', 'warning');
      else if (data?.emailStatus === 'skipped') notify('Exhibitor created. Generate credentials in the account.');
      else if (url.endsWith('/temporary-password')) notify('Temporary password generated.');
      else if (data?.emailStatus === 'accepted') notify(data.created ? 'Exhibitor created. Email sent.' : url.includes('/approval') ? 'Review saved. Email sent.' : 'Email sent.');
      else if (url.includes('/reminders/send')) notify(`${data.accepted} sent, ${data.failed} failed.`, data.failed ? 'warning' : 'success');
      else if (data?.mode === 'preview') notify('Import preview ready.');
      else if (data?.mode === 'commit') notify(`${data.created} created, ${data.invited} invitations sent, ${data.skipped} skipped${data.emailFailed ? `, ${data.emailFailed} email failures` : ''}.`, data.emailFailed ? 'warning' : 'success');
      else if (data?.created === false) notify(data.message || 'Account already exists.', 'warning');
      else if (options.body instanceof FormData) notify('File uploaded. Save the form to attach it.');
      else notify('Saved successfully.');
    }
    return data as T;
  } catch (e) { if (id) dismissNotice(id); notify(e instanceof Error ? e.message : 'Request failed.','error'); throw e; }
}

export const api = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body?: unknown) => request<T>(url, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(url: string, body?: unknown) => request<T>(url, { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) }),
  upload: <T>(url: string, form: FormData) => request<T>(url, { method: 'POST', body: form }),
};

export function inr(n: number): string {
  return `₹${(n || 0).toLocaleString('en-IN')}`;
}
