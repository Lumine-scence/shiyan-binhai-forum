export const SITE = {
  name: '实验滨海论坛',
  shortName: '实验滨海',
  fullName: '天津市实验中学滨海学校',
  enName: 'TIANJIN EXPERIMENTAL BINHAI HIGH SCHOOL',
  motto: '实事求是',
  mottoFull: '实事求是 · 团结奋进',
  schoolYear: '2015',
  since: '2015',
  city: '天津 · 滨海新区',
  region: '北塘街道 · 欣嘉园',
  address: '天津市滨海新区北塘街道欣嘉园欣荣道 80 号',
  campus2: '求是校区（2025 年秋季启用）',
  founded: '2015 年 9 月',
  nature: '国有公办全日制完全中学',
  sponsor: '天津市教育委员会 · 滨海新区教育体育局',
  intro:
    '依托天津市实验中学优质教育资源创办，坐落在滨海新区北塘欣嘉园，是一所国有公办全日制完全中学。建筑面积约 5.5 万平方米，规划 60 个教学班，以人工智能与教育教学深度融合为办学特色，2025 年秋季求是校区正式启用。',
  description: '实验滨海校内论坛：发帖、看公告、找同学、打榜单。实事求是。',
  tagline: '实事求是，此处发声。',
  lead: '属于实验滨海人的校内角落——发一条帖子、投一次票、打一个榜，看看今天校园里正在发生什么。',
  pill: 'EXPERIMENTAL BINHAI · 校内专属',
  stats: { members: 1376, posts: 143, boards: 35 },
  culture: {
    motto: '实事求是',
    ethos: '忠诚 · 报国 · 勤奋 · 进取',
    teaching: '敬业 · 爱生 · 严谨 · 探求',
    learning: '勤学 · 善问 · 博闻 · 务实',
  },
};

export const NAV = [
  { href: '/', label: '主页' },
  { href: '/announcements', label: '动态' },
  { href: '/features', label: '功能' },
  { href: '/messages', label: '私信' },
];

export const FEATURES = [
  { icon: 'chat', title: '校园广场', desc: '发帖讨论、热榜排行与 @同学 互动' },
  { icon: 'podium', title: '领奖台榜单', desc: '人人可提名，每天 5 票投出校园前三' },
  { icon: 'poll', title: '校园投票', desc: '发起单选或多选，截止自动揭晓结果' },
  { icon: 'map', title: '地图与私信', desc: '14 处校园建筑导览，双向好友才可私聊' },
];

// 校园地标：用于校园地图导览
export const LANDMARKS = [
  { name: '校门与门牌石', intro: '欣荣道 80 号主入口，红砖门牌石镌校名，毕业照固定机位', icon: 'gate', x: 50, y: 88 },
  { name: '主教学楼', intro: '红砖立面加中央玻璃幕墙，普通教室与年级办公室', icon: 'building', x: 50, y: 64 },
  { name: '实验楼', intro: '理化生与数字化探究实验室', icon: 'lab', x: 30, y: 58 },
  { name: '图书馆', intro: '藏书与自习空间，阅读节举办地', icon: 'book', x: 70, y: 56 },
  { name: '体育馆', intro: '室内篮球、羽毛球、乒乓球，校队训练据点', icon: 'sport', x: 22, y: 40 },
  { name: '田径运动场', intro: '400 米塑胶跑道加人工草皮，校运会主场', icon: 'sport', x: 52, y: 34 },
  { name: '球类场地群', intro: '室外篮球、网球、排球连片，课间三对三', icon: 'sport', x: 76, y: 34 },
  { name: '学生食堂', intro: '分楼层分窗口，人气菜品常年话题', icon: 'food', x: 78, y: 72 },
  { name: '学生宿舍', intro: '住宿生生活区', icon: 'home', x: 24, y: 76 },
  { name: '报告厅', intro: '开学典礼、艺术节、讲座，红色大屏标志画面', icon: 'hall', x: 62, y: 78 },
  { name: '创客 · 人工智能实验室', intro: '「AI+教育」特色空间，机器人、编程、虚拟实验', icon: 'lab', x: 38, y: 48 },
  { name: '心理健康辅导中心', intro: '个体咨询室与放松室', icon: 'heart', x: 16, y: 62 },
  { name: '校史馆', intro: '2015 年建校以来历程与集团化办学成果', icon: 'building', x: 40, y: 22 },
  { name: '求是校区', intro: '2025 年秋启用，连廊式建筑群与智慧教学设备', icon: 'building', x: 84, y: 16 },
];
