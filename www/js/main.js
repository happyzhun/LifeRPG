// UI 渲染 + 事件绑定
import { getState, saveState, loadState, replaceState, watchExternalChanges, todayKey, dayOffsetKey } from './state.js';
import { AVATARS, SYSTEM_TASKS, BADGES, ATTRIBUTES, skillLevel, attrProgress, badgeProgress, CAT_LABEL, CAT_ICON, DIFF_LABEL, TYPE_LABEL, TIME_LABEL } from './data.js';
import * as logic from './logic.js';
import { renderPet, renderPetScene, petSay, petStatusText, petTags, petPoke, startPetIdle } from './pet.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- toast / overlay ----------
let toastTimer = null;
function toast(msg, type = 'info') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}
function showLevelUp(level) {
  $('levelUpSub').textContent = `恭喜达到等级 ${level}!`;
  const ov = $('levelUpOverlay');
  ov.classList.add('show');
  setTimeout(() => ov.classList.remove('show'), 2500);
}
function showCompletionEffect() {
  const f = $('completionFlash');
  f.classList.add('active');
  setTimeout(() => f.classList.remove('active'), 500);
}

const ui = { toast, showLevelUp, showCompletionEffect, renderTasks, updateAll };
logic.bindUI(ui);

// ---------- 渲染 ----------
function updateAll() {
  const s = getState();
  $('headerLevel').textContent = `Lv.${s.level}`;
  $('headerGold').textContent = s.gold;
  const needed = logic.xpNeededForLevel(s.level);
  const progress = Math.min(100, (s.xp / needed) * 100);
  $('displayLevel').textContent = s.level;
  $('currentXP').textContent = s.xp.toLocaleString();
  $('neededXP').textContent = needed.toLocaleString();
  $('xpBarFill').style.width = progress + '%';
  $('xpProgress').textContent = Math.floor(progress) + '%';
  const av = AVATARS.find(a => a.id === s.avatar) || AVATARS[0];
  $('avatarFace').textContent = av.kamo;
  $('avatarDisplay').style.background = av.bg;
  $('charNameDisplay').textContent = s.name;
  $('charTitleDisplay').textContent = logic.getCharacterTitle();
  $('levelRing').setAttribute('stroke-dasharray', `${progress.toFixed(1)} 100`);
  // 今日面板
  const done = logic.todayDoneCount();
  const goalToday = Math.max(3, Math.round(logic.weekCompleted() / 2.5)); // 温和基准：近周活跃折算
  $('todayDone').textContent = done;
  $('todayRing').setAttribute('stroke-dasharray', `${Math.min(100, done / goalToday * 100).toFixed(1)} 100`);
  // 今日伙伴
  {
    const pr = renderPet($('petCanvas'));
    renderPetScene($('petScene'), pr);
    $('petCanvas').style.top = ((25 - pr.bottomRow) * ($('petCanvas').clientWidth / 24)) + 'px';
    if (pr.stage.key === 'egg') {
      $('petName').textContent = '??? (还有 ' + (pr.stage.next - pr.stage.days) + ' 天破壳)';
      $('petRarLine').hidden = true;
    } else {
      const rar = pr.gen.rarity;
      // 稀有度单起一行在名称上方: UR>SSR>SR>R>N 徽标式
      const rl = $('petRarLine');
      rl.hidden = false;
      rl.style.color = rar.col || 'var(--text-dim)';
      rl.innerHTML = `${rar.code}${rar.stars ? ` <span class="rar-stars">${'★'.repeat(rar.stars)}</span>` : ''} · ${rar.label}`;
      $('petName').innerHTML = `${pr.gen.name} · ${pr.stage.label}`;
    }
    $('petStatus').textContent = petStatusText(pr.gen, pr.stage, pr.pose, s);
    // 标签胶囊行: 性格 / 解锁数 / 养成提示(蛋期隐藏)
    const tags = pr.stage.key === 'egg' ? [] : petTags(s, pr.gen);
    const tg = $('petTags');
    if (tags.length) {
      tg.hidden = false;
      tg.innerHTML = tags.map((t, i) => `<span class="pet-tag${i ? ' pt-soft' : ''}">${t}</span>`).join('');
    } else tg.hidden = true;
    if (pr.stage.next) {
      $('petFill').style.width = Math.min(100, pr.stage.days / pr.stage.next * 100) + '%';
      $('petNextText').textContent = pr.stage.key === 'egg' ? `${pr.stage.days}/${pr.stage.next} 天` : `再活跃 ${pr.stage.next - pr.stage.days} 天进化`;
    } else { $('petFill').style.width = '100%'; $('petNextText').textContent = '完全体'; }
  }
  const daily = logic.rollDaily();
  $('todayXP').textContent = `+${daily.xp}`;
  $('todayGold').textContent = `+${daily.gold}`;
  $('streakCount').textContent = s.streak;
  $('weekActive').textContent = logic.weekActiveDays();
  $('shieldNum').textContent = s.shieldCount;
  $('weekCompleted').textContent = logic.weekCompleted();
  $('totalXP').textContent = s.totalXP >= 10000 ? Math.round(s.totalXP / 1000) + 'k' : s.totalXP;
  $('totalBadges').textContent = s.earnedBadges.length;
  // 目标里程碑
  const goal = s.goalLevel || 50;
  $('goalTarget').textContent = goal;
  $('goalRemain').textContent = s.level >= goal ? '🎉 已达成 · 可上调目标' : `还差${goal - s.level}级`;
  $('goalFill').style.width = Math.max(2, Math.min(100, s.level / goal * 100)) + '%';
  $('wisdomText').textContent = logic.getDailyWisdom();
  renderStreakDays(); renderLogs(); renderAttributes(); renderBadges(); renderSettings(); renderTasks(); renderShop();
}

