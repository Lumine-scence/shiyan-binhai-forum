import fs from 'node:fs';
import path from 'node:path';

export const runtime = 'nodejs';

function emblemDataUri() {
  const p = path.join(process.cwd(), 'public', 'logos', 'emblem-256.png');
  const b = fs.readFileSync(p);
  return `data:image/png;base64,${b.toString('base64')}`;
}

const SITE = {
  name: '实验滨海论坛',
  fullName: '天津市实验中学滨海学校',
  en: 'TIANJIN EXPERIMENTAL BINHAI HIGH SCHOOL',
  motto: '实事求是 · 团结奋进',
};

export async function GET() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b3b23"/>
      <stop offset="55%" stop-color="#14683c"/>
      <stop offset="100%" stop-color="#219a58"/>
    </linearGradient>
    <radialGradient id="glow" cx="18%" cy="8%" r="70%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.20"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <circle cx="1010" cy="120" r="230" fill="#ffffff" opacity="0.05"/>
  <circle cx="110" cy="600" r="200" fill="#ffffff" opacity="0.05"/>
  <image href="${emblemDataUri()}" x="86" y="176" width="200" height="200"/>
  <text x="330" y="248" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="66" font-weight="800" fill="#ffffff">${SITE.name}</text>
  <text x="332" y="304" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="30" fill="#bfe8d0">${SITE.fullName}</text>
  <text x="332" y="356" font-family="Helvetica, Arial, sans-serif" font-size="19" letter-spacing="2" fill="#9fd6b6">${SITE.en}</text>
  <rect x="332" y="398" width="4" height="34" rx="2" fill="#63c08a"/>
  <text x="352" y="424" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="26" fill="#dcf3e5">${SITE.motto}</text>
  <text x="332" y="490" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="21" fill="#8fc9a6">校内论坛 · 发帖 · 投票 · 榜单 · 地图</text>
</svg>`;
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
