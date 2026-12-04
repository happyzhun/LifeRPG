// 里程碑分享卡片：Canvas 绘制 720x980 竖版卡片 → 长按图片保存分享
import { t as tl } from './i18n.js';
import { getState } from './state.js';
import { renderPet, renderPetScene, petGenome } from './pet.js';
import { petStage, petSay } from './pet.js';
import { todayDoneCount } from './logic.js';
import { todayKey } from './state.js';

const CW = 720, CH = 980, GW = 48, GH = 28;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPetBlock(ctx, stageOverride) {
  // 复刻页面双层结构: pet 24格画布叠在 scene 48格画布上, CSS 对齐公式 top=(GROUND-bottomRow)*2 场景行
  const scale = 14;
  const pw = CW - 140, ph = pw * GH / GW;
  const px = (CW - pw) / 2, py = 250;
  // 卡片上给宠物一块圆角舞台(白底, 与页面宠物卡一致, 奶油色宠物身体才有对比)
  ctx.fillStyle = '#ffffff';
  rr(ctx, px - 20, py - 16, pw + 40, ph + 32, 28);
  ctx.fill();
  ctx.strokeStyle = '#e5decb'; ctx.lineWidth = 2;
  rr(ctx, px - 20, py - 16, pw + 40, ph + 32, 28);
  ctx.stroke();
  const scene = document.createElement('canvas');
  scene.width = GW * scale; scene.height = GH * scale;
  scene.getContext('2d').scale(scale, scale);
  // 页面实测: petCanvas CSS 宽 = petScene 一半, 两层 cell 等宽; top=(25-bottomRow)*cell
  const pvs = (pw / 2) / 24;
  const pet = document.createElement('canvas');
  pet.width = Math.round(pw / 2); pet.height = Math.round(24 * pvs);
  pet.getContext('2d').scale(pvs, pvs);
  const pr = renderPet(pet, 'idle');
  renderPetScene(scene, Object.assign({}, pr, { pose: 'idle' }, stageOverride ? { stage: stageOverride } : {}));
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  rr(ctx, px - 20, py - 16, pw + 40, ph + 32, 28);
  ctx.clip();
  ctx.drawImage(scene, px, py, pw, ph);
  const sc2 = pw / GW;
  const xoff = px + (GW - 24) / 2 * sc2;
  const top = py + (25 - (pr.bottomRow || 21)) * sc2 + sc2; // 下移1格贴地(bottomRow含占位空行)
  ctx.drawImage(pet, xoff, top, pw / 2, 24 * pvs);
  ctx.restore();
  return py + ph + 32;
}

export function buildShareCard(opts) {
  const canvas = document.createElement('canvas');
  canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  // 底与边框
  ctx.fillStyle = '#faf7f0'; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = '#7fb069'; ctx.lineWidth = 5;
  rr(ctx, 26, 26, CW - 52, CH - 52, 36); ctx.stroke();
  // 标题区
  ctx.fillStyle = '#3f4a3a';
  ctx.font = 'bold 60px system-ui, sans-serif';
  ctx.fillText(opts.emoji + ' ' + opts.title, CW / 2, 140);
  ctx.fillStyle = '#6b7263';
  ctx.font = '34px system-ui, sans-serif';
  ctx.fillText(opts.sub, CW / 2, 200);
  // 宠物
  let y = drawPetBlock(ctx, opts.stage);
  // 数据行(行数多时上移起点, 避免与页脚重叠)
  ctx.fillStyle = '#3f4a3a';
  ctx.font = 'bold 44px system-ui, sans-serif';
  y = Math.min(y, CH - 130 - 70 * (opts.stats.length + 1));
  for (const line of opts.stats) { ctx.fillText(line, CW / 2, y + 70); y += 70; }
  // 页脚
  ctx.fillStyle = '#9aa294';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Life RPG · ' + tl('每天进步一点点', 'grow a little every day'), CW / 2, CH - 130);
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText('github.com/happyzhun/LifeRPG', CW / 2, CH - 90);
  return canvas.toDataURL('image/png');
}

export function openShareModal(opts) {
  const img = document.getElementById('shareImg');
  img.src = buildShareCard(opts);
  document.getElementById('shareHint').textContent = tl('长按图片保存，分享给重要的人', 'Long-press the image to save it, then share');
  document.getElementById('shareModal').classList.add('show');
}

// 三种时刻的卡片内容
export function shareHatch() {
  const s = getState(), gen = petGenome();
  openShareModal({
    emoji: '🐣',
    title: tl('破壳了！', 'A new friend hatched!'),
    sub: `${gen.name} · ${'✮'.repeat(gen.rarity.stars || 1)}`,
    stage: { key: 'baby', label: '', days: 4, next: 15 },
    stats: [
      tl(`Lv.${s.level}`, `Lv.${s.level}`),
      tl(`已连续坚持 ${s.streak} 天`, `${s.streak}-day streak`),
    ],
  });
}
export function shareLevelUp(level) {
  const s = getState();
  openShareModal({
    emoji: '⬆️',
    title: tl(`升到 Lv.${level}！`, `Level ${level} reached!`),
    sub: tl('离更好的自己又近一步', 'One step closer to a better self'),
    stats: [
      tl(`连续 ${s.streak} 天`, `${s.streak}-day streak`),
      tl(`累计完成 ${s.totalCompleted} 个任务`, `${s.totalCompleted} habits completed`),
    ],
  });
}
export function shareBadge(badge) {
  const s = getState();
  openShareModal({
    emoji: badge.icon,
    title: tl('解锁勋章', 'Badge unlocked'),
    sub: badge.name,
    stats: [
      tl(`已点亮 ${s.earnedBadges.length} 枚勋章`, `${s.earnedBadges.length} badges earned`),
      `Lv.${s.level}`,
    ],
  });
}

// 每日日志卡: 只在今天有完成时从"最近动态"入口进入, 不做计数器不做催促
export function shareDaily() {
  const s = getState();
  const d = s.daily && s.daily.date === todayKey() ? s.daily : { xp: 0 };
  const done = todayDoneCount();
  const dt = new Date();
  let say = '';
  try { say = petSay().split(' ')[0]; } catch (e) {}
  openShareModal({
    emoji: '🌙',
    title: tl(`${dt.getMonth() + 1}月${dt.getDate()}日 · 今日日志`, `${dt.getMonth() + 1}/${dt.getDate()} · Today's log`),
    sub: say || tl('今天的样子，宠物记得', 'Your pet remembers today'),
    stage: petStage(s),
    stats: [
      tl(`完成 ${done} 个任务`, `${done} quests done`),
      tl(`获得 ${d.xp} XP`, `+${d.xp} XP`),
      tl(`连续 ${s.streak || 0} 天`, `${s.streak || 0}-day streak`),
    ],
  });
}
