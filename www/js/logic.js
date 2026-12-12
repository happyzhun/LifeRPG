import { t } from './i18n.js';
// 游戏逻辑 — 复刻 v3-2，修复 bug：
// 1) 日期统一用本地 YYYY-MM-DD（原 toDateString()）
// 2) 任务完成状态统一走 taskCompletions（系统/自定义一致）
// 3) 宝箱奖励声明式 apply，可序列化
import { getState, saveState, todayKey, dayOffsetKey } from './state.js';
import { SYSTEM_TASKS, BADGES, SHOP_CHESTS, WISE_WORDS, attrValue } from './data.js';

export function xpNeededForLevel(lvl) { return Math.floor(100 * Math.pow(lvl, 2.2)); }

// 属性已改为从任务实践推导（见 data.js attrValue），不再支持手动分配
const CAT_ATTR = { health: 'STR', learning: 'INT', efficiency: 'FOC', social: 'CHA', creation: 'CRE', mindset: 'WIL' };

export const AGE_BANDS = { child: [6, 12], teen: [13, 17], adult: [18, 59], older: [60, 200] };
// 任务与用户档案匹配: 年龄段 + 兴趣标签(性别不参与任务定向)
export function matchProfile(task, profile) {
  const band = (profile && profile.ageBand) || 'adult';
  const [amin, amax] = task.age || [6, 200];
  const [bmin, bmax] = AGE_BANDS[band] || AGE_BANDS.adult;
  if (bmax < amin || bmin > amax) return false;
  const ints = profile && profile.interests;
  if (ints && ints.length && task.tags && task.tags.length) return task.tags.some(t => ints.includes(t));
  return true;
}
export function profileTagHit(task, profile) {
  const ints = profile && profile.interests;
  return !!(ints && ints.length && task.tags && task.tags.some(t => ints.includes(t)));
}

export function rollDaily() {
  // 今日累计器，跨天自动清零
  const s = getState();
  const today = todayKey();
  if (!s.daily || s.daily.date !== today) s.daily = { date: today, xp: 0, gold: 0, cats: {} };
  return s.daily;
}
export function todayDoneCount(today = todayKey()) {
  const s = getState();
  return Object.values(s.taskCompletions).filter(a => a.includes(today)).length;
}
export function weekActiveDays() {
  const s = getState();
  let n = 0;
  for (let i = 0; i < 7; i++) if (s.dailyCheckins[dayOffsetKey(-i)]) n++;
  return n;
}
export function weekCompleted() {
  const s = getState();
  const keys = new Set(Array.from({ length: 7 }, (_, i) => dayOffsetKey(-i)));
  let n = 0;
  for (const arr of Object.values(s.taskCompletions)) n += arr.filter(d => keys.has(d)).length;
  return n;
}

// ===== 时段窗口 + 计数任务（习惯养成：对的时间做对的事，小步累计） =====
export function currentWindow() {
  const h = new Date().getHours();
  return h < 11 ? 'am' : h < 17 ? 'noon' : 'pm';
}
export function isOutOfWindow(task) {
  const w = task.time || 'any';
  return w !== 'any' && w !== currentWindow();
}
export function getCount(taskId) {
  const c = getState().taskCount[taskId];
  return (c && c.date === todayKey()) ? c.n : 0;
}
export function bumpCount(taskId, delta, ui) {
  const s = getState(); const task = findTask(taskId);
  if (!task || !task.count) return;
  const cur = getCount(taskId);
  const next = Math.max(0, Math.min(task.count.target, cur + delta));
  if (next === 0) delete s.taskCount[taskId];
  else s.taskCount[taskId] = { date: todayKey(), n: next };
  if (next === task.count.target && !isTaskDoneToday(taskId, todayKey())) { saveState(); completeTask(taskId, ui); }
  else { saveState(); ui.renderTasks(); ui.updateAll(); }
}
export function pendingToday() {
  const s = getState();
  return [...SYSTEM_TASKS, ...s.tasks].filter(t => !isTaskDoneToday(t.id, todayKey()) && !isTaskGiveUpToday(t.id, todayKey())).length;
}
export function pendingInWindow() {
  const s = getState(); const w = currentWindow();
  return [...SYSTEM_TASKS, ...s.tasks].filter(t => (t.time || 'any') === w
    && !isTaskDoneToday(t.id, todayKey()) && !isTaskPartDoneToday(t.id, todayKey())
    && !isTaskGiveUpToday(t.id, todayKey())).length;
}

