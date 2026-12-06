import { db } from '@/lib/db';
import { seed } from '@/lib/seed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  seed();
  const d = db();
  const rows = d.prepare('SELECT * FROM landmarks ORDER BY ord, id').all();
  const announcements = d.prepare('SELECT * FROM announcements ORDER BY pinned DESC, created_at DESC LIMIT 20').all();
  const activities = d.prepare('SELECT * FROM activities ORDER BY starts_at ASC LIMIT 20').all();
  return Response.json({
    landmarks: rows.map((l) => ({ id: l.id, name: l.name, intro: l.intro, icon: l.icon, x: l.x, y: l.y })),
    announcements: announcements.map((a) => ({ id: a.id, title: a.title, body: a.body, tag: a.tag, pinned: !!a.pinned, createdAt: a.created_at })),
    activities: activities.map((a) => ({ id: a.id, title: a.title, body: a.body, place: a.place, startsAt: a.starts_at, createdAt: a.created_at })),
  });
}