function renderStreakDays() {
  const s = getState();
  const names = ['一', '二', '三', '四', '五', '六', '日']; // 固定周一~周日
  const today = new Date();
  const dow = (today.getDay() + 6) % 7; // 周一=0
  let html = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(today); d.setDate(today.getDate() - dow + i);
    const key = todayKey(d);
    const done = s.dailyCheckins[key];
    const cls = done ? 'done' : (i === dow ? 'today' : (i > dow ? 'future' : ''));
    html += `<div class="streak-dot ${cls}" title="${key}">${names[i]}</div>`;
  }
  $('streakDays').innerHTML = html;
}

function renderLogs() {
  const s = getState();
  const logs = s.logs.slice(0, 10);
  if (logs.length === 0) { $('recentLogs').innerHTML = '<div class="empty-state"><div class="empty-state-icon">📜</div><div class="empty-state-text">暂无动态记录</div></div>'; return; }
  $('recentLogs').innerHTML = logs.map(log => `
    <div class="log-item">
      <span class="log-time">${esc((log.date || '').slice(5))} ${esc(log.time)}</span>
      <span class="log-text">${esc(log.text)}</span>
      ${log.xp > 0 ? `<span class="log-xp">+${log.xp}XP</span>` : ''}
    </div>`).join('');
}

function currentTab() { return document.querySelector('.task-tab.active')?.dataset.tab || 'system'; }
function currentCat() { return document.querySelector('.cat-chip.active')?.dataset.cat || 'all'; }
const findTaskLocal = id => [...SYSTEM_TASKS, ...getState().tasks].find(t => t.id === id);
function timeConfirm(task) {
  // 防漏洞：非建议时段打卡需要二次确认，不硬拦截（柔性纠正优于惩罚）
  if (!task || !logic.isOutOfWindow(task)) return true;
  const [ic, lb] = TIME_LABEL[task.time];
  return confirm(`「${task.name}」是 ${ic}${lb}推荐任务，${lb}时段打卡更符合实际完成情况。\n\n仍要现在完成吗？`);
}

