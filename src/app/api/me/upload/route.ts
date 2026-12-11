import { type NextRequest } from 'next/server';
import { ObjectId, GridFSBucket } from 'mongodb';
import { Readable } from 'node:stream';
import { getDb } from '@/lib/db';
import { assertSameOrigin, error, handle, json, requireExhibitor } from '@/lib/http';

export const runtime = 'nodejs';
const MAX_BYTES = 10 * 1024 * 1024;

function sniff(buf: Buffer): 'application/pdf' | 'image/jpeg' | null {
  if (buf.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  return null;
}

export const POST = handle(async (req: NextRequest) => {
  if (!assertSameOrigin(req)) return error('Invalid request origin.', 403);
  const u = await requireExhibitor(req);
  const form = await req.formData();
  const file = form.get('file');
  if (!file || typeof (file as File).arrayBuffer !== 'function') return error('No file provided.', 400);
  const f = file as File;
  if (f.size > MAX_BYTES) return error('File must be 10 MB or smaller.', 400);
  const buf = Buffer.from(await f.arrayBuffer());
  const type = sniff(buf);
  if (!type) return error('Only PDF or JPEG files are accepted.', 400);

  const db = await getDb();
  const bucket = new GridFSBucket(db, { bucketName: 'uploads' });
  const exhibitorId = new ObjectId(u.exhibitorId);
  const safeName = String(f.name || 'upload').replace(/[^\w.\- ]/g, '_').slice(0, 160);
  const stream = bucket.openUploadStream(safeName, { contentType: type, metadata: { exhibitor: exhibitorId, type, kind: String(form.get('kind') ?? 'document').slice(0, 40) } });
  await new Promise<void>((resolve, reject) => {
    Readable.from(buf).pipe(stream).on('finish', () => resolve()).on('error', reject);
  });
  return json({ id: String(stream.id), name: safeName, type });
});
