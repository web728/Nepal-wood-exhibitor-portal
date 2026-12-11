import { handle } from '@/lib/http';
import { importTemplateCsv } from '@/lib/import';

export const runtime = 'nodejs';

export const GET = handle(async () => {
  return new Response(importTemplateCsv(), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="nepalwood-exhibitor-import-template.csv"',
      'Cache-Control': 'no-store',
    },
  });
});
