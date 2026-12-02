// 宠物系统 —— 基因随机孵化 + 属性驱动进化。外观全部由已有数据推导，仅存一个种子。
import { getState, saveState, todayKey } from './state.js';
import { attrValue, ATTRIBUTES } from './data.js';

const PALETTES = [
  { cn: '薄荷', body: '#7fb069', dark: '#5d8a4b', light: '#a8d08d' },
  { cn: '奶油', body: '#f2cc8f', dark: '#cfa35f', light: '#f8e3b5' },
  { cn: '蜜桃', body: '#e8a598', dark: '#c97b63', light: '#f3c6bc' },
  { cn: '晴空', body: '#8fb8c9', dark: '#6b95a8', light: '#bcd8e3' },
  { cn: '丁香', body: '#9b8ec4', dark: '#7a6d9e', light: '#c0b6dd' },
  { cn: '可可', body: '#a98467', dark: '#86654b', light: '#c9a888' },
];
const BODIES = [
  { key: 'slime', cn: '波波' }, { key: 'chick', cn: '咕咕' }, { key: 'cat', cn: '团团' },
  { key: 'hamster', cn: '球球' }, { key: 'rabbit', cn: '月月' }, { key: 'fox', cn: '火火' },
  { key: 'penguin', cn: '豆豆' }, { key: 'dino', cn: '龙龙' }, { key: 'octo', cn: '章章' },
];
const OUTLINE = '#5b4a42';
const EYE = '#3f3a38';
const ACC = { // 主属性配件
  STR: { cn: '运动发带' }, INT: { cn: '圆框眼镜' }, WIL: { cn: '勇气之星' },
  CHA: { cn: '蝴蝶结' }, FOC: { cn: '耳机' }, CRE: { cn: '画家贝雷帽' },
};

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0);
  };
}

// 稀有度: 蛋期即由种子决定, 孵化时揭晓; 只影响外观与揭晓惊喜, 不影响成长数值
const RARITY = [
  { key: 'n', label: '普通', stars: 0, col: '' },
  { key: 'r', label: '稀有', stars: 1, col: '#6b95a8' },
  { key: 'sr', label: '珍稀', stars: 2, col: '#9b8ec4' },
  { key: 'ssr', label: '传说', stars: 3, col: '#c9992e' },
];
export function petRarity(seed = getState().petSeed) {
  const r = mulberry32((seed ^ 0x9E3779B9) | 0)() % 100; // 本仓库 mulberry32 返回 32 位整数
  if (r < 4) return RARITY[3];
  if (r < 15) return RARITY[2];
  if (r < 40) return RARITY[1];
  return RARITY[0];
}

export function petGenome() {
  const s = getState();
  if (!s.petSeed) { s.petSeed = Math.floor(Math.random() * 1e9); saveState(); }
  const rng = mulberry32(s.petSeed);
  const body = BODIES[rng() % BODIES.length];
  const pal = PALETTES[rng() % PALETTES.length];
  return { body, pal, rarity: petRarity(), name: pal.cn + body.cn };
}

export function petStage(s = getState()) {
  const days = Object.keys(s.dailyCheckins || {}).length;
  if (days <= 2) return { key: 'egg', label: '蛋', days, next: 3 };
  if (days <= 13) return { key: 'baby', label: '幼年', days, next: 14 };
  if (days <= 49) return { key: 'teen', label: '青年', days, next: 50 };
  return { key: 'adult', label: '成年', days, next: null };
}

export function topAttrs(s = getState(), n = 2) {
  return ATTRIBUTES.map(a => ({ key: a.key, v: attrValue(a.key, s) }))
    .sort((x, y) => y.v - x.v).slice(0, n);
}

// 今日姿态：镜像用户行为(类别)+时间。类别计数由 logic 写入 daily.cats
export function petPose(s = getState()) {
  const h = new Date().getHours();
  if (h >= 22 || h < 6) return 'sleep';
  const cats = (s.daily && s.daily.date === todayKey() && s.daily.cats) || {};
  let top = null, mx = 0;
  for (const [c, n] of Object.entries(cats)) if (n > mx) { mx = n; top = c; }
  const done = Object.values(s.taskCompletions || {}).filter(a => a.includes(todayKey())).length;
  if (!done) return h >= 19 ? 'doze' : 'sun';
  if (top === 'health') return 'stretch';
  if (top === 'learning') return 'read';
  if (top === 'creation') return 'paint';
  if (top === 'mindset') return 'zen';
  if (top === 'social') return 'happy';
  if (done >= 4) return 'eat';
  return 'happy';
}

