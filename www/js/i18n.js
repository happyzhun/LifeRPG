// i18n 核心：语言检测 + t(zh,en) 双语选择器
// 语言在页面加载时确定一次；切换语言 = 写状态 + location.reload()
// 直接读 localStorage 避免与 state.js/data.js 的循环 import
const KEYS = ['liferpg' + '_state_legacy_v4', 'liferpg' + '_state', 'liferpg' + String.fromCharCode(0x2026) + 'y_v4'];
export function detectLang() {
  try {
    for (const k of KEYS) {
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      const s = JSON.parse(raw);
      if (s && (s.language === 'zh' || s.language === 'en')) return s.language;
    }
  } catch (e) { /* 存档损坏 → 走系统语言 */ }
  const nav = (navigator.language || 'zh-CN').toLowerCase();
  return nav.startsWith('zh') ? 'zh' : 'en';
}

export const LANG = detectLang();
export const isEn = () => LANG === 'en';

// t('中文', 'English') — 按当前语言取一侧
export function t(zh, en) {
  return (LANG === 'en' && en !== undefined) ? en : zh;
}

// 静态 HTML 文案（index.html 固定文本）：整节点文本/属性 中文 → EN（本地化，非直译）
const EN_HTML = {
  '📤 分享这一刻': '📤 Share this moment',
  '完成': 'Done',
  '长按图片保存，分享给重要的人': 'Long-press the image to save it, then share',
  '冒险者': 'Adventurer', '新手旅程': 'New Journey',
  '🎯 目标 Lv.': '🎯 Goal Lv.', '还差49级': '49 levels to go',
  '今日完成': 'Done today', '⚡ 今日经验': "Today's XP", '🔥 连续': '🔥 Streak',
  '天': 'days', '本周': 'This week', '/7 天活跃': '/7 days active',
  '🛡️休息护盾：': '🛡️ Rest shields:', '枚': '',
  '综合数据': 'Overview', '本周完成': 'This week', '累计经验': 'Total XP', '获得勋章': 'Badges',
  '最近动态': 'Recent Activity', '任务大厅': 'Quest Board',
  '⚡ 系统任务': '⚡ System quests', '✨ 自定义': '✨ Custom', '✅ 已完成': '✅ Done',
  '角色属性': 'Growth',
  '💡 属性不用手动分配——完成同类任务会缓慢积累实践，属性随之成长，同类任务的经验加成也随之提高。点属性卡可去做对应任务。':
    '💡 No manual point-spending — finishing quests in a category quietly builds real skill, which grows that attribute and boosts XP for similar quests. Tap a card to work on it.',
  '勋章殿堂': 'Badge Hall', '金币宝箱商店': 'Chest Shop', '当前持有金币': 'Gold',
  '系统宝箱': 'System chests', '➕新建自定义宝箱': '➕ New custom chest',
  '设置': 'Settings', '👤 个人资料': '👤 Profile', '头像': 'Avatar',
  '角色名称': 'Name', '个人简介': 'Motto', '目标等级': 'Goal level',
  '📊 数据管理': '📊 Data', '重置进度': 'Reset progress', '重置': 'Reset',
  '导出数据': 'Export save', '导出': 'Export', '导入数据': 'Import save', '导入': 'Import',
  '💾 保存设置': '💾 Save',
  '🌱 欢迎来到 Life RPG': '🌱 Welcome to Life RPG', '你的年龄段': 'Your age group',
  '儿童': 'Kids', '少年 13-17': 'Teens 13–17', '成年 18-59': 'Adults 18–59', '长者 60+': 'Seniors 60+',
  '感兴趣的方向（多选，决定「✨为你」推荐）': 'Interests (pick any — they shape your ✨ For You picks)',
  '运动': 'Sports', '阅读': 'Reading', '效率': 'Productivity', '社交': 'Social', '亲子': 'Family',
  '烹饪': 'Cooking', '创造': 'Creative', '正念': 'Mindfulness', '探索': 'Explore',
  '性别（可选，只用于形象，不影响任务推荐）': 'Gender (optional — looks only, never steers your quests)',
  '女': 'Female', '男': 'Male', '不愿透露': 'Prefer not to say',
  '以后再说': 'Maybe later', '开始冒险': 'Start adventure',
  '信息只保存在本机，可在设置里随时修改。': 'Everything stays on your device — change it anytime in Settings.',
  '✨ 创建新任务': '✨ New quest', '任务名称': 'Quest name', '任务描述': 'Description', '任务分类': 'Category',
  '🎯 自定义': '🎯 Custom', '💚 健康': '💚 Health', '💙 学习': '💙 Learning', '💛 效率': '💛 Productivity',
  '💗 社交': '💗 Social', '💜 财务': '💜 Finance', '💠 心态': '💠 Mindset', '❤️ 创造': '❤️ Creative',
  '难度': 'Difficulty', '🟢 简单': '🟢 Easy', '🟡 中等': '🟡 Medium', '🔴 困难': '🔴 Hard', '🟣 传奇': '🟣 Legendary',
  '类型': 'Type', '一次性任务': 'One-time', '每日任务': 'Daily', '每周任务': 'Weekly',
  '建议时段': 'Best time', '🕐 全天任意时间': '🕐 Anytime', '🌅 晨间（11点前）': '🌅 Morning (before 11)',
  '☀️ 午间（11-17点）': '☀️ Midday (11–17)', '🌙 晚间（17点后）': '🌙 Evening (after 17)',
  '取消': 'Cancel', '创建任务': 'Create quest',
  '🎁 创建自定义宝箱': '🎁 New custom chest', '宝箱图标(emoji)': 'Chest icon (emoji)', '宝箱名称': 'Chest name',
  '消耗金币': 'Cost (gold)', '奖励描述（开箱展示内容）': 'Reward description (shown on opening)',
  '开箱限制': 'Opening limits', '无限制（可无限次开启）': 'Unlimited opens',
  '每日可开启次数': 'Opens per day', '每日最大开启次数': 'Max daily opens', '保存宝箱': 'Save chest',
  '🏅 勋章详情': '🏅 Badge', '关闭': 'Close', '🎁 开启宝箱': '🎁 Open chest', '确定': 'OK', '等级提升!': 'Level up!',
  '总览': 'Home', '任务': 'Quests', '属性': 'Growth', '勋章': 'Badges', '兑换': 'Rewards',
};
const EN_ATTRS = {
  '输入你的名字': 'Your name', '写下你的座右铭或简介...': 'A motto or short bio...',
  '无上限': 'No cap', '输入任务名称': 'Quest name', '描述任务内容...': "What's the quest?",
  '例如 🎬 🍔 🎮': 'e.g. 🎬 🍔 🎮', '例如：奖励一场电影': 'e.g. a movie night on yourself',
  '例：奖励自己看一场喜欢的电影，放松身心': 'e.g. treat yourself to a favorite movie and unwind',
  '输入你的名字': 'Your name', '写下你的座右铭（可选）': 'A motto, if you like (optional)',
};

export function applyStaticI18n() {
  if (LANG !== 'en') return;
  document.title = 'Life RPG — Grow a little every day';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const key = (n.textContent || '').trim();
    if (key && key in EN_HTML) n.textContent = n.textContent.replace(key, EN_HTML[key]);
  }
  for (const el of document.querySelectorAll('[placeholder],[title]')) {
    const p = el.getAttribute('placeholder');
    if (p && p in EN_ATTRS) el.setAttribute('placeholder', EN_ATTRS[p]);
    const ti = el.getAttribute('title');
    if (ti && ti in EN_HTML) el.setAttribute('title', EN_HTML[ti]);
  }
}
