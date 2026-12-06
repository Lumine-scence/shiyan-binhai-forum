import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(req, ctx) {
  const { id } = await ctx.params;
  if (!id || typeof id !== 'string' || id.length > 40) {
    return new Response('not found', { status: 404 });
  }
  const row = db().prepare('SELECT mime, bytes FROM images WHERE id = ?').get(id);
  if (!row) return new Response('not found', { status: 404 });

  const bytes = row.bytes instanceof Uint8Array ? row.bytes : new Uint8Array(row.bytes);
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': row.mime || 'image/jpeg',
      'Content-Length': String(bytes.byteLength),
      // id 不可变，可以放心长缓存
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
