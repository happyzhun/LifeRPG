// UI 渲染 + 事件绑定
import { getState, saveState, loadState, replaceState, todayKey, dayOffsetKey } from './state.js';
import { AVATARS, SYSTEM_TASKS, BADGES, ATTRIBUTES, SKILLS, CAT_LABEL, CAT_ICON, DIFF_LABEL, TYPE_LABEL } from './data.js';
import * as logic from './logic.js';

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
  $('avatarImg').src = av.file;
  $('charNameDisplay').textContent = s.name;
  $('charTitleDisplay').textContent = logic.getCharacterTitle();
  $('statSTR').textContent = s.attributes.STR;
  $('statINT').textContent = s.attributes.INT;
  $('statWIL').textContent = s.attributes.WIL;
  $('statCHA').textContent = s.attributes.CHA;
  $('totalCompleted').textContent = s.totalCompleted;
  const today = todayKey();
  $('totalActive').textContent = s.tasks.filter(t => !logic.isTaskDoneToday(t.id, today)).length;
  $('totalBadges').textContent = s.earnedBadges.length;
  $('streakCount').textContent = s.streak;
  $('shieldNum').textContent = s.shieldCount;
  $('wisdomText').textContent = logic.getDailyWisdom();
  renderStreakDays(); renderLogs(); renderAttributes(); renderBadges(); renderSettings(); renderTasks(); renderShop();
}

