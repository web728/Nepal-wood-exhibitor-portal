import { ObjectId } from 'mongodb';
import { COLLECTIONS, getDb } from './db';
import { digest, newToken, passwordVersion } from './auth';
import { env } from './env';
import { renderTemplate, sendEmail, type SendResult } from './email';
import { getSettings } from './settings';
import { pendingTasks } from './requirements';
import type { AccessLinkDoc, ExhibitorDoc, SettingsDoc, UserDoc } from './types';

const ACCESS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Create a single-use, hashed, expiring access link for an exhibitor user. */
export async function createAccessLink(userId: ObjectId, hash?: string): Promise<string> {
  const db = await getDb();
  const token = newToken();
  await db.collection<AccessLinkDoc>(COLLECTIONS.accessLinks).insertOne({
    _id: digest(token),
    userId,
    passwordVersion: passwordVersion(hash),
    expires: new Date(Date.now() + ACCESS_TTL_MS),
    createdAt: new Date(),
  });
  return `${env.portalBaseUrl}/access/${token}`;
}

function templateVars(e: ExhibitorDoc, s: SettingsDoc, link: string, extra: Record<string, string> = {}) {
  const pending = pendingTasks(e, s)
    .map((t) => `  • ${t.label}${t.blocked ? ' (with organizer)' : ''}`)
    .join('\n');
  return {
    contact: e.contactName || 'Exhibitor',
    company: e.company || e.email,
    eventName: `${s.event.name} ${s.event.year}`,
    eventDates: s.event.datesLabel,
    venue: s.event.venue,
    formsDeadline: s.deadlines.formsDeadline,
    pending: pending || '  • (no outstanding items)',
    link,
    approval: e.approval,
    remarks: e.remarks || '',
    ...extra,
  };
}

/**
 * Onboard or re-notify an exhibitor: mint a fresh link and send the chosen
 * template to that single recipient. Returns the send result. Email failure
 * never loses the exhibitor record (handled by caller).
 */
export async function notifyExhibitor(
  exhibitor: ExhibitorDoc,
  templateKey: string,
  extraVars: Record<string, string> = {},
  batchId?: string,
): Promise<SendResult> {
  const db = await getDb();
  const user = await db.collection<UserDoc>(COLLECTIONS.users).findOne({ exhibitorId: exhibitor._id, role: 'exhibitor' });
  if (!user) return { to: exhibitor.email, status: 'failed', error: 'No linked user account' };
  const settings = await getSettings();
  if (exhibitor.active === false) return { to: exhibitor.email, status: 'failed', error: 'Account inactive' };
  const link = !user.passwordHash || user.mustSetPassword || templateKey === 'renewal' ? await createAccessLink(user._id, user.passwordHash) : `${env.portalBaseUrl}/sign-in`;
  const tpl = settings.emailTemplates[templateKey] ?? settings.emailTemplates.reminder;
  const vars = templateVars(exhibitor, settings, link, extraVars);
  const renderedBody = renderTemplate(extraVars.body ?? tpl.body, vars);
  const instructions = link.includes('/access/') ? 'Open your private link to copy the temporary password and set a new password. The link is valid for 7 days.' : 'Sign in with your existing password.';
  return sendEmail({
    to: exhibitor.email,
    subject: renderTemplate(extraVars.subject ?? tpl.subject, vars),
    body: `${renderedBody}${renderedBody.includes(link) ? '' : `\n\n${link}`}\n\n${instructions}`,
    template: templateKey,
    batchId,
  });
}