export function petStatusText(gen, stage, pose, s) {
  if (stage.key === 'egg') {
    if (gen.rarity.stars >= 2) return '一颗蛋……感觉来头不简单？（稀有度孵化见分晓）';
    return '一颗蛋。你每天的努力，都在让它靠近破壳。';
  }
  const POSE = {
    sun: '在晒太阳——今天还没开始也没关系，太阳不催人。',
    doze: '打盹中。你回来时它会第一个醒来。',
    sleep: '睡着了。明天见。',
    happy: '蹦蹦跳跳，今天的你让它很开心。',
    stretch: '在跟着你做拉伸！呼吸要慢。',
    read: '捧着一本书，和你一起进步。',
    paint: '在涂鸦，画的全是你完成的任务。',
    zen: '闭眼打坐，和你一样稳。',
    eat: '开饭啦！完成任务的自己值得好饭。',
  };
  let t = POSE[pose] || POSE.happy;
  if (stage.key !== 'adult') t += `（${stage.label} · 再活跃 ${stage.next - stage.days} 天进化）`;
  return t;
}

// ---------- 程序化像素绘制（宠物 24×24 / 场景 44×32 两层分离, Nearest 放大） ----------
class Px {
  constructor(ctx, w = 24, h = 24) { this.c = ctx; this.w = w; this.h = h; }
  p(x, y, col) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.c.fillStyle = col; this.c.fillRect(x, y, 1, 1); }
  line(x1, y1, x2, y2, col) {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    for (let i = 0; i <= n; i++) this.p(Math.round(x1 + (x2 - x1) * i / n), Math.round(y1 + (y2 - y1) * i / n), col);
  }
  rect(x1, y1, x2, y2, col) { for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) this.p(x, y, col); }
  ell(cx, cy, rx, ry, col) {
    for (let y = cy - ry - 1; y <= cy + ry + 1; y++)
      for (let x = cx - rx - 1; x <= cx + rx + 1; x++) {
        const dx = (x - cx) / (rx + 0.4), dy = (y - cy) / (ry + 0.4);
        if (dx * dx + dy * dy <= 1) this.p(x, y, OUTLINE);
      }
    for (let y = cy - ry + 1; y < cy + ry; y++)
      for (let x = cx - rx + 1; x < cx + rx; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.p(x, y, col);
      }
  }
  eyes(cx, cy, mode) {
    for (const ex of [cx - 3, cx + 3]) {
      if (mode === 'open') { this.p(ex, cy, EYE); this.p(ex, cy + 1, EYE); this.p(ex + 1, cy, '#fff'); }
      else if (mode === 'happy') { this.line(ex - 1, cy + 1, ex, cy, EYE); this.line(ex, cy, ex + 1, cy + 1, EYE); }
      else if (mode === 'closed') this.line(ex - 1, cy, ex + 1, cy, EYE);
      else if (mode === 'side') { this.p(ex + 1, cy, EYE); this.p(ex + 1, cy + 1, EYE); }
    }
  }
}

const EMO = { sleep: 'closed', happy: 'happy', eat: 'happy', stretch: 'happy', sun: 'closed', doze: 'closed', zen: 'closed', read: 'down', paint: 'down' };

