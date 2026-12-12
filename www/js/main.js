// UI 渲染 + 事件绑定
import { getState, saveState, loadState, replaceState, setOnSaved, watchExternalChanges, todayKey, dayOffsetKey, SCHEMA_VERSION } from './state.js';
import { AVATARS, SYSTEM_TASKS, BADGES, ATTRIBUTES, skillLevel, attrProgress, attrValue, badgeProgress, CAT_LABEL, CAT_ICON, DIFF_LABEL, TYPE_LABEL, TIME_LABEL } from './data.js';
import { t as tl, isEn, detectLang, applyStaticI18n } from './i18n.js';
import * as logic from './logic.js';
import { renderPet, renderPetScene, petSay, petStatusText, petTags, petPoke, startPetIdle, petCelebrate } from './pet.js';
import { brainTouch, openingLine, treasureLine, treasureProp, petWishText } from './petBrain.js';
let _diaryIdx = 0; // 宠物日记回看游标(点击轮换)
import { captureLastActive as _capLA } from './petBrain.js';
import { refreshWeather } from './weather.js';
_capLA(getState()); // 必须早于 dailyCheck: 开场叙事要知道「上次是哪天」
import { shareHatch, shareLevelUp, shareBadge, shareDaily, shareCardFile } from './share.js';
import { startPixify } from './pixify.js';
import { pixImg } from './pixel-icons.js';
import { scheduleSnapshot, autoRestoreIfEmpty } from './backup.js';
const APP_VERSION = '1.8.34'; // 与 android build.gradle versionName 同步
import { ensurePermission, syncDailyNotification, testNotify, NOTIFY_FEATURE_ON } from './notify.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 头像像素图(v1.8.19): 豆包 avatar_a1..a10, 未到回退色底+颜文字 ----------
const _avImgs = {};
let _avLoading = false;
function ensureAvatars() {
  if (_avLoading) return;
  _avLoading = true;
  import('./sprites/_avatars.js').then(m => {
    for (const [k, url] of Object.entries(m.S)) {
      const im = new Image();
      im.onload = () => { _avImgs[k] = im; updateAll(); renderSettings(); };
      im.src = url;
    }
  }).catch(() => {}); // 图未到: 永远走颜文字兜底
}
function avImg(id) { return _avImgs['avatar_' + id] || null; }

// ---------- toast / overlay ----------
let toastTimer = null;
function toast(msg, type = 'info') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}
let lastLevelShown = 0;
function showLevelUp(level) {
  lastLevelShown = level;
  $('levelUpSub').textContent = tl(`恭喜达到等级 ${level}!`, `Level up — you reached Level ${level}!`);
  const ov = $('levelUpOverlay');
  ov.classList.add('show');
  clearTimeout(showLevelUp._t);
  showLevelUp._t = setTimeout(() => ov.classList.remove('show'), 4000);
}
function showCompletionEffect() {
  const f = $('completionFlash');
  f.classList.add('active');
  setTimeout(() => f.classList.remove('active'), 500);
}

const ui = { toast, showLevelUp, showCompletionEffect, renderTasks, renderTasksSoon, updateAll };
logic.bindUI(ui);