function renderStreakDays() {
  const s = getState();
  const names = ['日', '一', '二', '三', '四', '五', '六'];
  let html = '';
  for (let i = 0; i < 7; i++) {
    const key = dayOffsetKey(i - 6);
    const d = new Date(key + 'T12:00:00');
    const done = s.dailyCheckins[key];
    html += `<div class="streak-dot ${done ? 'done' : ''}">${names[d.getDay()]}</div>`;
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

function renderTasks() {
  const s = getState();
  const tab = currentTab(), cat = currentCat();
  const today = todayKey();
  let filtered = [];
  if (tab === 'system') {
    filtered = SYSTEM_TASKS.filter(t => (cat === 'all' || t.cat === cat) && !logic.isTaskDoneToday(t.id, today));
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
  $('taskList').innerHTML = filtered.map(task => {
    const done = logic.isTaskDoneToday(task.id, today);
    const part = logic.isTaskPartDoneToday(task.id, today);
    const give = logic.isTaskGiveUpToday(task.id, today);
    const actions = (done || part || give)
      ? (task.repeatable ? `<button class="btn-delete" data-action="reset-task" data-id="${esc(task.id)}">🔄 重置</button>`
        : `<button class="btn-delete" data-action="delete-task" data-id="${esc(task.id)}">🗑️</button>`)
      : `<button class="btn-complete" data-action="complete" data-id="${esc(task.id)}">⚡完成</button>
         <button class="btn-complete btn-part" data-action="part" data-id="${esc(task.id)}">🔸部分完成</button>
         <button class="btn-delete btn-give" data-action="giveup" data-id="${esc(task.id)}">🔹放弃</button>` +
        (!task.repeatable ? ` <button class="btn-delete" data-action="delete-task" data-id="${esc(task.id)}">🗑️</button>` : '');
    return `
      <div class="task-card difficulty-${task.diff} ${done ? 'completed' : ''}">
        <div class="task-header">
          <span class="task-type-badge badge-${task.cat}">${CAT_ICON[task.cat]} ${CAT_LABEL[task.cat]} · ${TYPE_LABEL[task.type]}</span>
          ${!done ? `<span class="task-difficulty diff-${task.diff}">${DIFF_LABEL[task.diff]}</span>` : ''}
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
  const points = logic.getAttributePoints();
  $('availablePoints').textContent = points;
  $('attrList').innerHTML = ATTRIBUTES.map(attr => {
    const val = s.attributes[attr.key];
    const pct = Math.min(100, val);
    return `
      <div class="attr-card">
        <div class="attr-icon" style="background:${attr.color}22;color:${attr.color};">${attr.icon}</div>
        <div class="attr-info">
          <div class="attr-name">${attr.name}</div>
          <div class="attr-desc">${attr.desc}</div>
          <div class="attr-bar-track"><div class="attr-bar-fill" style="width:${pct}%;background:${attr.color};"></div></div>
        </div>
        <div class="attr-actions">
          <button class="attr-btn" data-action="attr-dec" data-key="${attr.key}" ${val <= 1 ? 'disabled' : ''}>−</button>
          <div class="attr-value" style="color:${attr.color}">${val}</div>
          <button class="attr-btn" data-action="attr-inc" data-key="${attr.key}" ${points <= 0 ? 'disabled' : ''}>+</button>
        </div>
      </div>`;
  }).join('');
  $('skillList').innerHTML = SKILLS.map(skill => {
    let level = 1;
    const a = s.attributes, c = s.catCompleted;
    if (skill.key === 'reading') level = Math.min(10, Math.floor(a.INT / 3 + c.learning * 0.1));
    if (skill.key === 'fitness') level = Math.min(10, Math.floor(a.STR / 3 + c.health * 0.1));
    if (skill.key === 'focus') level = Math.min(10, Math.floor(a.FOC / 3 + c.efficiency * 0.1));
    if (skill.key === 'communication') level = Math.min(10, Math.floor(a.CHA / 3 + c.social * 0.1));
    if (skill.key === 'creativity') level = Math.min(10, Math.floor(a.CRE / 3 + c.creation * 0.1));
    if (skill.key === 'discipline') level = Math.min(10, Math.floor(a.WIL / 3 + s.streak * 0.2));
    return `
      <div class="attr-card">
        <div class="attr-icon" style="background:rgba(127,176,105,0.12);color:var(--green);">${skill.icon}</div>
        <div class="attr-info">
          <div class="attr-name">${skill.name} <span style="font-size:11px;color:var(--text-dim);">Lv.${level}</span></div>
          <div class="attr-desc">${skill.desc}</div>
          <div class="attr-bar-track"><div class="attr-bar-fill" style="width:${level * 10}%;background:linear-gradient(90deg,var(--green),var(--peach));"></div></div>
        </div>
      </div>`;
  }).join('');
}

function renderBadges() {
  const s = getState();
  $('badgeGrid').innerHTML = BADGES.map(badge => {
    const earned = s.earnedBadges.includes(badge.id);
    return `<div class="badge-item ${earned ? 'earned' : 'locked'}" data-action="badge-detail" data-id="${badge.id}">
      <span class="badge-icon">${earned ? badge.icon : '🔒'}</span>
      <div class="badge-name">${badge.name}</div>
      <div class="badge-desc">${earned ? badge.desc : '???'}</div>
    </div>`;
  }).join('');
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
    `<div class="avatar-option ${s.avatar === a.id ? 'selected' : ''}" data-action="select-avatar" data-id="${a.id}" title="${a.name}"><img src="${a.file}" alt="${a.name}"></div>`).join('');
}

function renderCatFilter() {
  const cats = [['all', '全部'], ['health', '💚 健康'], ['learning', '💙 学习'], ['efficiency', '💛 效率'], ['social', '💗 社交'], ['finance', '💜 财务'], ['mindset', '💠 心态'], ['creation', '❤️ 创造']];
  $('taskCatFilter').innerHTML = cats.map(([c, label], i) =>
    `<div class="cat-chip ${i === 0 ? 'active' : ''}" data-cat="${c}" data-action="filter-cat">${label}</div>`).join('');
}

// ---------- 导航 ----------
const PAGE_NAV = { overview: 0, tasks: 1, attributes: 2, badges: 3, shop: 4, settings: 5 };
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  $(`page-${page}`).classList.add('active');
  const items = document.querySelectorAll('.nav-item');
  if (PAGE_NAV[page] !== undefined) items[PAGE_NAV[page]].classList.add('active');
  updateAll();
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
      case 'complete': logic.completeTask(id, ui); break;
      case 'part': logic.partCompleteTask(id, ui); break;
      case 'giveup': logic.giveUpTask(id, ui); break;
      case 'reset-task': logic.resetTaskCompletion(id, ui); break;
      case 'delete-task': logic.deleteTask(id, ui); break;
      case 'attr-inc': logic.updateAttribute(key, 1, ui); break;
      case 'attr-dec': logic.updateAttribute(key, -1, ui); break;
      case 'badge-detail': {
        const badge = BADGES.find(b => b.id === id); if (!badge) return;
        const earned = getState().earnedBadges.includes(id);
        $('badgeDetailContent').innerHTML = `
          <div class="badge-detail-icon">${badge.icon}</div>
          <div class="badge-detail-name">${badge.name}</div>
          <div class="badge-detail-desc">${badge.desc}</div>
          <div class="badge-detail-req">${earned ? '✅ 已获得' : '🔒 未获得'}<br>达成条件: ${badge.req}</div>`;
        openModal('badgeDetailModal'); break;
      }
      case 'close-badge-detail': closeModal('badgeDetailModal'); break;
      case 'open-add-task': openModal('addTaskModal'); break;
      case 'close-add-task': closeModal('addTaskModal'); break;
      case 'create-custom-task': {
        const ok = logic.createCustomTask({
          name: $('newTaskName').value.trim(), desc: $('newTaskDesc').value.trim(),
          cat: $('newTaskCat').value, diff: $('newTaskDiff').value, type: $('newTaskType').value,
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
        s.goalLevel = parseInt($('settingGoal').value) || 50;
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
  setInterval(saveState, 30000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
try { init(); } catch (e) { console.error('初始化失败:', e); toast('系统初始化异常，请刷新重试', 'warning'); }
