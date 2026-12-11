import { randomBytes, scryptSync, scrypt, timingSafeEqual, createHmac } from 'node:crypto';
import { env } from './env.ts';

/**
 * Password hashing with scrypt (no native dependency). Format:
 *   scrypt$<N>$<saltHex>$<hashHex>
 */
const SCRYPT_COST = 16384;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const derived = scryptSync(password.normalize('NFKC'), salt, 64, { N: SCRYPT_COST });
  return `scrypt$${SCRYPT_COST}$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string | undefined): boolean {
  if (!stored) return false;
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'scrypt') return false;
  const N = Number(parts[1]);
  const salt = Buffer.from(parts[2], 'hex');
  const expected = Buffer.from(parts[3], 'hex');
  try {
    const derived = scryptSync(password.normalize('NFKC'), salt, expected.length, { N });
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/** A high-entropy opaque token given to the user (never stored raw). */
export function newToken(): string {
  return randomBytes(32).toString('hex'); // 64 hex chars
}

export function isToken(t: string): boolean {
  return /^[a-f0-9]{64}$/.test(t);
}

/**
 * Keyed digest stored in the DB. We store only the digest of a session/access
 * token, so a database read cannot be replayed to impersonate a user.
 */
export function digest(token: string): string {
  return createHmac('sha256', env.sessionSecret).update(token).digest('hex');
}

export function temporaryPassword(token: string): string { return digest('temporary:' + token).slice(0, 24); }
export function passwordVersion(hash?: string): string { return hash ? digest('password-version:' + hash) : ''; }
export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await new Promise<Buffer>((resolve, reject) => scrypt(password.normalize('NFKC'), salt, 64, { N: SCRYPT_COST }, (err, key) => err ? reject(err) : resolve(key)));
  return `scrypt$${SCRYPT_COST}$${salt.toString('hex')}$${derived.toString('hex')}`;
}
export async function verifyPasswordAsync(password: string, stored?: string): Promise<boolean> {
  if (!stored) return false;
  const parts = stored.split('$');
  if (parts.length !== 4) return false;
  const [kind, cost, saltHex, hashHex] = parts;
  if (kind !== 'scrypt' || Number(cost) !== SCRYPT_COST || !/^[a-f0-9]{32}$/.test(saltHex) || !/^[a-f0-9]{128}$/.test(hashHex)) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const key = await new Promise<Buffer>((resolve, reject) => scrypt(password.normalize('NFKC'), Buffer.from(saltHex, 'hex'), 64, { N: SCRYPT_COST }, (err, value) => err ? reject(err) : resolve(value)));
  return timingSafeEqual(key, expected);
}