// ---------- 渲染 ----------
// 成长档案: 让数据说话——热力图/周对比/里程碑, 全部由已完成记录拼装, 零额外操作
function renderGrowth() {
  const el = $('growthCard');
  if (!el) return;
  const s = getState();
  const dayN = {};
  for (const arr of Object.values(s.taskCompletions || {})) for (const d of arr) dayN[d] = (dayN[d] || 0) + 1;
  const total = s.totalCompleted || 0;
  const activeDays = Object.keys(dayN).length;
  const maxStreak = Math.max(s.maxStreak || 0, s.streak || 0);
  const today = todayKey();
  const tD = new Date(Date.parse(today + 'T12:00:00'));
  const start = new Date(tD.getTime() - 55 * 86400000);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // 回退到周一
  let cols = '';
  for (let wi = 0; ; wi++) {
    const w = new Date(start.getTime() + wi * 7 * 86400000);
    if (w > tD) break;
    let col = '<div class="growth-col">';
    for (let i = 0; i < 7; i++) {
      const d = new Date(w.getTime() + i * 86400000);
      if (d > tD) { col += '<div class="growth-cell g0" style="visibility:hidden"></div>'; continue; }
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const n = dayN[k] || 0;
      const lv = n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4;
      col += `<div class="growth-cell g${lv}" title="${k}${n ? ' · ' + n + tl('件', ' done') : ''}"></div>`;
    }
    cols += col + '</div>';
  }
  const gapK = k => Math.round((Date.parse(today + 'T12:00:00') - Date.parse(k + 'T12:00:00')) / 86400000);
  let last7 = 0, prev7 = 0;
  for (const [k, n] of Object.entries(dayN)) { const g = gapK(k); if (g >= 0 && g <= 6) last7 += n; else if (g >= 7 && g <= 13) prev7 += n; }
  const wmax = Math.max(last7, prev7, 1);
  // 近28天趋势曲线(v1.8.32): 一眼看出走势, 比两根柱子信息量大
  const trend = [];
  for (let i = 27; i >= 0; i--) {
    const d = new Date(tD.getTime() - i * 86400000);
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    trend.push(dayN[k] || 0);
  }
  const tmax = Math.max(...trend, 1);
  const px2 = i => 8 + i * (264 / 27), py = v => 52 - (v / tmax) * 40;
  const pts = trend.map((v, i) => px2(i).toFixed(1) + ',' + py(v).toFixed(1)).join(' ');
  const area = '8,54 ' + pts + ' 272,54';
  const trendSvg = `<svg class="growth-trend" viewBox="0 0 280 62" preserveAspectRatio="none" aria-hidden="true">
      <polygon points="${area}" fill="rgba(127,176,105,.16)"/>
      <polyline points="${pts}" fill="none" stroke="var(--green)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${px2(27).toFixed(1)}" cy="${py(trend[27]).toFixed(1)}" r="3" fill="var(--green)"/>
    </svg>`;
  // 分类分布: 迄今各类完成量(来自真实完成记录)
  const catN = {};
  for (const [tid, arr] of Object.entries(s.taskCompletions || {})) {
    const tk = logic.findTask(tid);
    if (tk && tk.cat) catN[tk.cat] = (catN[tk.cat] || 0) + arr.length;
  }
  const cats = Object.entries(catN).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const cmax = cats.length ? cats[0][1] : 1;
  const catHtml = cats.length ? `<div class="growth-cats">${cats.map(([c, n]) => `
      <div class="growth-cat"><i class="lbl">${(CAT_ICON[c] || '•')} ${CAT_LABEL[c] || c}</i><div class="growth-bar cat"><i style="width:${Math.round(n / cmax * 100)}%"></i></div><em>${n}</em></div>`).join('')}</div>` : '';
  const nextMile = [50, 100, 200, 365, 500, 1000].find(x => x > total);
  const mileHtml = nextMile ? `<div class="growth-mile">🏁 ${tl('下一个里程碑: 第' + nextMile + '次完成, 还差 ' + (nextMile - total) + ' 件', 'Next milestone: completion #' + nextMile + ' — ' + (nextMile - total) + ' to go')}</div>` : '';
  let line;
  const th = [100, 200, 500, 1000].find(x => total >= x && total - last7 < x);
  if (total === 0) line = tl('一切从第一件小事开始, 档案会记住每一次。', 'It starts with one small deed — every one gets recorded.');
  else if (th) line = tl(`刚刚跨过第${th}次完成——量变正在起变化。`, `That is completion #${th} — quantity turns into quality.`);
  else if (last7 > prev7) line = tl(`最近7天完成${last7}件, 比前一周期多${last7 - prev7}件。你在加速。`, `${last7} done in the last 7 days, ${last7 - prev7} more than before. You are accelerating.`);
  else if (last7 === prev7 && last7 > 0) line = tl(`最近7天完成${last7}件, 和上一周期一样稳。稳, 也是实力。`, `${last7} done — same as before. Steady is strength.`);
  else line = tl(`最近7天${last7}件, 前一周是${prev7}件。档案已记${total}次——它一直在。`, `${last7} in the last 7 days vs ${prev7} before. ${total} total is still yours — it stays.`);
  el.innerHTML = `
    <div class="growth-summary">${line}</div>
    <div class="growth-stats">
      <div class="growth-stat"><b>${total}</b><span>${tl('总完成', 'Completed')}</span></div>
      <div class="growth-stat"><b>${activeDays}</b><span>${tl('活跃天数', 'Active days')}</span></div>
      <div class="growth-stat"><b>${s.streak || 0}</b><span>${tl('当前连续', 'Streak')}</span></div>
      <div class="growth-stat"><b>${maxStreak}</b><span>${tl('最长纪录', 'Best streak')}</span></div>
    </div>
    <div class="growth-bars">
      <div class="growth-bar-row"><i class="lbl">${tl('近7天', 'Last 7d')}</i><div class="growth-bar"><i style="width:${Math.round(last7 / wmax * 100)}%"></i></div><em>${last7}</em></div>
      <div class="growth-bar-row"><i class="lbl">${tl('前7天', 'Prev 7d')}</i><div class="growth-bar"><i style="width:${Math.round(prev7 / wmax * 100)}%"></i></div><em>${prev7}</em></div>
    </div>
    <div class="growth-trend-title">${tl('近28天走势', '28-day trend')}</div>
    ${trendSvg}
    ${catHtml}
    <div class="growth-weeks">${cols}</div>
    <div class="growth-legend">${tl('近8周活动 · 颜色越深当天完成越多', '8-week activity · darker = more done')}</div>
    ${mileHtml}`;
}
function renderRadar() { // 六维雷达(v1.8.32): 属性从"一排数字"变成"一个人的形状"
  const el = $('attrRadar');
  if (!el) return;
  const s = getState();
  const CX = 110, CY = 92, R = 56, N = ATTRIBUTES.length;
  const ang = i => (-90 + i * 360 / N) * Math.PI / 180;
  const ratio = ATTRIBUTES.map(a => Math.max(0.16, Math.sqrt(attrValue(a.key, s) / 25))); // sqrt 映射: 低属性也有可见形状, 前期成长肉眼可辨
  const pt = (i, f) => (CX + Math.cos(ang(i)) * R * f).toFixed(1) + ',' + (CY + Math.sin(ang(i)) * R * f).toFixed(1);
  const ring = f => ATTRIBUTES.map((_, i) => pt(i, f)).join(' ');
  el.innerHTML = `<svg viewBox="0 0 220 192" role="img" aria-label="${tl('六维属性雷达', 'Six-stat radar')}">
    <polygon points="${ring(1)}" fill="none" stroke="#e3dccd" stroke-width="1"/>
    <polygon points="${ring(0.66)}" fill="none" stroke="#ebe5d8" stroke-width="1"/>
    <polygon points="${ring(0.33)}" fill="none" stroke="#f1ece1" stroke-width="1"/>
    ${ATTRIBUTES.map((_, i) => `<line x1="${CX}" y1="${CY}" x2="${pt(i, 1).split(',')[0]}" y2="${pt(i, 1).split(',')[1]}" stroke="#ece6d8" stroke-width="1"/>`).join('')}
    <polygon points="${ATTRIBUTES.map((_, i) => pt(i, ratio[i])).join(' ')}" fill="rgba(127,176,105,.28)" stroke="var(--green)" stroke-width="1.8" stroke-linejoin="round"/>
    ${ATTRIBUTES.map((a, i) => `<circle cx="${pt(i, ratio[i]).split(',')[0]}" cy="${pt(i, ratio[i]).split(',')[1]}" r="2.8" fill="${a.color}"/>`).join('')}
    ${ATTRIBUTES.map((a, i) => `<text x="${(CX + Math.cos(ang(i)) * (R + 17)).toFixed(1)}" y="${(CY + Math.sin(ang(i)) * (R + 16) + 3).toFixed(1)}" class="radar-lbl" fill="${a.color}">${a.icon} ${a.name}·${attrValue(a.key, s)}</text>`).join('')}
  </svg>`;
}
function updateAll() {
  const s = getState();
  renderGrowth();
  renderRadar();
  $('headerLevel').textContent = `Lv.${s.level}`;
  $('headerGold').textContent = s.gold;
  const needed = logic.xpNeededForLevel(s.level);
  const progress = Math.min(100, (s.xp / needed) * 100);
  $('displayLevel').textContent = s.level;
  $('currentXP').textContent = s.xp.toLocaleString();
  $('neededXP').textContent = needed.toLocaleString();
  $('xpBarFill').style.width = progress + '%';
  $('xpProgress').textContent = Math.floor(progress) + '%';
  ensureAvatars();
  const av = AVATARS.find(a => a.id === s.avatar) || AVATARS[0];
  const avim = avImg(av.id);
  if (avim) {
    $('avatarFace').textContent = '';
    let ai = $('avatarDisplay').querySelector('img.avatar-img');
    if (!ai) { ai = document.createElement('img'); ai.className = 'avatar-img'; ai.alt = ''; $('avatarDisplay').appendChild(ai); }
    if (ai.src !== avim.src) ai.src = avim.src;
    ai.style.display = '';
  } else {
    const ai = $('avatarDisplay').querySelector('img.avatar-img');
    if (ai) ai.style.display = 'none';
    $('avatarFace').textContent = av.kamo;
    fitKamo($('avatarFace'), Math.max(0, $('avatarDisplay').clientWidth - 10));
  }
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
      $('petName').textContent = tl(`??? (还有 ${pr.stage.next - pr.stage.days} 天破壳)`, `??? (hatches in ${pr.stage.next - pr.stage.days} days)`);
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
    $('petStatus').textContent = petStatusText(pr.gen, pr.stage, pr.pose, s, pr);
    // 标签胶囊行: 性格 / 解锁数 / 养成提示(蛋期隐藏)
    const tags = pr.stage.key === 'egg' ? [] : petTags(s, pr.gen);
    const tg = $('petTags');
    if (tags.length) {
      tg.hidden = false;
      tg.innerHTML = tags.map((t, i) => `<span class="pet-tag${i ? ' pt-soft' : ''}">${t}</span>`).join('');
    } else tg.hidden = true;
    // 小生活行(v1.8.27): 心愿常驻 + 它的昨日日记(点一下换一条, 最多回看14条)
    const pl = $('petLife');
    if (pl) {
      const bits = [];
      const wt = petWishText(s);
      if (wt) bits.push('🌟 ' + wt);
      const dy = s.petDiary || [];
      if (dy.length) {
        const i = Math.min(_diaryIdx, dy.length - 1);
        bits.push('📔 ' + dy[i].d + ' · ' + dy[i].t);
      }
      pl.hidden = !bits.length;
      pl.innerHTML = bits.map(b => '<span class="pl-line">' + esc(b) + '</span>').join(''); // 心愿/日记各占一行(v1.8.33): 折行不再糊成一段
      if (bits.length && !pl._bound) {
        pl._bound = true;
        pl.addEventListener('click', () => { _diaryIdx = (_diaryIdx + 1) % Math.max(1, (getState().petDiary || []).length); updateAll(); });
      }
    }
    if (pr.stage.next) {
      $('petFill').style.width = Math.min(100, pr.stage.days / pr.stage.next * 100) + '%';
      $('petNextText').textContent = pr.stage.key === 'egg' ? tl(`${pr.stage.days}/${pr.stage.next} 天`, `${pr.stage.days}/${pr.stage.next} days`) : tl(`再活跃 ${pr.stage.next - pr.stage.days} 天进化`, `${pr.stage.next - pr.stage.days} more active days to evolve`);
    } else { $('petFill').style.width = '100%'; $('petNextText').textContent = tl('完全体', 'Fully Grown'); }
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
  $('goalRemain').textContent = s.level >= goal ? tl('🎉 已达成 · 可上调目标', '🎉 Goal reached · you can raise it') : tl(`还差${goal - s.level}级`, `${goal - s.level} levels to go`);
  $('goalFill').style.width = Math.max(2, Math.min(100, s.level / goal * 100)) + '%';
  $('wisdomText').textContent = logic.getDailyWisdom();
  renderStreakDays(); renderLogs(); renderAttributes(); renderBadges(); renderSettings(); renderTasks(); renderShop();
}

