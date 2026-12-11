import { type NextRequest } from 'next/server';
import { ObjectId, GridFSBucket } from 'mongodb';
import { Readable } from 'node:stream';
import { getDb } from '@/lib/db';
import { error, handle, requireUser } from '@/lib/http';

export const runtime = 'nodejs';

/** Stream a stored upload. Exhibitors may only read their own files. */
export const GET = handle(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return error('Not found.', 404);

  const db = await getDb();
  const query: Record<string, unknown> = { _id: new ObjectId(id) };
  if (u.role !== 'admin') query['metadata.exhibitor'] = new ObjectId(u.exhibitorId);
  const fileDoc = await db.collection('uploads.files').findOne(query);
  if (!fileDoc) return error('Not found.', 404);

  const bucket = new GridFSBucket(db, { bucketName: 'uploads' });
  const type = (fileDoc as { contentType?: string; metadata?: { type?: string } }).contentType
    ?? (fileDoc as { metadata?: { type?: string } }).metadata?.type
    ?? 'application/octet-stream';
  const web = Readable.toWeb(bucket.openDownloadStream(new ObjectId(id))) as unknown as ReadableStream;
  return new Response(web, {
    headers: {
      'Content-Type': type,
      'Content-Disposition': `inline; filename="${String((fileDoc as { filename?: string }).filename ?? 'file')}"`,
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
});