function renderTasks() {
  const s = getState();
  const tab = currentTab(), cat = currentCat();
  const today = todayKey();
  let filtered = [];
  if (tab === 'system') {
    filtered = cat === 'foryou'
      ? SYSTEM_TASKS.filter(t => logic.matchProfile(t, s.profile) && !logic.isTaskDoneToday(t.id, today))
      : SYSTEM_TASKS.filter(t => (cat === 'all' || t.cat === cat) && !logic.isTaskDoneToday(t.id, today));
    if (cat === 'foryou') filtered.sort((a, b) => (logic.profileTagHit(b, s.profile) ? 1 : 0) - (logic.profileTagHit(a, s.profile) ? 1 : 0));
  } else if (tab === 'custom') {
    filtered = s.tasks.filter(t => (cat === 'all' || t.cat === cat) && !logic.isTaskDoneToday(t.id, today));
  } else {
    // 已完成 tab：修复 v3-2 只显示系统任务的 bug，自定义完成任务也归档显示
    const sysDone = SYSTEM_TASKS.filter(t => (cat === 'all' || t.cat === cat) && (s.taskCompletions[t.id]?.length > 0));
    const cusDone = s.tasks.filter(t => (cat === 'all' || t.cat === cat) && (s.taskCompletions[t.id]?.length > 0));
    filtered = [...sysDone, ...cusDone];
  }
  if (filtered.length === 0) {
    $('taskList').innerHTML = `<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">${tab === 'completed' ? '暂无已完成任务' : '暂无任务'}</div></div>`;
    return;
  }
  // 当前时段的任务排最前（习惯提示：此刻该做什么一目了然）
  if (tab !== 'completed') {
    const w = logic.currentWindow();
    filtered.sort((a, b) => ((a.time || 'any') === w ? 0 : 1) - ((b.time || 'any') === w ? 0 : 1)
      || (tab === 'system' ? (logic.profileTagHit(b, s.profile) ? 1 : 0) - (logic.profileTagHit(a, s.profile) ? 1 : 0) : 0));
  }
  $('taskList').innerHTML = filtered.map(task => {
    const done = logic.isTaskDoneToday(task.id, today);
    const part = logic.isTaskPartDoneToday(task.id, today);
    const give = logic.isTaskGiveUpToday(task.id, today);
    const cnt = task.count ? logic.getCount(task.id) : 0;
    const timeChip = (task.time && task.time !== 'any')
      ? `<span class="task-time-chip t-${task.time}">${TIME_LABEL[task.time][0]} ${TIME_LABEL[task.time][1]}推荐</span>` : '';
    // 推荐不再占筛选行: 直接标在卡片上, 兴趣匹配的任务自动排前
    const reco = (tab === 'system' && !done && (s.profile?.interests?.length) && logic.profileTagHit(task, s.profile))
      ? '<span class="task-reco" title="与你选过的兴趣相关">✨ 推荐</span>' : '';
    const actions = (done || part || give)
      ? (task.repeatable ? `<button class="btn-delete" data-action="reset-task" data-id="${esc(task.id)}">🔄 重置</button>`
        : `<button class="btn-delete" data-action="delete-task" data-id="${esc(task.id)}">🗑️</button>`)
      : (task.count
        ? `<div class="count-row">
            <button class="count-btn" data-action="count-task" data-id="${esc(task.id)}" data-delta="-1">−</button>
            <div class="count-val"><b>${cnt}</b>/${task.count.target} ${task.count.unit}</div>
            <button class="count-btn" data-action="count-task" data-id="${esc(task.id)}" data-delta="1">＋</button>
            <div class="count-track"><div class="count-fill" style="width:${(cnt / task.count.target * 100).toFixed(0)}%"></div></div>
          </div>
          <button class="btn-complete btn-part" data-action="part" data-id="${esc(task.id)}">🔸部分完成</button>
          <button class="btn-delete btn-give" data-action="giveup" data-id="${esc(task.id)}">🔹放弃</button>`
        : `<button class="btn-complete" data-action="complete" data-id="${esc(task.id)}">⚡完成</button>
           <button class="btn-complete btn-part" data-action="part" data-id="${esc(task.id)}">🔸部分完成</button>
           <button class="btn-delete btn-give" data-action="giveup" data-id="${esc(task.id)}">🔹放弃</button>`) +
        (!task.repeatable ? ` <button class="btn-delete" data-action="delete-task" data-id="${esc(task.id)}">🗑️</button>` : '');
    return `
      <div class="task-card difficulty-${task.diff} ${done ? 'completed' : ''}">
        <div class="task-header">
          <span class="task-type-badge badge-${task.cat}">${CAT_ICON[task.cat]} ${CAT_LABEL[task.cat]} · ${TYPE_LABEL[task.type]}</span>
          <span>${reco}${timeChip}${!done ? `<span class="task-difficulty diff-${task.diff}">${DIFF_LABEL[task.diff]}</span>` : ''}</span>
        </div>
        <div class="task-name">${esc(task.name)}</div>
        ${task.desc ? `<div class="task-desc">${esc(task.desc)}</div>` : ''}
        <div class="task-footer">
          <div class="task-reward">💰 ${task.gold}G <span class="xp-val">⚡ ${task.xp}XP</span></div>
          ${done ? '<span class="task-status status-done">✅ 今日已完成</span>' : ''}
          ${part ? '<span class="task-status status-part">🔸部分完成</span>' : ''}
          ${give ? '<span class="task-status status-give">🔹已放弃</span>' : ''}
        </div>
        <div class="task-actions">${actions}</div>
      </div>`;
  }).join('');
}