function renderStreakDays() {
  const s = getState();
  const names = [tl('一', 'M'), tl('二', 'T'), tl('三', 'W'), tl('四', 'T'), tl('五', 'F'), tl('六', 'S'), tl('日', 'S')]; // 固定周一~周日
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
  { const b = $('dailyLogBtn'); if (b) b.style.display = logic.todayDoneCount() > 0 ? '' : 'none'; }
  const logs = s.logs.slice(0, 10);
  if (logs.length === 0) { $('recentLogs').innerHTML = tl('<div class="empty-state"><div class="empty-state-icon">📜</div><div class="empty-state-text">暂无动态记录</div></div>', '<div class="empty-state"><div class="empty-state-icon">📜</div><div class="empty-state-text">No activity yet</div></div>'); return; }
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
// ---------- 通用确认弹窗（替代原生 confirm）+ 触感 ----------
let confirmResolve = null;
function buzz(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function askConfirm({ title, body, okText, danger = false }) {
  return new Promise(res => {
    confirmResolve = res;
    $('confirmTitle').textContent = title;
    $('confirmBody').textContent = body;
    const ok = $('confirmOk');
    ok.textContent = okText || tl('确定', 'OK');
    ok.classList.toggle('btn-solid-danger', danger);
    $('confirmModal').classList.add('show');
  });
}
function endConfirm(v) {
  $('confirmModal').classList.remove('show');
  const r = confirmResolve; confirmResolve = null;
  if (r) r(v);
}

function timeConfirm(task) {
  // 防漏洞：非建议时段打卡需要二次确认，不硬拦截（柔性纠正优于惩罚）
  if (!task || !logic.isOutOfWindow(task)) return Promise.resolve(true);
  const [ic, lb] = TIME_LABEL[task.time];
  return askConfirm({
    title: `${ic} ${lb}${tl('时段提醒', 'Timing check')}`,
    body: tl(`「${task.name}」是 ${lb}推荐任务，${lb}时段打卡更符合实际完成情况。\n\n仍要现在完成吗？`, `"${task.name}" is a ${lb} recommended quest — completing it now steps outside its usual window.\n\nStill complete it right now?`),
    okText: tl('仍要完成', 'Complete anyway'),
  });
}

function renderTasks() {
  if (_rtHoldUntil > Date.now()) return; // 完成动画进行中: 保住胜利态卡片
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
    $('taskList').innerHTML = tl(`<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">${tab === 'completed' ? '暂无已完成任务' : '暂无任务'}</div></div>`, `<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">${tab === 'completed' ? 'No completed quests yet' : 'No quests yet'}</div></div>`);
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
      ? tl(`<span class="task-time-chip t-${task.time}">${TIME_LABEL[task.time][0]} ${TIME_LABEL[task.time][1]}推荐</span>`, `<span class="task-time-chip t-${task.time}">${TIME_LABEL[task.time][0]} ${TIME_LABEL[task.time][1]} · Recommended</span>`) : '';
    // 推荐不再占筛选行: 直接标在卡片上, 兴趣匹配的任务自动排前
    const reco = (tab === 'system' && !done && (s.profile?.interests?.length) && logic.profileTagHit(task, s.profile))
      ? tl('<span class="task-reco" title="与你选过的兴趣相关">✨ 推荐</span>', '<span class="task-reco" title="Matches interests you picked">✨ Recommended</span>') : '';
    const actions = (done || part || give)
      ? (task.repeatable ? tl(`<button class="btn-delete" data-action="reset-task" data-id="${esc(task.id)}">🔄 重置</button>`, `<button class="btn-delete" data-action="reset-task" data-id="${esc(task.id)}">🔄 Reset</button>`)
        : `<button class="btn-delete" data-action="delete-task" data-id="${esc(task.id)}">🗑️</button>`)
      : (task.count
        ? tl(`<div class="count-row">
            <button class="count-btn" data-action="count-task" data-id="${esc(task.id)}" data-delta="-1">−</button>
            <div class="count-val"><b>${cnt}</b>/${task.count.target} ${task.count.unit}</div>
            <button class="count-btn" data-action="count-task" data-id="${esc(task.id)}" data-delta="1">＋</button>
            <div class="count-track"><div class="count-fill" style="width:${(cnt / task.count.target * 100).toFixed(0)}%"></div></div>
          </div>
          <button class="btn-complete btn-part" data-action="part" data-id="${esc(task.id)}">🔸部分完成</button>
          <button class="btn-delete btn-give" data-action="giveup" data-id="${esc(task.id)}">🔹放弃</button>`, `<div class="count-row">
            <button class="count-btn" data-action="count-task" data-id="${esc(task.id)}" data-delta="-1">−</button>
            <div class="count-val"><b>${cnt}</b>/${task.count.target} ${task.count.unit}</div>
            <button class="count-btn" data-action="count-task" data-id="${esc(task.id)}" data-delta="1">＋</button>
            <div class="count-track"><div class="count-fill" style="width:${(cnt / task.count.target * 100).toFixed(0)}%"></div></div>
          </div>
          <button class="btn-complete btn-part" data-action="part" data-id="${esc(task.id)}">🔸 Partial</button>
          <button class="btn-delete btn-give" data-action="giveup" data-id="${esc(task.id)}">🔹 Give up</button>`)
        : tl(`<button class="btn-complete" data-action="complete" data-id="${esc(task.id)}">⚡完成</button>
           <button class="btn-complete btn-part" data-action="part" data-id="${esc(task.id)}">🔸部分完成</button>
           <button class="btn-delete btn-give" data-action="giveup" data-id="${esc(task.id)}">🔹放弃</button>`, `<button class="btn-complete" data-action="complete" data-id="${esc(task.id)}">⚡ Complete</button>
           <button class="btn-complete btn-part" data-action="part" data-id="${esc(task.id)}">🔸 Partial</button>
           <button class="btn-delete btn-give" data-action="giveup" data-id="${esc(task.id)}">🔹 Give up</button>`)) +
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
          ${done ? tl('<span class="task-status status-done">✅ 今日已完成</span>', '<span class="task-status status-done">✅ Done today</span>') : ''}
          ${part ? tl('<span class="task-status status-part">🔸部分完成</span>', '<span class="task-status status-part">🔸 Partial</span>') : ''}
          ${give ? tl('<span class="task-status status-give">🔹已放弃</span>', '<span class="task-status status-give">🔹 Given up</span>') : ''}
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
    const hint = src === 'streak' ? tl('每天坚持打卡提升', 'Check in daily to grow it') : tl(`多做${CAT_LABEL[src]}类任务提升`, `Do more ${CAT_LABEL[src]} quests to grow it`);
    return tl(`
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
      </div>`, `
      <div class="attr-card attr-goto" data-action="attr-goto" data-src="${src}">
        <div class="attr-icon" style="background:${attr.color}22;color:${attr.color};">${attr.icon}</div>
        <div class="attr-info">
          <div class="attr-name">${attr.name}</div>
          <div class="attr-desc">${attr.desc}</div>
          <div class="attr-bar-track"><div class="attr-bar-fill" style="width:${pct}%;background:${attr.color};"></div></div>
          <div class="attr-next">${hint} · ${pct}% to next level</div>
          <div class="attr-skill">
            <span class="attr-skill-label">${attr.skill.icon} ${attr.skill.name} <span style="color:${attr.color};">Lv.${lv}</span></span>
            <div class="attr-skill-track"><div class="attr-skill-fill" style="width:${lv * 10}%;"></div></div>
          </div>
        </div>
        <div class="attr-actions">
          <div class="attr-value" style="color:${attr.color}">${val}</div>
        </div>
      </div>`);
  }).join('');
}