function drawBody(px, kind, pal, cx, cy, rx, ry, pose) {
  const em = EMO[pose] || 'open';
  switch (kind) {
    case 'slime':
      px.ell(cx, cy, rx, ry, pal.body);
      px.rect(cx - rx + 2, cy - ry + 2, cx - rx + 4, cy - ry + 3, pal.light);
      if (pose !== 'sleep') { px.p(cx, cy - ry - 1, OUTLINE); px.p(cx, cy - ry - 2, OUTLINE); }
      break;
    case 'chick':
      px.ell(cx, cy, rx, ry, pal.body);
      px.line(cx, cy - ry - 1, cx, cy - ry - 2, OUTLINE); px.p(cx + 1, cy - ry - 3, pal.dark);
      px.rect(cx - 1, cy + 2, cx + 1, cy + 3, '#e8a54b');
      px.p(cx - rx, cy, OUTLINE); px.p(cx - rx, cy + 1, OUTLINE);
      px.p(cx + rx, cy, OUTLINE); px.p(cx + rx, cy + 1, OUTLINE);
      if (pose !== 'sleep') { px.line(cx - 3, cy + ry, cx - 3, cy + ry + 1, '#e8a54b'); px.line(cx + 3, cy + ry, cx + 3, cy + ry + 1, '#e8a54b'); }
      break;
    case 'cat': case 'fox':
      px.line(cx - rx + 1, cy - ry + 1, cx - rx + 2, cy - ry - 2, OUTLINE);
      px.line(cx - rx + 2, cy - ry - 2, cx - rx + 4, cy - ry + 1, OUTLINE);
      px.line(cx + rx - 1, cy - ry + 1, cx + rx - 2, cy - ry - 2, OUTLINE);
      px.line(cx + rx - 2, cy - ry - 2, cx + rx - 4, cy - ry + 1, OUTLINE);
      px.p(cx - rx + 2, cy - ry - 1, pal.dark); px.p(cx + rx - 2, cy - ry - 1, pal.dark);
      px.ell(cx, cy, rx, ry, pal.body);
      px.line(cx + rx + 1, cy + 2, cx + rx + 2, cy, cx + rx + 2, cy - 2, OUTLINE); // 尾
      if (kind === 'fox') { px.rect(cx - 2, cy + 2, cx + 2, cy + 3, pal.light); }
      else px.p(cx, cy + 2, pal.dark);
      px.line(cx - rx - 2, cy + 1, cx - rx, cy + 1, OUTLINE); px.line(cx + rx, cy + 1, cx + rx + 2, cy + 1, OUTLINE);
      break;
    case 'hamster': case 'rabbit':
      if (kind === 'rabbit') {
        px.rect(cx - 4, cy - ry - 5, cx - 2, cy - ry, OUTLINE); px.rect(cx + 2, cy - ry - 5, cx + 4, cy - ry, OUTLINE);
        px.rect(cx - 3, cy - ry - 4, cx - 3, cy - ry - 1, pal.light); px.rect(cx + 3, cy - ry - 4, cx + 3, cy - ry - 1, pal.light);
      } else {
        px.rect(cx - rx + 2, cy - ry - 1, cx - rx + 3, cy - ry, OUTLINE);
        px.rect(cx + rx - 3, cy - ry - 1, cx + rx - 2, cy - ry, OUTLINE);
      }
      px.ell(cx, cy, rx, ry, pal.body);
      for (let y = cy; y < cy + ry - 1; y++)
        for (let x = cx - 3; x <= cx + 3; x++) {
          const dx = (x - cx) / 4.5, dy = (y - cy + 1) / (ry - 1.5);
          if (dx * dx + dy * dy <= 1) px.p(x, y, pal.light);
        }
      px.p(cx, cy, OUTLINE);
      px.p(cx - rx - 1, cy, pal.dark); px.p(cx + rx + 1, cy, pal.dark); // 腮/尾点
      break;
    case 'penguin':
      px.ell(cx, cy, rx, ry, pal.body);
      for (let y = cy - 2; y < cy + ry - 1; y++)
        for (let x = cx - rx + 3; x <= cx + rx - 3; x++) {
          const dx = (x - cx) / (rx - 2.5), dy = (y - cy + 1) / (ry - 2);
          if (dx * dx + dy * dy <= 1) px.p(x, y, '#f4f0e6');
        }
      px.rect(cx - 1, cy - 1, cx + 1, cy, pal.dark); // 喙
      px.p(cx - rx - 1, cy - 1, OUTLINE); px.p(cx - rx - 1, cy, OUTLINE);
      px.p(cx + rx + 1, cy - 1, OUTLINE); px.p(cx + rx + 1, cy, OUTLINE);
      break;
    case 'dino':
      px.ell(cx, cy, rx, ry, pal.body);
      for (let i = -2; i <= 2; i += 2) { // 背刺
        px.line(cx + i, cy - ry - 1, cx + i + 1, cy - ry - 3, OUTLINE);
      }
      px.line(cx + rx, cy + 2, cx + rx + 3, cy + 1, OUTLINE);
      px.rect(cx - 1, cy + 2, cx + 1, cy + 2, pal.dark);
      break;
    case 'octo':
      px.ell(cx, cy - 1, rx, ry - 1, pal.body);
      for (const tx of [cx - 6, cx - 2, cx + 2, cx + 6]) px.line(tx, cy + ry - 3, tx, cy + ry, OUTLINE);
      px.rect(cx - 1, cy + 1, cx + 1, cy + 1, pal.dark);
      break;
  }
  const ey = pose === 'sleep' ? cy - 1 : cy - 1;
  px.eyes(cx, ey, pose === 'sleep' ? 'closed' : em === 'down' ? 'side' : em);
}