function renderAttributes() {
  const s = getState();
  $('attrList').innerHTML = ATTRIBUTES.map(attr => {
    const { val, pct } = attrProgress(attr.key, s);
    const lv = skillLevel(attr.key, s);
    const src = attr.skill.source;
    const hint = src === 'streak' ? '每天坚持打卡提升' : `多做${CAT_LABEL[src]}类任务提升`;
    return `
      <div class="attr-card attr-goto" data-action="attr-goto" data-src="${src}">
        <div class="attr-icon" style="background:${attr.color}22;color:${attr.color};">${attr.icon}</div>
        <div class="attr-info">
          <div class="attr-name">${attr.name}</div>
          <div class="attr-desc">${attr.desc}</div>
          <div class="attr-bar-track"><div class="attr-bar-fill" style="width:${pct}%;background:${attr.color};"></div></div>
          <div class="attr-next">${hint} · 距下一级 ${pct}%</div>
          <div class="attr-skill">
            <span class="attr-skill-label">${attr.skill.icon} ${attr.skill.name} <span style="color:${attr.color};">Lv.${lv}</span></span>
            <div class="attr-skill-track"><div class="attr-skill-fill" style="width:${lv * 10}%;"></div></div>
          </div>
        </div>
        <div class="attr-actions">
          <div class="attr-value" style="color:${attr.color}">${val}</div>
        </div>
      </div>`;
  }).join('');
}

const BADGE_TIERS = [
  [0, '冒险序章', '这里的每一枚勋章，都会因你的行动而点亮。'],
  [1, '初拾徽章', '好的开始已经有了，剩下的交给时间。'],
  [5, '小有收藏', '五枚到手，成长开始有了形状。'],
  [10, '徽章猎人', '十枚勋章，你的坚持已有轮廓。'],
  [17, '荣耀收藏家', '过半图鉴，你已经是故事里的主角。'],
  [25, '传奇图鉴', '离全部点亮只差最后一段路。'],
  [33, '满冠收藏', '全部点亮。这份图鉴以你为名。'],
];
const fmtBadgeDate = k => k ? `${+k.split('-')[1]}月${+k.split('-')[2]}日` : '';