const BADGE_TIERS = [
  [0, tl('冒险序章', 'Adventure Prologue'), tl('这里的每一枚勋章，都会因你的行动而点亮。', 'Every medal here lights up because of what you do.')],
  [1, tl('初拾徽章', 'First Badge'), tl('好的开始已经有了，剩下的交给时间。', 'A good start is in place — leave the rest to time.')],
  [5, tl('小有收藏', 'Some Collection'), tl('五枚到手，成长开始有了形状。', 'Five in hand — your growth is taking shape.')],
  [10, tl('徽章猎人', 'Badge Hunter'), tl('十枚勋章，你的坚持已有轮廓。', 'Ten medals — your persistence now has an outline.')],
  [17, tl('荣耀收藏家', 'Glorious Collector'), tl('过半图鉴，你已经是故事里的主角。', 'Half the collection — you\'re already the hero of this story.')],
  [25, tl('传奇图鉴', 'Legendary Collection'), tl('离全部点亮只差最后一段路。', 'One last stretch to light them all.')],
  [33, tl('满冠收藏', 'Crowned Collection'), tl('全部点亮。这份图鉴以你为名。', 'Every one lit. This collection bears your name.')],
];
const fmtBadgeDate = k => k ? tl(`${+k.split('-')[1]}月${+k.split('-')[2]}日`, `${+k.split('-')[1]}/${+k.split('-')[2]}`) : '';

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
      ${nearest ? `<div class="badge-hero-nudge">${tl(`最近的一枚只差 <b>${nearest.p.target - nearest.p.cur}</b>：${pixImg(nearest.b.id,{size:18})} ${nearest.b.name}`, `Only ${nearest.p.target - nearest.p.cur} to go for the nearest: ${pixImg(nearest.b.id,{size:18})} ${nearest.b.name}`)}</div>` : ''}
    </div>`;
  $('badgeNearSection').innerHTML = near.length ? `
    <div class="badge-sec-title">${tl('🔥 进行中','🔥 In Progress')} <span class="badge-sec-sub">${tl('先摘容易够到的','start with the closest')}${near.length > 8 ? tl('（最易达成的 8 枚）', ' (the 8 easiest)') : ''}</span></div>
    ${nearShown.map(x => `
      <div class="badge-near-row" data-action="badge-detail" data-id="${x.b.id}">
        <span class="badge-near-icon">${pixImg(x.b.id,{size:26})}</span>
        <div class="badge-near-info">
          <div class="badge-near-name">${x.b.name}<span class="badge-near-left">${tl('还差 ', 'only ')}${x.p.target - x.p.cur}</span></div>
          <div class="badge-near-track"><div class="badge-near-fill" style="width:${Math.round(x.p.ratio * 100)}%"></div></div>
        </div>
      </div>`).join('')}` : '';
  $('badgeEarnedTitle').innerHTML = tl(`✨ 已点亮 <span class="badge-sec-sub">${earned.length} 枚</span>`, `✨ Earned <span class="badge-sec-sub">${earned.length} medals</span>`);
  $('badgeEarned').innerHTML = earned.map(b => `
    <div class="badge-item earned" data-action="badge-detail" data-id="${b.id}">
      <span class="badge-icon">${pixImg(b.id,{size:40})}</span>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${fmtBadgeDate((s.badgeDates || {})[b.id]) || tl('已点亮', 'Earned')}</div>
    </div>`).join('') || tl('<div class="badge-empty">还没有点亮的勋章——完成一个任务，就会点亮第一枚。</div>', '<div class="badge-empty">No medals lit yet — finish one quest, and the first will glow.</div>');
  $('badgeLockedTitle').innerHTML = tl(`🧭 未来可点亮 <span class="badge-sec-sub">${far.length} 枚</span>`, `🧭 Coming Soon <span class="badge-sec-sub">${far.length} medals</span>`);
  $('badgeLocked').innerHTML = far.map(({ b, p }) => `
    <div class="badge-item locked" data-action="badge-detail" data-id="${b.id}">
      <span class="badge-icon">${pixImg(b.id,{size:40})}</span>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
    </div>`).join('') || tl('<div class="badge-empty">全部进行中，都在路上。</div>', '<div class="badge-empty">All in progress — every one on its way.</div>');
}

function renderShop() {
  const s = getState();
  $('shopGoldDisplay').textContent = s.gold;
  let html = '';
  for (const chest of logic.allChests()) {
    const used = logic.getChestUsedCount(chest);
    const ok = logic.canOpenChest(chest);
    let limitTip = '';
    if (chest.limitType === 'daily') limitTip = tl(`<div class="limit-tip">今日剩余:${chest.limitCount - used}/${chest.limitCount}</div>`, `<div class="limit-tip">Left today: ${chest.limitCount - used}/${chest.limitCount}</div>`);
    else if (chest.limitType === 'once') limitTip = tl(`<div class="limit-tip">终身仅可开启${chest.limitCount}次</div>`, `<div class="limit-tip">Limited to ${chest.limitCount} opens, lifetime</div>`);
    else if (chest.limitType === 'cooldown') { // v1.8.28: 传说箱冷却提示
      const left = logic.chestCooldownLeft(chest);
      limitTip = left > 0 ? tl(`<div class="limit-tip">${left}天后可再次开启</div>`, `<div class="limit-tip">Ready again in ${left} day(s)</div>`) : tl(`<div class="limit-tip">✨ 今天可以开!</div>`, `<div class="limit-tip">✨ Openable today!</div>`);
    }
    html += `
      <div class="chest-card ${chest.isCustom ? 'is-custom' : ''} ${ok ? '' : 'disabled'}" data-action="open-chest" data-id="${esc(chest.id)}">
        ${chest.isCustom ? `<button class="chest-delete-btn" data-action="delete-chest" data-id="${esc(chest.id)}">✕</button>` : ''}
        <div class="chest-icon">${esc(chest.icon)}</div>
        <div class="chest-name">${esc(chest.name)}</div>
        <div class="chest-cost">💰${chest.cost}${tl('金币', 'g')}</div>
        <div class="chest-desc">${esc(chest.desc)}</div>
        ${limitTip}
      </div>`;
  }
  $('shopChestContainer').innerHTML = html || tl('<div class="empty-state"><div class="empty-state-text">暂无宝箱</div></div>', '<div class="empty-state"><div class="empty-state-text">No chests yet</div></div>');
}

// 颜文字自适应: 实测宽度超过容器就等比缩放, 防小屏折行/溢出
function fitKamo(el, maxW) {
  if (!el) return;
  el.style.transform = '';
  if (maxW <= 0) return;
  const w = el.scrollWidth;
  if (w > maxW) el.style.transform = 'scale(' + (maxW / w).toFixed(3) + ')';
}

function renderSettings() {
  const s = getState();
  $('settingName').value = s.name || '';
  $('settingBio').value = s.bio || '';
  $('settingGoal').value = s.goalLevel || 50;
  ensureAvatars();
  $('avatarSelector').innerHTML = AVATARS.map(a => {
    const im = avImg(a.id);
    const inner = im
      ? `<img class="avatar-img-sm" src="${im.src}" alt="">`
      : `<span class="avatar-face-sm">${esc(a.kamo)}</span>`;
    return `<div class="avatar-option kamo-opt ${s.avatar === a.id ? 'selected' : ''}" style="background:${a.bg}" data-action="select-avatar" data-id="${a.id}" title="${a.name}">${inner}</div>`;
  }).join('');
  document.querySelectorAll('#avatarSelector .avatar-face-sm').forEach(el => fitKamo(el, 40));
  document.querySelectorAll('.lang-chip').forEach(ch => ch.classList.toggle('active', detectLang() === ch.dataset.lang));
  { const v = $('appVersion'); if (v) v.textContent = 'v' + APP_VERSION;
  { const ni = $('settingNotify'); const nRow = ni && ni.closest('.setting-row');
    if (nRow) nRow.style.display = NOTIFY_FEATURE_ON ? '' : 'none'; }
  { const tb = $('notifyTest'); if (tb) tb.style.display = window.Capacitor && NOTIFY_FEATURE_ON ? '' : 'none';
    const tg = $('notifyGuide'); if (tg) tg.style.display = window.Capacitor && NOTIFY_FEATURE_ON ? '' : 'none';
    const ns = $('notifyStatus');
    if (ns && window.Capacitor) {
      const R = window.Capacitor.Plugins && window.Capacitor.Plugins.Reminder;
      const N = window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
      if (R && R.status) {
        // 原生闹钟诊断行: 注册状态 + 下次触发 + 上次真正触发(从未=闹钟没到或被 ROM 取消)
        R.status().then(st => {
          if (!st || !st.on) { ns.textContent = tl('每日闹钟: 未登记', 'Daily alarm: not armed'); ns.style.display = ''; return; }
          const f = ts => { const d = new Date(ts); return `${d.getMonth() + 1}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
          let txt = tl('每日闹钟已登记', 'Daily alarm armed') + ' · ' + tl('下次', 'next') + ' ' + f(st.next);
          txt += ' · ' + (st.lastFire ? tl('上次触发', 'last fired') + ' ' + f(st.lastFire) : tl('从未触发', 'never fired'));
          if (!st.exact) txt += ' · ' + tl('⚠️ 无精确闹钟权限', '⚠️ exact alarms off');
          txt += ' · ' + (st.guard ? tl('守护运行中', 'guard on') : tl('⚠️守护未运行(点必达指引)', '⚠️guard off (see guide)'));
          ns.textContent = txt; ns.style.display = '';
        }).catch(() => { ns.style.display = 'none'; });
      } else if (N) {
        const perm = N.checkPermissions().then(p => !!(p && p.display === 'granted')).catch(() => null);
        const exact = N.checkExactNotificationSetting ? N.checkExactNotificationSetting().then(r => !!(r && r.value)).catch(() => null) : Promise.resolve(null);
        Promise.all([perm, exact]).then(([g, ex]) => {
          let txt = g ? tl('通知权限: 已授予', 'Notify: granted') : tl('⚠️ 通知权限: 未授予', '⚠️ Notify: denied');
          if (ex === false) txt += ' · ' + tl('⚠️ 闹钟权限未授予(点测试去开启)', '⚠️ Alarms off (test opens settings)');
          else if (ex === true) txt += ' · ' + tl('闹钟权限: 已授予', 'Alarms: granted');
          ns.textContent = txt; ns.style.display = '';
        });
      }
    } } }
  const nBtn = $('notifyBtn'), nInput = $('settingNotify');
  if (nBtn && nInput) {
    nInput.value = s.notifyTime || '20:30';
    nBtn.textContent = s.notifyTime ? tl('关闭', 'Off') : tl('开启', 'On');
    nInput.onchange = () => { const st = getState(); if (st.notifyTime) { st.notifyTime = nInput.value || st.notifyTime; saveState(); syncDailyNotification().then(() => { toast(tl('提醒时间已更新', 'Reminder time updated'), 'success'); renderSettings(); }); } };
  }
}

