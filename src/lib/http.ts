import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, resolveUser } from './session';
import type { PublicUser } from './types';
import type { ObjectId } from 'mongodb';

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

export function error(message: string, status = 400): NextResponse {
  return json({ error: message }, status);
}

/**
 * CSRF defence for state-changing requests: require a same-origin request.
 * Browsers send Origin on POST/PUT/PATCH/DELETE; we reject cross-origin.
 */
export function assertSameOrigin(req: NextRequest): boolean {
  if (req.method === 'GET' || req.method === 'HEAD') return true;
  const origin = req.headers.get('origin');
  if (!origin) return false; // modern browsers always send Origin for CORS-sensitive methods
  try {
    return new URL(origin).origin === new URL(req.url).origin;
  } catch {
    return false;
  }
}

export type AuthedUser = PublicUser & { _id: ObjectId };

export async function getUser(req: NextRequest): Promise<AuthedUser | null> {
  return resolveUser(req.cookies.get(SESSION_COOKIE)?.value);
}

/** Guard helper — returns user or throws an HttpError. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(req: NextRequest): Promise<AuthedUser> {
  const u = await getUser(req);
  if (!u) throw new HttpError(401, 'Sign in required.');
  return u;
}

export async function requireAdmin(req: NextRequest): Promise<AuthedUser> {
  const u = await requireUser(req);
  if (u.role !== 'admin') throw new HttpError(403, 'Organizer access required.');
  return u;
}

export async function requireExhibitor(req: NextRequest): Promise<AuthedUser> {
  const u = await requireUser(req);
  if (u.role !== 'exhibitor' || !u.exhibitorId) throw new HttpError(403, 'Exhibitor access required.');
  return u;
}

/** Wrap a handler so thrown HttpErrors become JSON responses. */
export function handle(fn: (req: NextRequest, ctx: any) => Promise<Response>) {
  return async (req: NextRequest, ctx: any): Promise<Response> => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return error(e.message, e.status);
      console.error('[api] unhandled error', e);
      return error('Request failed. Please check your input or try again.', 500);
    }
  };
}