function renderBadges() {
  const s = getState();
  const total = BADGES.length;
  const earnedSet = new Set(s.earnedBadges);
  const dates = s.badgeDates || {};
  // 已点亮：最近点亮的排最前（无日期记录者按原序垫底）
  const earned = BADGES.filter(b => earnedSet.has(b.id)).sort((a, b) => (dates[b.id] || '').localeCompare(dates[a.id] || ''));
  const pend = BADGES.filter(b => !earnedSet.has(b.id)).map(b => ({ b, p: badgeProgress(b, s) }));
  // 进行中：按「还差 N」升序——先推简单目标，快赢先做；同差距时完成比例高者优先
  const near = pend.filter(x => x.p && x.p.ratio > 0)
    .sort((a, b) => ((a.p.target - a.p.cur) - (b.p.target - b.p.cur)) || (b.p.ratio - a.p.ratio));
  const nearShown = near.slice(0, 8);
  const far = pend.filter(x => !nearShown.includes(x));
  const pct = Math.round(earned.length / total * 100);
  const tier = [...BADGE_TIERS].reverse().find(t => earned.length >= t[0]);
  const nearest = near[0];
  $('badgeHero').innerHTML = `
    <div class="badge-hero-ring">
      <svg viewBox="0 0 84 84"><circle class="ring-bg" cx="42" cy="42" r="36" pathLength="100"></circle><circle class="ring-fg" cx="42" cy="42" r="36" pathLength="100" stroke-dasharray="${pct} 100"></circle></svg>
      <div class="badge-hero-pct"><b>${earned.length}</b><span>/${total}</span></div>
    </div>
    <div class="badge-hero-info">
      <div class="badge-hero-title">${tier[1]}</div>
      <div class="badge-hero-line">${tier[2]}</div>
      ${nearest ? `<div class="badge-hero-nudge">最近的一枚只差 <b>${nearest.p.target - nearest.p.cur}</b>：${nearest.b.icon} ${nearest.b.name}</div>` : ''}
    </div>`;
  $('badgeNearSection').innerHTML = near.length ? `
    <div class="badge-sec-title">🔥 进行中 <span class="badge-sec-sub">先摘容易够到的${near.length > 8 ? '（最易达成的 8 枚）' : ''}</span></div>
    ${nearShown.map(x => `
      <div class="badge-near-row" data-action="badge-detail" data-id="${x.b.id}">
        <span class="badge-near-icon">${x.b.icon}</span>
        <div class="badge-near-info">
          <div class="badge-near-name">${x.b.name}<span class="badge-near-left">还差 ${x.p.target - x.p.cur}</span></div>
          <div class="badge-near-track"><div class="badge-near-fill" style="width:${Math.round(x.p.ratio * 100)}%"></div></div>
        </div>
      </div>`).join('')}` : '';
  $('badgeEarnedTitle').innerHTML = `✨ 已点亮 <span class="badge-sec-sub">${earned.length} 枚</span>`;
  $('badgeEarned').innerHTML = earned.map(b => `
    <div class="badge-item earned" data-action="badge-detail" data-id="${b.id}">
      <span class="badge-icon">${b.icon}</span>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${fmtBadgeDate((s.badgeDates || {})[b.id]) || '已点亮'}</div>
    </div>`).join('') || '<div class="badge-empty">还没有点亮的勋章——完成一个任务，就会点亮第一枚。</div>';
  $('badgeLockedTitle').innerHTML = `🧭 未来可点亮 <span class="badge-sec-sub">${far.length} 枚</span>`;
  $('badgeLocked').innerHTML = far.map(({ b, p }) => `
    <div class="badge-item locked" data-action="badge-detail" data-id="${b.id}">
      <span class="badge-icon">${b.icon}</span>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
    </div>`).join('') || '<div class="badge-empty">全部进行中，都在路上。</div>';
}

function renderShop() {
  const s = getState();
  $('shopGoldDisplay').textContent = s.gold;
  let html = '';
  for (const chest of logic.allChests()) {
    const used = logic.getChestUsedCount(chest);
    const ok = logic.canOpenChest(chest);
    let limitTip = '';
    if (chest.limitType === 'daily') limitTip = `<div class="limit-tip">今日剩余:${chest.limitCount - used}/${chest.limitCount}</div>`;
    else if (chest.limitType === 'once') limitTip = `<div class="limit-tip">终身仅可开启${chest.limitCount}次</div>`;
    html += `
      <div class="chest-card ${chest.isCustom ? 'is-custom' : ''} ${ok ? '' : 'disabled'}" data-action="open-chest" data-id="${esc(chest.id)}">
        ${chest.isCustom ? `<button class="chest-delete-btn" data-action="delete-chest" data-id="${esc(chest.id)}">✕</button>` : ''}
        <div class="chest-icon">${esc(chest.icon)}</div>
        <div class="chest-name">${esc(chest.name)}</div>
        <div class="chest-cost">💰${chest.cost}金币</div>
        <div class="chest-desc">${esc(chest.desc)}</div>
        ${limitTip}
      </div>`;
  }
  $('shopChestContainer').innerHTML = html || '<div class="empty-state"><div class="empty-state-text">暂无宝箱</div></div>';
}

function renderSettings() {
  const s = getState();
  $('settingName').value = s.name || '';
  $('settingBio').value = s.bio || '';
  $('settingGoal').value = s.goalLevel || 50;
  $('avatarSelector').innerHTML = AVATARS.map(a =>
    `<div class="avatar-option kamo-opt ${s.avatar === a.id ? 'selected' : ''}" style="background:${a.bg}" data-action="select-avatar" data-id="${a.id}" title="${a.name}"><span class="avatar-face-sm">${esc(a.kamo)}</span></div>`).join('');
}

function renderCatFilter() {
  const cats = [['all', '全部'], ['health', '💚 健康'], ['learning', '💙 学习'], ['efficiency', '💛 效率'], ['social', '💗 社交'], ['finance', '💜 财务'], ['mindset', '💠 心态'], ['creation', '❤️ 创造']];
  $('taskCatFilter').innerHTML = cats.map(([c, label], i) =>
    `<div class="cat-chip ${i === 0 ? 'active' : ''}" data-cat="${c}" data-action="filter-cat">${label}</div>`).join('');
}