export function addXP(amount) {
  const s = getState();
  s.xp += amount; s.totalXP += amount;
  rollDaily().xp += amount;
  let leveledUp = false;
  while (s.xp >= xpNeededForLevel(s.level)) { s.xp -= xpNeededForLevel(s.level); s.level++; leveledUp = true; }
  if (leveledUp) ui_ref.showLevelUp(s.level);
  saveState();
}
export function addGold(amount) { const s = getState(); s.gold += amount; s.totalGold += amount; if (amount > 0) rollDaily().gold += amount; saveState(); }

export function addLog(text, xp = 0) {
  const s = getState();
  const now = new Date();
  const h = now.getHours();
  if (h >= 2 && h < 4) s.nightOwl = true;
  if (h >= 4 && h < 6) s.earlyBird = true;
  s.logs.unshift({ date: todayKey(), time: `${String(h).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, text, xp });
  if (s.logs.length > 100) s.logs.length = 100;
  saveState();
}

export function checkDailyStreak() {
  const s = getState();
  const today = todayKey();
  const yesterday = dayOffsetKey(-1);
  if (s.lastActiveDate === today) return;
  if (s.lastActiveDate !== yesterday && s.lastActiveDate) {
    if (s.shieldCount > 0) {
      s.shieldCount -= 1;
      addLog(t('🛡️休息护盾生效，抵御断签，连续天数保留', '🛡️ Rest Shield activated — the missed day is guarded, streak kept'), 0);
    } else {
      if (s.streak > 0) s.streakAfterBreak = true;
      s.streak = 0;
    }
  }
  s.lastActiveDate = today;
  saveState();
}

export function recordDailyCheckin() {
  const s = getState();
  const today = todayKey();
  s.lastActiveDate = today; // 断签判定锚点必须随打卡刷新(v1.8.22: 热会话跨午夜不重载时 init 不再跑到, 锚点过期=次日冷启动假断签)
  if (!s.dailyCheckins[today]) {
    s.dailyCheckins[today] = true;
    const oldStreak = s.streak;
    s.streak++;
    s.maxStreak = Math.max(s.maxStreak || 0, s.streak); // v1.8.30: 最长连续纪录(成长档案用)
    if (Math.floor(s.streak / 7) > Math.floor(oldStreak / 7)) {
      s.shieldCount += 1;
      addLog(t('🛡️获得一枚休息护盾！断签时自动保护连续天数', '🛡️ A Rest Shield is yours! It auto-guards your streak if a day slips'), 0);
      ui_ref.toast(t('🛡️获得休息护盾！可以抵御一次断签', '🛡️ Rest Shield earned! It guards one missed day'), 'success');
    }
    addLog(t('🔥 每日打卡成功', '🔥 Daily check-in complete!'), 5);
    addXP(5); addGold(2);
    saveState();
  }
}

export function findTask(taskId) {
  const s = getState();
  return SYSTEM_TASKS.find(t => t.id === taskId) || s.tasks.find(t => t.id === taskId);
}

export function isTaskDoneToday(taskId, today = todayKey()) {
  const s = getState();
  return s.taskCompletions[taskId] && s.taskCompletions[taskId].includes(today);
}
export function isTaskPartDoneToday(taskId, today = todayKey()) {
  const s = getState();
  return s.taskPartDone[taskId] && s.taskPartDone[taskId].includes(today);
}
export function isTaskGiveUpToday(taskId, today = todayKey()) {
  const s = getState();
  return s.taskGiveUp[taskId] && s.taskGiveUp[taskId].includes(today);
}

export function completeTask(taskId, ui) {
  const s = getState();
  const today = todayKey();
  if (isTaskDoneToday(taskId, today)) { ui.toast(t('今日已经处理过该任务，明天可以再次挑战~', 'You\'ve already done this quest today — a fresh challenge awaits tomorrow~'), 'info'); return; }
  const task = findTask(taskId);
  if (!task) return;
  let mult = 1;
  const ak = CAT_ATTR[task.cat];
  if (ak) mult += attrValue(ak, s) * 0.02;
  let finalXP = Math.floor(task.xp * mult);
  if ((s.xpBoost || 0) > 0) { s.xpBoost--; finalXP *= 2; addLog(t('⚡ 双倍经验卡生效！', '⚡ Double XP Card activated!'), finalXP); }
  const finalGold = Math.floor(task.gold * mult);
  if (!s.taskCompletions[taskId]) s.taskCompletions[taskId] = [];
  s.taskCompletions[taskId].push(today);
  s.totalCompleted++;
  s.catCompleted[task.cat] = (s.catCompleted[task.cat] || 0) + 1;
  const dd = rollDaily(); if (!dd.cats) dd.cats = {}; dd.cats[task.cat] = (dd.cats[task.cat] || 0) + 1;
  addLog(t(`✅ 完成: ${task.name}`, `✅ Completed: ${task.name}`), finalXP);
  addXP(finalXP); addGold(finalGold);
  ui.showCompletionEffect();
  recordDailyCheckin();
  checkBadges(ui);
  saveState(); (ui.renderTasksSoon || ui.renderTasks)(); ui.updateAll();
}

export function partCompleteTask(taskId, ui) {
  const s = getState();
  const today = todayKey();
  const task = findTask(taskId);
  if (!task) return;
  if (isTaskDoneToday(taskId, today)) { ui.toast(t('今日已经完成过该任务', 'You\'ve already completed this quest today'), 'info'); return; }
  if (isTaskPartDoneToday(taskId, today)) { ui.toast(t('今日已经标记过部分完成', 'You\'ve already marked a partial completion today'), 'info'); return; }
  if (!s.taskPartDone[taskId]) s.taskPartDone[taskId] = [];
  s.taskPartDone[taskId].push(today);
  const halfXp = Math.floor(task.xp * 0.5);
  const halfGold = Math.floor(task.gold * 0.5);
  addXP(halfXp); addGold(halfGold);
  addLog(t(`🔸部分完成：${task.name}`, `🔸 Partial: ${task.name}`), halfXp);
  ui.toast(t('认可你的部分努力，获得一半奖励✨', 'Your partial effort counts — half the reward is yours ✨'), 'success');
  saveState(); (ui.renderTasksSoon || ui.renderTasks)(); ui.updateAll();
}

export function giveUpTask(taskId, ui) {
  const s = getState();
  const today = todayKey();
  const task = findTask(taskId);
  if (!task) return;
  if (isTaskGiveUpToday(taskId, today)) { ui.toast(t('今日已经标记为放弃', 'You\'ve already marked this as given up today'), 'info'); return; }
  if (!s.taskGiveUp[taskId]) s.taskGiveUp[taskId] = [];
  s.taskGiveUp[taskId].push(today);
  addLog(t(`🔹主动放弃任务：${task.name}，允许自己休息`, `🔹 Chose to give up: ${task.name} — rest is allowed`), 0);
  ui.toast(t('允许自己休息，放弃不等于失败🤍', 'Rest is allowed — giving up isn\'t failing 🤍'), 'info');
  saveState(); ui.renderTasks(); ui.updateAll();
}

export function resetTaskCompletion(taskId, ui) {
  const s = getState();
  const today = todayKey();
  for (const bag of ['taskCompletions', 'taskPartDone', 'taskGiveUp']) {
    if (s[bag][taskId]) {
      s[bag][taskId] = s[bag][taskId].filter(d => d !== today);
      if (s[bag][taskId].length === 0) delete s[bag][taskId];
    }
  }
  delete s.taskCount[taskId];
  saveState(); ui.renderTasks(); ui.toast(t('任务已重置', 'Quest reset'), 'info');
}

export function deleteTask(taskId, ui) {
  const s = getState();
  s.tasks = s.tasks.filter(t => t.id !== taskId);
  saveState(); ui.renderTasks(); ui.toast(t('任务已删除', 'Quest deleted'), 'info');
}

export function createCustomTask(data, ui) {
  const s = getState();
  if (!data.name) { ui.toast(t('请输入任务名称', 'Please enter a quest name'), 'warning'); return false; }
  const diffXP = { easy: 15, medium: 30, hard: 50, legendary: 80 };
  const diffGold = { easy: 5, medium: 10, hard: 15, legendary: 25 };
  const task = {
    id: 'task_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    name: data.name, desc: data.desc || data.name, cat: data.cat, diff: data.diff,
    xp: diffXP[data.diff], gold: diffGold[data.diff], type: data.type,
    time: data.time || 'any',
    repeatable: data.type !== 'once', custom: true, createdAt: Date.now(),
  };
  s.tasks.push(task); s.customCreated++;
  addXP(2); addLog(t(`✨ 创建自定义任务: ${task.name}`, `✨ Created custom quest: ${task.name}`), 2);
  saveState(); checkBadges(ui);
  return true;
}

// ===== 勋章 =====
export function checkBadges(ui) {
  const s = getState();
  const newBadges = [];
  for (const badge of BADGES) {
    if (!s.earnedBadges.includes(badge.id)) {
      try {
        if (badge.check(s)) {
          s.earnedBadges.push(badge.id);
          if (!s.badgeDates) s.badgeDates = {};
          s.badgeDates[badge.id] = todayKey();
          newBadges.push(badge); addLog(t(`🏅 获得勋章: ${badge.name}`, `🏅 Badge earned: ${badge.name}`), 20);
        }
      } catch (e) { /* 配置错误不致命 */ }
    }
  }
  if (newBadges.length > 0) {
    saveState();
    newBadges.forEach((b, i) => setTimeout(() => ui.toast(t(`🏅 勋章点亮：${b.name}`, `🏅 Badge lit: ${b.name}`), 'badge'), 500 * (i + 1)));
  }
  return newBadges;
}

// ===== 商店 =====
export function allChests() {
  const s = getState();
  return [...SHOP_CHESTS, ...s.customChests];
}
export function getChestUsedCount(chest) {
  const s = getState();
  if (!s.shopRecord[chest.id]) s.shopRecord[chest.id] = {};
  return s.shopRecord[chest.id][todayKey()] || 0;
}
export function canOpenChest(chest) {
  const s = getState();
  if (s.gold < chest.cost) return false;
  if (chest.limitType === 'unlimited') return true;
  if (chest.limitType === 'cooldown') return chestCooldownLeft(chest) <= 0; // v1.8.28: N天冷却(传说箱), 攒币灯塔常驻
  if (chest.limitType === 'once') {
    const total = Object.values(s.shopRecord[chest.id] || {}).reduce((a, b) => a + b, 0);
    return total < (chest.limitCount || 1);
  }
  return getChestUsedCount(chest) < chest.limitCount;
}
export function chestCooldownLeft(chest) { // 冷却还剩几天(0=可开)
  const rec = getState().shopRecord[chest.id] || {};
  const last = Object.keys(rec).sort().pop();
  if (!last) return 0;
  const gap = Math.round((Date.parse(todayKey() + 'T12:00:00') - Date.parse(last + 'T12:00:00')) / 86400000);
  return Math.max(0, (chest.cooldownDays || 30) - gap);
}

function applyReward(reward) {
  const s = getState();
  const a = reward.apply;
  switch (a.type) {
    case 'xp': addXP(a.amount); return t(`获得${a.amount}点经验值`, `Earned ${a.amount} XP`);
    case 'petGrow': s.petGrowBonus = (s.petGrowBonus || 0) + a.amount; saveState(); return t(`🍪 滋养零食: 宠物成长进度+${a.amount}天`, `🍪 Nourishing Treat: pet growth +${a.amount} days`);
    case 'xpBoost': s.xpBoost = (s.xpBoost || 0) + a.amount; saveState(); return t(`⚡ 双倍经验卡×${a.amount}: 完成任务时经验翻倍`, `⚡ Double XP Card ×${a.amount}: quests pay double XP`);
    case 'goldRefund': s.gold += a.amount; saveState(); return t(`返还${a.amount}金币`, `${a.amount} gold refunded`);
    case 'fixStreak':
      if (s.streakAfterBreak || s.streak === 0) { s.streakAfterBreak = false; s.streak = Math.max(1, s.streak); }
      saveState(); return t('已修复断签记录', 'Broken streak record repaired');
    case 'levelUp': s.level += 1; saveState(); ui_ref.showLevelUp(s.level); return t('角色等级直接提升1级', 'Gains a Level instantly (+1)');
    // 退役奖励(属性不可购买): 旧存档/旧自定义宝箱折算金币兜底
    case 'attrPoint': s.gold += a.amount * 20; saveState(); return t('宝箱奖励已改版, 折算为金币返还', 'Chest rewards were reworked — refunded as gold instead');
    case 'allAttr': s.gold += a.amount * 50; saveState(); return t('宝箱奖励已改版, 折算为金币返还', 'Chest rewards were reworked — refunded as gold instead');
    default: return t('无效果', 'No effect');
  }
}

export function openChest(chestId, ui) {
  const s = getState();
  const chest = allChests().find(c => c.id === chestId);
  if (!chest) return null;
  if (!canOpenChest(chest)) { ui.toast(t('金币暂时不够，继续积累，再来兑换这份奖励吧。', 'Not quite enough gold yet — keep saving up, and this reward will be yours.'), 'warning'); return null; }
  s.gold -= chest.cost;
  if (!s.shopRecord[chest.id]) s.shopRecord[chest.id] = {};
  s.shopRecord[chest.id][todayKey()] = (s.shopRecord[chest.id][todayKey()] || 0) + 1;
  saveState();
  let resultTitle, resultDesc;
  if (chest.isCustom) {
    resultTitle = chest.name;
    resultDesc = chest.customRewardText || chest.desc;
    addLog(t(`🎁开启自定义宝箱【${chest.name}】`, `🎁 Opened custom chest: ${chest.name}`), 0);
  } else {
    // v1.8.28: 加权随机 + 保底(连续2次未中 pity 奖, 第3次必从 pity 奖池抽)
    const s2 = getState();
    s2.chestPity = s2.chestPity || {};
    const highs = chest.rewards.filter(r => r.pity);
    let pool = chest.rewards;
    if (highs.length && (s2.chestPity[chest.id] || 0) >= 2) pool = highs;
    let tot = 0;
    for (const r of pool) tot += (r.w || 1);
    let x = Math.random() * tot, reward = pool[pool.length - 1];
    for (const r of pool) { x -= (r.w || 1); if (x <= 0) { reward = r; break; } }
    s2.chestPity[chest.id] = reward.pity ? 0 : (s2.chestPity[chest.id] || 0) + 1;
    const actual = applyReward(reward);
    resultTitle = reward.title;
    resultDesc = t(`${reward.desc}\n【实际获得】：${actual}`, `${reward.desc}\n[What you actually got] ${actual}`);
    addLog(t(`🎁开启${chest.name}：${reward.title}`, `🎁 Opened ${chest.name}: ${reward.title}`), 0);
    if (chest.id === 'chest_legend') { // 传说箱纪念: 宠物记日记, 每次都是"我们的日子"
      s2.petLegendN = (s2.petLegendN || 0) + 1;
      s2.petDiary = s2.petDiary || [];
      s2.petDiary.unshift({ d: todayKey(), t: t('主人开了第' + s2.petLegendN + '个传说宝箱, 我们庆祝了一下', 'Opened legendary chest #' + s2.petLegendN + ' — we celebrated') });
      if (s2.petDiary.length > 14) s2.petDiary.length = 14;
    }
  }
  saveState();
  return { title: resultTitle, desc: resultDesc };
}

export function saveCustomChest(data, ui) {
  const s = getState();
  if (!data.name) { ui.toast(t('请填写宝箱名称', 'Please name the chest'), 'warning'); return false; }
  if (!data.cost || data.cost <= 0) { ui.toast(t('请输入有效的金币消耗', 'Please enter a valid gold cost'), 'warning'); return false; }
  if (!data.rewardText) { ui.toast(t('请填写奖励描述', 'Please add a reward description'), 'warning'); return false; }
  s.customChests.push({
    id: 'chest_custom_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
    icon: data.emoji || '🎁', name: data.name, cost: data.cost, desc: data.rewardText,
    limitType: data.limitType, limitCount: data.limitCount, isCustom: true, customRewardText: data.rewardText,
  });
  saveState();
  return true;
}
export function deleteCustomChest(chestId) {
  const s = getState();
  s.customChests = s.customChests.filter(c => c.id !== chestId);
  delete s.shopRecord[chestId];
  saveState();
}

export function getDailyWisdom() {
  const s = getState();
  let pool = WISE_WORDS.normal;
  if (s.streakAfterBreak) pool = WISE_WORDS.afterBreak;
  else if (s.streak >= 14) pool = WISE_WORDS.highStreak;
  else {
    const today = todayKey();
    let todayDone = 0;
    Object.values(s.taskCompletions).forEach(arr => { if (arr.includes(today)) todayDone++; });
    if (todayDone <= 1) pool = WISE_WORDS.lowEffort;
  }
  const h = [...todayKey()].reduce((a, c) => a + c.charCodeAt(0), 0); // 当日固定一条，换池才换句
  return pool[h % pool.length];
}

export function getCharacterTitle() {
  const lvl = getState().level;
  if (lvl >= 100) return t('传说之境 · 永恒之星', 'Mythic Realm · Eternal Star');
  if (lvl >= 75) return t('大师级 · 传奇英雄', 'Master · Legendary Hero');
  if (lvl >= 50) return t('专家级 · 行业大师', 'Expert · Industry Master');
  if (lvl >= 40) return t('高级 · 精英冒险者', 'Advanced · Elite Adventurer');
  if (lvl >= 30) return t('中级 · 资深战士', 'Journeyman · Veteran Warrior');
  if (lvl >= 20) return t('中级 · 进阶勇者', 'Journeyman · Rising Hero');
  if (lvl >= 15) return t('初级 · 熟练冒险者', 'Novice · Seasoned Adventurer');
  if (lvl >= 10) return t('初级 · 成长勇者', 'Novice · Growing Hero');
  return t('新手 · 旅程开始', 'Novice · Journey Begins');
}

// main.js 注入，避免循环依赖
let ui_ref = { toast: () => {}, showLevelUp: () => {}, showCompletionEffect: () => {}, renderTasks: () => {}, updateAll: () => {} };
export function bindUI(ui) { ui_ref = ui; }
