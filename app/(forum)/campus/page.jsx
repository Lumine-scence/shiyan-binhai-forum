import { db } from '@/lib/db';
import { seed } from '@/lib/seed';
import { SITE } from '@/lib/site';
import CampusMap from '../../components/CampusMap';

export const dynamic = 'force-dynamic';
export const metadata = { title: '校园地图' };

export default async function CampusPage() {
  seed();
  const rows = db().prepare('SELECT * FROM landmarks ORDER BY ord, id').all();
  const landmarks = rows.map((l) => ({ id: l.id, name: l.name, intro: l.intro, icon: l.icon, x: l.x, y: l.y }));

  const photos = [
    { src: '/img/campus-gate.jpg', cap: '校门与门牌石' },
    { src: '/img/campus-district.jpg', cap: '校门全景' },
    { src: '/img/campus-north-gate.jpg', cap: '航拍校园' },
    { src: '/img/campus-lake.jpg', cap: '校园水景' },
    { src: '/img/campus-motto.jpg', cap: '中庭主题雕塑' },
    { src: '/img/campus-hall.jpg', cap: '报告厅' },
    { src: '/img/campus-sports.jpg', cap: '田径运动场' },
    { src: '/img/campus-life.jpg', cap: '学生活动' },
    { src: '/img/campus-courts.jpg', cap: '室外球场' },
    { src: '/img/campus-overview.jpg', cap: '小剧场' },
    { src: '/img/campus-uniform.jpg', cap: '校服' },
    { src: '/img/tianjin-shiyan.jpg', cap: '天津市实验中学本部' },
  ];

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

      <CampusMap landmarks={landmarks} />

      <section className="section-head">
        <h2 className="section-title">校园实景</h2>
      </section>
      <div className="gallery">
        {photos.map((p) => (
          <figure key={p.src}>
            <img src={p.src} alt={p.cap} loading="lazy" />
            <figcaption>{p.cap}</figcaption>
          </figure>
        ))}
      </div>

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