// ---------- 导航 ----------
const PAGE_NAV = { overview: 0, tasks: 1, attributes: 2, badges: 3, shop: 4, settings: 5 };
// ---------- 时段提醒（每个时段每天一次） ----------
function maybeNudge() {
  const s = getState();
  const w = logic.currentWindow();
  const key = todayKey() + ':' + w;
  if (s.lastNudge === key) return;
  const n = logic.pendingInWindow();
  if (n > 0) {
    toast(`${TIME_LABEL[w][0]} ${TIME_LABEL[w][1]}还有 ${n} 个任务等你打卡`, 'info');
    s.lastNudge = key; saveState();
  }
}
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  $(`page-${page}`).classList.add('active');
  // 勋章页列表右缘有"还差N"文字，FAB 会随滚动遮挡，进入时隐藏
  $('addTaskFab').style.display = (page === 'badges') ? 'none' : '';
  const items = document.querySelectorAll('.nav-item');
  if (PAGE_NAV[page] !== undefined) items[PAGE_NAV[page]].classList.add('active');
  updateAll();
  if (page === 'overview' || page === 'tasks') setTimeout(maybeNudge, 600);
}

// ---------- 模态框 ----------
const modalMap = { addTaskModal: 'addTaskModal', createChestModal: 'createChestModal', badgeDetailModal: 'badgeDetailModal', chestOpenModal: 'chestOpenModal' };
function openModal(id) {
  if (id === 'addTaskModal') { $('newTaskName').value = ''; $('newTaskDesc').value = ''; }
  if (id === 'createChestModal') {
    $('chestEmoji').value = '🎁'; $('chestName').value = ''; $('chestCost').value = '';
    $('chestRewardText').value = ''; $('chestLimitType').value = 'unlimited'; $('chestLimitCount').value = 1;
    $('dailyLimitWrap').style.display = 'none';
  }
  $(id).classList.add('show');
}
function closeModal(id) { $(id).classList.remove('show'); }

let currentChestId = null;
async function tryOpenChest(chestId) {
  const result = logic.openChest(chestId, ui);
  if (!result) return;
  openModal('chestOpenModal');
  const box = $('chestAnimBox');
  box.classList.remove('open'); box.textContent = '📦';
  $('chestRewardBlock').style.display = 'none';
  await new Promise(r => setTimeout(r, 300));
  box.classList.add('open'); box.textContent = '🎁';
  await new Promise(r => setTimeout(r, 600));
  $('rewardTitle').textContent = result.title;
  $('rewardDescText').textContent = result.desc;
  $('chestRewardBlock').style.display = 'block';
  updateAll(); renderShop();
}

function resetProgress() {
  if (!confirm('确定要重置所有进度吗？此操作不可恢复！')) return;
  replaceState({ name: getState().name, bio: getState().bio, avatar: getState().avatar, goalLevel: getState().goalLevel });
  updateAll(); renderTasks(); renderBadges(); renderAttributes(); renderShop();
  toast('进度已重置', 'warning');
}
function exportData() {
  const blob = new Blob([JSON.stringify(getState())], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `life_rpg_backup_${new Date().toISOString().slice(0, 10)}.json`; a.click();
  URL.revokeObjectURL(url); toast('数据已导出', 'success');
}
function importData() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json';
  input.onchange = e => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        if (data.level !== undefined) {
          replaceState(data);
          updateAll(); renderTasks(); renderBadges(); renderAttributes(); renderShop();
          toast('数据导入成功!', 'success');
        } else toast('导入失败，数据格式不符合', 'warning');
      } catch { toast('导入失败，文件格式错误', 'warning'); }
    };
    reader.readAsText(file);
  };
  input.click();
}