function renderCatFilter() {
  const cats = [['all', tl('全部', 'All')], ['health', tl('💚 健康', '💚 Health')], ['learning', tl('💙 学习', '💙 Study')], ['efficiency', tl('💛 效率', '💛 Productivity')], ['social', tl('💗 社交', '💗 Social')], ['finance', tl('💜 财务', '💜 Finance')], ['mindset', tl('💠 心态', '💠 Mindset')], ['creation', tl('❤️ 创造', '❤️ Create')]];
  $('taskCatFilter').innerHTML = cats.map(([c, label], i) =>
    `<div class="cat-chip ${i === 0 ? 'active' : ''}" data-cat="${c}" data-action="filter-cat">${label}</div>`).join('');
}

// ---------- 导航 ----------
const PAGE_NAV = { overview: 0, tasks: 1, attributes: 2, badges: 3, shop: 4, settings: 5 };
// ---------- 完成时刻: XP 飘字 ----------
let _rtTimer = 0, _rtHoldUntil = 0;
function renderTasksSoon() {
  _rtHoldUntil = Date.now() + 950;
  clearTimeout(_rtTimer);
  _rtTimer = setTimeout(() => { _rtTimer = 0; _rtHoldUntil = 0; renderTasks(); }, 950);
}
function markWin(el) {
  try {
    const card = el.closest('.task-card'); if (!card) return;
    card.classList.add('win');
    const btns = card.querySelectorAll('button'); btns.forEach(b => { b.disabled = true; });
    setTimeout(() => card.classList.add('win-out'), 620);
  } catch (e) {}
}
function celebrate(el, gain) {
  try {
    const r = el.getBoundingClientRect();
    const chk = document.createElement('div');
    chk.className = 'xp-check';
    chk.textContent = '✓';
    chk.style.left = Math.round(r.left + r.width / 2) + 'px';
    chk.style.top = Math.round(r.top + r.height / 2) + 'px';
    document.body.appendChild(chk);
    setTimeout(() => chk.remove(), 600);
  } catch (e) {}
  if (!(gain > 0)) return;
  try {
    const r = el.getBoundingClientRect();
    const d = document.createElement('div');
    d.className = 'xp-float';
    d.style.left = Math.round(r.left + r.width / 2) + 'px';
    d.style.top = Math.round(r.top) + 'px';
    d.textContent = '+' + gain + ' XP';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1500);
  } catch (e) {}
}

