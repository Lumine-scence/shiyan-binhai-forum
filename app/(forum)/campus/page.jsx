import { db } from '@/lib/db';
import { seed } from '@/lib/seed';
import { currentUser, isAdmin, publicUser, getSetting } from '@/lib/auth';
import { SITE } from '@/lib/site';
import CampusMapBlock from '../../components/CampusMapBlock';
import CampusPhotos from '../../components/CampusPhotos';

export const dynamic = 'force-dynamic';
export const metadata = { title: '校园地图' };

function parseImages(raw) {
  try {
    const arr = JSON.parse(raw || '[]');
    return Array.isArray(arr) ? arr.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export default async function CampusPage() {
  seed();
  const d = db();
  const u = currentUser();
  const me = publicUser(u);

  const mapImage = getSetting('map_image', '/img/campus-aerial.jpg');
  const landmarkRows = d.prepare('SELECT * FROM landmarks ORDER BY ord, id').all();
  const landmarks = landmarkRows.map((l) => ({
    id: l.id,
    name: l.name,
    intro: l.intro || '',
    icon: l.icon,
    x: l.x,
    y: l.y,
    ord: l.ord || 0,
    image: l.image || '',
    images: parseImages(l.images),
    updatedAt: l.updated_at || 0,
  }));

  const photoRows = d.prepare(`
    SELECT p.*, u.nickname, u.number
    FROM campus_photos p LEFT JOIN users u ON u.id = p.user_id
    ORDER BY p.created_at DESC, p.id DESC LIMIT 60
  `).all();
  const photos = photoRows.map((p) => ({
    id: p.id,
    imagePath: p.image_path,
    caption: p.caption || '',
    createdAt: p.created_at,
    author: { nickname: p.nickname || '已注销', number: p.number || 0 },
    canManage: !!u && (u.id === p.user_id || isAdmin(u)),
  }));

  return (
    <div className="shell">
      <div className="page-head">
        <div className="page-head-row">
          <div className="page-head-main">
            <span className="page-kicker">CAMPUS</span>
            <h1 className="page-title">校园地图</h1>
          </div>
        </div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
          {SITE.fullName} · {landmarks.length} 处地标，点一下看看它在哪儿。
        </p>
      </div>

      <CampusMapBlock landmarks={landmarks} mapImage={mapImage} editable={!!me} />

      {landmarks.length === 0 && (
        <div className="empty" style={{ padding: '24px 16px' }}>
          <p className="muted">还没有地标。{me ? '点上面的「添加地标」，在地图上点一下就建好了。' : '登录后就能添加。'}</p>
        </div>
      )}

      <CampusPhotos photos={photos} me={me} />

      <section className="section-head">
        <h2 className="section-title">学校信息</h2>
      </section>
      <div className="school-card">
        <div className="school-card-body">
          <h3 className="school-card-title">{SITE.fullName}</h3>
          <p className="school-card-en">{SITE.enName}</p>
          <dl className="school-facts">
            <div className="school-fact"><dt>校训</dt><dd>{SITE.culture.motto}</dd></div>
            <div className="school-fact"><dt>校风</dt><dd>{SITE.culture.ethos}</dd></div>
            <div className="school-fact"><dt>教风</dt><dd>{SITE.culture.teaching}</dd></div>
            <div className="school-fact"><dt>学风</dt><dd>{SITE.culture.learning}</dd></div>
            <div className="school-fact"><dt>建校</dt><dd>{SITE.founded}</dd></div>
            <div className="school-fact"><dt>性质</dt><dd>{SITE.nature}</dd></div>
            <div className="school-fact"><dt>举办方</dt><dd>{SITE.sponsor}</dd></div>
            <div className="school-fact"><dt>地址</dt><dd>{SITE.address}</dd></div>
            <div className="school-fact"><dt>校区</dt><dd>{SITE.campus2}</dd></div>
          </dl>
        </div>
      </div>
      <div style={{ height: 16 }} />
    </div>
  );
}