// ---------- 事件委托 ----------
function bindEvents() {
  document.body.addEventListener('click', e => {
    const navEl = e.target.closest('[data-nav]');
    if (navEl) { navigateTo(navEl.dataset.nav); return; }
    const tabEl = e.target.closest('.task-tab');
    if (tabEl) { document.querySelectorAll('.task-tab').forEach(t => t.classList.remove('active')); tabEl.classList.add('active'); renderTasks(); return; }
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action, id, key } = el.dataset;
    switch (action) {
      case 'filter-cat':
        document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('active'));
        el.classList.add('active'); renderTasks(); break;
      case 'pet-say': {
        petPoke(); // 戳一下: 惊吓→开心+小跳, 让宠物像活物
        const b = $('petBubble');
        b.textContent = petSay(); b.hidden = false;
        clearTimeout(window.__petT); window.__petT = setTimeout(() => { b.hidden = true; }, 2600);
        break;
      }
      case 'ob-pick': {
        if (el.dataset.group === 'interests') el.classList.toggle('active');
        else { el.parentElement.querySelectorAll('.ob-chip').forEach(c => c.classList.remove('active')); el.classList.add('active'); }
        break;
      }
      case 'onboard-go': {
        const age = (document.querySelector('#obAge .ob-chip.active') || {}).dataset?.age || 'adult';
        const interests = [...document.querySelectorAll('#obInterests .ob-chip.active')].map(c => c.dataset.tag);
        const gender = (document.querySelector('#obGender .ob-chip.active') || {}).dataset?.gender || '';
        getState().profile = { ageBand: age, interests, gender };
        saveState();
        $('onboardModal').classList.remove('show');
        renderTasks(); updateAll();
        toast('欢迎，冒险者！你的伙伴正在蛋里等你。', 'success');
        break;
      }
      case 'onboard-skip':
        getState().profile = { ageBand: 'adult', interests: [], gender: '', skipped: true };
        saveState();
        $('onboardModal').classList.remove('show');
        break;
      case 'complete': {
        const t = findTaskLocal(id);
        if (timeConfirm(t)) logic.completeTask(id, ui);
        break;
      }
      case 'part': {
        const t = findTaskLocal(id);
        if (timeConfirm(t)) logic.partCompleteTask(id, ui);
        break;
      }
      case 'count-task': logic.bumpCount(id, Number(el.dataset.delta), ui); break;
      case 'giveup': logic.giveUpTask(id, ui); break;
      case 'reset-task': logic.resetTaskCompletion(id, ui); break;
      case 'delete-task': logic.deleteTask(id, ui); break;
      case 'attr-goto': {
        const src = el.dataset.src;
        navigateTo('tasks');
        const cat = (src === 'streak') ? 'all' : src;
        const chip = document.querySelector(`[data-action=filter-cat][data-cat=${cat}]`);
        if (chip) chip.click();
        break;
      }
      case 'badge-detail': {
        const badge = BADGES.find(b => b.id === id); if (!badge) return;
        const s = getState();
        const earned = s.earnedBadges.includes(id);
        if (earned) {
          const dt = fmtBadgeDate((s.badgeDates || {})[id]);
          $('badgeDetailContent').innerHTML = `
            <div class="badge-detail-icon">${badge.icon}</div>
            <div class="badge-detail-name">${badge.name}</div>
            <div class="badge-detail-story">${badge.story || badge.desc}</div>
            <div class="badge-detail-req">🏅 点亮于 ${dt || '更早'} · 条件：${badge.req}</div>`;
        } else {
          const p = badgeProgress(badge, s);
          const progHtml = p ? `
            <div class="badge-detail-track"><div class="badge-detail-fill" style="width:${Math.round(p.ratio * 100)}%"></div></div>
            <div class="badge-detail-req">${p.cur} / ${p.target} —— 还差 ${p.target - p.cur}，它已经在等你</div>`
            : `<div class="badge-detail-req">🔒 达成条件：${badge.req}<br>某个特别的时刻，它会为你点亮</div>`;
          $('badgeDetailContent').innerHTML = `
            <div class="badge-detail-icon dim">${badge.icon}</div>
            <div class="badge-detail-name">${badge.name}</div>
            <div class="badge-detail-desc">${badge.desc}</div>
            ${progHtml}`;
        }
        openModal('badgeDetailModal'); break;
      }
      case 'close-badge-detail': closeModal('badgeDetailModal'); break;
      case 'open-add-task': openModal('addTaskModal'); break;
      case 'close-add-task': closeModal('addTaskModal'); break;
      case 'create-custom-task': {
        const ok = logic.createCustomTask({
          name: $('newTaskName').value.trim(), desc: $('newTaskDesc').value.trim(),
          cat: $('newTaskCat').value, diff: $('newTaskDiff').value, type: $('newTaskType').value,
          time: $('newTaskTime').value,
        }, ui);
        if (ok) { closeModal('addTaskModal'); renderTasks(); toast('任务创建成功!', 'success'); }
        break;
      }
      case 'open-create-chest': openModal('createChestModal'); break;
      case 'close-create-chest': closeModal('createChestModal'); break;
      case 'save-custom-chest': {
        const ok = logic.saveCustomChest({
          emoji: $('chestEmoji').value.trim(), name: $('chestName').value.trim(),
          cost: Number($('chestCost').value), rewardText: $('chestRewardText').value.trim(),
          limitType: $('chestLimitType').value, limitCount: Number($('chestLimitCount').value) || 1,
        }, ui);
        if (ok) { closeModal('createChestModal'); renderShop(); toast('自定义宝箱创建成功！', 'success'); }
        break;
      }
      case 'delete-chest':
        if (confirm('确定要删除这个自定义宝箱吗？删除后不可恢复！')) { logic.deleteCustomChest(id); renderShop(); toast('宝箱已删除', 'info'); }
        break;
      case 'open-chest': tryOpenChest(id); break;
      case 'close-chest-modal': closeModal('chestOpenModal'); break;
      case 'select-avatar': getState().avatar = id; saveState(); renderSettings(); updateAll(); break;
      case 'save-settings': {
        const s = getState();
        s.name = $('settingName').value.trim() || '冒险者';
        s.bio = $('settingBio').value.trim();
        s.goalLevel = Math.max(5, parseInt($('settingGoal').value) || 50); // 无上限：目标可一直上调
        $('settingGoal').value = s.goalLevel;
        saveState(); updateAll(); toast('设置已保存!', 'success'); break;
      }
      case 'reset-progress': resetProgress(); break;
      case 'export-data': exportData(); break;
      case 'import-data': importData(); break;
    }
  });
  $('chestLimitType').addEventListener('change', e => {
    $('dailyLimitWrap').style.display = e.target.value === 'daily' ? '' : 'none';
  });
  // 点击遮罩关闭
  document.querySelectorAll('.modal-overlay').forEach(m =>
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('show'); }));
}