// ---------- 时段提醒（每个时段每天一次） ----------
function maybeNudge() {
  const s = getState();
  const w = logic.currentWindow();
  const key = todayKey() + ':' + w;
  if (s.lastNudge === key) return;
  const n = logic.pendingInWindow();
  if (n > 0) {
    toast(tl(`${TIME_LABEL[w][0]} ${TIME_LABEL[w][1]}还有 ${n} 个任务等你打卡`, `${TIME_LABEL[w][0]} ${TIME_LABEL[w][1]} — ${n} quests are waiting for your check-in`), 'info');
    s.lastNudge = key; saveState();
  }
}
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  $(`page-${page}`).classList.add('active');
  window.scrollTo(0, 0); // v1.8.29: 所有页共用一个滚动条, 切页必须复位, 否则新页停在旧页的滚动位置
  // 勋章页列表右缘有t("还差N", "N to go")文字，FAB 会随滚动遮挡，进入时隐藏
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
  if (chestId === 'chest_legend') { petCelebrate(); petSay(tl('传说宝箱! 值得绕场一周!', 'A legendary chest! Worth a victory lap!'), 5200); } // v1.8.28: 宠物陪你庆祝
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
  askConfirm({ title: tl('⚠️ 重置进度', '⚠️ Reset progress'), body: tl('确定要重置所有进度吗？\n此操作不可恢复！', 'Reset all progress?\nThis cannot be undone!'), okText: tl('重置', 'Reset'), danger: true })
    .then(ok => {
      if (!ok) return;
      replaceState({ name: getState().name, bio: getState().bio, avatar: getState().avatar, goalLevel: getState().goalLevel });
      updateAll(); renderTasks(); renderBadges(); renderAttributes(); renderShop();
      toast(tl('进度已重置', 'Progress reset'), 'warning');
    });
}
function exportData() {
  const json = JSON.stringify(getState());
  if (window.Capacitor) {
    // WebView 里 blob 下载不可用 → 剪贴板方案
    $('backupTitle').textContent = tl('📦 导出存档（复制保存）', '📦 Export save (copy it)');
    $('backupArea').value = json;
    $('backupArea').placeholder = '';
    $('backupPrimary').textContent = tl('复制', 'Copy');
    $('backupModal').dataset.mode = 'export';
    $('backupModal').classList.add('show');
    return;
  }
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `life_rpg_backup_${new Date().toISOString().slice(0, 10)}.json`; a.click();
  URL.revokeObjectURL(url); toast(tl('数据已导出', 'Data exported'), 'success');
}
function doBackupCopy() {
  const area = $('backupArea');
  let ok = false;
  try { area.select(); ok = document.execCommand('copy'); } catch (e) {}
  if (!ok && navigator.clipboard) {
    navigator.clipboard.writeText(area.value).then(() => { toast(tl('已复制，请妥善保存', 'Copied — keep it somewhere safe'), 'success'); $('backupModal').classList.remove('show'); }).catch(() => toast(tl('复制失败，请长按文本手动复制', 'Copy failed — long-press the text to copy manually'), 'warning'));
    return;
  }
  if (ok) { toast(tl('已复制，请妥善保存', 'Copied — keep it somewhere safe'), 'success'); $('backupModal').classList.remove('show'); }
  else toast(tl('复制失败，请长按文本手动复制', 'Copy failed — long-press the text to copy manually'), 'warning');
}
function importData() {
  if (window.Capacitor) {
    // 与导出闭环: 粘贴导出的备份码即可
    $('backupTitle').textContent = tl('📥 导入存档（粘贴备份码）', '📥 Import save (paste backup code)');
    $('backupArea').value = '';
    $('backupArea').placeholder = tl('把之前导出的备份码粘贴到这里…', 'Paste your previously exported backup code here…');
    $('backupPrimary').textContent = tl('应用导入', 'Apply import');
    $('backupModal').dataset.mode = 'import';
    $('backupModal').classList.add('show');
    return;
  }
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
          toast(tl('数据导入成功!', 'Data imported!'), 'success');
        } else toast(tl('导入失败，数据格式不符合', 'Import failed — data not recognized'), 'warning');
      } catch { toast(tl('导入失败，文件格式错误', 'Import failed — wrong file format'), 'warning'); }
    };
    reader.readAsText(file);
  };
  input.click();
}
function doBackupImport() {
  try {
    const data = JSON.parse($('backupArea').value.trim());
    if (!data || typeof data !== 'object' || data.level === undefined) throw new Error('unrecognized');
    if (data.schemaVersion > SCHEMA_VERSION) { toast(tl('存档来自更新版本的应用，请先升级 App', 'Save is from a newer app version — please update the app first'), 'warning'); return; }
    replaceState(data);
    toast(tl('数据导入成功!', 'Data imported!'), 'success');
    setTimeout(() => location.reload(), 600);
  } catch { toast(tl('导入失败，备份码格式不符合', 'Import failed — backup code not recognized'), 'warning'); }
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
        if (isEn() && getState().name === '冒险者') getState().name = 'Adventurer';
        saveState();
        $('onboardModal').classList.remove('show');
        renderTasks(); updateAll();
        toast(tl('欢迎，冒险者！你的伙伴正在蛋里等你。', 'Welcome, Adventurer! Your partner is waiting inside the egg.'), 'success');
        break;
      }
      case 'onboard-skip':
        getState().profile = { ageBand: 'adult', interests: [], gender: '', skipped: true };
        saveState();
        $('onboardModal').classList.remove('show');
        break;
      case 'complete': {
        const t = findTaskLocal(id);
        timeConfirm(t).then(ok => {
          if (!ok) return;
          buzz(30);
          markWin(el);
          const firstWin = logic.todayDoneCount() === 0;
          const x0 = getState().totalXP;
          logic.completeTask(id, ui);
          celebrate(el, getState().totalXP - x0);
          petCelebrate(); // 伙伴跳到跟前欢呼(抓眼球引交互)
          if (firstWin) toast(tl('🌟 今日首胜！小事也是经验值', '🌟 First win today! Small wins count'), 'success');
          else if (logic.pendingToday() === 0) toast(tl('🎉 今日任务全部完成！去晒一张日志吧', '🎉 All today\u0027s quests done — share your daily card!'), 'success');
        });
        break;
      }
      case 'part': {
        const t = findTaskLocal(id);
        timeConfirm(t).then(ok => {
          if (!ok) return;
          buzz(20);
          const x0 = getState().totalXP;
          logic.partCompleteTask(id, ui);
          celebrate(el, getState().totalXP - x0);
        });
        break;
      }
      case 'count-task': {
        buzz(12);
        const x0 = getState().totalXP;
        logic.bumpCount(id, Number(el.dataset.delta), ui);
        celebrate(el, getState().totalXP - x0);
        break;
      }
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
          $('badgeDetailContent').innerHTML = tl(`
            <div class="badge-detail-icon">${pixImg(badge.id,{size:64})}</div>
            <div class="badge-detail-name">${badge.name}</div>
            <div class="badge-detail-story">${badge.story || badge.desc}</div>
            <div class="badge-detail-req">🏅 点亮于 ${dt || '更早'} · 条件：${badge.req}</div>
            <button class="btn-share full" data-action="share-badge" data-id="${badge.id}">分享</button>`, `
            <div class="badge-detail-icon">${pixImg(badge.id,{size:64})}</div>
            <div class="badge-detail-name">${badge.name}</div>
            <div class="badge-detail-story">${badge.story || badge.desc}</div>
            <div class="badge-detail-req">🏅 Earned ${dt || 'Earlier'} · how to earn: ${badge.req}</div>
            <button class="btn-share full" data-action="share-badge" data-id="${badge.id}">Share</button>`);
        } else {
          const p = badgeProgress(badge, s);
          const progHtml = p ? tl(`
            <div class="badge-detail-track"><div class="badge-detail-fill" style="width:${Math.round(p.ratio * 100)}%"></div></div>
            <div class="badge-detail-req">${p.cur} / ${p.target} —— 还差 ${p.target - p.cur}，它已经在等你</div>`, `
            <div class="badge-detail-track"><div class="badge-detail-fill" style="width:${Math.round(p.ratio * 100)}%"></div></div>
            <div class="badge-detail-req">${p.cur} / ${p.target} — ${p.target - p.cur} to go. It's already waiting for you</div>`)
            : tl(`<div class="badge-detail-req">🔒 达成条件：${badge.req}<br>某个特别的时刻，它会为你点亮</div>`, `<div class="badge-detail-req">🔒 How to earn: ${badge.req}<br>On some special day, it will light up for you</div>`);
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
        if (ok) { closeModal('addTaskModal'); renderTasks(); toast(tl('任务创建成功!', 'Quest created!'), 'success'); }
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
        if (ok) { closeModal('createChestModal'); renderShop(); toast(tl('自定义宝箱创建成功！', 'Custom chest created!'), 'success'); }
        break;
      }
      case 'delete-chest':
        askConfirm({ title: tl('🗑️ 删除宝箱', '🗑️ Delete chest'), body: tl('确定要删除这个自定义宝箱吗？\n删除后不可恢复！', 'Delete this custom chest?\nIt cannot be recovered!'), okText: tl('删除', 'Delete'), danger: true })
          .then(ok => { if (!ok) return; logic.deleteCustomChest(id); renderShop(); toast(tl('宝箱已删除', 'Chest deleted'), 'info'); });
        break;
      case 'open-chest': tryOpenChest(id); break;
      case 'close-chest-modal': closeModal('chestOpenModal'); break;
      case 'select-avatar': getState().avatar = id; saveState(); renderSettings(); updateAll(); break;
      case 'set-lang': {
        const want = el.dataset.lang;
        if (detectLang() !== want) { getState().language = want; saveState(); location.reload(); }
        break;
      }
      case 'share-daily': shareDaily(); break;
      case 'confirm-yes': endConfirm(true); break;
      case 'confirm-no': endConfirm(false); break;
      case 'notify-test': {
        testNotify().then(r => {
          if (r === 'ok') toast(tl('✅ 已预约, 2 秒后看通知栏', '✅ Scheduled — check your notification bar in 2s'), 'success');
          else if (r === 'ok_native') toast(tl('✅ 原生闹钟已预约, 3 秒后看通知栏', '✅ Native alarm set — check your notification bar in 3s'), 'success');
          else if (r === 'ok_native_inexact') toast(tl('⚠️ 已预约但系统不允精确闹钟 — 3 秒后若没弹, 需去设置允许「闹钟和提醒」', '⚠️ Set, but exact alarms are blocked — if nothing pops in 3s, allow Alarms & Reminders'), 'warning', 7000);
          else if (r === 'no_exact') toast(tl('已打开「闹钟和提醒」设置页, 允许后再点一次测试', 'Alarm permission page opened — allow it, then test again'), 'info', 6000);
          else if (String(r).indexOf('fail:') === 0) toast(String(r), 'warning', 6000);
          else if (r === 'no_perm') toast(tl('⚠️ 通知权限未开启：请到 系统设置 → 应用 → 通知 中允许', '⚠️ Notifications are blocked — allow them in system settings'), 'warning');
          else toast(tl('测试失败', 'Test failed'), 'warning');
        });
        break;
      }
      case 'notify-guide': {
        $('guideTitle').textContent = tl('必达指引 · 让提醒直达 Life RPG', 'Reliability guide · delivered to Life RPG');
        $('guideBody').innerHTML = tl(
          '<b>① 别上划清除我</b><br>在最近任务里把 Life RPG 卡片长按 → 锁定。上划清除 = 手动停止信号，系统会把到点的提醒扣住，直到你下次打开 App 才补发。<br><b>② 允许自启动 + 后台运行</b><br>点「去设置」：允许<b>自启动</b>；i管家 → 电池 → 后台高耗电 → 允许。<br><b>③ 通知栏那条常驻小通知是哨兵</b><br>它保证我到点能亲自提醒你，点开即进 App。它被清掉也会自动复活（依赖②）。<br><b>④ 双保险</b><br>万一到点没弹，15 分钟内看门狗必补发一条。',
          '<b>① Do not swipe me away</b><br>In Recents, long-press the Life RPG card → Lock it. Swiping it away = a manual stop signal; the system then holds reminders until you reopen the app.<br><b>② Allow autostart + background</b><br>Tap “Open settings”: allow <b>Autostart</b>; also allow background high power usage in the battery manager.<br><b>③ The small ongoing notification is a sentinel</b><br>It keeps me alive so the reminder arrives from the app itself — tap it to jump right in. It revives automatically (needs ②).<br><b>④ Safety net</b><br>If a reminder is ever swallowed, a watchdog re-delivers within 15 minutes.');
        $('guideModal').classList.add('show');
        break;
      }
      case 'guide-close': $('guideModal').classList.remove('show'); break;
      case 'guide-settings': {
        const R = window.Capacitor.Plugins && window.Capacitor.Plugins.Reminder;
        if (R && R.openAppSettings) R.openAppSettings().catch(() => toast(tl('打不开设置页', 'Cannot open settings'), 'warning'));
        break;
      }
      case 'notify-toggle': {
        const s = getState();
        if (s.notifyTime) {
          s.notifyTime = null; saveState(); renderSettings(); syncDailyNotification();
          toast(tl('每日提醒已关闭', 'Daily reminder turned off'), 'info');
          break;
        }
        ensurePermission().then(ok => {
          if (!ok) { toast(tl('通知权限未开启，请到系统设置里允许', 'Notifications are blocked — allow them in system settings'), 'warning'); return; }
          s.notifyTime = ($('settingNotify').value || '20:30');
          saveState(); renderSettings(); syncDailyNotification();
          toast(tl('每日提醒已开启，到点会轻轻提醒你一句', 'Daily reminder on — one gentle nudge at your chosen time'), 'success');
        });
        break;
      }
      case 'save-settings': {
        const s = getState();
        s.name = $('settingName').value.trim() || tl('冒险者', 'Adventurer');
        s.bio = $('settingBio').value.trim();
        s.goalLevel = Math.max(5, parseInt($('settingGoal').value) || 50); // 无上限：目标可一直上调
        $('settingGoal').value = s.goalLevel;
        saveState(); updateAll(); toast(tl('设置已保存!', 'Settings saved!'), 'success'); break;
      }
      case 'reset-progress': resetProgress(); break;
      case 'export-data': exportData(); break;
      case 'import-data': importData(); break;
      case 'backup-primary': ($('backupModal').dataset.mode === 'import') ? doBackupImport() : doBackupCopy(); break;
      case 'backup-close': $('backupModal').classList.remove('show'); break;
      case 'share-levelup': $('levelUpOverlay').classList.remove('show'); shareLevelUp(lastLevelShown); break;
      case 'share-badge': closeModal('badgeDetailModal'); shareBadge(BADGES.find(b => b.id === id)); break;
      case 'share-close': $('shareModal').classList.remove('show'); break;
      case 'share-send': shareCardFile().catch(e => { if (e && e.name !== 'AbortError' && String(e).indexOf('cancel') < 0) toast(tl('⚠️ ' + String(e.message || e), '⚠️ ' + String(e.message || e)), 'warning', 6000); }); break;
    }
  });
  $('chestLimitType').addEventListener('change', e => {
    $('dailyLimitWrap').style.display = e.target.value === 'daily' ? '' : 'none';
  });
  // 点击遮罩关闭
  document.querySelectorAll('.modal-overlay').forEach(m =>
    m.addEventListener('click', e => { if (e.target === m) { if (m.id === 'shareModal') return; if (m.id === 'confirmModal') endConfirm(false); else m.classList.remove('show'); } }));
}

