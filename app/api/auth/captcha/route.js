import { db } from '@/lib/db';
import { randomCode, renderCaptchaSvg } from '@/lib/captcha';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const d = db();
  const code = randomCode(4);
  const id = crypto.randomUUID();
  d.prepare('INSERT INTO captchas (id,code,created_at) VALUES (?,?,?)').run(id, code, Date.now());
  // 清理 10 分钟前的
  d.prepare('DELETE FROM captchas WHERE created_at < ?').run(Date.now() - 600000);
  const svg = renderCaptchaSvg(code);
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'no-store, must-revalidate',
      'Set-Cookie': `sybh_captcha=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`,
    },
  });
}
