/** Accept shared Drive files/folders only. Links are stored, never fetched by the server. */
export function isDriveLink(value: string): boolean {
  if (!value) return true;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && u.hostname === 'drive.google.com' && !u.username && !u.password && !u.port && (
      /^\/file\/d\/[A-Za-z0-9_-]+(?:\/|$)/.test(u.pathname) ||
      /^\/drive\/(?:u\/\d+\/)?folders\/[A-Za-z0-9_-]+(?:\/|$)/.test(u.pathname) ||
      (u.pathname === '/open' && /^[A-Za-z0-9_-]+$/.test(u.searchParams.get('id') ?? ''))
    );
  } catch { return false; }
}