// ---------- 飘叶背景（治愈风） ----------
function initPetals() {
  const canvas = $('petals-canvas');
  const ctx = canvas.getContext('2d');
  let petals = [];
  const colors = ['rgba(127,176,105,ALPHA)', 'rgba(242,204,143,ALPHA)', 'rgba(232,165,152,ALPHA)'];
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize(); window.addEventListener('resize', resize);
  const count = Math.min(24, Math.floor(window.innerWidth / 28));
  class Petal {
    constructor() { this.reset(true); }
    reset(init = false) {
      this.x = Math.random() * canvas.width;
      this.y = init ? Math.random() * canvas.height : -10;
      this.size = Math.random() * 4 + 3;
      this.vy = Math.random() * 0.4 + 0.25;
      this.vx = (Math.random() - 0.5) * 0.3;
      this.rot = Math.random() * Math.PI * 2;
      this.vr = (Math.random() - 0.5) * 0.02;
      this.alpha = Math.random() * 0.18 + 0.08;
      this.color = colors[Math.floor(Math.random() * colors.length)].replace('ALPHA', this.alpha.toFixed(2));
    }
    update() {
      this.x += this.vx + Math.sin(this.y / 60) * 0.2;
      this.y += this.vy; this.rot += this.vr;
      if (this.y > canvas.height + 10) this.reset();
    }
    draw() {
      ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
      ctx.fillStyle = this.color;
      ctx.beginPath(); ctx.ellipse(0, 0, this.size, this.size * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  for (let i = 0; i < count; i++) petals.push(new Petal());
  (function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    petals.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animate);
  })();
}

// ---------- init ----------
function init() {
  loadState();
  logic.checkDailyStreak();
  logic.checkBadges(ui);
  renderCatFilter();
  bindEvents();
  initPetals();
  updateAll();
  navigateTo('overview');
  if (!getState().profile) $('onboardModal').classList.add('show');
  setInterval(saveState, 30000);
  watchExternalChanges(() => { updateAll(); renderTasks(); });
  startPetIdle($('petCanvas'), $('petKamo')); // 待机动画循环(页面隐藏时自动暂停)
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
try { init(); } catch (e) { console.error('初始化失败:', e); toast('系统初始化异常，请刷新重试', 'warning'); }
