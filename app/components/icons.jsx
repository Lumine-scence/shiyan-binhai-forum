'use client';

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  viewBox: '0 0 24 24',
  'aria-hidden': true,
};

export const IconHome = (p) => (
  <svg {...base} {...p}><path d="M3 10.4 12 3l9 7.4V20a1 1 0 0 1-1 1h-5.2v-6.2H9.2V21H4a1 1 0 0 1-1-1z" /></svg>
);
export const IconBell = (p) => (
  <svg {...base} {...p}><path d="M18 8a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6" /><path d="M10.3 19a2 2 0 0 0 3.4 0" /></svg>
);
export const IconGrid = (p) => (
  <svg {...base} {...p}><rect x="3.5" y="3.5" width="7" height="7" rx="2.2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2.2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2.2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2.2" /></svg>
);
export const IconChat = (p) => (
  <svg {...base} {...p}><path d="M21 11.6a8.4 8.4 0 0 1-8.5 8.4 8.6 8.6 0 0 1-3.7-.8L3 21l1.8-5.5a8.2 8.2 0 0 1-.8-3.9A8.4 8.4 0 0 1 12.4 3 8.4 8.4 0 0 1 21 11.6z" /></svg>
);
export const IconSearch = (p) => (
  <svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.6-3.6" /></svg>
);
export const IconPlus = (p) => (
  <svg {...base} {...p}><path d="M12 5v14M5 12h14" /></svg>
);
export const IconHeart = (p) => (
  <svg {...base} {...p}><path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l7.8-7.5 1-1a5.5 5.5 0 0 0 0-7.8z" /></svg>
);
export const IconBack = (p) => (
  <svg {...base} {...p}><path d="M9.5 17 4 12l5.5-5" /><path d="M4 12h10.5A5.5 5.5 0 0 1 20 17.5V19" /></svg>
);
export const IconMoon = (p) => (
  <svg {...base} {...p}><path d="M20.8 13.2A8.6 8.6 0 0 1 10.8 3.2a8.8 8.8 0 1 0 10 10z" /></svg>
);
export const IconSun = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="4.2" /><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7" /></svg>
);
export const IconCheck = (p) => (
  <svg {...base} {...p}><path d="m4 12.5 5 5L20 6.5" /></svg>
);
export const IconX = (p) => (
  <svg {...base} {...p}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const IconSend = (p) => (
  <svg {...base} {...p}><path d="M21 3 10.5 13.5M21 3l-6.5 18-4-7-7-4z" /></svg>
);
export const IconPodium = (p) => (
  <svg {...base} {...p}><path d="M4 20h16" /><rect x="5" y="11" width="3.4" height="7" rx="1" /><rect x="10.3" y="6" width="3.4" height="12" rx="1" /><rect x="15.6" y="9" width="3.4" height="9" rx="1" /></svg>
);
export const IconPoll = (p) => (
  <svg {...base} {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 15.5v-3M12 15.5v-6M16 15.5v-4.5" /></svg>
);
export const IconMap = (p) => (
  <svg {...base} {...p}><path d="M9 3.8 3.4 6.4a.8.8 0 0 0-.4.7v12.6c0 .5.5.9 1 .7L9 17.8l6 2.6 5.6-2.6a.8.8 0 0 0 .4-.7V4.5c0-.5-.5-.9-1-.7L15 6.2z" /><path d="M9 3.8v14M15 6.2v14.2" /></svg>
);
export const IconMegaphone = (p) => (
  <svg {...base} {...p}><path d="M5.5 21V4.2" /><path d="M5.5 4.8h9.6l-1.4 3.2 1.4 3.2H5.5" /></svg>
);
export const IconShield = (p) => (
  <svg {...base} {...p}><path d="M12 3 5 6v6c0 4.5 3 7.7 7 9 4-1.3 7-4.5 7-9V6l-7-3z" /></svg>
);
export const IconUsers = (p) => (
  <svg {...base} {...p}><circle cx="9" cy="8" r="3.6" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16.5 5.2a3.6 3.6 0 0 1 0 6.6M18 14.6a6 6 0 0 1 3.5 5.4" /></svg>
);
export const IconLock = (p) => (
  <svg {...base} {...p}><rect x="4" y="10" width="16" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
);
export const IconEdit = (p) => (
  <svg {...base} {...p}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>
);
export const IconTrash = (p) => (
  <svg {...base} {...p}><path d="M4 7h16" /><path d="M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" /><path d="M6.5 7l.8 12A1.6 1.6 0 0 0 8.9 20.5h6.2a1.6 1.6 0 0 0 1.6-1.5l.8-12" /><path d="M10.5 11v6M13.5 11v6" /></svg>
);
export const IconChevron = (p) => (
  <svg {...base} {...p}><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg>
);
export const IconCamera = (p) => (
  <svg {...base} {...p}><path d="M4 8.5h2.6l1.3-2h8.2l1.3 2H20a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5z" /><circle cx="12" cy="14" r="3.2" /></svg>
);
export const IconMenu = (p) => (
  <svg {...base} {...p}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
export const IconStar = (p) => (
  <svg {...base} {...p}><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 17l-5.3 2.7 1.1-5.9-4.3-4.1 5.9-.8z" /></svg>
);
export const IconBook = (p) => (
  <svg {...base} {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" /></svg>
);
export const IconFlask = (p) => (
  <svg {...base} {...p}><path d="M9.5 3h5v5.2l4.6 8.4A2.2 2.2 0 0 1 17.2 20H6.8a2.2 2.2 0 0 1-1.9-3.4L9.5 8.2z" /><path d="M7.4 14h9.2" /></svg>
);
export const IconBall = (p) => (
  <svg {...base} {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5c2.4 2.3 3.7 5.3 3.7 8.5S14.4 18.2 12 20.5M12 3.5C9.6 5.8 8.3 8.8 8.3 12s1.3 6.2 3.7 8.5M3.6 9.4c2.6.9 5.4 1.4 8.4 1.4s5.8-.5 8.4-1.4M3.6 14.6c2.6-.9 5.4-1.4 8.4-1.4s5.8.5 8.4 1.4" /></svg>
);
export const IconFood = (p) => (
  <svg {...base} {...p}><path d="M5 3v8a3 3 0 0 0 6 0V3M8 11v10M16.5 3c-1.4 1.6-2 3.6-2 5.6 0 1.7.8 3 2 3.4V21" /></svg>
);
export const IconBed = (p) => (
  <svg {...base} {...p}><path d="M3 18v-7h13a4 4 0 0 1 4 4v3" /><path d="M3 11V7M3 18h18" /><circle cx="7.5" cy="8.5" r="1.8" /></svg>
);
export const IconGate = (p) => (
  <svg {...base} {...p}><path d="M4 21V8l8-4 8 4v13" /><path d="M9 21v-6h6v6" /><path d="M4 12h16" /></svg>
);
export const IconSpark = (p) => (
  <svg {...base} {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" /></svg>
);
export const IconLogout = (p) => (
  <svg {...base} {...p}><path d="M15 17l5-5-5-5M20 12H9M12 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6" /></svg>
);

export const ICON_MAP = {
  building: IconHome,
  book: IconBook,
  lab: IconFlask,
  sport: IconBall,
  food: IconFood,
  home: IconBed,
  hall: IconMegaphone,
  heart: IconHeart,
  gate: IconGate,
  map: IconMap,
  chat: IconChat,
  podium: IconPodium,
  poll: IconPoll,
  star: IconStar,
  shield: IconShield,
  users: IconUsers,
  spark: IconSpark,
};