function drawAcc(px, key, cx, cy, rx, ry, pal) {
  const dark = pal.dark;
  if (key === 'STR') { px.line(cx - rx + 1, cy - ry + 2, cx + rx - 1, cy - ry + 2, '#e2574c'); }
  else if (key === 'INT') {
    px.rect(cx - 5, cy - 2, cx - 3, cy, OUTLINE); px.rect(cx + 3, cy - 2, cx + 5, cy, OUTLINE);
    px.p(cx - 4, cy - 1, '#fff'); px.p(cx + 4, cy - 1, '#fff');
    px.line(cx - 3, cy - 1, cx + 3, cy - 1, OUTLINE);
  } else if (key === 'WIL') {
    px.p(cx + rx + 1, cy - ry, '#d9a441'); px.p(cx + rx, cy - ry - 1, '#d9a441'); px.p(cx + rx + 2, cy - ry - 1, '#d9a441'); px.p(cx + rx + 1, cy - ry - 2, '#d9a441');
  } else if (key === 'CHA') {
    px.p(cx - rx, cy - ry, '#e8a598'); px.p(cx - rx - 1, cy - ry - 1, '#e8a598'); px.p(cx - rx + 1, cy - ry - 1, '#e8a598'); px.p(cx - rx, cy - ry - 1, dark);
  } else if (key === 'FOC') {
    px.line(cx - rx + 1, cy - ry, cx, cy - ry - 2, dark); px.line(cx, cy - ry - 2, cx + rx - 1, cy - ry, dark);
    px.rect(cx - rx, cy - ry, cx - rx + 1, cy - ry + 2, dark); px.rect(cx + rx - 1, cy - ry, cx + rx, cy - ry + 2, dark);
  } else if (key === 'CRE') {
    px.rect(cx - rx + 2, cy - ry - 1, cx + rx - 3, cy - ry, dark); px.p(cx + rx - 2, cy - ry - 2, '#e2574c');
  }
}

// ---------- 场景层：道具独立绘制, 不与宠物重叠 ----------
const SC_W = 48, SC_H = 28, GROUND = 25;

function drawZ(px, x, y, s) {
  px.line(x, y, x + s - 1, y, '#8a8a8a');
  px.line(x + s - 1, y, x, y + s - 1, '#8a8a8a');
  px.line(x, y + s - 1, x + s - 1, y + s - 1, '#8a8a8a');
}