// ---------- 飘叶背景（治愈风） ----------
function initPetals() {
  const canvas = $('petals-canvas');
  const ctx = canvas.getContext('2d');
  let petals = [];
  const colors = ['rgba(127,176,105,ALPHA)', 'rgba(242,204,143,ALPHA)', 'rgba(232,165,152,ALPHA)'];
  // 豆包花瓣图(v1.8.19): 到图后逐片换贴图, 未到走椭圆兜底
  const petalImgs = [];
  import('./sprites/_scene.js').then(m => {
    for (const k of ['petal_pink', 'petal_white']) {
      if (!m.S[k]) continue;
      const im = new Image();
      im.onload = () => petalImgs.push(im);
      im.src = m.S[k];
    }
  }).catch(() => {});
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
      this.img = null; // 约一半花瓣用图, 保持轻量
      if (Math.random() < 0.55) this.imgKey = Math.random() < 0.5 ? 0 : 1;
    }
    update() {
      this.x += this.vx + Math.sin(this.y / 60) * 0.2;
      this.y += this.vy; this.rot += this.vr;
      if (this.y > canvas.height + 10) this.reset();
    }
    draw() {
      ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
      const im = this.imgKey != null ? petalImgs[this.imgKey % (petalImgs.length || 1)] : null;
      if (im) {
        ctx.globalAlpha = this.alpha + 0.22; // 像素图本身小, 略提不透明度才看得见
        const w = this.size * 2.2;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(im, -w / 2, -w / 2, w, w);
      } else {
        ctx.fillStyle = this.color;
        ctx.beginPath(); ctx.ellipse(0, 0, this.size, this.size * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
  for (let i = 0; i < count; i++) petals.push(new Petal());
  function drawAll() { ctx.clearRect(0, 0, canvas.width, canvas.height); petals.forEach(p => p.draw()); }
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { petals.forEach(p => p.update()); drawAll(); return; }
  const FRAME = 1000 / 18; let last = 0;
  (function animate(ts) {
    requestAnimationFrame(animate);
    if (document.hidden || ts - last < FRAME) return;
    last = ts;
    petals.forEach(p => p.update());
    drawAll();
  })(0);
}

// ---------- init ----------
function init() {
  applyStaticI18n();
  window.addEventListener('liferpg:hatched', () => setTimeout(shareHatch, 5000)); // 破壳动画4.4s播完再出卡片
  loadState();
  logic.checkDailyStreak();
  // 从最近任务恢复(进程未死、页面不重载)时 init 不会再跑: 回前台补一次跨天检查, 修 v1.8.21 及以前的假断签 bug
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { logic.checkDailyStreak(); refreshWeather(getState()); updateAll(); } });
  // 真实天气(v1.8.23): 冷启动拉一次(2h 缓存去重), 之后 30min 定时器; 失败静默, 绝不阻塞启动
  refreshWeather(getState());
  setInterval(() => refreshWeather(getState()), 30 * 60e3);
  logic.checkBadges(ui);
  renderCatFilter();
  bindEvents();
  initPetals();
  updateAll();
  setOnSaved(scheduleSnapshot);
  if (window.Capacitor) { autoRestoreIfEmpty(replaceState).then(ok => { if (ok) toast(tl('已从自动备份找回你的进度', 'Your progress was restored from an automatic backup'), 'success'); updateAll(); }); syncDailyNotification(); }
  navigateTo('overview');
  if (!getState().profile) $('onboardModal').classList.add('show');
  setInterval(saveState, 30000);
  watchExternalChanges(() => { updateAll(); renderTasks(); });
  startPetIdle($('petCanvas'), $('petKamo')); // 待机动画循环(页面隐藏时自动暂停)
  // 自主行为(v1.8.20): 指针扫过伙伴区=「在看它」; 打开App先说一句你不在时它在干嘛
  const stage = document.querySelector('.pet-stage');
  if (stage) stage.addEventListener('pointermove', brainTouch, { passive: true });
  setTimeout(() => {
    const line = openingLine(getState());
    if (line) saveState();
    if (!line && $('petBubble') && $('petBubble').hidden) { // 开场语之后: 今天开箱的话, 宝贝登场也打个招呼
      const st0 = getState();
      setTimeout(() => {
        const st = getState();
        if (st.petFindDay === todayKey() && $('petBubble') && $('petBubble').hidden) {
          $('petBubble').textContent = treasureLine(st.petFindProp || treasureProp(st));
          $('petBubble').hidden = false;
          setTimeout(() => { $('petBubble').hidden = true; }, 3800);
        }
      }, 11000); // 等它散步捡宝回来(约10s)
    }
    if (line && $('petBubble')) {
      $('petBubble').textContent = line; $('petBubble').hidden = false;
      clearTimeout(window.__petOpenT); window.__petOpenT = setTimeout(() => { $('petBubble').hidden = true; }, 4200);
    }
  }, 2200);
  // 原生端禁用 Service Worker: assets 已在 APK 内, SW 缓存只会造成"升级后仍见旧界面"
  if (window.Capacitor && 'serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister()));
    if (window.caches) caches.keys().then(ks => ks.forEach(k => caches.delete(k)));
  } else {
    const devServer = location.hostname === '127.0.0.1' && location.port === '8642'; // 开发预览: 跳过SW, 防陈旧缓存
    if (!devServer && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
try { init(); startPixify(); } catch (e) { console.error(tl('初始化失败:', 'Init failed: '), e); toast(tl('系统初始化异常，请刷新重试', 'System failed to initialize — please refresh and try again'), 'warning'); }
