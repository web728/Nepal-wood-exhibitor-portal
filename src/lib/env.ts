function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

export const env = {
  get mongoUri() {
    return req('MONGODB_URI', 'mongodb://127.0.0.1:27017');
  },
  get mongoDb() {
    return req('MONGODB_DB', 'nepalwood_portal');
  },
  get sessionSecret() {
    const s = process.env.SESSION_SECRET ?? '';
    if (s.length < 32) {
      throw new Error('SESSION_SECRET must be set to at least 32 characters.');
    }
    return s;
  },
  get portalBaseUrl() {
    return (process.env.PORTAL_BASE_URL || process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
  },
  get emailTransport() {
    return 'smtp';
  },
  get emailFrom() {
    return process.env.EMAIL_FROM || `Nepal Wood Expo <${process.env.SMTP_USER || process.env.GMAIL_SENDER || process.env.GMAIL_USER || process.env.GMAIL_EMAIL || 'admin@futurextrade.com'}>`;
  },
  get smtp() {
    return {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT ?? 465),
      secure: (process.env.SMTP_SECURE ?? String(Number(process.env.SMTP_PORT || 465) === 465)) === 'true',
      user: process.env.SMTP_USER || process.env.GMAIL_SENDER || process.env.GMAIL_USER || process.env.GMAIL_EMAIL || '',
      pass: (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, ''),
    };
  },
  get reminderBatchSize() {
    return Number(process.env.REMINDER_BATCH_SIZE ?? 50);
  },
  get reminderThrottleMs() {
    return Number(process.env.REMINDER_THROTTLE_MS ?? 200);
  },
  get isProd() {
    return process.env.NODE_ENV === 'production';
  },
};