export function renderPetScene(canvas, info) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, SC_W, SC_H);
  const px = new Px(ctx, SC_W, SC_H);
  const { gen, stage, pose, bottomRow = 21, headTopRow = 7 } = info;
  // 地面与草丛
  px.line(1, GROUND, SC_W - 2, GROUND, '#ddd5c0');
  for (const gx of [4, 8, 42, 45]) { px.p(gx, GROUND - 1, '#a8c89a'); px.p(gx + 1, GROUND - 1, '#a8c89a'); }
  // 宠物投影(宠物居中于第24列)
  for (let x = 17; x <= 31; x++) {
    const dx = (x - 24) / 7.5;
    if (dx * dx <= 1) px.p(x, GROUND, 'rgba(91,74,66,0.14)');
  }
  if (stage.key === 'egg') { // 窝
    for (let y = GROUND - 1; y <= GROUND + 1; y++)
      for (let x = 17; x <= 31; x++)
        if ((x + y) % 3 !== 0) px.p(x, y, '#b08b5e');
    px.p(38, 8, '#f2cc8f'); px.p(10, 5, '#f2cc8f'); px.p(41, 13, '#e8d9a0');
    return;
  }
  const P = '#f6f1e0', WOOD = '#a98467', METAL = '#8a8a8a';
  if (pose === 'read') { // 摊开的书(书页+文字行+书脊)
    px.p(36, 17, OUTLINE); px.p(45, 17, OUTLINE);
    px.rect(36, 18, 45, 24, OUTLINE); px.rect(37, 18, 39, 23, P); px.rect(42, 18, 44, 23, P);
    px.line(37, 20, 39, 20, '#b7ad97'); px.line(37, 22, 39, 22, '#b7ad97');
    px.line(42, 20, 44, 20, '#b7ad97'); px.line(42, 22, 44, 22, '#b7ad97');
  } else if (pose === 'eat') { // 饭碗+饭粒+热气
    px.rect(36, 21, 45, 21, '#6b95a8');
    px.rect(37, 22, 44, 23, '#8fb8c9'); px.rect(38, 24, 43, 24, '#8fb8c9');
    px.rect(38, 19, 43, 20, '#f4f0e6'); px.p(39, 18, '#c97b63'); px.p(42, 18, '#7fb069');
    px.p(38, 15, '#d8d3c4'); px.p(39, 13, '#d8d3c4'); px.p(43, 15, '#d8d3c4'); px.p(42, 13, '#d8d3c4');
  } else if (pose === 'paint') { // 画架+画布
    px.line(37, GROUND, 39, 13, WOOD); px.line(44, GROUND, 42, 13, WOOD);
    px.rect(36, 13, 45, 21, OUTLINE); px.rect(37, 14, 44, 20, P);
    px.p(39, 16, gen.pal.body); px.p(40, 17, '#e2574c'); px.p(42, 16, '#7fb069');
    px.line(38, 19, 43, 18, '#f2cc8f');
  } else if (pose === 'stretch') { // 哑铃
    px.line(37, 22, 44, 22, METAL);
    px.rect(35, 20, 36, 24, '#5b6b8a'); px.rect(45, 20, 46, 24, '#5b6b8a');
  } else if (pose === 'zen') { // 坐垫(身下)+香炉(右侧)
    px.rect(15, GROUND - 1, 33, GROUND, '#9fbf8a');
    px.rect(16, GROUND - 1, 32, GROUND - 1, '#b7d3a4');
    px.line(41, GROUND, 41, 19, WOOD); px.p(41, 18, '#e2574c');
    px.p(42, 16, '#c9c4b8'); px.p(41, 15, '#c9c4b8'); px.p(42, 14, '#c9c4b8'); px.p(41, 13, '#c9c4b8');
  } else if (pose === 'sun') { // 太阳
    px.rect(40, 4, 44, 8, '#f2cc8f');
    for (const [rx, ry] of [[42, 2], [42, 10], [38, 6], [46, 6], [39, 3], [45, 3], [39, 9], [45, 9]]) px.p(rx, ry, '#e0b45f');
  } else if (pose === 'doze' || pose === 'sleep') { // 弦月+Zzz(镂空画月, 不糊背景色)
    for (let y = 2; y <= 8; y++) for (let x = 39; x <= 45; x++) {
      const dm = Math.hypot(x - 42, y - 5), dc = Math.hypot(x - 40, y - 4.5);
      if (dm <= 3.2 && dc > 2.6) px.p(x, y, '#f2cc8f');
    }
    drawZ(px, 36, 14, 5); drawZ(px, 40, 10, 4); drawZ(px, 43, 8, 3);
  } else if (pose === 'happy') { // 彩纸屑
    for (const [cx0, cy0, col] of [[37, 8, '#e2574c'], [40, 5, '#7fb069'], [43, 9, '#8fb8c9'], [45, 5, '#f2cc8f'], [38, 14, '#9b8ec4'], [44, 15, '#e8a598'], [9, 7, '#f2cc8f'], [6, 12, '#7fb069']]) {
      px.p(cx0, cy0, col); px.p(cx0 + 1, cy0, col);
    }
  }
  // 稀有度特效: 珍稀+星光点缀(避开宠物身位带), 传说加头顶光环
  if (gen.rarity.stars >= 2) {
    const srng = mulberry32((getState().petSeed ^ 0x51) | 0);
    for (let n = 0; n < gen.rarity.stars + 1; n++) {
      let sx = 3 + (srng() % (SC_W - 6)); // 整数 rng: 用取模不用乘法
      if (sx >= 16 && sx <= 32) sx = sx < 24 ? 15 - (sx - 16) : 33 + (sx - 32); // 挪出宠物带
      const sy = 2 + (srng() % 9);
      if (sx < 1 || sx > SC_W - 2) continue;
      px.p(sx, sy, '#e0b45f');
      px.p(sx - 1, sy, '#f2cc8f'); px.p(sx + 1, sy, '#f2cc8f');
      px.p(sx, sy - 1, '#f2cc8f'); px.p(sx, sy + 1, '#f2cc8f');
    }
  }
  if (gen.rarity.key === 'ssr') {
    // 光环悬在头顶上方4行, 只画顶弧+两侧, 避免与呆毛类体型重叠
    const hRow = GROUND - bottomRow + headTopRow - 4;
    px.line(23, hRow, 25, hRow, '#e0b45f');
    px.p(21, hRow + 1, '#e0b45f'); px.p(27, hRow + 1, '#e0b45f');
  }
}

