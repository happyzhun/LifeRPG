// 里程碑分享卡片：Canvas 绘制 720x980 竖版卡片 → 长按图片保存分享
import { t as tl } from './i18n.js';
import { getState } from './state.js';
import { renderPet, renderPetScene, petGenome } from './pet.js';
import { petStage, petSay } from './pet.js';
import { todayDoneCount } from './logic.js';
import { todayKey } from './state.js';
import { PIX_URL } from './pixel-icons.js';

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

function drawPetBlock(ctx, stageOverride, pw = CW - 140, py = 250) {
  // 复刻页面双层结构: pet 24格画布叠在 scene 48格画布上, CSS 对齐公式 top=(GROUND-bottomRow)*2 场景行
  const scale = 14;
  const ph = pw * GH / GW;
  const px = (CW - pw) / 2;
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
  document.getElementById('shareHint').textContent = tl('点「分享」直接发微信或存进相册', 'Tap Share to send via WeChat or save to your gallery');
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
// 勋章专属分享卡: 大号像素徽章 + 名字 + 故事 + 三格数据, 与每日日志同一审美体系
function splitLines(text, maxW) {
  const m = document.createElement('canvas').getContext('2d');
  m.font = '30px system-ui,sans-serif';
  const out = []; let cur = '';
  for (const ch of String(text)) {
    if (cur && m.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; if (out.length === 2) break; }
    else cur += ch;
  }
  if (cur && out.length < 3) out.push(cur);
  return out;
}
export function shareBadge(badge) {
  const s = getState();
  const draw = (iconImg) => {
    const canvas = document.createElement('canvas'); canvas.width = CW; canvas.height = CH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = '#7fb069'; ctx.lineWidth = 5; rr(ctx, 22, 22, CW - 44, CH - 44, 36); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#4a4035'; ctx.font = 'bold 38px system-ui,sans-serif';
    ctx.fillText(tl('🏅 勋章时刻', '🏅 Badge Moment'), 70, 112);
    ctx.textAlign = 'right'; ctx.fillStyle = '#a39a89'; ctx.font = '28px system-ui,sans-serif';
    const raw = (s.badgeDates && s.badgeDates[badge.id]) || '';
    const dt = raw ? new Date(raw) : new Date();
    ctx.fillText(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`, CW - 70, 108);
    ctx.textAlign = 'center';
    if (iconImg) { ctx.imageSmoothingEnabled = false; const S = 300; ctx.drawImage(iconImg, (CW - S) / 2, 160, S, S); }
    else { ctx.font = '170px "Segoe UI Emoji","Segoe UI",system-ui,sans-serif'; ctx.fillText(badge.icon || '🏅', CW / 2, 355); }
    ctx.fillStyle = '#4a4035'; ctx.font = 'bold 54px system-ui,sans-serif';
    ctx.fillText(badge.name, CW / 2, 555);
    ctx.fillStyle = '#7d7466'; ctx.font = '30px system-ui,sans-serif';
    splitLines(badge.story || badge.desc || '', CW - 180).forEach((line, i) => ctx.fillText(line, CW / 2, 610 + i * 42));
    const stats = [
      [String(s.earnedBadges.length), tl('枚勋章点亮', 'badges lit')],
      ['Lv.' + s.level, tl('当前等级', 'level')],
      [String(s.streak || 0), tl('连续天数', 'day streak')],
    ];
    const bx = 60, bw = (CW - 120 - 40) / 3;
    stats.forEach((st, i) => {
      const x = bx + i * (bw + 20);
      rr(ctx, x, 745, bw, 132, 20); ctx.fillStyle = '#f1ece2'; ctx.fill();
      ctx.fillStyle = '#4a4035'; ctx.font = 'bold 42px system-ui,sans-serif'; ctx.fillText(st[0], x + bw / 2, 806);
      ctx.fillStyle = '#a39a89'; ctx.font = '25px system-ui,sans-serif'; ctx.fillText(st[1], x + bw / 2, 848);
    });
    ctx.fillStyle = '#a39a89'; ctx.font = '26px system-ui,sans-serif';
    ctx.fillText(tl('Life RPG · 每天进步一点点', 'Life RPG · A little better every day'), CW / 2, 948);
    const img = document.getElementById('shareImg');
    img.src = canvas.toDataURL('image/png');
    document.getElementById('shareHint').textContent = tl('点「分享」直接发微信或存进相册', 'Tap Share to send via WeChat or save to your gallery');
    document.getElementById('shareModal').classList.add('show');
  };
  const url = PIX_URL[badge.id];
  if (url) { const im = new Image(); im.onload = () => draw(im); im.onerror = () => draw(null); im.src = url; }
  else draw(null);
}

// ---------- 今日日志卡（冒险者日记）----------
function dateHash(str) { let a = 0; for (const c of String(str)) a = (a * 31 + c.charCodeAt(0)) >>> 0; return a; }
const DQ_ZH = ['你认真的样子最好看', '今天的事，我都替你记着呢', '谢谢你没有放弃今天', '和你在一起，我在慢慢变强', '你的习惯，就是我的模样'];
const DQ_EN = ['You look your best when you try', 'I kept note of everything today', 'Thank you for not giving up today', 'Growing stronger beside you', 'Your habits shape me'];

function todayYouTag(s, key) {
  const cats = (s.daily && s.daily.date === todayKey() && s.daily.cats) || {};
  let top = null, mx = 0;
  for (const [c, n] of Object.entries(cats)) if (n > mx) { mx = n; top = c; }
  const M = { health: tl('行动派', 'Doer'), learning: tl('吸收日', 'Sponge'), creation: tl('造物者', 'Maker'), mindset: tl('定海神针', 'Anchor'), social: tl('发光体', 'Shine'), efficiency: tl('掌控者', 'Commander') };
  if (M[top]) return M[top];
  const pool = [tl('悄悄变强的人', 'Quietly growing'), tl('小步前进者', 'Small steps'), tl('慢增长者', 'Slow bloomer')];
  return pool[dateHash(key) % pool.length];
}
function todayHighlight(s) {
  const tk = todayKey();
  const done = (s.logs || []).filter(l => (l.date || '').slice(-5) === tk.slice(-5) && l.xp > 0 && /^[\u2705\ud83d\udd38]/.test(l.text));
  if (!done.length) return '';
  done.sort((a, b) => b.xp - a.xp);
  const m = done[0].text.split(/[:\uff1a]\s/)[1];
  return (m || done[0].text).trim();
}
function trunc1(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '\u2026').width > maxW) t = t.slice(0, -1);
  return t + '\u2026';
}
export function shareDaily() {
  const s = getState();
  const d = s.daily && s.daily.date === todayKey() ? s.daily : { xp: 0 };
  const done = todayDoneCount();
  const dt = new Date();
  const key = todayKey();
  const canvas = document.createElement('canvas');
  canvas.width = CW; canvas.height = CH;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#faf7f0'; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = '#7fb069'; ctx.lineWidth = 5;
  rr(ctx, 26, 26, CW - 52, CH - 52, 36); ctx.stroke();

  ctx.fillStyle = '#9aa294'; ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('\ud83c\udf19 ' + tl('冒险者日记', "Adventurer's Diary"), CW / 2, 100);
  ctx.fillStyle = '#3f4a3a'; ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText(`${dt.getMonth() + 1}月${dt.getDate()}日`, CW / 2, 172);
  const N = Math.max(1, Object.keys(s.dailyCheckins || {}).length);
  ctx.fillStyle = '#6b7263'; ctx.font = '28px system-ui, sans-serif';
  ctx.fillText(tl(`旅程第 ${N} 天 · 今天也在好好生活`, `Day ${N} of the journey · living well today`), CW / 2, 222);

  drawPetBlock(ctx, petStage(s), CW - 240, 254);

  const qi = dateHash(key + ':' + (s.petSeed || 0)) % DQ_ZH.length;
  ctx.fillStyle = '#4e7a4a'; ctx.font = 'italic 28px system-ui, sans-serif';
  ctx.fillText('「' + tl(DQ_ZH[qi], DQ_EN[qi]) + '」', CW / 2, 576);

  const hi = todayHighlight(s);
  if (hi) {
    ctx.fillStyle = '#7fb069'; ctx.font = 'bold 25px system-ui, sans-serif';
    ctx.fillText('✦ ' + tl('今日高光', "Today's highlight") + ' ✦', CW / 2, 636);
    ctx.fillStyle = '#3f4a3a'; ctx.font = 'bold 36px system-ui, sans-serif';
    ctx.fillText('「' + trunc1(ctx, hi, CW - 220) + '」', CW / 2, 684);
  }

  const cols = [
    [String(done), tl('完成任务', 'Quests')],
    [String(d.xp || 0), tl('今日XP', 'XP today')],
    [String(s.streak || 0), tl('连续天数', 'Streak')],
  ];
  cols.forEach((c, i) => {
    const x = 180 + i * 180;
    ctx.fillStyle = '#ffffff';
    rr(ctx, x - 84, 716, 168, 104, 20); ctx.fill();
    ctx.strokeStyle = '#eee5d3'; ctx.lineWidth = 1.5;
    rr(ctx, x - 84, 716, 168, 104, 20); ctx.stroke();
    ctx.fillStyle = '#4e7a4a'; ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.fillText(c[0], x, 770);
    ctx.fillStyle = '#6b7263'; ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(c[1], x, 806);
  });

  ctx.font = 'bold 24px system-ui, sans-serif';
  const label = tl('今天的你 · ', 'Today you: ') + todayYouTag(s, key);
  const tw = ctx.measureText(label).width;
  ctx.fillStyle = '#e8f0dd';
  rr(ctx, (CW - tw - 44) / 2, 852, tw + 44, 46, 23); ctx.fill();
  ctx.fillStyle = '#4e7a4a';
  ctx.fillText(label, CW / 2, 882);

  ctx.fillStyle = '#8a9284'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Life RPG · ' + tl('每天进步一点点', 'grow a little every day'), CW / 2, 942);

  const img = document.getElementById('shareImg');
  img.src = canvas.toDataURL('image/png');
  document.getElementById('shareHint').textContent = tl('点「分享」直接发微信或存进相册', 'Tap Share to send via WeChat or save to your gallery');
  document.getElementById('shareModal').classList.add('show');
}

export async function shareCardFile() {
  const img = document.getElementById('shareImg');
  const dataUrl = img && img.src;
  if (!dataUrl || !dataUrl.startsWith('data:')) return;
  const d = new Date();
  const name = 'LifeRPG_' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const FS = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem;
  const SH = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
  const G = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Gallery;
  if (G && G.saveAndShare) {
    // 首选: 图片进系统相册(Pictures/LifeRPG)再分享 MediaStore URI——微信等所有接收方可读, 且用户相册里永久留存
    try {
      await G.saveAndShare({ data: dataUrl.split(',')[1], name: name + '.png', dialogTitle: tl('分享今日成长', 'Share today\'s growth') });
      return;
    } catch (e) { throw new Error('存相册失败: ' + (e.message || e)); }
  }
  if (FS && SH) {
    const b64 = dataUrl.split(',')[1];
    const cachePath = 'cards/' + name + '.png';
    let uri = '';
    try {
      await FS.writeFile({ path: cachePath, data: b64, encoding: 'base64', directory: 'CACHE', recursive: true });
      uri = (await FS.getUri({ path: cachePath, directory: 'CACHE' })).uri;
    } catch (e) { throw new Error('写缓存失败: ' + (e.message || e)); }
    if (!uri) throw new Error('拿不到图片地址');
    try {
      await SH.share({ title: 'Life RPG', text: 'Life RPG · ' + name, files: [uri], dialogTitle: '分享今日成长' });
      return;
    } catch (e) {
      // 兜底: 存到公共文档目录, 用户在文件管理器可找到并分享
      try {
        const docPath = 'LifeRPG/share_' + name + '.png';
        await FS.writeFile({ path: docPath, data: b64, encoding: 'base64', directory: 'DOCUMENTS', recursive: true });
        throw new Error('面板打不开, 图片已存到 文档/LifeRPG/share_' + name + '.png');
      } catch (e2) {
        if (String(e2.message).indexOf('文档') >= 0) throw e2;
        throw new Error('分享失败(' + (e.message || e) + '), 且保存兜底也失败: ' + (e2.message || e2));
      }
    }
  }
  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], name + '.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Life RPG' }); return; }
  const a = document.createElement('a'); a.href = dataUrl; a.download = name + '.png'; a.click();
}
