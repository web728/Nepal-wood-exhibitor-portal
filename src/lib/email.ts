import nodemailer, { type Transporter } from 'nodemailer';
import { ObjectId } from 'mongodb';
import { env } from './env';
import { COLLECTIONS, getDb } from './db';
import type { EmailLogDoc } from './types';

export interface OutgoingEmail {
  to: string;
  subject: string;
  body: string;
  template: string;
  batchId?: string;
}

export interface SendResult {
  to: string;
  status: 'accepted' | 'failed';
  error?: string;
}

let cachedTransport: Transporter | null = null;

function getTransport(): Transporter {
  if (cachedTransport) return cachedTransport;
  const { host, port, secure, user, pass } = env.smtp;
  if (!user || !pass) throw new Error('Configure SMTP_USER and SMTP_PASS (Gmail app password).');
  cachedTransport = nodemailer.createTransport({ host, port, secure, auth: { user, pass }, pool: true, maxConnections: 3, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 30000 });
  return cachedTransport;
}

export function renderTemplate(tpl: string, vars: Record<string, string>): string {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => vars[k] ?? '');
}

/**
 * Send one email to one recipient. Recipients are never batched into a single
 * message, so exhibitors are never exposed to each other. Returns whether the
 * transport ACCEPTED the message — delivery confirmation is a separate concern
 * and is not implied here.
 */
export async function sendEmail(email: OutgoingEmail): Promise<SendResult> {
  const db = await getDb();
  const log: EmailLogDoc = {
    _id: new ObjectId(),
    to: email.to,
    subject: email.subject,
    template: email.template,
    status: 'queued',
    transport: env.emailTransport,
    at: new Date(),
    batchId: email.batchId,
  };
  try {
    const info = await getTransport().sendMail({ from: env.emailFrom, to: email.to, subject: email.subject, text: email.body });
    if (!info.accepted?.length) throw new Error('SMTP did not accept the recipient.');
    log.status = 'accepted';
    await db.collection<EmailLogDoc>(COLLECTIONS.emailLog).insertOne(log).catch(() => console.error("Email log write failed"));
    return { to: email.to, status: 'accepted' };
  } catch (e) {
    log.status = 'failed';
    log.error = e instanceof Error ? e.message : String(e);
    await db.collection<EmailLogDoc>(COLLECTIONS.emailLog).insertOne(log).catch(() => console.error("Email log write failed"));
    return { to: email.to, status: 'failed', error: log.error };
  }
}