function drawEgg(px, pal) {
  px.ell(12, 14, 6, 8, '#faf4e6');
  for (let y = 8; y <= 20; y++)
    for (let x = 7; x <= 17; x++) {
      const dx = (x - 12) / 5.4, dy = (y - 14) / 7.2;
      if (dx * dx + dy * dy <= 1) px.p(x, y, '#faf4e6');
    }
  px.line(9, 13, 11, 12, OUTLINE); px.line(11, 12, 12, 14, OUTLINE); px.line(12, 14, 14, 13, OUTLINE);
  px.p(11, 16, pal.body); // 隐约透出体色
}

export function renderPet(canvas) {
  const s = getState();
  const gen = petGenome();
  const stage = petStage(s);
  const pose = petPose(s);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 24, 24);
  const px = new Px(ctx);
  if (stage.key === 'egg') { drawEgg(px, gen.pal); return { gen, stage, pose, bottomRow: 22 }; }
  const baby = stage.key === 'baby';
  const cx = 12, cy = baby ? 15 : 14;
  const rx = baby ? 5 : 7, ry = baby ? (pose === 'sleep' ? 4 : 5) : (pose === 'sleep' ? 5 : 7);
  drawBody(px, gen.body.key, gen.pal, cx, cy, rx, ry, pose);
  const tops = topAttrs(s);
  // 稀有度提升配件展现: 珍稀+ 幼年也带配件
  const accAny = gen.rarity.stars >= 2;
  if ((stage.key !== 'baby' || accAny) && tops[0] && tops[0].v > 3) drawAcc(px, tops[0].key, cx, cy, rx, ry, gen.pal);
  if (stage.key === 'adult' && tops[1] && tops[1].v > 4 && tops[1].key !== tops[0].key)
    drawAcc(px, tops[1].key, cx, cy, rx, ry, gen.pal);
  return { gen, stage, pose, bottomRow: cy + ry, headTopRow: cy - ry };
}

// 点击气泡词
const PET_WORDS = [
  '今天也一起加油呀。', '你完成的每个任务，我都记得。',
  '休息一下也没关系，我在呢。', '再坚持一下，我想变成更厉害的样子。',
  '你的习惯，就是我的模样。', '饿了吗？记得喝水。',
  '我们都在慢慢变好。', '刚刚那下做得漂亮！',
  '明天想看你会做什么任务～', '别急，成长是慢慢来的。',
  '你是我养过最努力的主人。', '晚安之前，记得早点睡。',
];
export function petSay() {
  return PET_WORDS[Math.floor(Math.random() * PET_WORDS.length)];
}
