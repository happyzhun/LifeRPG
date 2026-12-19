import { t as tl } from './i18n.js';
// 宠物系统 —— 基因随机孵化 + 属性驱动进化。外观全部由已有数据推导，仅存一个种子。
import { getState, saveState, todayKey } from './state.js';
import { brainToday, brainNow, brainWatched, BRAIN_CHAINS, brainAct, petCelebrate, petX, petAction } from './petBrain.js';
export { petCelebrate };
const sessX = petX;
const BRAIN_PHASE_DUR = {}; for (const c of Object.values(BRAIN_CHAINS)) for (const [b, d] of c.phases) BRAIN_PHASE_DUR[b] = d || 9000;
import { attrValue, ATTRIBUTES } from './data.js';
// 精灵按物种按需加载: 首屏只下载/解析当前物种与蛋, 其余物种不占首屏
const PET_SPR = {};
const _sprWant = new Map();
function ensureSpr(name) { // name = 物种key 或 '_egg'
  if (_sprWant.has(name)) return _sprWant.get(name);
  const p = import('./sprites/' + name + '.js').then(m => Object.assign(PET_SPR, m.S)).catch(() => {}); // 加载失败走程序化像素兜底
  _sprWant.set(name, p);
  return p;
}
export { ensureSpr }; // QA/图鉴可显式预热某物种

export const PALETTES = [
  { cn: tl('薄荷', 'Mint'), body: '#7fb069', dark: '#5d8a4b', light: '#a8d08d' },
  { cn: tl('奶油', 'Cream'), body: '#f2cc8f', dark: '#cfa35f', light: '#f8e3b5' },
  { cn: tl('蜜桃', 'Peach'), body: '#e8a598', dark: '#c97b63', light: '#f3c6bc' },
  { cn: tl('晴空', 'Sky'), body: '#8fb8c9', dark: '#6b95a8', light: '#bcd8e3' },
  { cn: tl('丁香', 'Lilac'), body: '#9b8ec4', dark: '#7a6d9e', light: '#c0b6dd' },
  { cn: tl('可可', 'Cocoa'), body: '#a98467', dark: '#86654b', light: '#c9a888' },
];
export const BODIES = [
  { key: 'slime', cn: tl('波波', 'Bloop') }, { key: 'chick', cn: tl('咕咕', 'Peep') }, { key: 'cat', cn: tl('团团', 'Miso') },
  { key: 'hamster', cn: tl('球球', 'Pom') }, { key: 'rabbit', cn: tl('月月', 'Luna') }, { key: 'fox', cn: tl('火火', 'Ember') },
  { key: 'penguin', cn: tl('豆豆', 'Pip') }, { key: 'dino', cn: tl('龙龙', 'Rory') }, { key: 'frog', cn: tl('呱呱', 'Ribbit') },
  { key: 'mushroom', cn: tl('朵朵', 'Puff') }, { key: 'ghost', cn: tl('幽幽', 'Boo') }, { key: 'puffer', cn: tl('虫虫', 'Pudge') },
  { key: 'star', cn: tl('闪闪', 'Twinkle') }, { key: 'cactus', cn: tl('刺刺', 'Spike') }, { key: 'robot', cn: tl('钉钉', 'Beep') },
  { key: 'astronaut', cn: tl('宇宇', 'Cosmo') }, { key: 'axolotl', cn: tl('芽芽', 'Sprig') }, { key: 'panda', cn: tl('竹竹', 'Bao') },
  { key: 'snowman', cn: tl('彬彬', 'Snow') }, { key: 'fire', cn: tl('灵灵', 'Spark') }, { key: 'ninja', cn: tl('影影', 'Shadow') },
  { key: 'capybara', cn: tl('噜噜', 'Yuzu') }, { key: 'shiba', cn: tl('旺旺', 'Wag') },
];
const OUTLINE = '#5b4a42';
const EYE = '#3f3a38';
const ACC = { // 主属性配件
  STR: { cn: tl('运动发带', 'Sweatband') }, INT: { cn: tl('圆框眼镜', 'Round Glasses') }, WIL: { cn: tl('勇气之星', 'Brave Star') },
  CHA: { cn: tl('蝴蝶结', 'Ribbon Bow') }, FOC: { cn: tl('耳机', 'Headphones') }, CRE: { cn: tl('画家贝雷帽', 'Artist Beret') },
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
  { key: 'n', code: 'N', label: tl('普通', 'Common'), stars: 0, col: '' },
  { key: 'r', code: 'R', label: tl('稀有', 'Rare'), stars: 1, col: '#6b95a8' },
  { key: 'sr', code: 'SR', label: tl('超稀有', 'Super Rare'), stars: 2, col: '#9b8ec4' },
  { key: 'ssr', code: 'SSR', label: tl('特级稀有', 'Ultra Rare'), stars: 3, col: '#c9992e' },
  { key: 'ur', code: 'UR', label: tl('梦幻', 'Mythic'), stars: 4, col: '#e2574c' },
];
export function petRarity(seed = getState().petSeed) {
  const r = mulberry32((seed ^ 0x9E3779B9) | 0)() % 1000; // 千分位: N60/R24/SR11/SSR4/UR0.5
  if (r < 5) return RARITY[4];
  if (r < 45) return RARITY[3];
  if (r < 155) return RARITY[2];
  if (r < 395) return RARITY[1];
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
  if (typeof location !== 'undefined' && /[?&]hatchdemo/.test(location.search)) return { key: 'baby', label: tl('幼年', 'Baby'), days: 4, next: 15 }; // 破壳动画演示
  if (typeof location !== 'undefined' && location.search.indexOf('eggdemo') >= 0) {
    const m = location.search.match(/eggdemo=(\d+)/);
    const d = m ? Math.min(3, Math.max(1, +m[1])) : 1; // ?eggdemo=1/2/3 看第1/2/3天蛋壳
    return { key: 'egg', label: tl('蛋', 'Egg'), days: d, next: 4 }; // 演示态, 不改存档
  }
  const days = Object.keys(s.dailyCheckins || {}).length + (s.petGrowBonus || 0); // 滋养零食可加速
  if (days <= 3) return { key: 'egg', label: tl('蛋', 'Egg'), days, next: 4 };
  if (days <= 14) return { key: 'baby', label: tl('幼年', 'Baby'), days, next: 15 };
  if (days <= 49) return { key: 'teen', label: tl('青年', 'Teen'), days, next: 50 };
  return { key: 'adult', label: tl('成年', 'Adult'), days, next: null };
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
  if (top === 'learning') return 'content'; // 读书移到读书角行为链(v1.8.34), 姿态层不再凭空捧书
  if (top === 'creation') return 'paint';
  if (top === 'mindset') return 'zen';
  if (top === 'social') return 'happy';
  if (done >= 4) return 'eat';
  return 'happy';
}

// 正在做什么(v1.8.23): 状态文字跟着实时动作走
const ACT_CN = {
  hop3: tl('正在连跳三下', 'Hopping, three in a row'), hop: tl('正在蹦蹦跳跳', 'Boing, boing, boing'),
  sing: tl('正在练新歌', 'Practicing a new song'), content: tl('一脸心满意足', 'Looking very content'),
  yawn: tl('打了个哈欠', 'Just had a big yawn'), drowsy: tl('困困的,快睡着了', 'Getting sleepy'),
  stretch: tl('正在做拉伸', 'Doing stretches'), groom: tl('正在洗脸', 'Washing its face'),
  spin: tl('正在转圈圈', 'Spinning in circles'), dig: tl('正在挖宝', 'Busy digging for treasure'),
  juggle: tl('正在练抛球', 'Practicing juggling'), flex: tl('正在举壶铃', 'Lifting the kettlebell'),
  slide: tl('正在玩滑板', 'Skateboarding'),  peck: tl('正在啄谷粒', 'Pecking at grain'),
  read: tl('在读书角安静看书', 'Reading quietly in its corner'),
  paintwave: tl('正在涂鸦', 'Doodling away'), cheek: tl('正在藏零食', 'Hiding snacks'),
  sniff: tl('正在闻来路的风', 'Sniffing the wind'), wobble: tl('正在慢慢晃', 'Swaying gently'),
  melt: tl('正在慢慢融化', 'Slowly melting'), charge: tl('正在蓄力', 'Powering up'),
  stomp: tl('正在跺脚', 'Stomping around'), sneaky: tl('正在蹑手蹑脚', 'Sneaking about'),
  tailpounce: tl('在扑自己的尾巴', 'Pouncing on its tail'), waddle: tl('正在摇摆前行', 'Waddling along'),
  freeze: tl('被吓定了', 'Frozen in surprise'), stand: tl('站得笔直', 'Standing at attention'),
  lookaround: tl('正在东张西望', 'Looking around curiously'), flick: tl('甩了一下尾巴', 'Flicked its tail'),
  stare: tl('正盯着你看', 'Staring right at you'), eartwitch: tl('耳朵动了动', 'Ears twitching'),
  umbrella: tl('正在躲雨', 'Staying dry in the rain'), snowplay: tl('正在堆雪人', 'Building a snowman'),
  kite: tl('正在放风筝', 'Flying a kite'),
};
const W_IDLE = {
  rain: tl('外面下雨,它在听雨', 'Listening to the rain outside'), storm: tl('在看打雷', 'Watching the thunder'),
  snow: tl('在接雪花', 'Catching snowflakes'), wind: tl('风把毛吹乱了', 'The wind messed up its fur'),
  fog: tl('雾天,深深吸了口气', 'Foggy day — deep breath'), cloud: tl('在看云飘', 'Watching clouds drift by'),
};
export function petStatusText(gen, stage, pose, s, ctx) {
  if ((s.xpBoost || 0) > 0 && stage.key !== 'egg') return tl(`⚡ 双倍经验卡×${s.xpBoost} 生效中——去完成任务！`, `⚡ Double XP ×${s.xpBoost} active — go finish a task!`);
  if (stage.key === 'egg') {
    if (gen.rarity.stars >= 2) return tl('一颗蛋……感觉来头不简单？（稀有度孵化见分晓）', 'An egg… something special inside? (Rarity revealed at hatch!)');
    return tl('一颗蛋。你每天的努力，都在让它靠近破壳。', 'An egg. Your daily effort is bringing it closer to hatching.');
  }
  // 1) 空间动作(状态机实时态): 散步/吸引注意/拆宝贝
  const sa = petAction();
  if (sa.state === 'walk' || sa.state === 'walkin') return tl('正在散步……', 'Out for a stroll…');
  if (sa.state === 'bust') return tl('正想办法吸引你注意！', 'Trying to catch your eye!');
  if (sa.treasPhase === 'play') return tl('在摆弄今天捡到的宝贝', 'Fiddling with today\'s treasure');
  // 2) 当前日程小动作(歌练成后 sing 换成"唱歌给你听")
  if (ctx && ctx.bit === 'sing' && (s.petSkill || {}).songDone) return tl('在给你唱那首练熟的歌', 'Singing you the song it mastered');
  if (ctx && ctx.bit && ACT_CN[ctx.bit]) return ACT_CN[ctx.bit];
  // 3) 天气空窗(纯待机时才有, 不抢动作话)
  const w = s.weather;
  if (ctx && !ctx.bit && w && w.k && W_IDLE[w.k]) return W_IDLE[w.k];
  // 4) 姿态池兜底
  const POSE = {
    sun: tl('在晒太阳——今天还没开始也没关系，太阳不催人。', 'Sunbathing — no rush. The sun never hurries.'),
    doze: tl('打盹中。你回来时它会第一个醒来。', 'Dozing. First to wake when you are back.'),
    sleep: tl('睡着了。明天见。', 'Fast asleep. See you tomorrow.'),
    happy: tl('蹦蹦跳跳，今天的你让它很开心。', 'Hop hop — today with you is happy.'),
    stretch: tl('在跟着你做拉伸！呼吸要慢。', 'Stretching along with you! Slow breaths.'),
    read: tl('在读书角翻着书，和你一起进步。', 'Reading in its corner, growing with you.'),
    paint: tl('在涂鸦，画的全是你完成的任务。', 'Doodling all your finished tasks!'),
    zen: tl('闭眼打坐，和你一样稳。', 'Eyes closed, zen — steady like you.'),
    eat: tl('开饭啦！完成任务的自己值得好饭。', 'Dinner time! Doers deserve a good meal.'),
  };
  let t = POSE[pose] || POSE.happy;
  return t;
}

// 宠物标签胶囊(非蛋期): 性格 / 解锁数 / 养成提示
export function petTags(s, gen) {
  if (petStage(s).key === 'egg') return [];
  const lvl = petUnlockLevel(s);
  const moves = (1 + (lvl >= 2) + (lvl >= 4)) + (2 + (lvl >= 1) + (lvl >= 3) + (lvl >= 5)) + 3; // 专属动作+表情+3个时段动作
  const tags = [petPersonality(gen.body.key).cn, tl(`已解锁 ${moves} 种互动 · 越养越多`, `${moves} moves unlocked · more to come`)];
  const tr = petTraits(s); // 签名特性提示, 让用户知道宠物为什么变了样
  if (tr.length) tags.push(TRAIT_CN[tr[0]]);
  return tags;
}

// ---------- 程序化像素绘制（宠物 24×24 / 场景 44×32 两层分离, Nearest 放大） ----------
export class Px {
  constructor(ctx, w = 24, h = 24) { this.c = ctx; this.w = w; this.h = h; this.m = new Set(); } // m=占用图(供光环等贴边计算)
  p(x, y, col) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.m.add((y << 6) | x); this.c.fillStyle = col; this.c.fillRect(x, y, 1, 1); }
  topRow(x) { for (let y = 0; y < this.h; y++) if (this.m.has((y << 6) | x)) return y; return -1; }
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
  // 表情库: 符号表情像素化 (^_^ ∧∧ ○_○ >_< T_T ♥_♥ ★_★ @_@ -_-)
  // 五官分离: 嘴默认在眼下方隔一行负空间(my=cy+3), 幼年小身(ry<5)退为紧邻(cy+2)
  eyes(cx, cy, mode, mouth, ry, rx) {
    const tall = (ry == null || ry >= 5);
    const off = (rx != null && rx <= 5) ? 2 : 3; // 窄身眼距收窄, 脸不顶到身体边缘
    const L = cx - off, R = cx + off;
    const eye = (ex, m) => {
      if (m === 'open') { this.p(ex, cy, EYE); this.p(ex, cy + 1, EYE); this.p(ex + 1, cy + 1, EYE); this.p(ex + 1, cy, '#fff'); this.p(ex, cy - 1, EYE); this.p(ex + 1, cy - 1, tall ? EYE : '#fff'); } // 大眼2x3+白高光(用户: 五官做大, 核心是有眼睛)
      else if (m === 'happy' || m === 'laugh') { this.line(ex - 1, cy + 1, ex, cy, EYE); this.line(ex, cy, ex + 1, cy + 1, EYE); }
      else if (m === 'closed' || m === 'smug') this.line(ex - 1, cy, ex + 1, cy, EYE);
      else if (m === 'side' || m === 'down') { this.p(ex + 1, cy, EYE); this.p(ex + 1, cy + 1, EYE); }
      else if (m === 'up') { this.p(ex, cy - 1, EYE); this.p(ex + 1, cy - 1, '#fff'); }
      else if (m === 'surprise') { for (let dy = -1; dy <= 1; dy++) this.p(ex, cy + dy, EYE); this.p(ex + 1, cy - 1, '#fff'); }
      else if (m === 'angry') { this.line(ex - 1, cy - 1, ex + 1, cy + 1, EYE); this.p(ex - 1, cy + 1, EYE); } // '>'
      else if (m === 'angryL') { this.line(ex + 1, cy - 1, ex - 1, cy + 1, EYE); this.p(ex + 1, cy + 1, EYE); } // '<'
      else if (m === 'cry') { this.line(ex - 1, cy, ex + 1, cy, EYE); this.p(ex - 1, cy + 2, '#7fa8d4'); } // T_T 泪
      else if (m === 'heart') { this.p(ex - 1, cy - 1, '#e2574c'); this.p(ex + 1, cy - 1, '#e2574c'); this.p(ex, cy, '#e2574c'); this.p(ex, cy + 1, '#e2574c'); }
      else if (m === 'star') { this.p(ex, cy - 1, '#d9a441'); this.p(ex - 1, cy, '#d9a441'); this.p(ex, cy, '#d9a441'); this.p(ex + 1, cy, '#d9a441'); this.p(ex, cy + 1, '#d9a441'); }
      else if (m === 'dizzy') { this.p(ex - 1, cy, '#8a8a8a'); this.p(ex, cy - 1, '#8a8a8a'); this.p(ex + 1, cy, '#8a8a8a'); this.p(ex, cy + 1, '#8a8a8a'); } // @_@
      else if (m === 'wavy') { this.p(ex - 1, cy, EYE); this.p(ex, cy - 1, EYE); this.p(ex + 1, cy, EYE); }
    };
    if (mode === 'wink') { eye(L, 'happy'); eye(R, 'open'); }
    else if (mode === 'angry') { eye(L, 'angry'); eye(R, 'angryL'); }
    else if (mode === 'cool') { this.rect(L - 1, cy, R + 1, cy + 1, OUTLINE); this.p(L, cy, '#3b5a8c'); this.p(R, cy, '#3b5a8c'); } // 墨镜
    else eye(L, mode), eye(R, mode);
    if (!tall) return; // 幼年不画嘴: 只留大眼睛(用户定规)
    const my = cy + 4; // 成年: 眼cy-2..cy-1、嘴cy+4(2px负空间)
    if (mouth === 'o') this.p(cx, my, EYE);
    else if (mouth === 'smile') { this.p(cx - 1, my, EYE); this.p(cx + 1, my, EYE); this.p(cx, my + 1, EYE); }
    else if (mouth === 'w') { this.p(cx - 2, my, EYE); this.p(cx - 1, my + 1, EYE); this.p(cx, my, EYE); this.p(cx + 1, my + 1, EYE); this.p(cx + 2, my, EYE); } // ω
    else if (mouth === 'fang') { this.p(cx - 2, my, EYE); this.p(cx - 1, my + 1, EYE); this.p(cx, my, EYE); this.p(cx + 1, my + 1, EYE); this.p(cx + 2, my, EYE); if (tall) { this.p(cx - 1, my + 2, '#fff'); this.p(cx + 1, my + 2, '#fff'); } }
    else if (mouth === 'tongue') { this.p(cx - 1, my, EYE); this.p(cx + 1, my, EYE); this.p(cx, my + 1, EYE); this.p(cx, my + (tall ? 2 : 1), '#e2877c'); }
    else if (mouth === 'whistle') this.p(cx + 1, my, EYE);
  }
  // 情绪点缀: zZ ♪ 汗 怒 # ! 爱心 晕圈
  decor(kind, x, y) {
    if (kind === 'zzz') { this.p(x, y, '#8a97a8'); this.line(x, y, x + 2, y, '#8a97a8'); this.p(x + 2, y + 1, '#8a97a8'); this.line(x + 1, y + 2, x + 3, y + 2, '#8a97a8'); }
    else if (kind === 'note') { this.p(x, y, '#5f7fb0'); this.p(x, y + 1, '#5f7fb0'); this.p(x + 1, y, '#5f7fb0'); this.p(x + 2, y + 1, '#5f7fb0'); }
    else if (kind === 'sweat') { this.p(x, y - 1, '#7fa8d4'); this.p(x, y, '#7fa8d4'); this.p(x + 1, y, '#a8c8e8'); }
    else if (kind === 'anger') { this.line(x, y, x + 2, y + 2, '#d1493f'); this.line(x + 2, y, x, y + 2, '#d1493f'); }
    else if (kind === 'excl') { this.p(x, y, '#d9a441'); this.p(x, y + 1, '#d9a441'); this.p(x, y + 3, '#d9a441'); }
    else if (kind === 'heart') { this.p(x, y, '#e2574c'); this.p(x + 2, y, '#e2574c'); this.p(x + 1, y + 1, '#e2574c'); this.p(x + 1, y + 2, '#e2574c'); }
    else if (kind === 'spiral') { this.p(x, y, '#8a8a8a'); this.p(x + 1, y, '#8a8a8a'); this.p(x + 1, y + 1, '#8a8a8a'); this.p(x, y + 1, '#8a8a8a'); }
    else if (kind === 'spark') { this.p(x, y - 1, '#f2d38c'); this.p(x - 1, y, '#f2d38c'); this.p(x, y, '#f2d38c'); this.p(x + 1, y, '#f2d38c'); this.p(x, y + 1, '#f2d38c'); }
  }
}

const EMO = { sleep: 'closed', happy: 'happy', eat: 'happy', stretch: 'happy', sun: 'closed', doze: 'closed', zen: 'closed', read: 'down', paint: 'down' };

// 每只独立尺寸(学习: 尺寸比本身就是剪影的一部分): [成年rx,成年ry,幼年rx,幼年ry]
// 仓鼠/章鱼矮宽, 兔/企鹅高窄, 小鸡/猫娇小, 狐狸最大
export const BODY_SIZE = {
  slime: [7, 6, 5, 4], chick: [6, 6, 4, 4], cat: [6, 6, 4, 4], fox: [7, 7, 5, 5],
  hamster: [8, 6, 5, 4], rabbit: [6, 7, 4, 5], penguin: [6, 7, 4, 5],
  dino: [7, 6, 5, 4], frog: [8, 5, 5, 4],
  mushroom: [6, 7, 4, 5], ghost: [6, 7, 4, 5], puffer: [7, 5, 5, 4],
  star: [7, 6, 5, 4], cactus: [5, 8, 4, 6], robot: [6, 6, 4, 4],
  astronaut: [7, 7, 5, 5], axolotl: [7, 6, 5, 4], panda: [6, 6, 4, 4],
  capybara: [7, 6, 5, 4], shiba: [6, 6, 4, 4],
  snowman: [6, 7, 4, 5], fire: [7, 6, 5, 4], ninja: [6, 6, 4, 4],
};

// ---- 体型造型(2026-12 重绘): 每只一个主特征+一个辅特征, 轮廓优先, 特征间留负空间 ----
// slime=平顶扁底果冻+卷呆毛 | chick=橙三角喙+橙大脚 | cat=高尖耳+竖细尾(带缝)
// fox=蓬松大尾白尖+浅口鼻 | hamster=圆短耳+腮帮梨形 | rabbit=长耳+棉球尾
// penguin=梨形身+白肚+鳍+橙喙脚 | dino=背棘+锥尾+短腿 | frog=草绿宽身+头顶眼包
export function drawBody(px, kind, pal, cx, cy, rx, ry, pose, face) {
  const em = EMO[pose] || 'open';
  const B = pal.body, D = pal.dark, L = pal.light;
  const belly = (h) => { // 浅色肚皮(共用)
    for (let y = cy; y < cy + ry - 1; y++)
      for (let x = cx - rx + 2; x <= cx + rx - 2; x++) {
        const dx = (x - cx) / (rx - 2), dy = (y - cy + 1) / Math.max(2, ry - 2 - h);
        if (dx * dx + dy * dy <= 1) px.p(x, y, L);
      }
  };
  const before = new Set(px.m); // 描边快照: switch 新增像素将在身后描深色轮廓
  switch (kind) {
    case 'slime': { // 主: 水滴形(顶尖偏右=quirk) 辅: 高光
      px.ell(cx, cy, rx, ry - 1, B);
      px.p(cx + 1, cy - ry - 2, B); // 顶尖略歪, 不对称更有性格
      px.rect(cx - 1, cy - ry - 1, cx + 1, cy - ry, B);
      px.rect(cx - rx + 3, cy - ry + 1, cx - rx + 4, cy - ry + 2, L); // 高光
      break;
    }
    case 'chick': { // 主: 橙菱形大喙+橙大脚 辅: 深色翅芽+呆毛
      px.ell(cx, cy - 1, rx, ry - 1, B);
      px.rect(cx - rx, cy, cx - rx + 1, cy + 2, D); px.rect(cx + rx - 1, cy, cx + rx, cy + 2, D); // 翅芽
      belly(2);
      px.rect(cx - 1, cy, cx + 1, cy + 1, '#e8a54b'); px.p(cx, cy + 2, '#c9852f'); // 大喙(菱)
      px.rect(cx - 4, cy + ry, cx - 2, cy + ry, '#e8a54b'); px.rect(cx + 2, cy + ry, cx + 4, cy + ry, '#e8a54b'); // 大脚
      px.p(cx - 4, cy + ry - 1, '#e8a54b'); px.p(cx + 4, cy + ry - 1, '#e8a54b'); // 脚趾上翘
      px.p(cx, cy - ry - 1, OUTLINE); px.p(cx, cy - ry - 2, OUTLINE); px.p(cx + 1, cy - ry - 3, D); // 呆毛
      break;
    }
    case 'cat': { // 主: 娇小圆身+小尖耳(矮)+高竖细尾 辅: 深色耳尖
      px.p(cx - rx + 1, cy - ry - 2, B); px.rect(cx - rx + 1, cy - ry - 1, cx - rx + 2, cy - ry + 1, B); // 左小尖耳
      px.p(cx + rx - 2, cy - ry - 2, B); px.rect(cx + rx - 2, cy - ry - 1, cx + rx - 1, cy - ry + 1, B);
      px.p(cx - rx + 1, cy - ry - 1, D); px.p(cx + rx - 2, cy - ry - 1, D); // 耳尖
      px.ell(cx, cy, rx, ry, B);
      belly(2);
      px.rect(cx + rx + 1, cy - ry + 2, cx + rx + 1, cy + ry - 3, B); // 细尾高竖到头顶(猫经典)
      px.p(cx + rx, cy - ry + 2, B); px.p(cx + rx, cy - ry + 3, B); // 顶端向内钩
      break;
    }
    case 'fox': { // 主: 最大只+大尖耳+右下垂蓬松白尖大尾 辅: 前掌黑袜+浅口鼻 (狐=大尖耳+蓬尾)
      px.p(cx - rx + 1, cy - ry - 3, B); // 耳尖再抬高
      px.p(cx - rx + 1, cy - ry - 2, B); px.rect(cx - rx + 1, cy - ry - 1, cx - rx + 3, cy - ry + 1, B); // 宽尖耳
      px.p(cx + rx - 2, cy - ry - 3, B);
      px.p(cx + rx - 2, cy - ry - 2, B); px.rect(cx + rx - 3, cy - ry - 1, cx + rx - 1, cy - ry + 1, B);
      px.p(cx - rx + 1, cy - ry - 2, D); px.p(cx + rx - 2, cy - ry - 2, D);
      px.ell(cx, cy, rx, ry, B);
      px.rect(cx - 2, cy + 2, cx + 2, cy + 3, L); // 浅口鼻
      px.p(cx, cy + 2, D); // 鼻头
      px.rect(cx + rx, cy - 3, cx + rx + 1, cy + 3, B); // 高蓬尾: 2列宽7行, 狐的最大识别特征
      px.rect(cx + rx, cy - 4, cx + rx + 1, cy - 4, L); // 大白尾尖在顶
      for (let j = -2; j <= 2; j++) px.p(cx + rx - 1, cy + j, D); // 尾与身之间的深色接缝(轮廓分明)
      px.rect(cx - rx + 1, cy + ry - 2, cx - rx + 2, cy + ry - 1, D); // 黑袜(左)
      px.rect(cx + rx - 4, cy + ry - 2, cx + rx - 3, cy + ry - 1, D); // 黑袜(右)
      break;
    }
    case 'hamster': { // 主: 上窄下宽梨形 辅: 2×2圆耳(带内耳深色点, 避免触角感)
      px.rect(cx - rx + 1, cy - ry, cx - rx + 3, cy - ry + 1, B); // 左耳: 矮宽圆墩(3x2)
      px.rect(cx + rx - 3, cy - ry, cx + rx - 1, cy - ry + 1, B); // 右耳
      px.p(cx - rx + 2, cy - ry, D); px.p(cx + rx - 2, cy - ry, D); // 内耳点(位置错开=quirk)
      px.ell(cx, cy - 1, rx - 1, ry - 2, B); // 上身(窄)
      px.ell(cx, cy + 2, rx, ry - 2, B); // 下身(宽=腮帮鼓)
      belly(0);
      px.p(cx - rx + 1, cy + 1, '#e8a598'); px.p(cx + rx - 1, cy + 1, '#e8a598'); // 腮红
      break;
    }
    case 'rabbit': { // 主: 两条竖直长耳(右耳尖折弯=quirk) 辅: 棉球尾
      px.rect(cx - 4, cy - ry - 5, cx - 2, cy - ry, OUTLINE); px.rect(cx + 2, cy - ry - 5, cx + 4, cy - ry, OUTLINE);
      px.rect(cx - 3, cy - ry - 4, cx - 3, cy - ry - 1, pal.light); px.rect(cx + 3, cy - ry - 4, cx + 3, cy - ry - 1, L);
      px.p(cx + 5, cy - ry - 5, OUTLINE); // 右耳向外折一小节
      px.ell(cx, cy, rx, ry, B);
      belly(2);
      px.rect(cx - rx - 2, cy + 1, cx - rx - 1, cy + 2, L); // 棉球尾(留缝)
      px.p(cx, cy, D);
      break;
    }
    case 'penguin': { // 主: 梨形(头窄身宽)+白肚 辅: 两侧鳍+橙喙橙脚
      px.ell(cx, cy - 2, rx - 1, ry - 2, B); // 头
      px.ell(cx, cy + 3, rx, ry - 2, B); // 身
      for (let y = cy + 1; y < cy + ry - 1; y++)
        for (let x = cx - rx + 2; x <= cx + rx - 2; x++) {
          const dx = (x - cx) / (rx - 2.2), dy = (y - cy - 2) / (ry - 3.2);
          if (dx * dx + dy * dy <= 1) px.p(x, y, '#f4f0e6');
        }
      px.rect(cx - rx - 1, cy - 1, cx - rx, cy + 2, D); px.rect(cx + rx, cy - 1, cx + rx + 1, cy + 2, D); // 鳍
      px.rect(cx - 1, cy, cx + 1, cy, '#e8a54b'); px.p(cx, cy + 1, '#e8a54b'); // 橙喙
      px.rect(cx - 4, cy + ry - 1, cx - 2, cy + ry, '#e8a54b'); px.rect(cx + 2, cy + ry - 1, cx + 4, cy + ry, '#e8a54b'); // 橙脚
      break;
    }
    case 'dino': { // 主: 三根大三角棘刺(不是一排小点) 辅: 粗尾+两条短腿
      px.ell(cx, cy, rx, ry, B);
      for (const sx of [cx - 3, cx, cx + 3]) { // 三角棘刺; 中间一根断半截=quirk
        px.p(sx, cy - ry - 2, B); px.p(sx, cy - ry - 1, B); px.p(sx + 1, cy - ry - 1, B);
        if (sx !== cx) px.p(sx, cy - ry - 2, D);
        else px.p(sx + 1, cy - ry - 1, D);
      }
      px.rect(cx + rx, cy - 2, cx + rx, cy + 1, B); px.rect(cx + rx + 1, cy - 1, cx + rx + 1, cy + 1, B); px.p(cx + rx + 2, cy - 1, B); px.p(cx + rx + 2, cy, D); px.p(cx + rx + 3, cy, D); // 中位上翘锥尾: 4-3-2-1收窄
      px.rect(cx - 4, cy + ry - 1, cx - 2, cy + ry, B); px.rect(cx + 2, cy + ry - 1, cx + 4, cy + ry, B); // 短腿
      px.p(cx - 4, cy + ry, D); px.p(cx + 4, cy + ry, D); // 脚趾
      belly(1);
      break;
    }
    case 'frog': { // 固定草绿宽身+头顶两只大眼包(3x2, 瞳孔居中=Keroppi式, 核心是有眼睛)
      px.ell(cx, cy + 1, rx, ry - 1, '#8fb06a');
      px.ell(cx, cy + 3, rx - 3, Math.max(1, ry - 3), '#c8dfb0'); // 浅肚皮
      for (const s of [-1, 1]) {
        const exx = cx + s * (rx >= 7 ? rx - 4 : rx - 3);
        const t = px.topRow(exx); if (t < 0) continue;
        px.rect(exx - 1, t - 2, exx + 1, t - 1, '#c8dfb0'); // 眼包3x2坐头顶
        px.p(exx, t - 2, EYE); // 瞳孔居中
      }
      if (ry >= 5) { const m = px.topRow(cx) + ry + 1; px.line(cx - 3, m, cx + 3, m, EYE); } // 成年宽笑嘴(蛙=大嘴)
      break;
    }
    case 'mushroom': { // 主: 宽伞盖盖住菌柄 辅: 盖底投影线+大小不一斑点(人气研究定案)
      const capC = cy - ry + 2, sh2 = Math.max(2, rx - 3);
      px.ell(cx, capC, rx, 3, B);                       // 伞盖
      px.p(cx - rx, capC + 2, D); px.p(cx + rx, capC + 2, D); // 盖缘深色两端
      px.rect(cx - rx + 1, capC + 3, cx + rx - 1, capC + 3, D); // 盖底投影线
      px.rect(cx - sh2, capC + 4, cx + sh2, cy + ry, B); // 菌柄(脸在盖下)
      px.rect(cx - sh2 - 1, cy + ry - 2, cx + sh2 + 1, cy + ry, B); // 菌柄底部外扩=蘑菇座
      px.rect(cx - 3, capC - 1, cx - 2, capC, L); px.p(cx + 3, capC, L); px.p(cx + 1, capC - 2, L); // 不规则斑点
      break;
    }
    case 'ghost': { // 主: 深色钟形(全体唯一深色身体=幽灵线索) 辅: 脸旁腮红+漂浮
      px.ell(cx, cy - 1, rx, ry - 2, D);
      px.rect(cx - rx + 1, cy + ry - 6, cx + rx - 1, cy + ry - 4, D);
      px.p(cx - rx + 1, cy + ry - 3, D);
      px.p(cx - rx + 2, cy, '#e8a598'); px.p(cx + rx - 2, cy, '#e8a598');
      px.p(cx - rx + 2, cy - 3, L); px.p(cx + rx - 2, cy - 3, L); // 眼中上方两点=幽灵高光
      break;
    }
    case 'puffer': { // 主: 圆球+8根放射短刺 辅: 浅色肚皮
      px.ell(cx, cy, rx - 1, ry - 1, B);
      px.rect(cx - rx + 2, cy - ry + 2, cx + rx - 2, cy + ry - 2, B); // 填角=更圆的球身, 让斜刺不悬空
      const SP = [[1, 0, [0.85, 1]], [-1, 0, [0.85, 1]], [0, -1, [0.85, 1]], [0, 1, [0.85, 1]],
                  [1, 1, [0.55, 0.7, 0.85, 1]], [-1, 1, [0.55, 0.7, 0.85, 1]],
                  [1, -1, [0.55, 0.7, 0.85, 1]], [-1, -1, [0.55, 0.7, 0.85, 1]]];
      for (const [sx, sy, ts] of SP) for (const t of ts) {
        px.p(cx + Math.round(sx * rx * t), cy + Math.round(sy * ry * t), B); // 放射刺
      }
      px.ell(cx, cy + 1, rx - 3, ry - 2, L);
      break;
    }
    case 'star': { // 主: 五角星(多边形逐像素填充, 剪影独一无二) 辅: 中央垫块保住脸
      const pts = [];
      for (let k = 0; k < 10; k++) {
        const ang = -Math.PI / 2 + k * Math.PI / 5;
        const r = k % 2 ? ry * 0.45 : ry + 0.25;
        pts.push([cx + r * Math.cos(ang), cy + r * Math.sin(ang)]);
      }
      for (let dx = -rx; dx <= rx; dx++) for (let dy = -ry; dy <= ry; dy++) {
        const x = cx + dx + 0.5, y = cy + dy + 0.5;
        let inside = false;
        for (let i = 0, j = 9; i < 10; j = i++) {
          const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
          if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) px.p(cx + dx, cy + dy, B);
      }
      px.rect(cx - 2, cy - 2, cx + 2, cy + 1, B); // 脸部垫块
      break;
    }
    case 'cactus': { // 主: 高窄柱体+两臂不等高=quirk 辅: 顶部双瓣粉花+中线棱
      px.rect(cx - 2, cy - ry + 1, cx + 2, cy + ry, B);
      px.p(cx - 2, cy - ry, B); px.p(cx - 1, cy - ry, B); px.p(cx + 1, cy - ry, B);
      px.rect(cx - rx, cy - 2, cx - rx + 1, cy, B); px.rect(cx - rx + 1, cy, cx - 3, cy + 1, B); // 左臂低
      px.rect(cx + rx - 1, cy - 4, cx + rx, cy - 2, B); px.rect(cx + 2, cy - 3, cx + rx - 1, cy - 3, B); // 右臂高
      px.p(cx, cy + 1, D); px.p(cx, cy + 3, D); px.p(cx, cy - 4, D);
      px.p(cx - 1, cy - ry - 1, '#e8a598'); px.p(cx + 1, cy - ry - 1, '#e8a598');
      break;
    }
    case 'astronaut': { // 主: 大白头盔+蓝面窗+中顶天线 辅: 胸前红贴偏左=quirk
      px.ell(cx, cy - 1, rx, ry - 2, '#f4f0e6');
      px.ell(cx, cy - 1, rx - 3, ry - 3, '#8fb8c9'); // 蓝面窗(白盔留宽边)
      px.p(cx - rx + 4, cy - ry + 3, '#f4f0e6'); // 面窗反光
      px.rect(cx - rx + 2, cy + ry - 5, cx + rx - 3, cy + ry - 1, '#f4f0e6'); // 白衣
      px.rect(cx - rx + 2, cy + ry - 3, cx + rx - 3, cy + ry - 3, '#8a8a8a'); // 腰带
      px.rect(cx - 3, cy + 3, cx - 2, cy + 3, '#e2574c'); // 胸前红贴(偏左下, 让开嘴位=quirk)
      px.rect(cx - rx, cy, cx - rx + 1, cy + ry - 3, '#d8d3c4'); px.rect(cx + rx - 2, cy, cx + rx - 1, cy + ry - 3, '#d8d3c4'); // 贴身背包柱(宇航服宽肩)
      px.rect(cx - rx + 2, cy + ry, cx - rx + 4, cy + ry, '#8a8a8a'); px.rect(cx + rx - 5, cy + ry, cx + rx - 3, cy + ry, '#8a8a8a'); // 靴
      break;
    }
    case 'axolotl': { // 粉白固定身(图鉴唯一粉团)+头侧外鳃梳(沿轮廓行, 不低到手臂位)
      px.ell(cx, cy, rx, ry - 1, '#ef9db0'); // 身
      px.ell(cx, cy + 2, rx - 3, Math.max(1, ry - 3), '#f8dbe2'); // 浅肚
      const g = '#d6788f'; // 外鳃深粉
      const edge = (j) => Math.floor(rx * Math.sqrt(Math.max(0, 1 - (j / (ry - 1)) * (j / (ry - 1)))));
      for (const s of [-1, 1])
        for (let j = -(ry - 2); j <= -1; j++) px.p(cx + s * (edge(j) + 1), cy + j, g);
      px.p(cx + edge(-(ry - 2)) + 2, cy - (ry - 2), g); // 右外梳齿=quirk
      break;
    }
    case 'capybara': { // 平顶方身(全场唯一方)+头顶橘子=水豚梗, 无耳突起防读成猫狗
      px.rect(cx - rx, cy - ry + 1, cx + rx, cy + ry - 1, '#c09068'); // 平顶方身
      px.rect(cx - rx + 1, cy + 1, cx + rx - 1, cy + ry - 1, '#e3cfae'); // 宽口鼻腹带
      px.p(cx - 1, cy + 1, '#7a5638'); px.p(cx, cy + 1, '#7a5638'); // 深色鼻垫
      px.rect(cx, cy - ry - 1, cx + 2, cy - ry + 1, '#e8a54b'); // 头顶橘子(底行贴头顶, 偏右=quirk)
      px.p(cx + 1, cy - ry - 2, '#7fb069'); // 橘叶
      break;
    }
    case 'shiba': { // 橙身+白口鼻+立耳+右侧卷尾圈(标志性柴犬尾)
      px.ell(cx, cy, rx, ry - 1, '#e8a25a');
      px.ell(cx, cy + 2, rx - 3, Math.max(1, ry - 3), '#f5ead8'); // 白腹
      px.rect(cx - 2, cy + 1, cx + 2, cy + 2, '#f5ead8'); // 白口鼻
      const ex = Math.max(2, rx - 3); // 立耳: 贴在椭圆头顶轮廓上(随体型算, 防悬空)
      const ej = Math.floor((ry - 1) * Math.sqrt(Math.max(0, 1 - (ex / rx) * (ex / rx))));
      for (const s of [-1, 1]) { px.p(cx + s * ex, cy - ej, '#c97b3d'); px.p(cx + s * ex, cy - ej - 1, '#c97b3d'); }
      const tx = cx + rx, ty = cy - 2; // 卷尾: 1px洞圆环(圆心贴身体右缘, 幼年不悬空)
      px.p(tx, ty - 1, '#e8a25a'); px.p(tx - 1, ty - 1, '#e8a25a'); px.p(tx + 1, ty - 1, '#e8a25a');
      px.p(tx - 1, ty, '#e8a25a'); px.p(tx + 1, ty, '#e8a25a');
      px.p(tx, ty + 1, '#f5ead8'); // 白尾尖
      px.p(cx + rx, cy - 1, '#e8a25a'); // 尾连身
      break;
    }
    case 'panda': { // 固定黑白配色+深色描边(白身不融背景): 黑圆耳+黑眼圈
      px.ell(cx, cy, rx, ry - 1, '#5b4a42'); // 描边衬底
      px.ell(cx, cy, rx - 1, ry - 2, '#f6f3ea'); // 白身
      px.ell(cx - rx + 2, cy - ry, 2, 2, '#2f2b28'); px.ell(cx + rx - 3, cy - ry, 2, 2, '#2f2b28'); // 黑耳
      const pd = rx <= 5 ? 1 : 0; // 窄身黑眼圈内收
      px.rect(cx - 4 + pd, cy - 3 + pd, cx - 2 + pd, cy, '#2f2b28'); px.rect(cx + 2 - pd, cy - 3 + pd, cx + 4 - pd, cy, '#2f2b28'); // 黑眼圈
      px.rect(cx - 4 + pd, cy - 2 + pd, cx - 2 + pd, cy - 1 + pd, '#ffffff'); px.rect(cx + 2 - pd, cy - 2 + pd, cx + 4 - pd, cy - 1 + pd, '#ffffff'); // 斑内白瞳区(眼珠由表情画)
      px.ell(cx, cy + 2, rx - 3, Math.max(1, ry - 3), '#eae5d8'); // 浅肚
      px.rect(cx - 3, cy + ry - 2, cx - 1, cy + ry - 2, '#2f2b28'); // 黑脚(左=quirk)
      break;
    }
    case 'snowman': { // 主: 固定白雪双段身 辅: 红围巾尾偏右+橙胡萝卜鼻
      px.ell(cx, cy - 3, rx - 2, 3, '#f4f0e6');
      px.ell(cx, cy + 2, rx, ry - 3, '#f4f0e6');
      px.rect(cx - rx + 1, cy + ry - 1, cx + rx - 1, cy + ry, '#f4f0e6'); // 平底
      px.rect(cx - rx + 1, cy + 1, cx + rx - 1, cy + 2, '#e2574c'); // 围巾
      px.rect(cx + rx - 3, cy + 2, cx + rx - 2, cy + 4, '#e2574c'); // 围巾尾=quirk
      px.p(cx, cy + 4, OUTLINE); px.p(cx, cy + 6, OUTLINE); // 煤扣
      px.p(cx, cy - 2, '#e8a54b'); // 胡萝卜鼻
      px.p(cx - rx, cy + 1, '#a98467'); px.p(cx - rx - 1, cy, '#a98467'); px.p(cx - rx - 1, cy + 2, '#a98467'); // 树枝臂
      break;
    }
    case 'fire': { // 固定暖橙火焰身, 头顶=右倾大焰(底宽无细柄, 根部红芯)
      const F1 = '#f2a65a'; const F2 = '#e2574c';
      px.ell(cx, cy + 1, rx, ry - 2, F1);
      for (let ox = -(rx - 1); ox <= rx - 1; ox++) { // 沿顶缘的宽焰缘: 偶数列高2(齿尖)奇数列高1(齿谷)
        const t = px.topRow(cx + ox); if (t < 0) continue;
        const h = (Math.abs(ox) % 2 === 0) ? 2 : 1;
        for (let j = 1; j <= h; j++) px.p(cx + ox, t - j, F1);
      }
      for (const tx of [cx - 2, cx, cx + 2]) { const t = px.topRow(tx); if (t >= 0) px.p(tx, t, F2); } // 齿尖红芯
      if (ry >= 5) px.ell(cx, cy + 3, rx - 3, Math.max(1, ry - 5), F2); // 内焰芯(仅成年, 幼年留净脸)
      break;
    }
    case 'ninja': { // 主: 深色身+红眉带+白双眼块+露下巴 辅: 右侧结带
      px.ell(cx, cy + 1, rx, ry - 1, '#555a63');
      px.rect(cx - rx + 2, cy - 3, cx + rx - 3, cy - 3, '#e2574c'); // 红头带(眉位)
      px.p(cx + rx - 2, cy - 2, '#e2574c'); px.p(cx + rx - 1, cy - 1, '#e2574c'); // 侧结带下垂
      const nd = rx <= 5 ? 1 : 0; // 窄身眼罩内收
      px.rect(cx - 4 + nd, cy - 2, cx - 2 + nd, cy, '#f4f0e6'); px.rect(cx + 2 - nd, cy - 2, cx + 4 - nd, cy, '#f4f0e6'); // 双眼罩块(脸在上)
      px.rect(cx - 2, cy + 1, cx + 1, cy + 2, '#e8c9a8'); // 露出的下巴
      px.rect(cx - 4, cy + ry, cx - 2, cy + ry, '#3f3a38'); px.rect(cx + 2, cy + ry, cx + 4, cy + ry, '#3f3a38'); // 深色脚
      break;
    }
    case 'robot': { // 主: 方块机身+深色面罩屏 辅: 胸前红灯+错位耳块=quirk
      px.rect(cx - rx + 1, cy - ry + 2, cx + rx - 1, cy + ry - 2, B);
      px.rect(cx - 4, cy - 2, cx + 3, cy, D); // 面罩屏
      px.p(cx - 4, cy - 2, L); px.p(cx + 3, cy - 2, L); // 屏幕反光
      px.rect(cx - rx + 1, cy + 2, cx + rx - 1, cy + 2, D);
      px.rect(cx - rx + 1, cy + ry - 1, cx - 2, cy + ry, D); px.rect(cx + 1, cy + ry - 1, cx + rx - 2, cy + ry, D);
      px.p(cx, cy + 3, '#e2574c'); // 腰带下红钮(远离嘴, 避免读成舌头)
      px.p(cx - rx, cy - 2, D); px.p(cx - rx, cy - 1, D); // 两侧耳块(错位=quirk)
      px.p(cx + rx, cy - 1, D); px.p(cx + rx, cy, D);
      break;
    }
  }
  // 全局描边(用户定规: 轮廓必须清晰、部件分明): 本形新增像素的外露边描深色
  for (const k of [...px.m]) {
    if (before.has(k)) continue;
    const x = k & 63, y = k >> 6;
    const nbs = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    for (const [nx, ny] of nbs)
      if (ny >= 0 && ny < px.h && nx >= 0 && nx < px.w && !px.m.has((ny << 6) | nx)) px.p(nx, ny, OUTLINE);
  }
  const f = face || {};
  const fm = f.eyes || (pose === 'sleep' ? 'closed' : em === 'down' ? 'side' : em);
  if (kind !== 'frog') px.eyes(cx, cy - 1 - (ry >= 5 ? 1 : 0), fm, f.mouth, ry, rx); // 成年眼再上移一行, 与嘴拉开; 蛙=头顶眼包即眼睛, 不再画中央眼
  if (f.decor && pose !== 'sleep') px.decor(f.decor, cx + rx - 1, cy - ry - 3);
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

// ---------- 成长特性(2026-12): 主属性≥14且青年+ → 独一无二的签名特征, 不同用户宠物差异化 ----------
export const TRAIT_CN = { STR: tl('💪 肌肉臂', '💪 Muscle Arms'), INT: tl('🧠 智慧光环', '🧠 Wisdom Halo'), WIL: tl('🏅 毅力勋章', '🏅 Grit Medal'), CHA: tl('🌈 魅力彩虹', '🌈 Charm Rainbow'), FOC: tl('🎯 专注靶心', '🎯 Focus Bullseye'), CRE: tl('🌱 创意芽', '🌱 Idea Sprout') };
export function petTraits(s = getState()) { // 返回签名特性 key 数组(至多2)
  const dm = typeof location !== 'undefined' && /traitdemo=(\w+)/.exec(location.search);
  if (dm && TRAIT_CN[dm[1]]) return [dm[1]]; // ?traitdemo=STR 演示钩子
  const st = petStage(s);
  if (st.key !== 'teen' && st.key !== 'adult') return [];
  const tops = topAttrs(s, 2);
  const out = [];
  if (tops[0] && tops[0].v >= 14) out.push(tops[0].key);
  if (tops[1] && tops[1].v >= 14 && tops[1].key !== tops[0].key) out.push(tops[1].key);
  return out;
}
// 画布层特性(贴在宠物身上): STR/INT/WIL; CHA/FOC/CRE 画在场景层
function drawTrait(px, key, cx, cy, rx, ry, pal) {
  if (key === 'STR') { // 肌肉臂: 身体两侧深色隆起+拳凸, 右更高=quirk
    px.rect(cx - rx, cy - 1, cx - rx + 1, cy + 1, pal.dark);
    px.rect(cx + rx - 2, cy - 2, cx + rx - 1, cy + 1, pal.dark);
    px.p(cx - rx - 1, cy, pal.dark); px.p(cx + rx, cy - 2, pal.dark);
  } else if (key === 'INT') { // 智慧光环: 沿实际头顶缘的浅蓝光环带(topRow贴边不悬空)+顶心金点
    const HC = '#a8c8e8';
    for (let dx = -(rx - 2); dx <= rx - 2; dx++) {
      const t = px.topRow(cx + dx);
      if (t > 0) px.p(cx + dx, t - 1, HC);
    }
    const t0 = px.topRow(cx);
    if (t0 > 1) px.p(cx, t0 - 2, '#d9a441');
  } else if (key === 'WIL') { // 毅力勋章: 左胸金章+红挂带(让开嘴位)
    px.p(cx - rx + 2, cy + 1, '#e2574c');
    px.rect(cx - rx + 1, cy + 2, cx - rx + 2, cy + 3, '#d9a441');
    px.p(cx - rx + 2, cy + 3, '#f2cc8f');
  }
}
// 场景层特性: 彩虹(左天)/靶心(左地)/创意芽(左地), 全在宠物带 x17-31 之外
function drawSceneTrait(px, key, P, WOOD) {
  if (key === 'CHA') { // 彩虹拱(左天空, 三段弧相连)
    for (let x = 3; x <= 15; x++) {
      const dx = x - 9;
      for (const [r, col] of [[6.6, '#e2574c'], [5.6, '#e8a54b'], [4.6, '#7fb069']]) {
        const y = 11 - Math.sqrt(Math.max(0, r * r - dx * dx));
        if (y >= 2 && y <= 10) px.p(x, Math.round(y), col);
      }
    }
  } else if (key === 'FOC') { // 靶心圆盘(左地面, 站在地线上)
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
      const d = Math.hypot(dx, dy);
      if (d > 3.2) continue;
      px.p(6 + dx, 21 + dy, d > 2.2 ? '#8a8a8a' : d > 1.1 ? '#f4f0e6' : '#e2574c');
    }
  } else if (key === 'CRE') { // 创意芽: 绿茎连地+五色叶点
    px.line(13, 24, 13, 20, '#7fb069');
    px.p(12, 20, '#e2574c'); px.p(14, 20, '#8fb8c9');
    px.p(13, 19, '#f2cc8f'); px.p(12, 18, '#9b8ec4'); px.p(14, 18, '#e8a598');
  }
}

// ---------- 场景家具+真实天气层(v1.8.23) ----------
// 家具: 矮白栅栏+两株郁金香, 在宠物带(12..35)后缘, 宠物/道具天然压前。全部连通零悬空。
function drawFixtures(px) {
  for (const fx of [16, 19, 22]) { // 尖头木桩
    px.p(fx, GROUND - 4, '#e9e4d4');
    px.rect(fx, GROUND - 3, fx, GROUND - 1, '#e9e4d4');
    px.p(fx, GROUND - 3, '#d9d2bd');
  }
  px.rect(16, GROUND - 2, 22, GROUND - 2, '#d9d2bd'); // 横栏
  for (const [bx, pet] of [[30, '#e2574c'], [32, '#f2cc8f']]) { // 郁金香: 放宠物带右侧(25/27 会被宠物挡住), 花瓣坐茎顶(连通)
    px.rect(bx, GROUND - 4, bx, GROUND - 2, '#5f9e58'); px.p(bx + 1, GROUND - 3, '#7fb069'); // 3格茎(底部入草)+叶
    px.rect(bx - 1, GROUND - 6, bx + 1, GROUND - 5, pet);
  }
}
// 天气层: 由 st.weather 驱动(无=不画)。条纹 1x2、雪花 2x2、雾/风为整条矩形——零单像素噪音(蛋期星点规矩延伸)
function drawWeather(px) {
  const w = getState().weather;
  if (!w || !w.k) return;
  const now = performance.now();
  const seed = (getState().petSeed | 0) + 0x5E;
  const k = w.k;
  if (k === 'rain' || k === 'storm') {
    // v1.8.33 连续雨帘: 每条雨固定列匀速下落(不再每帧随机闪现), 3格斜丝+落地水花; 均匀铺满全场
    for (let i = 0; i < 24; i++) {
      const sx = 1 + (i * 2 + ((Math.abs(seed >> 2) + i * 7) % 3)) % (SC_W - 4);
      const y = ((Math.abs(i * 53 + seed) % 21) + now / 95) % (GROUND - 1);
      const sy = 1 + Math.floor(y);
      px.p(sx, sy, 'rgba(96,130,190,0.78)'); px.p(sx + 1, sy + 1, 'rgba(96,130,190,0.62)'); px.p(sx + 1, sy + 2, 'rgba(96,130,190,0.40)');
      if (y > GROUND - 5) { px.p(sx, GROUND - 1, 'rgba(150,180,220,0.7)'); px.p(sx + 2, GROUND - 1, 'rgba(150,180,220,0.5)'); } // 落地水花
    }
    if (k === 'storm') { // 雷: ~3.4s 周期里前 0.5s 闪电(整屏浅亮 + 连通折线)
      if ((now % 3400) < 500) {
        for (let y = 1; y <= GROUND - 3; y += 1) px.rect(1, y, SC_W - 2, y, 'rgba(255,250,214,0.10)');
        px.line(9, 2, 7, 8, '#e8c84f'); px.line(7, 8, 10, 8, '#e8c84f'); px.line(10, 8, 8, 14, '#e8c84f');
      }
    }
  } else if (k === 'snow') {
    for (let i = 0; i < 11; i++) {
      const base = 1 + (Math.abs(i * 71 + seed) % (SC_W - 4));
      const y = ((Math.abs(i * 37 + seed) % 19) + now / 320) % (GROUND - 2); // 匀速下落
      const sy = 1 + Math.floor(y);
      const drift = Math.round(Math.sin(now / 1100 + i * 1.7) * 1.6); // 左右摆
      const sx = base + drift;
      if (sx < 1 || sx > SC_W - 2) continue;
      if (i % 3 === 0) { px.rect(sx, sy, sx + 1, sy + 1, '#eef3fa'); px.p(sx + 1, sy + 1, '#eef3fa'); } else px.p(sx, sy, '#f2f6fc'); // 大小雪片
    }
  } else if (k === 'fog') { // 雾带缓慢漂移, 浓淡呼吸(v1.8.33)
    const d1 = Math.round(Math.sin(now / 5200) * 3), d2 = -Math.round(Math.sin(now / 6800) * 4);
    const a1 = 0.26 + 0.08 * Math.sin(now / 3100), a2 = 0.20 + 0.07 * Math.sin(now / 4200 + 1.4);
    px.rect(2 + d1, 9, SC_W - 4 + d1, 10, `rgba(196,201,210,${a1.toFixed(3)})`);
    px.rect(1 + d2, 14, SC_W - 3 + d2, 15, `rgba(196,201,210,${a2.toFixed(3)})`);
  } else if (k === 'cloud') {
    [[7, 4, 6], [28, 2, 7], [40, 6, 5]].forEach(([cx0, cy0, cw], ci) => {
      const dx = Math.round(Math.sin(now / 8000 + ci * 2.1) * 2.5); // 各云独立缓漂(±2格, ~50s一轮)
      px.rect(cx0 + dx, cy0, cx0 + dx + cw, cy0 + 1, '#e6e2d4');
      px.rect(cx0 + dx + 1, cy0 - 1, cx0 + dx + cw - 2, cy0 - 1, '#eae6da');
    });
  } else if (k === 'wind') {
    for (const [wy, wl] of [[4, 7], [10, 9], [16, 6]]) {
      const dx = (Math.floor(now / 240) * 3 + Math.abs(seed)) % (SC_W - wl - 2) + 1;
      px.rect(dx, wy, dx + wl, wy, 'rgba(140,160,140,0.52)');
    }
  }
}

// ---------- 场景层：道具独立绘制, 不与宠物重叠 ----------
const SC_W = 48, SC_H = 28, GROUND = 25;

function drawZ(px, x, y, s) {
  px.line(x, y, x + s - 1, y, '#8a8a8a');
  px.line(x + s - 1, y, x, y + s - 1, '#8a8a8a');
  px.line(x, y + s - 1, x + s - 1, y + s - 1, '#8a8a8a');
}

let _sceneOnce = false;
export function renderPetScene(canvas, info) {
  const ctx = canvas.getContext('2d');
  if (!_sceneOnce) { _sceneOnce = true; ensureSpr('_scene'); ensureSpr('_egg'); } // 场景家具/特效 + 壳片(在_egg模块)按需加载
  // 高分辨率光栅(v1.8.19, 仅页面内画布): 与分享卡同款, 消灭分数倍放大的发虚。
  // 离屏画布(分享卡自建并预设 scale) clientWidth=0, 一律不动其尺寸与变换
  const cssW = canvas.clientWidth || 0;
  if (cssW > 0) {
    const kk = Math.max(2, Math.min(14, Math.round(cssW * Math.max(window.devicePixelRatio || 1, 1.5) / SC_W)));
    if (canvas.width !== kk * SC_W) { canvas.width = kk * SC_W; canvas.height = kk * SC_H; }
    ctx.setTransform(kk, 0, 0, kk, 0, 0);
  }
  ctx.clearRect(0, 0, SC_W, SC_H);
  const px = new Px(ctx, SC_W, SC_H);
  const { gen, stage, bottomRow = 21, headTopRow = 7 } = info;
  let pose = info.pose || 'idle';
  // 地面: 豆包草皮土砖整条(v1.8.19), 未到再画程序线+草丛
  if (!drawImg(ctx, 'ground_tile', 1, GROUND - 2, SC_W - 2, 5)) {
    px.line(1, GROUND, SC_W - 2, GROUND, '#ddd5c0');
    for (const gx of [4, 8, 42, 45]) { px.p(gx, GROUND - 1, '#a8c89a'); px.p(gx + 1, GROUND - 1, '#a8c89a'); }
  }
  drawFixtures(px); // 栅栏+花(先画, 投影/道具/宠物压前)
  // 宠物投影(跟随宠物所在列)
  const pg = info.petGrid || 24;
  const pcx = Math.max(18, Math.min(30, pg));
  for (let x = Math.round(pcx - 7); x <= Math.round(pcx + 7); x++) {
    const dx = (x - pcx) / 7.5;
    if (dx * dx <= 1) { px.p(x, GROUND, 'rgba(40,32,26,0.30)'); px.p(x, GROUND + 1, 'rgba(40,32,26,0.16)'); } // 加深: 深色地砖上 0.14 不可见(vision实锤), 两行更贴地
  }
  if (stage.key === 'egg' || inHatchNow()) { // 蛋窝(孵化后几秒仍在, 壳片有归宿)
    let nestDrawn = false;
    if (sprImg('nest')) { // 豆包巢图: 128画布 bbox(6,22..122,106) → 按网格映射铺 x14..33, 底缘贴地面
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprImg('nest'), 14 - (6 / 128) * 20, (GROUND + 1) - (106 / 128) * 8, 20, 8);
      nestDrawn = true;
    }
    if (!nestDrawn) {
      for (let y = GROUND - 1; y <= GROUND + 1; y++)
        for (let x = 17; x <= 31; x++)
          if ((x + y) % 3 !== 0) px.p(x, y, '#b08b5e');
    }
    if (inHatchNow() && sprImg('shellbit_0')) { // 孵化残片: 豆包壳片摆在窝边(整蛋碎裂叙事延续)
      let n = 0;
      for (const [sx, sy] of [[6, 19], [9, 18], [38, 19], [41, 18]])
        if (drawImg(ctx, 'shellbit_' + (n % 4), sx, sy, 4, 4)) n++;
      if (n === 0) for (const [fx, fy] of [[6, 21], [7, 21], [7, 20], [40, 20], [41, 21], [42, 21]]) px.p(fx, fy, '#e8e0cc');
    }
    if (!inHatchNow()) drawWeather(px); // 蛋期也有天气(雨落在窝上), 破壳瞬间不叠特效
    return;
  }
  const P = '#f6f1e0', WOOD = '#a98467', METAL = '#8a8a8a';
  // 成长特性场景件(彩虹/靶心/创意芽): 画在宠物带之外, 先画让道具压前
  for (const k of (info.trait || [])) if (['CHA', 'FOC', 'CRE'].includes(k)) drawSceneTrait(px, k, P, WOOD);
  // v1.8.34 读书角(道具带): 书堆——深色书脊+浅色页口+分界线, 一眼像书; 读书相时堆顶摊开一本翻页
  px.rect(37, 23, 44, 24, '#e2574c'); px.p(37, 23, '#a84238'); px.p(37, 24, '#a84238'); // 红书: 书脊(左,深)
  px.rect(43, 23, 44, 24, '#f6f1e0'); px.p(42, 23, '#c9584d'); px.p(42, 24, '#c9584d'); // 红书: 页口(右,米)+封面分界
  px.rect(38, 21, 43, 22, '#7f92b5'); px.p(38, 21, '#5b6b8a'); px.p(38, 22, '#5b6b8a'); // 蓝书压上: 书脊
  px.rect(42, 21, 43, 22, '#f6f1e0'); px.p(41, 21, '#6a7ea3'); px.p(41, 22, '#6a7ea3'); // 蓝书: 页口+分界
  px.rect(45, 19, 46, 24, '#7fb069'); px.rect(45, 19, 46, 19, '#f6f1e0'); px.rect(45, 22, 46, 22, '#f6f1e0'); // 绿书立放: 顶页口+书名带
  if (info.reading) {
    const ph = Math.floor(performance.now() / 1400) % 2;
    px.rect(37, 19, 39, 20, '#f6f1e0'); px.rect(41, 19, 43, 20, '#f6f1e0'); // 摊开左右页
    px.p(40, 19, '#c9584d'); px.p(40, 20, '#c9584d'); // 红色书脊
    px.line(37, 20, 39, 20, '#b7ad97'); // 左页文字行
    if (!ph) px.line(41, 20, 43, 20, '#b7ad97'); // 右页文字行
    else { px.p(43, 18, '#f6f1e0'); px.p(42, 19, '#e8e1cc'); } // 翻页瞬间: 右页翘角
  }
  if (info.bit && drawProp(px, info.bit, info.bitPh || 0)) pose = null; // 正在玩的动作道具优先, 有道具就不再画姿态道具
  else if (info.treasure) drawProp(px, info.treasure, Math.floor(performance.now() / 1550) % 4); // 当日捡到的宝贝全天摆在宝地区(说滑板就该看得见滑板)(v1.8.26)
  // 天体盘: 白天太阳/夜晚月亮, 跟随真实昼夜; 雨雪雾天让位给天气层(v1.8.26, 此前月亮挂在瞌睡姿态上, 中午也出月亮)
  const _sk = (getState().weather || {});
  if (!['rain', 'storm', 'snow', 'fog'].includes(_sk.k)) {
    const _h = new Date().getHours();
    const _day = typeof _sk.day === 'boolean' ? _sk.day : (_h >= 6 && _h < 19);
    if (_day) {
      px.rect(40, 4, 44, 8, '#f2cc8f');
      for (const [rx, ry] of [[42, 2], [42, 10], [38, 6], [46, 6], [39, 3], [45, 3], [39, 9], [45, 9]]) px.p(rx, ry, '#e0b45f');
    } else {
      for (let y = 2; y <= 8; y++) for (let x = 39; x <= 45; x++) {
        const dm = Math.hypot(x - 42, y - 5), dc = Math.hypot(x - 40, y - 4.5);
        if (dm <= 3.2 && dc > 2.6) px.p(x, y, '#f2cc8f');
      }
    }
  }
  if (pose === 'read') { /* v1.8.34: 书本体已迁到右侧读书角(drawReadingCorner 段), 姿态层只留低头表情(EMO read=down), 不再往身上糊书 */ }
  else if (pose === 'eat') { // 饭碗+饭粒+热气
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
  } else if (pose === 'doze' || pose === 'sleep') { // Zzz(天体盘已统一画, 不再挂月亮)(v1.8.26)
    if (!drawImg(ctx, 'zzz', 36, 9, 10, 7)) { // 豆包Zzz三连(小→大对角), 未到走程序Z
      drawZ(px, 36, 14, 5); drawZ(px, 40, 10, 4); drawZ(px, 43, 8, 3);
    }
  } else if (pose === 'happy') {
    for (const [cx0, cy0, col] of [[37, 8, '#e2574c'], [40, 5, '#7fb069'], [43, 9, '#8fb8c9'], [45, 5, '#f2cc8f'], [38, 14, '#9b8ec4'], [44, 15, '#e8a598'], [9, 7, '#f2cc8f'], [6, 12, '#7fb069']]) {
      px.p(cx0, cy0, col); px.p(cx0 + 1, cy0, col);
    }
  }
  // 稀有度特效: 珍稀+星光点缀(避开宠物身位带), 传说加头顶光环
  if (gen.rarity.stars >= 2 && stage.key !== 'egg') {
    const srng = mulberry32((getState().petSeed ^ 0x51) | 0);
    for (let n = 0; n < gen.rarity.stars + 1; n++) {
      let sx = 3 + (srng() % (SC_W - 6)); // 整数 rng: 用取模不用乘法
      if (sx >= 16 && sx <= 32) sx = sx < 24 ? 15 - (sx - 16) : 33 + (sx - 32); // 挪出宠物带
      const sy = 2 + (srng() % 9);
      if (sx < 1 || sx > SC_W - 2) continue;
      if (drawImg(ctx, 'twinkle', sx - 2, sy - 2, 5, 5)) continue; // 豆包四角星闪光
      px.p(sx, sy, '#e0b45f');
      px.p(sx - 1, sy, '#f2cc8f'); px.p(sx + 1, sy, '#f2cc8f');
      px.p(sx, sy - 1, '#f2cc8f'); px.p(sx, sy + 1, '#f2cc8f');
    }
  }
  if (gen.rarity.stars >= 3) {
    // 光环悬在头顶上方4行, 只画顶弧+两侧, 避免与呆毛类体型重叠(SSR/UR)
    const hRow = GROUND - bottomRow + headTopRow - 4;
    px.line(23, hRow, 25, hRow, '#e0b45f');
    px.p(21, hRow + 1, '#e0b45f'); px.p(27, hRow + 1, '#e0b45f');
  }
  drawWeather(px); // 天气层最后盖: 雨/雪在道具与特性之上
}

// ---------- 性格库: 每种宠物表情池/小动作/被戳反应都不同, 避免趋同 ----------
const PERSO = {
  slime:  { cn: tl('呆萌', 'Goofy'), faces: ['open', 'wavy', 'closed', 'surprise', 'star'],      bits: ['wobble', 'melt', 'spin'],      poke: ['surprise', 'happy'], words: [tl('咕噜……我在慢慢晃, 不着急。', 'Gurgle… swaying slow, no rush.'), tl('变形成功! 今天的我又是新的形状。', 'New shape today! Ta-da!')] },
  chick:  { cn: tl('活泼', 'Peppy'), faces: ['open', 'happy', 'laugh', 'wink', 'heart'],         bits: ['hop3', 'peck', 'sing'],       poke: ['laugh', 'happy'],  words: [tl('叽叽! 你来啦! 叽叽叽!', 'Peep! You are here! Peep peep!'), tl('啄了一下你的影子, 影子没跑。', 'Pecked your shadow. It stayed!')] },
  cat:    { cn: tl('傲娇', 'Sassy'), faces: ['smug', 'closed', 'wink', 'side', 'cool'],          bits: ['groom', 'flick', 'stare'],    poke: ['angry', 'smug'],   words: [tl('哼, 让你摸了一下, 下不为例。', 'Hmph. One pet. Do not push it.'), tl('才没有在等你, 只是这里晒太阳舒服。', 'Not waiting — the sun is just nice here.')] },
  hamster: { cn: tl('吃货', 'Foodie'), faces: ['open', 'happy', 'wavy', 'surprise', 'heart'],     bits: ['cheek', 'sniff', 'dig'],      poke: ['surprise', 'wavy'], words: [tl('腮帮子鼓鼓的, 都是你的功劳。', 'Cheeks so full — all your doing!'), tl('藏好的零食……先不告诉你放哪了。', 'Snacks hidden… not saying where!')] },
  rabbit: { cn: tl('胆小', 'Shy'), faces: ['open', 'surprise', 'happy', 'wink', 'cry'],        bits: ['eartwitch', 'hop', 'freeze'], poke: ['surprise', 'cry'], words: [tl('耳朵转了一下, 是新任务的声音!', 'Ears swiveled — new task sounds!'), tl('别声张, 我胆子小, 但我会努力。', 'Keep it quiet — shy, but I try hard.')] },
  fox:    { cn: tl('机灵', 'Clever'), faces: ['wink', 'smug', 'happy', 'side', 'star'],           bits: ['sneaky', 'stare', 'tailpounce'], poke: ['smug', 'wink'],  words: [tl('嘿嘿, 我猜你今天要完成任务。', 'Hehe. I knew you would today.'), tl('我的小脑袋转得比你快哦。', 'My little brain outruns yours.')] },
  penguin: { cn: tl('沉稳', 'Steady'), faces: ['closed', 'smug', 'cool', 'open', 'star'],         bits: ['waddle', 'slide', 'stand'],   poke: ['cool', 'smug'],    words: [tl('一步一步, 企鹅从不着急。', 'Step by step. Penguins never rush.'), tl('滑倒了也没关系, 站起来继续走。', 'Slipped? Up, and waddle on.')] },
  dino:   { cn: tl('热血', 'Fiery'), faces: ['open', 'laugh', 'angry', 'wavy', 'star'],          bits: ['stomp', 'charge', 'flex'],    poke: ['angry', 'laugh'],  words: [tl('嗷!! 今天也要全力冲刺!!', 'RAWR! Full sprint today!!'), tl('摔倒是战斗的一部分, 爬起来!', 'Falling is part of battle. Get up!')] },
  frog:   { cn: tl('活泼', 'Peppy'), faces: ['open', 'happy', 'laugh', 'surprise', 'heart'],    bits: ['hop', 'sing', 'freeze'],      poke: ['laugh', 'heart'],  words: [tl('呱呱叫, 是开心的声音。', 'Ribbits are happy sounds!'), tl('雨后的世界适合做新事。', 'After rain — perfect for new things.')] },
  mushroom: { cn: tl('慵懒', 'Sleepy'), faces: ['closed', 'wavy', 'happy', 'open', 'heart'],              bits: ['yawn', 'drowsy', 'wobble'],  poke: ['wavy', 'happy'],  words: [tl('戴上帽子, 今天也是慢慢长的一天。', 'Hat on. Slow-growing day today.'), tl('伞盖下面很凉快, 进来坐会儿?', 'Cool under my cap. Sit a while?')] },
  ghost:  { cn: tl('神秘', 'Mysterious'), faces: ['wavy', 'star', 'surprise', 'happy', 'closed'],     bits: ['sneaky', 'freeze', 'spin'],    poke: ['surprise', 'wavy'], words: [tl('呼呼~ 我从你身后飘过来了。', 'Woo~ I floated up behind you.'), tl('穿模不疼, 你的任务也不疼, 去吧。', 'Floating hurts not. Tasks neither. Go!')] },
  puffer: { cn: tl('慢性子', 'Mellow'), faces: ['open', 'happy', 'wavy', 'closed', 'heart'],      bits: ['sniff', 'yawn', 'content'],    poke: ['surprise', 'closed'], words: [tl('气鼓鼓, 是我保护自己的方式。', 'Puffing up keeps me safe.'), tl('慢一点没关系, 谁也别催我。', 'Slow is fine. Nobody rush me.')] },
  star:   { cn: tl('元气', 'Bouncy'), faces: ['star', 'happy', 'laugh', 'wink', 'heart'],         bits: ['sing', 'spin', 'hop3'],        poke: ['laugh', 'star'],  words: [tl('今天也要闪闪发光呀!', 'Gotta sparkle again today!'), tl('我离天空很近, 离你的任务也不远。', 'Close to the sky — and your tasks.')] },
  cactus: { cn: tl('坚韧', 'Hardy'), faces: ['smug', 'cool', 'closed', 'open', 'star'],          bits: ['stand', 'flex', 'stare'],      poke: ['smug', 'cool'],   words: [tl('很久没浇水也很精神, 这就是韧性。', 'No water, still perky. That is grit!'), tl('抱我可以, 轻一点, 扎。', 'Hugs allowed — gently. Prickly!')] },
  robot:  { cn: tl('可靠', 'Reliable'), faces: ['cool', 'open', 'happy', 'star', 'closed'],         bits: ['juggle', 'flex', 'stand'],     poke: ['cool', 'happy'],  words: [tl('任务输入完成, 执行率由你决定。', 'Task received! You do the rest.'), tl('我的电量 = 你今天完成的进度。', 'My battery = your progress today.')] },
  astronaut: { cn: tl('好奇', 'Curious'), faces: ['star', 'surprise', 'happy', 'open', 'cool'],    bits: ['spin', 'freeze', 'sing'],      poke: ['surprise', 'star'], words: [tl('我的重力 = 你的自律程度。', 'My gravity = your self-control.'), tl('最远的距离, 是还没开始的那一步。', 'The farthest distance: not starting.')] },
  axolotl: { cn: tl('软萌', 'Snuggly'), faces: ['happy', 'open', 'wink', 'heart', 'surprise'],   bits: ['stand', 'cheek', 'sing'],      poke: ['happy', 'heart'], words: [tl('外鳃一鼓一鼓, 就是开心了。', 'My gills wiggle — that means joy!'), tl('慢慢游, 也能到想去的地方。', 'Slow swims reach far places too.')] },
  panda:  { cn: tl('温和', 'Gentle'), faces: ['closed', 'happy', 'cool', 'open', 'heart'],         bits: ['stand', 'cheek', 'drowsy'],    poke: ['happy', 'closed'], words: [tl('竹子只吃最好的那一根。', 'Only the best bamboo, please.'), tl('慢慢抱紧你, 不松手。', 'Slow hug, and never letting go.')] },
  snowman: { cn: tl('冷静', 'Calm'), faces: ['closed', 'cool', 'happy', 'open', 'heart'],       bits: ['stand', 'yawn', 'content'],    poke: ['cool', 'happy'],  words: [tl('外面冷, 里面是甜的。', 'Cold outside, sweet inside.'), tl('我每天融化一点点, 趁现在把事做完。', 'I melt a little daily — do it now!')] },
  fire:   { cn: tl('热情', 'Warm'), faces: ['laugh', 'star', 'open', 'happy', 'surprise'],       bits: ['spin', 'sing', 'hop3'],        poke: ['star', 'laugh'],  words: [tl('动起来, 我就烧得旺。', 'Keep moving and I burn brighter!'), tl('别碰我, 但可以靠近取个暖。', 'No touching — come warm up, though.')] },
  ninja:  { cn: tl('沉默', 'Silent'), faces: ['cool', 'closed', 'side', 'smug', 'open'],          bits: ['sneaky', 'freeze', 'stare'],   poke: ['smug', 'cool'],   words: [tl('嘘... 任务已经被悄悄完成。', 'Shh… the task is quietly done.'), tl('影子的速度, 取决于你的执行力。', 'My shadow runs at your speed.')] },
  capybara: { cn: tl('淡定', 'Zen'), faces: ['closed', 'content', 'happy', 'open', 'heart'],   bits: ['stand', 'drowsy', 'melt'],     poke: ['content', 'happy'], words: [tl('橘子顶在头上, 什么都不急。', 'Yuzu on my head. Nothing rushed.'), tl('大家都喜欢挨着我坐。', 'Everyone likes sitting beside me.')] },
  shiba:    { cn: tl('热情', 'Warm'), faces: ['happy', 'laugh', 'open', 'smug', 'heart'],       bits: ['hop', 'wobble', 'dig'],        poke: ['laugh', 'happy'],  words: [tl('尾巴圈就是一个笑脸。', 'My tail curls into a smile!'), tl('今天也要和你一起冲!', 'Let us charge together today!')] },
};
export function petPersonality(key) { return PERSO[key] || PERSO.slime; }

// 颜文字库: 表情/动作 → 颜文字(通用池按时间窗轮换, 量大管饱)
const MOOD_KAMO = {
  open:     ['(・ω・)', '(•_•)', '(・_・;)'],
  happy:    ['(＾▽＾)', '(ヽ´ω`)', '(＾ω＾)'],
  laugh:    ['(≧▽≦)', '(＾з＾)', tl('(丂^ー^)丂', '(丂^ー^)丂')],
  closed:   ['(－ω－)', '(－_－)zz', '(￣﹃￣)'],
  smug:     ['(￣▽￣)', '(¬_¬)ﾉ', '(￣ω￣)'],
  side:     ['(→_→)', '(¬_¬ )', '(→_←)'],
  surprise: ['(◎_◎;)', '(・O・)', '(O_O;)'],
  angry:    ['(｀Д´)', '(`ω´)', tl('(凸`Д´)凸', '(凸`Д´)凸')],
  cry:      ['(ノД`)', '(；д；)', '(´;ω;`)'],
  heart:    ['(♥ω♥)', '♥(´▽`♥)', '(♥o♥)'],
  star:     ['(★ω★)', '(☆▽☆)', '(★o★)'],
  dizzy:    ['(x_x)', '(@_@;)', tl('(>人<;)', '(>人<;)')],
  cool:     ['(⌐■_■)', '(▼◡▼)'],
  wink:     ['(^_-)☆', '(＾_－)☆', '(´ー`)y~'],
  wavy:     ['(＞﹏＜)', '(ー_ー)!!', '(︶︿︶)'],
  sing:     ['♪(＾▽＾)', '♫(￣ω￣)♪', '♪(≧▽≦)'],
  yawn:     ['( ﾟoﾟ)｡oO', '(ー。ー)Zz'],
  drowsy:   ['(￣ o ￣)zz', '(－o－)zzZ'],
  content:  [tl('(人´ω｀*)', '(人´ω｀*)'), tl('(人´▽`)', '(人´▽`)'), tl('(人ー人)', '(人ー人)')],
  egg:      ['(・_・?)', '(◎_◎?)', '(♡_♡)??'],
};
// 性格签名款: 当前小动作有签名则优先用签名
const BIT_KAMO = {
  wobble: '(〜w〜)', melt: '(-＿-)', spin: tl('(＞人＜;)', '(＞人＜;)'),
  hop3: '(ﾉ≧∀≦)ﾉ', peck: '(▼o▼)', sing: '♪(＾▽＾*)',
  groom: '(=^･ω･^=)', flick: '(=`w´)', stare: '(→_→)',
  cheek: '(●ω●)', sniff: '(・ω・)ノ', dig: '(｀ω´)9',
  eartwitch: '(・ω・)つ', freeze: '(゜ロ゜)', hop: '(ﾉ^_^)ﾉ',
  sneaky: '(¬_¬)ﾉ', tailpounce: '(^-^*)ﾉ',
  waddle: '(－o－)→', slide: '(▼o▼)→', stand: '(⌐■_■)',
  stomp: tl('(▼皿▼)', '(▼皿▼)'), charge: tl('(凸`Д´)凸', '(凸`Д´)凸'), flex: tl('(▼o<)凸', '(▼o<)凸'),
  juggle: '♪(★ω★)♪', paintwave: '(★ω★)ﾉ',
  umbrella: '(人＿人)', snowplay: '(★o★)ノ', kite: '(↑ω↑)~',
};

// 滋养解锁: 活跃天数/累计完成 达到里程碑, 解锁更多小动作和表情(越养越丰富)
export function petUnlockLevel(s) {
  const days = petStage(s).days;
  const done = Object.values(s.taskCompletions || {}).reduce((n, a) => n + a.length, 0);
  return (days >= 7) + (days >= 14) + (days >= 30) + (done >= 50) + (done >= 200);
}
function allowedBits(perso, lvl, hour, wk) {
  const b = [perso.bits[0]];
  if (lvl >= 2) b.push(perso.bits[1]);
  if (lvl >= 4) b.push(perso.bits[2]);
  if (hour >= 6 && hour < 10) b.push('yawn');     // 早晨打哈欠
  if (hour >= 13 && hour < 16) b.push('drowsy');  // 午后犯困
  if (hour >= 20 && hour < 22) b.push('content'); // 晚上满足
  if (hour >= 9 && hour < 19) b.push('read'); // 读书相需在池内(v1.8.34): brainNow 相位回退按此池校验, 缺了会被换掉
  const wb = wk === 'rain' || wk === 'storm' ? 'umbrella' : wk === 'snow' ? 'snowplay' : wk === 'wind' ? 'kite' : wk === 'fog' ? 'sniff' : null;
  if (wb) b.push(wb); // 天气专属动作(v1.8.23): 不设解锁门槛, 天天见
  return b;
}
function allowedFaces(perso, lvl) {
  return perso.faces.slice(0, 2 + (lvl >= 1) + (lvl >= 3) + (lvl >= 5));
}

// 小动作库: 表情+嘴型+点缀+身体位移的组合
function applyBit(id, p, o) {
  const step = Math.floor(p * 10) % 4, on = p < 0.42;
  switch (id) {
    case 'wobble': case 'eartwitch': case 'waddle': if (on) o.ox = [0, -1, 1, -1][step]; o.rot = 0.11 * Math.sin(p * Math.PI * 6); break; // 慢慢晃: 精灵模式也有身姿(v1.8.32)
    case 'hop3': o.dy = p < 0.5 ? [0, -2, 0, -2][Math.floor(p * 8)] : 0; break;
    case 'hop': o.dy = p < 0.12 ? 0 : p < 0.25 ? -2 : p < 0.38 ? -3 : p < 0.5 ? 1 : 0; if (p >= 0.5) o.eyes = 'happy'; break;
    case 'peck': if (on) o.dy = [1, 0, 1, 0][step]; o.eyes = 'side'; break;
    case 'sing': o.eyes = 'closed'; o.mouth = 'whistle'; if (on) o.decor = 'note'; break;
    case 'groom': o.eyes = 'closed'; if (on) o.ox = [1, 0, -1, 0][step]; break;
    case 'flick': if (on) o.ox = [0, 0, 2, -1][step]; o.eyes = 'side'; break;
    case 'stare': o.eyes = p > 0.6 ? 'smug' : 'side'; break;
    case 'lookaround': o.eyes = 'side'; if (on) o.ox = [0, -1, 0, 1][step]; o.rot = 0.07 * Math.sin(p * Math.PI * 4); break; // 被注视: 好奇张望(探头歪身)
    case 'cheek': o.mouth = 'w'; o.eyes = 'closed'; o.ryAdd = 1; break;
    case 'sniff': if (on) o.dy = [0, -1, 0, -1][step]; o.mouth = 'o'; break;
    case 'read': o.eyes = 'down'; o.rot = 0.035 * Math.sin(p * Math.PI * 2); break; // 看书(v1.8.34): 低头+轻微呼吸起伏
    case 'dig': o.eyes = 'side'; if (on) o.dy = [1, 0, 1, 0][step]; break;
    case 'freeze': o.eyes = 'surprise'; if (on) o.decor = 'excl'; break;
    case 'sneaky': o.eyes = 'side'; o.ox = Math.round(Math.sin(p * 6) * 1.4); break;
    case 'tailpounce': o.eyes = 'side'; o.dy = p < 0.15 ? 0 : p < 0.3 ? -2 : p < 0.45 ? -3 : p < 0.6 ? 1 : 0; if (p > 0.62) o.eyes = 'happy'; break;
    case 'slide': o.ox = p < 0.3 ? Math.round(p / 0.3 * 3) : p < 0.4 ? 2 : 0; o.eyes = 'closed'; break;
    case 'stand': o.eyes = 'cool'; break;
    case 'charge': o.eyes = 'angry'; o.ox = [0, -1, -1, 0][step]; if (on) o.decor = 'anger'; break;
    case 'stomp': o.dy = p < 0.2 ? -1 : p < 0.3 ? 1 : p < 0.4 ? -1 : 0; break;
    case 'flex': o.eyes = 'angry'; o.mouth = 'fang'; if (on) o.decor = 'excl'; break;
    case 'juggle': o.eyes = 'star'; if (on) o.decor = step < 2 ? 'note' : 'spark'; break;
    case 'paintwave': o.eyes = 'happy'; if (on) o.decor = 'spark'; break;
    case 'spin': o.ox = Math.round(Math.sin(p * 14) * 2); if (p > 0.72) { o.eyes = 'dizzy'; o.decor = 'spiral'; } break;
    case 'yawn': o.eyes = 'closed'; o.mouth = 'o'; if (on) o.decor = 'zzz'; break;
    case 'drowsy': o.eyes = 'closed'; if (p < 0.5) o.decor = 'zzz'; break;
    case 'content': o.eyes = 'smug'; o.mouth = 'smile'; if (p > 0.5) o.decor = 'heart'; break;
    case 'umbrella': o.eyes = 'closed'; o.mouth = 'smile'; if (on) o.ox = [0, 0, 1, 0][step]; break; // 天气: 躲雨
    case 'snowplay': o.eyes = 'star'; if (on) o.dy = [0, -2, -3, 0][step]; if (on) o.decor = 'spark'; break; // 天气: 堆雪人
    case 'kite': o.eyes = 'up'; if (on) o.ox = [0, 1, 0, -1][step]; break; // 天气: 放风筝
  }
}

// ---------- 点击反应: 按宠物性格给反应(傲娇>_< / 热血嗷 / 胆小T_T) ----------
let pokeUntil = 0, pokeStart = 0;
export function petPoke() {
  const now = performance.now();
  pokeStart = now; pokeUntil = now + 1600;
}
// 日程动作的通用签名颜文字(不分性格, 让链阶段一眼可辨)
const CHAIN_KAMO = {
  stretch: '(ﾉﾟДﾟ)ﾉ', groom: '(人´ω｀*)', hop3: '(ﾉ^_^)ﾉ', sing: '♪(＾▽＾*)',
  content: tl('(人´ω｀*)', '(人´ω｀*)'), yawn: '( ﾟoﾟ)｡oO', drowsy: '(－o－)zz',
};
function idleOpts(pose, seed, bodyKey, lvl) {
  const now = performance.now();
  const o = { dy: 0, ox: 0, eyes: null, mouth: null, decor: null, ryAdd: 0 };
  const perso = petPersonality(bodyKey);
  if (now < pokeUntil) { // 被戳: 先按性格t("诶?", "Huh?")后转情绪, 原地小跳
    const el = now - pokeStart;
    const pm0 = el < 450 ? perso.poke[0] : perso.poke[1];
    o.eyes = pm0;
    o.mouth = el < 450 ? 'o' : perso.poke[1] === 'angry' ? 'fang' : 'smile';
    const pm = pm0;
    o.decor = el < 900 ? (pm === 'heart' ? 'heart' : pm === 'star' ? 'spark' : pm === 'angry' ? 'anger' : null) : null;
    const kp = MOOD_KAMO[pm] || MOOD_KAMO.happy;
    o.kamo = kp[Math.floor(now / 800) % kp.length];
    o.dy = el < 200 ? -2 : el < 400 ? -3 : el < 600 ? -1 : el < 800 ? -2 : 0;
    return o;
  }
  o.dy = Math.floor((now % 3000) / 1500) ? -1 : 0; // 呼吸
  const hour = new Date().getHours();
  const wk = (getState().weather || {}).k || null; // 真实天气(v1.8.23)
  const bits = allowedBits(perso, lvl, hour, wk);
  // 自主日程(v1.8.20): 动作不再纯随机, 由日程链决定(困了睡→醒→玩)。被注视优先于日程。
  const watched = brainWatched();
  if (!BIT_DEMO && watched >= 0) {
    if (watched < 4000) { // 好奇张望
      applyBit('lookaround', (now % 4200) / 4200, o);
      o.kamo = '(¬_¬ )?';
    } else { // 被盯久了: 得意表演招牌动作
      const b0 = bits[0];
      const p = ((now + seed * 631) % 6200) / 6200;
      applyBit(b0, p, o);
      o.bit = b0; o.bitPh = Math.floor(p * 10) % 4;
      if (BIT_KAMO[b0]) o.kamo = BIT_KAMO[b0];
      else o.kamo = tl('(¬‿¬)', '(¬‿¬)');
    }
    if (!o.eyes) o.eyes = 'happy';
    return o;
  }
  const bState = brainToday(getState());
  const schedBits = bits.concat(['stretch', 'groom', 'hop3', 'sing', 'content', 'yawn', 'drowsy', 'lookaround']); // 日程可用池: 基础动作全物种通用, 性格招牌动作优先
  const brain = brainNow(bState, hour, schedBits, wk);
  if (!BIT_DEMO && brain.sleep) { // 日程强制入睡(深夜): 安静不打扰
    o.eyes = 'closed'; o.kamo = '(－ω－) zzZ';
    return o;
  }
  const win = Math.floor((now + seed * 631) / 6200); // 每 6.2 秒换一个动作, 种子决定顺序
  let bit, active, p;
  let fromChain = false;
  if (BIT_DEMO) { bit = BIT_DEMO; active = true; p = ((now + seed * 631) % 6200) / 6200; }
  else if (brain.phaseBit && brain.phaseBit !== 'sleep') { // 日程阶段动作(链内自带节奏, 无纯待机空窗)
    bit = brain.phaseBit; active = true; fromChain = true;
    const dur = (BRAIN_PHASE_DUR[bit] || 7000);
    p = (brain.elapsed % dur) / dur;
  } else {
    bit = bits[(win + seed) % bits.length];
    active = (win + seed) % 4 !== 3; // 每4窗留1窗纯待机
    p = ((now + seed * 631) % 6200) / 6200;
  }
  if (active) { applyBit(bit, p, o); o.bit = bit; o.bitPh = BIT_PH !== '' ? Number(BIT_PH) % 4 : Math.floor(p * 10) % 4; }
  if (!o.eyes) { // 性格脸: 只在睁眼类姿态下替换, 偶尔眨眼
    const faces = allowedFaces(perso, lvl);
    const em0 = EMO[pose] || 'open';
    if (em0 === 'open' || em0 === 'happy') o.eyes = faces[(win * 7 + seed) % faces.length];
    else if (em0 === 'down') o.eyes = (win + seed) % 6 === 0 ? 'up' : 'down';
  }
  if (!o.eyes && (win + seed) % 5 === 0) { const bp = ((now + seed * 313) % 4200) / 4200; if (bp < 0.04) o.eyes = 'closed'; }
  // 颜文字: 动作签名优先, 否则按当前表情取通用池(窗内轮换)
  if (active && BIT_KAMO[bit] && bits.indexOf(bit) >= 0) o.kamo = BIT_KAMO[bit]; // 签名颜文字只配本性格动作; 日程通用动作走表情池
  else if (active && fromChain && CHAIN_KAMO[bit]) o.kamo = CHAIN_KAMO[bit]; // 日程动作的通用签名(让「在做事」看得见)
  else {
    const mood = o.eyes && MOOD_KAMO[o.eyes] ? o.eyes : (EMO[pose] && MOOD_KAMO[EMO[pose]] ? EMO[pose] : 'open');
    const kp = MOOD_KAMO[mood];
    o.kamo = kp[(win + seed) % kp.length];
  }
  return o;
}

// 蛋壳: 花色由种子决定(人手一只不重样); 裂缝随天数加深: 第1天完整/第2天小裂/第3天大裂/第4天破壳
export const EGG_TONES = [
  { cn: tl('奶油白', 'Cream White'), c: '#faf4e6' }, { cn: tl('麦浪', 'Wheat Wave'), c: '#f0d69b' }, { cn: tl('豆沙粉', 'Blush Pink'), c: '#f3c2ae' },
  { cn: tl('苔青', 'Moss Green'), c: '#cde3b2' }, { cn: tl('雾蓝', 'Mist Blue'), c: '#b9d7ec' }, { cn: tl('丁香紫', 'Lilac Haze'), c: '#dcc3ee' },
];
export const EGG_PATTERNS = [tl('素净', 'Plain'), tl('斑点', 'Spots'), tl('横带', 'Stripes'), tl('锯齿', 'Zigzag'), tl('雀斑', 'Freckles'), tl('菱格', 'Argyle'), tl('星印', 'Starlight'), tl('底晕', 'Glow')];
export function eggShell(s = getState(), stage = petStage(s)) {
  const k = s.petSeed | 0;
  const d = stage && stage.key === 'egg' ? (stage.days || 0) : 0;
  return {
    tone: EGG_TONES[((k >>> 8) % EGG_TONES.length + EGG_TONES.length) % EGG_TONES.length].c,
    pattern: ((k >>> 4) % EGG_PATTERNS.length + EGG_PATTERNS.length) % EGG_PATTERNS.length,
    crack: d >= 3 ? 2 : d >= 2 ? 1 : 0, // 0完整 1小裂 2大裂
  };
}
export function drawEgg(px, pal, ox = 0, sh = null) {
  const tone = sh ? sh.tone : '#faf4e6';
  const inE = (x, y) => { const dx = (x - 12) / 5.4, dy = (y - 14) / 7.2; return dx * dx + dy * dy <= 1; };
  for (let y = 8; y <= 20; y++)
    for (let x = 7; x <= 17; x++)
      if (inE(x, y)) px.p(x + ox, y, tone);
  const dk = pal.dark, bd = pal.body;
  switch (sh ? sh.pattern : 1) {
    case 0: break; // 素净
    case 1: // 斑点
      for (const [sx, sy] of [[10, 11], [14, 12], [9, 15], [14, 17], [11, 19]])
        if (inE(sx, sy)) px.p(sx + ox, sy, dk);
      break;
    case 2: // 横带
      for (let x = 7; x <= 17; x++) { if (inE(x, 12)) px.p(x + ox, 12, bd); if (inE(x, 16)) px.p(x + ox, 16, bd); }
      break;
    case 3: // 锯齿
      for (let y = 11; y <= 17; y++) { const zx = (y % 2) ? 10 : 14; for (let d = -1; d <= 1; d++) if (inE(zx + d, y)) px.p(zx + d + ox, y, dk); }
      break;
    case 4: // 雀斑
      for (const [sx, sy] of [[9, 12], [11, 10], [13, 14], [15, 12], [10, 17], [14, 16], [12, 19]])
        if (inE(sx, sy)) px.p(sx + ox, sy, '#b8a888');
      break;
    case 5: // 菱格
      for (const [cx, cy] of [[10, 11], [14, 15]])
        for (const [ax, ay] of [[0, -1], [0, 1], [-1, 0], [1, 0], [0, 0]])
          if (inE(cx + ax, cy + ay)) px.p(cx + ax + ox, cy + ay, bd);
      break;
    case 6: // 星印
      for (const [cx, cy] of [[10, 12], [14, 16]])
        for (const [ax, ay] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]])
          if (inE(cx + ax, cy + ay)) px.p(cx + ax + ox, cy + ay, dk);
      break;
    case 7: // 底晕
      for (let y = 15; y <= 20; y++) for (let x = 7; x <= 17; x++) if (inE(x, y)) px.p(x + ox, y, pal.light);
      break;
  }
  // 裂缝随天数: 0=完整无裂 1=头顶小裂 2=大裂缝
  const ck = sh ? sh.crack : 1;
  if (ck === 1) { px.line(12 + ox, 10, 13 + ox, 12, OUTLINE); px.line(13 + ox, 12, 12 + ox, 13, OUTLINE); }
  else if (ck === 2) { px.line(13 + ox, 10, 12 + ox, 12, OUTLINE); px.line(12 + ox, 12, 14 + ox, 14, OUTLINE); px.line(14 + ox, 14, 13 + ox, 16, OUTLINE); px.line(12 + ox, 12, 10 + ox, 13, OUTLINE); px.line(14 + ox, 14, 15 + ox, 15, OUTLINE); }
  px.p(11 + ox, 16, pal.body); // 隐约透出体色
}

let petKamoEl = null, petLastKamo = '', kamoSlotIdx = -1, kamoBubbleOn = false;
// 属性气泡(v1.8.36 用户定案): top1属性icon↑ 周期性在头顶冒出, 替代贴脸配件(红条事故根因); 优先级 对话气泡>属性气泡>颜文字
let petAttrEl = null, attrSlotIdx = -1, attrCyc = -1;
const ATTR_DEMO = typeof location !== 'undefined' && location.search.includes('attrdemo');
// 头周浮动位: 0头顶 1左上角 2右上角 3左中 4右中(舞台144宽; 宠物身体带 x51-93)
const KAMO_SLOTS = [{ y: -4, c: 1 }, { y: 0 }, { y: 0, r: 1 }, { y: 22 }, { y: 22, r: 1 }];
function placeKamo(pose, bodyKey) {
  const el = petKamoEl, w = el.offsetWidth || 60;
  const k = ((el.parentElement && el.parentElement.clientWidth) || 192) / 192; // 舞台缩放比例(v1.8.18)
  const band = 144 * k, band2 = w > 50 * k; // 槽位带随舞台等比
  const rightBusy = ['sun','doze','sleep','zen','read','paint'].includes(pose); // 右半场: 太阳/月亮/香炉/书架/画架
  let idxs = [0, 1, 2, 3, 4];
  if (rightBusy) idxs = idxs.filter(i => i !== 2 && i !== 4);
  if (band2) idxs = idxs.filter(i => i !== 3 && i !== 4); // 两侧只放得下短款
  if (bodyKey === 'rabbit') idxs = idxs.filter(i => i !== 1 && i !== 2); // 兔耳尖占顶角
  if (kamoBubbleOn) idxs = idxs.filter(i => i !== 0 && i !== 1 && i !== 2); // 台词气泡占顶带
  idxs = idxs.filter(i => i !== kamoSlotIdx && i !== attrSlotIdx);
  if (!idxs.length) { el.hidden = true; kamoSlotIdx = -1; return; } // 挤不下就暂避, 下次换表情回来
  const pick = idxs[Math.random() * idxs.length | 0], s = KAMO_SLOTS[pick];
  el.hidden = false;
  el.style.left = (s.c ? ((band - w) / 2 | 0) : (s.r ? band - w : 0)) + 'px';
  el.style.top = (s.y * k) + 'px';
  kamoSlotIdx = pick;
}

// 属性气泡: 45s周期冒出4.5s, top1属性 icon+↑(属性色); ?attrdemo=1 常驻(仅QA)
function attrBubble(pose, bodyKey) {
  if (!petAttrEl && petKamoEl) petAttrEl = petKamoEl.parentElement.querySelector('.pet-attr');
  if (!petAttrEl) return;
  const s0 = getState();
  const top = topAttrs(s0)[0];
  const def = top && ATTRIBUTES.find(a => a.key === top.key);
  const on = !kamoBubbleOn && petStage(s0).key !== 'egg' && def && top.v >= 4 && (ATTR_DEMO || (Date.now() % 45000) < 4500);
  if (!on) { if (!petAttrEl.hidden) { petAttrEl.hidden = true; attrSlotIdx = -1; } return; }
  const el = petAttrEl;
  const k = ((el.parentElement && el.parentElement.clientWidth) || 192) / 192;
  const band = 144 * k, w = el.offsetWidth || 46;
  let idxs = [0, 1, 2, 3, 4];
  if (['sun', 'doze', 'sleep', 'zen', 'read', 'paint'].includes(pose)) idxs = idxs.filter(i => i !== 2 && i !== 4); // 右侧姿态道具带
  if (bodyKey === 'rabbit') idxs = idxs.filter(i => i !== 1 && i !== 2); // 兔耳尖占顶角
  idxs = idxs.filter(i => i !== kamoSlotIdx);
  if (!idxs.length) { el.hidden = true; attrSlotIdx = -1; return; }
  attrSlotIdx = idxs[0]; // 固定偏好: 头顶(0)
  const s = KAMO_SLOTS[attrSlotIdx];
  const cyc = Math.floor(Date.now() / 45000);
  if (attrCyc !== cyc || el.getAttribute('data-attr') !== top.key) {
    el.textContent = def.icon + '\u2191';
    el.style.color = def.color;
    el.setAttribute('data-attr', top.key);
    attrCyc = cyc;
    el.hidden = false;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  el.hidden = false;
  let left;
  if (s.c) { // 对准宠物画布中心(槽位带中心偏左, 视觉会挂在宠物左上; v1.8.36 QA定案)
    const cv = el.parentElement && el.parentElement.querySelector('#petCanvas');
    if (cv) {
      const er = el.parentElement.getBoundingClientRect(), cr = cv.getBoundingClientRect();
      left = Math.round(cr.left - er.left + cr.width / 2 - w / 2);
    } else left = (band - w) / 2 | 0;
  } else if (s.r) left = band - w;
  else left = 0;
  left = Math.max(2, Math.min(left, ((el.parentElement && el.parentElement.clientWidth) || 192) - w - 2));
  el.style.left = left + 'px';
  el.style.top = (s.y * k) + 'px';
}
function applyKamo(kamo, pose, bodyKey) {
  if (!petKamoEl) return;
  const bub = petKamoEl.parentElement.querySelector('.pet-bubble');
  kamoBubbleOn = !!(bub && !bub.hidden);
  attrBubble(pose, bodyKey);
  if (kamo && kamo !== petLastKamo) {
    petLastKamo = kamo; petKamoEl.textContent = kamo;
    placeKamo(pose, bodyKey);
    if (!petKamoEl.hidden) { petKamoEl.classList.remove('pop'); void petKamoEl.offsetWidth; petKamoEl.classList.add('pop'); }
  } else if (kamo && kamoBubbleOn && kamoSlotIdx <= 2 && kamoSlotIdx >= 0) { // 气泡弹出, 顶带颜文字让位
    placeKamo(pose, bodyKey);
  }
  if (!kamo) petKamoEl.hidden = true;
}

// ---------- 孵化瞬间(一次性叙事: 晃蛋→裂缝崩开→幼体弹出+铃声; 错过不重播) ----------
let hatchT0 = 0, demoHatchDone = false;
const HATCH_DUR = 4400;     // 动画时长 ms
const HATCH_DEBRIS = 9000;  // 蛋壳残片保留到
const HATCH_DEMO = typeof location !== 'undefined' && /[?&]hatchdemo/.test(location.search);
const BIT_DEMO = (typeof location !== 'undefined' && (location.search.match(/[?&]bitdemo=([a-z]+)/) || [])[1]) || '';
const BIT_PH = (typeof location !== 'undefined' && (location.search.match(/[?&]bitph=(\d)/) || [])[1]) || '';

// 动作道具(画在场景层 x36..46, 绝不与宠物身位带 x16..35 重叠)
function drawProp(px, id, ph) {
  const P = '#f6f1e0', WOOD = '#a98467', METAL = '#8a8a8a';
  if (id === 'dig') { // 小铲+土堆(铲随宠物俯仰起落)
    const sy = [1, -1, 1, -1][ph];
    px.rect(37, 20 + sy, 40, 22 + sy, METAL); px.p(38, 23 + sy, METAL); px.p(39, 23 + sy, METAL);
    px.line(38, 19 + sy, 38, 14 + sy, WOOD); px.p(37, 13 + sy, WOOD); px.p(39, 13 + sy, WOOD);
    px.rect(41, 22, 46, 24, '#b08b5e'); px.p(42, 21, '#b08b5e'); px.p(44, 21, '#b08b5e'); px.p(46, 21, '#b08b5e');
    px.p(43, 23, '#8f6f49'); px.p(45, 22, '#8f6f49');
    if (ph === 0 || ph === 2) { px.p(39, 20, '#8f6f49'); px.p(45, 20, '#b08b5e'); } // 铲到时溅起土粒
  } else if (id === 'sing') { // 立式麦克风(大头带声孔格栅+八分音符, 防误认信箱)(v1.8.26)
    px.rect(39, 24, 44, 24, METAL); px.p(41, 24, METAL); px.line(41, 23, 41, 17, METAL);
    px.rect(39, 12, 43, 16, '#555a63');
    px.p(40, 13, '#9aa0ab'); px.p(42, 13, '#9aa0ab'); px.p(40, 15, '#7f8894'); px.p(42, 15, '#9aa0ab'); px.p(41, 14, '#9aa0ab');
    const nx = 36 + ph; // 八分音符: 2x2 符头+符干(绿)
    px.rect(nx, 20, nx + 1, 21, '#7fb069'); px.line(nx + 1, 20, nx + 1, 17, '#7fb069');
    const mx = 44 - ph; // 第二音符(红, 反相)
    px.rect(mx, 19, mx + 1, 20, '#e2574c'); px.line(mx, 19, mx, 16, '#e2574c');
  } else if (id === 'juggle') { // 杂耍球按相位轮换三个槽位+地上两只; 练成后(+s.petSkill.juggleDone)四个空中球
    const cols = ['#e2574c', '#f2cc8f', '#8fb8c9'], hi = ['#f0837a', '#f8e3b5', '#bcd8e3'];
    const slots = [[37, 11], [41, 8], [45, 11]];
    if (((getState().petSkill) || {}).juggleDone) slots.push([41, 13]);
    for (let i = 0; i < slots.length; i++) { const c = (i + ph) % 3, s = slots[i]; px.rect(s[0], s[1], s[0] + 1, s[1] + 1, cols[c]); px.p(s[0], s[1], hi[c]); }
    if (!(((getState().petSkill) || {}).juggleDone)) { px.rect(39, 23, 40, 24, '#e2574c'); px.rect(43, 23, 44, 24, '#f2cc8f'); }
  } else if (id === 'flex') { // 壶铃(举过头顶停两拍再放下)
    const sy = [0, -3, -3, 0][ph];
    px.line(40, 18 + sy, 44, 18 + sy, METAL); px.p(40, 19 + sy, METAL); px.p(44, 19 + sy, METAL);
    px.rect(39, 19 + sy, 45, 23 + sy, '#5b6b8a'); px.rect(41, 21 + sy, 42, 22 + sy, '#7f92b5');
  } else if (id === 'spin') { // 呼啦圈(与宠物身体左右反相摆动)
    const dx = [0, 1, 0, -1][ph];
    for (let y = 13; y <= 23; y++) for (let x = 36; x <= 46; x++) {
      const d = Math.hypot((x - 40.5 - dx) / 4.5, (y - 18) / 5.2);
      if (d > 0.72 && d <= 1.02) px.p(x, y, '#e2574c');
    }
    px.p(40 + dx, 13, '#f0837a');
  } else if (id === 'slide') { // 滑板(板身前后滑+轮辐转动)
    const dx = [-1, 0, 1, 0][ph], w1 = ph % 2, w2 = (ph + 1) % 2;
    px.rect(37 + dx, 22, 45 + dx, 22, '#e2574c'); px.p(36 + dx, 21, '#e2574c'); px.p(46 + dx, 21, '#e2574c');
    px.p(39 + dx, 23, OUTLINE); px.p(39 + dx, 24, OUTLINE); px.p(43 + dx, 23, OUTLINE); px.p(43 + dx, 24, OUTLINE);
    px.p(39 + dx, 23 + w1, '#9aa0ab'); px.p(43 + dx, 23 + w2, '#9aa0ab');
  } else if (id === 'peck') { // 谷粒堆被宠物逐帧啄少再循环(啄下的瞬间少一撮)
    const grains = [[38, 24], [40, 24], [42, 24], [44, 24], [39, 23], [41, 23], [43, 23], [40, 22], [42, 22], [41, 21]];
    const n = [10, 8, 6, 4][ph];
    for (let i = 0; i < n; i++) px.p(grains[i][0], grains[i][1], '#e0b45f');
  } else if (id === 'groom') { // 手持小圆镜(镜面高光滑动)
    px.rect(41, 18, 42, 24, WOOD); px.p(40, 24, WOOD); px.p(43, 24, WOOD); // 手柄+底座
    for (let y = 11; y <= 17; y++) for (let x = 38; x <= 45; x++) {
      const d = Math.hypot(x - 41.5, y - 14);
      if (d <= 2.4) px.p(x, y, '#bcd8e3');
      else if (d <= 3.1) px.p(x, y, OUTLINE);
    }
    const dx = [0, 0, 1, -1][ph];
    px.line(40 + dx, 15, 42 + dx, 12, '#ffffff');
  } else if (id === 'cheek') { // 泡泡上浮循环(相位+序号错开)
    for (let i = 0; i < 3; i++) {
      const t = (ph + i) % 4, bx = [39, 44, 42][i], by = [12, 9, 17][i] - t;
      for (let y = by - 3; y <= by + 3; y++) for (let x = bx - 3; x <= bx + 3; x++) {
        const d = Math.hypot(x - bx, y - by);
        if (d > 1.5 && d <= 2.5) px.p(x, y, '#8fb8c9');
      }
      px.p(bx - 1, by - 1, '#ffffff');
    }
  } else if (id === 'paintwave') { // 调色板+画笔(笔刷来回扫)
    for (let y = 18; y <= 24; y++) for (let x = 38; x <= 45; x++) {
      const d = Math.hypot((x - 41.5) / 3.4, (y - 21) / 2.6);
      if (d <= 0.78) px.p(x, y, P);
      else if (d <= 1) px.p(x, y, '#c9c4b8');
    }
    px.p(39, 20, '#e2574c'); px.p(43, 19, '#7fb069'); px.p(40, 23, '#8fb8c9'); px.p(43, 23, '#f2cc8f');
    const dx = [0, 1, 0, -1][ph], dy = [0, -1, 0, 0][ph];
    px.line(44 + dx, 14 + dy, 42 + dx, 16 + dy, WOOD); px.rect(41 + dx, 16 + dy, 42 + dx, 18, '#555a63'); // 笔搭在调色板边缘
  } else if (id === 'umbrella') { // 小雨伞: 圆盖+弯柄立地(v1.8.23)
    const bob = [0, -1, 0, 0][ph];
    px.rect(40, 17 + bob, 42, 17 + bob, '#8fb8c9');
    px.rect(38, 18 + bob, 44, 18 + bob, '#8fb8c9');
    px.p(39, 19 + bob, '#6f93a8'); px.p(41, 19 + bob, '#6f93a8'); px.p(43, 19 + bob, '#6f93a8'); // 盖缘波浪
    px.line(41, 19, 41, 24, WOOD); px.p(40, 24, WOOD); // 柄立地+钩
  } else if (id === 'snowplay' || id === 'snowman') { // 迷你雪人: 三段叠塔连通+围巾连节
    px.rect(41, 14, 43, 16, '#f4f7fb'); // 头
    px.p(41, 15, '#3c4450'); px.p(43, 15, '#3c4450'); px.p(44, 15, '#e08a3c'); // 眼+胡萝卜鼻
    px.rect(40, 17, 44, 17, '#c9564e'); // 围巾(头身连接处)
    px.rect(40, 18, 44, 21, '#f4f7fb'); // 身
    px.p(42, 19, '#8f6f49'); px.p(42, 20, '#8f6f49'); // 扣子
    px.rect(39, 22, 45, 24, '#f4f7fb'); // 底座坐地
    px.line(39, 19, 37, 18, WOOD); // 树枝手臂搭在身侧
  } else if (id === 'kite') { // 风筝: 大菱形+十字骨架+长波浪尾落地(飘动时线不动)
    const kx = [0, 1, 0, -1][ph];
    px.p(41 + kx, 6, '#e2574c');
    px.rect(40 + kx, 7, 42 + kx, 7, '#e2574c');
    px.rect(39 + kx, 8, 43 + kx, 8, '#e2574c');
    px.rect(38 + kx, 9, 44 + kx, 9, '#e2574c');
    px.rect(39 + kx, 10, 43 + kx, 10, '#e2574c');
    px.rect(40 + kx, 11, 42 + kx, 11, '#e2574c');
    px.p(41 + kx, 12, '#e2574c');
    px.line(41, 6, 41, 12, '#f2cc8f'); px.line(38, 9, 44, 9, '#f2cc8f'); // 十字骨架(贴菱形中线)
    px.line(41, 12, 43, 15, '#8a8a8a'); px.line(43, 15, 41, 18, '#8a8a8a'); px.line(41, 18, 43, 21, '#8a8a8a'); px.line(43, 21, 42, 24, '#8a8a8a'); // 波浪尾落地
    px.p(42, 14, '#7fb069'); px.p(42, 20, '#7fb069'); // 飘带结贴线
  } else if (id === 'balloon') { // 红气球: 圆身+结+绳落地
    px.rect(41, 12, 43, 12, '#c9564e');
    px.rect(40, 13, 44, 17, '#c9564e');
    px.rect(41, 18, 43, 18, '#c9564e');
    px.p(41, 14, '#e8a598'); // 高光
    px.p(42, 19, '#8f4a44'); px.line(42, 19, 42, 24, '#8a8a8a'); // 结+绳
  } else return false;
  return true;
}
const inHatchNow = () => hatchT0 && performance.now() - hatchT0 < HATCH_DEBRIS;
function eggHalf(px, sh, side, dx, dy) { // 蛋壳崩开两半: side -1左 +1右, 分界线锯齿
  for (let y = 8; y <= 20; y++) for (let x = 7; x <= 17; x++) {
    const ddx = (x - 12) / 5.4, ddy = (y - 14) / 7.2;
    if (ddx * ddx + ddy * ddy > 1) continue;
    if ((side < 0) !== (x <= 12 + ((y % 3) - 1))) continue;
    px.p(x + dx, y + dy, sh.tone);
  }
}
let actx = null;
function hTone(t, f0, f1, dur, type, vol) {
  const osc = actx.createOscillator(), g = actx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  if (f1 > 0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g); g.connect(actx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function hNoise(t, dur, vol) {
  const buf = actx.createBuffer(1, Math.max(1, Math.floor(actx.sampleRate * dur)), actx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length);
  const src = actx.createBufferSource(); src.buffer = buf;
  const g = actx.createGain(); g.gain.value = vol;
  src.connect(g); g.connect(actx.destination); src.start(t);
}
function hChime(t) { [660, 880, 990, 1319].forEach((f, i) => hTone(t + i * 0.12, f, 0, 0.34, 'triangle', 0.15)); hNoise(t + 0.34, 0.3, 0.05); }
function playHatchSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') { // 浏览器禁自动播放: 首次交互补一声破壳铃
      document.addEventListener('pointerdown', () => { actx.resume().then(() => hChime(actx.currentTime + 0.05)); }, { once: true });
      return;
    }
    const t0 = actx.currentTime + 0.15;
    hTone(t0, 200, 70, 0.09, 'square', 0.08); hNoise(t0, 0.1, 0.09);           // 晃动初裂
    hTone(t0 + 0.55, 190, 60, 0.1, 'square', 0.1); hNoise(t0 + 0.55, 0.12, 0.12); // 二次裂纹
    hTone(t0 + 1.5, 240, 40, 0.16, 'square', 0.16); hNoise(t0 + 1.5, 0.22, 0.2);  // 崩开
    hChime(t0 + 2.15);                                                            // 新生
  } catch (e) { /* 音频不可用静默 */ }
}

// 豆包精灵渲染分支(v1.8.0): 有图用图, 无图/加载失败回退程序化
const _sprCache = {};
function sprImg(key) {
  if (!(key in _sprCache)) {
    const url = PET_SPR[key];
    if (!url) return null; // 物种模块还没到: 本帧走程序化像素兜底(不缓存空, 到了自动换精灵)
    const im = new Image();
    im.src = url;
    _sprCache[key] = im;
  }
  const im = _sprCache[key];
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}
function drawSpr(ctx, key, cx, bottomRow, w, ox, dy, xf) {
  const im = sprImg(key);
  if (!im) return false;
  ctx.imageSmoothingEnabled = false;
  const x = Math.round(cx - w / 2 + (ox || 0)), y = Math.round(bottomRow + 1 - w + (dy || 0));
  if (xf && (xf.rot || xf.flip)) { // v1.8.32 身姿: 以脚底为轴倾斜/镜像(正面精灵左右镜像=转身感)
    ctx.save();
    ctx.translate(x + w / 2, y + w);
    ctx.rotate(xf.rot || 0);
    if (xf.flip) ctx.scale(-1, 1);
    ctx.drawImage(im, -w / 2, -w, w, w);
    ctx.restore();
  } else ctx.drawImage(im, x, y, w, w);
  return true;
}
// 非正方形贴图(地面砖/草窝/zzz等 v3 场景件): 按网格坐标任意宽高落位
function drawImg(ctx, key, x, y, w, h) {
  const im = sprImg(key);
  if (!im) return false;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, x, y, w, h);
  return true;
}
// v1.8.35: drawImage 不进 Px.m 占用图 → 贴边元素(INT光环按topRow)在精灵上脱靶。按贴图alpha提取每列最顶不透明行, 写入占用图(每贴图缓存一次)
const _sprProf = {};
function regSpr(px, key, cx, bottomRow, w, ox, dy) {
  const im = sprImg(key);
  if (!im) return;
  let prof = _sprProf[key];
  if (!prof) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, 128, 128).data;
    prof = new Int16Array(128).fill(-1);
    for (let py = 0; py < 128; py++)
      for (let px0 = 0; px0 < 128; px0++)
        if (d[(py * 128 + px0) * 4 + 3] > 40 && prof[px0] < 0) prof[px0] = py;
    _sprProf[key] = prof;
  }
  const x0 = Math.round(cx - w / 2 + (ox || 0)), y0 = Math.round(bottomRow + 1 - w + (dy || 0));
  for (let gx = 0; gx < w; gx++) {
    const a = Math.floor(gx * 128 / w), b = Math.min(127, Math.floor((gx + 1) * 128 / w) - 1);
    let t = 999;
    for (let q = a; q <= b; q++) if (prof[q] >= 0 && prof[q] < t) t = prof[q];
    if (t < 999) px.m.add(((y0 + Math.floor(t * w / 128)) << 6) | (x0 + gx));
  }
}
const EGG_TK = { '#faf4e6': 'cream', '#f0d69b': 'wheat', '#f3c2ae': 'bean', '#cde3b2': 'moss', '#b9d7ec': 'fog', '#dcc3ee': 'lilac' }; // 蛋色→豆包专属蛋图后缀(v1.8.19起有真图)
// ---------- 人手一只的精灵变体: 蛋=色调+花纹烘焙进图(剪影裁剪); 宠物=调色板色相轻染 ----------
const _varCache = {};
function _hexRGB(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function _mix(a, b, t) { const A = _hexRGB(a), B = _hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function _drawVar(ctx, src, cx, bottomRow, w, ox, dy, xf) { // 与 drawSpr 同几何, 画已烘焙的变体表
  ctx.imageSmoothingEnabled = false;
  const x = Math.round(cx - w / 2 + (ox || 0)), y = Math.round(bottomRow + 1 - w + (dy || 0));
  if (xf && (xf.rot || xf.flip)) {
    ctx.save();
    ctx.translate(x + w / 2, y + w);
    ctx.rotate(xf.rot || 0);
    if (xf.flip) ctx.scale(-1, 1);
    ctx.drawImage(src, -w / 2, -w, w, w);
    ctx.restore();
  } else ctx.drawImage(src, x, y, w, w);
}
export function tintSprite(key, pal, fb) { // 名带调色板的宠物, 精灵也要看得出色调: 'color'混合把色相拉向调色板, 保留明暗与剪影(fb=图未到时替代键, 如青年图用成年图)
  const im = sprImg(key) || (fb ? sprImg(fb) : null);
  const pi = PALETTES.indexOf(pal);
  if (!im || pi < 0) return null;
  const ck = 'tint|' + (sprImg(key) ? key : fb) + '|' + pi;
  if (ck in _varCache) return _varCache[ck];
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'color';
  g.globalAlpha = 0.36;
  g.fillStyle = pal.body;
  g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'soft-light'; // 明度再拉开: 浅色调提亮、深色调压暗(同色相调色板不再撞色)
  g.globalAlpha = 0.55;
  g.fillRect(0, 0, 128, 128);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-in'; // 保留原剪影透明区
  g.drawImage(im, 0, 0);
  _varCache[ck] = c;
  return c;
}
export function eggVariant(sh) { // 蛋按种子只区分色调(6色): 用户定案——24px下花纹看不出, 靠颜色区分
  const im = sprImg('egg_pet');
  if (!im) return null;
  const ck = 'egg|' + sh.tone;
  if (ck in _varCache) return _varCache[ck];
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  // 逐像素把底奶油色按通道比例映射到目标蛋色(保留明暗与剪影)
  const tb = _hexRGB('#faf4e6'), tt = _hexRGB(sh.tone);
  const idat = g.getImageData(0, 0, 128, 128), d8 = idat.data;
  for (let i = 0; i < d8.length; i += 4) {
    if (!d8[i + 3]) continue;
    d8[i] = Math.min(255, Math.round(d8[i] * tt[0] / tb[0]));
    d8[i + 1] = Math.min(255, Math.round(d8[i + 1] * tt[1] / tb[1]));
    d8[i + 2] = Math.min(255, Math.round(d8[i + 2] * tt[2] / tb[2]));
  }
  g.putImageData(idat, 0, 0);
  _varCache[ck] = c;
  return c;
}
function overlayCrack(px, crack, ox) { // 蛋壳精灵上的裂缝: 8向连续折线, 与蛋同步晃动(ox)
  if (!crack) return;
  const col = '#5b4436';
  // 主裂纹: 锯齿轮连续折线, 每像素都与上一个相邻(不断口)
  const main = [[11, 9], [12, 10], [11, 11], [12, 12], [11, 13]];
  for (const [x, y] of main.slice(0, crack >= 2 ? 5 : 3)) px.p(x + (ox || 0), y, col);
  if (crack >= 2) { // 支叉: 从主裂纹节点接出, 同样保持连续
    px.p(13 + (ox || 0), 9, col); px.p(14 + (ox || 0), 9, col);   // 右上支(与12,10斜接)
    px.p(10 + (ox || 0), 12, col); px.p(10 + (ox || 0), 13, col); // 左下支(与11,11斜接)
  }
}
export function renderPet(canvas, poseOverride) {
  const s = getState();
  const gen = petGenome();
  const stage = petStage(s);
  ensureSpr(gen.body.key); ensureSpr('_egg'); // 只拉当前物种+蛋(约7KB), 其余物种不占首屏
  let pose = poseOverride || petPose(s);
  const _bh_wk = (getState().weather || {}).k || null;
  // v1.8.34: 主人今日主任务是学习 → 传 learn 让白天日程插一条读书链(宠物陪你自习)
  const _dc = (s.daily && s.daily.date === todayKey() && s.daily.cats) || {};
  let _lt = null, _lm = 0; for (const [_ck, _cn] of Object.entries(_dc)) if (_cn > _lm) { _lm = _cn; _lt = _ck; }
  const _bh = brainNow(brainToday(getState()), new Date().getHours(), allowedBits(petPersonality(petGenome().body.key), 0, new Date().getHours(), _bh_wk), _bh_wk, _lt === 'learning');
  const act = brainAct(s, performance.now(), new Date().getHours(), stage.key === 'egg', _bh.phaseBit); // 走动/入场/开箱/召唤 + 猫节奏(v1.8.33)
  if (act.pose && performance.now() < act.poseUntil) pose = act.pose; // 完成任务召唤: 欢呼姿态优先
  if (!poseOverride && _bh.pose) pose = _bh.pose; // 日程接管姿态(深夜sleep等); 分享卡/演示不受影响
  if (!poseOverride && _bh.phaseBit === 'read') pose = 'read'; // 读书相姿态(v1.8.34): 低头看书
  const o = idleOpts(pose, s.petSeed || 0, gen.body.key, petUnlockLevel(s));
  const ctx = canvas.getContext('2d');
  // 高分辨率光栅(v1.8.19): 旧版光栅只有 24×24, 128px 豆包原图细节在光栅层被压掉, 总览比分享卡糙。
  // 现按 CSS宽×max(dpr,1.5) 取整数格, 与分享卡同款: 小格画大画布, CSS 缩回显示宽。
  // 离屏画布(分享卡) clientWidth=0: 不动尺寸与变换, 沿用其预设 scale
  const cssW = canvas.clientWidth || 0;
  if (cssW > 0) {
    const kk = Math.max(4, Math.min(16, Math.round(cssW * Math.max(window.devicePixelRatio || 1, 1.5) / 24)));
    if (canvas.width !== kk * 24) { canvas.width = kk * 24; canvas.height = kk * 24; }
    ctx.setTransform(kk, 0, 0, kk, 0, 0);
  }
  ctx.clearRect(0, 0, 24, 24);
  const px = new Px(ctx);
  // 破壳触发: 幼年且未播过 -> 当场播一次; 直接跳到青年/成年 -> 静默跳过
  if (HATCH_DEMO && !demoHatchDone) { demoHatchDone = true; hatchT0 = performance.now(); playHatchSound(); }
  if (!HATCH_DEMO && !s.petHatched) {
    // 孵化只在总览可见时开始: 任务页完成动作时 canvas 隐藏(offsetParent 为 null),
    // 必须等用户回到总览才起动画, 否则错过瞬间(v1.8.18)
    if (stage.key === 'baby' && canvas.offsetParent) { s.petHatched = true; saveState(); hatchT0 = performance.now(); playHatchSound(); window.dispatchEvent(new CustomEvent('liferpg:hatched')); }
    else if (stage.key === 'teen' || stage.key === 'adult') { s.petHatched = true; saveState(); }
  }
  let ht = -1;
  if (hatchT0) { ht = performance.now() - hatchT0; if (ht > HATCH_DEBRIS) { hatchT0 = 0; ht = -1; } }
  if (stage.key === 'egg') {
    let ox = 0;
    const nowP = performance.now();
    if (nowP < pokeUntil) { // 戳蛋: 摇一摇
      const el = nowP - pokeStart;
      ox = el < 700 ? [0, -1, 1, -1, 1, 0][Math.min(5, Math.floor(el / 120))] : 0;
    } else {
      const ep = (nowP + s.petSeed) % 5200;
      if (ep < 420) ox = [0, -1, 1, -1, 1, 0][Math.floor(ep / 70)]; // 偶尔自己晃一下
    }
    const sh0 = eggShell(s, stage);
    const tk0 = EGG_TK[sh0.tone] || 'cream';
    const eggKey = (sh0.crack >= 2 ? 'egg_crack_m_' : sh0.crack === 1 ? 'egg_crack_s_' : 'egg_') + tk0; // 专属蛋图: 颜色随种子, 裂纹是画好的整蛋(v1.8.19)
    if (!drawSpr(ctx, eggKey, 12, 22, 20, ox, 0)) {
      const ev = eggVariant(sh0); // 图未到: 程序染色兜底(旧链路)
      if (ev) { _drawVar(ctx, ev, 12, 22, 20, ox, 0); overlayCrack(px, sh0.crack, ox); }
      else if (!drawSpr(ctx, 'egg_pet', 12, 22, 20, ox, 0)) drawEgg(px, gen.pal, ox, sh0);
      else overlayCrack(px, sh0.crack, ox);
    }
    const epk = Math.floor((nowP + s.petSeed * 631) / 6200);
    const ek = MOOD_KAMO.egg;
    const re = { gen, stage, pose, bottomRow: 22, kamo: nowP < pokeUntil ? '(◎_◎?)!!' : ek[(epk + (s.petSeed || 0)) % ek.length] };
    applyKamo(re.kamo, 'egg', 'egg');
    return re;
  }
  const sh = eggShell(s, stage);
  // 孵化动画帧(仅幼年+窗口内): 0-1.6s 晃蛋大裂 / 1.6-2.3s 崩开两半+星光 / 2.3s+ 幼体弹出
  if (stage.key === 'baby' && ht >= 0 && ht < HATCH_DUR) {
    let hkamo;
    if (ht < 1600) {
      const ax = Math.round(Math.sin(ht / 60) * (1 + ht / 800));
      if (!drawSpr(ctx, 'egg_crack_m_' + (EGG_TK[sh.tone] || 'cream'), 12, 22, 20, ax, 0))
        drawEgg(px, gen.pal, ax, { tone: sh.tone, pattern: sh.pattern, crack: 2 });
      hkamo = ht < 900 ? tl('(◎口◎)!!', '(◎口◎)!!') : '(ノД`)ノ!!';
    } else {
      const k = Math.min(1, (ht - 1600) / 700);
      eggHalf(px, sh, -1, -Math.round(k * 4), Math.round(1 + k * 3));
      eggHalf(px, sh, 1, Math.round(k * 4), Math.round(1 + k * 3));
      if (ht < 2500) { // 豆包闪光星贴裂缝两侧爆开(程序十字兜底)
        const tw = [[9, 6], [15, 7], [6, 11]];
        let n = 0;
        for (const [sx, sy] of tw) if (drawImg(ctx, 'twinkle', sx, sy, 5, 5)) n++;
        if (!n) for (const [sx, sy, col] of [[9, 8, '#f2cc8f'], [16, 9, '#e8a598'], [7, 13, '#e0b45f'], [17, 14, '#f2cc8f'], [12, 5, '#f8e3b5']]) {
          px.p(sx, sy, col); px.p(sx - 1, sy, col); px.p(sx + 1, sy, col); px.p(sx, sy - 1, col);
        }
      }
      if (ht >= 2300) {
        const dy = -Math.round(Math.sin(Math.PI * Math.min(1, (ht - 2300) / 1100)) * 4);
        o.eyes = 'star'; o.mouth = 'o'; o.decor = 'spark'; o.ox = 0; o.ryAdd = 0;
        drawBody(px, gen.body.key, gen.pal, 12, 15 + dy, 5, 5, 'happy', o);
        hkamo = '(★o★)!!';
      } else hkamo = '★(≧▽≦)ノ';
    }
    const reh = { gen, stage, pose, bottomRow: 20, headTopRow: 10, kamo: hkamo };
    applyKamo(hkamo, 'happy', gen.body.key);
    return reh;
  }
  const baby = stage.key === 'baby';
  // 走动定位(v1.8.21): 蛋期钉在巢里; 其余按大脑 x 偏移(格), 走路带小跳
  const isEgg0 = stage.key === 'egg';
  const mOff = isEgg0 ? 0 : Math.round(sessX());
  const mox = isEgg0 ? 0 : sessX();
  if (!isEgg0) o.dy += act.moveDy;
  const sz = BODY_SIZE[gen.body.key] || [7, 7, 5, 5];
  const rx = baby ? sz[2] : sz[0];
  const ry = (baby ? sz[3] : sz[1]) - (pose === 'sleep' ? 1 : 0);
  const baseCy = (baby ? 20 : 21) - ry; // 脚永远锚在底行(成年21/幼年20), 体型变化不穿地
  const cy = baseCy + o.dy;
  const sprKey = baby ? gen.body.key + '_baby' : gen.body.key + (stage.key === 'teen' ? '_teen' : '_adult');
  const wSpr = baby ? 20 : (stage.key === 'teen' ? 18 : 22); // 成长三段可见: 幼年Q版小只/青年瘦小/成年最大(18↔22差22%,肉眼可辨; 23会裁耳尖)
  const tv = tintSprite(sprKey, gen.pal, baby ? '' : gen.body.key + '_adult'); // 调色板染色: 青年图未到用成年图染色
  const ps = petAction(); // v1.8.32 走路身姿: 迈步交替歪身 + 反向行走镜像(精灵带不对称特征, 镜像=朝向感)。walking 标志每帧被 brainAct 复位, 必须看 state
  const walking = !isEgg0 && (ps.state === 'walk' || ps.state === 'walkin');
  const xf = walking ? { rot: act.moveDy ? 0.06 : -0.045, flip: ps.dir < 0 } : (o.rot ? { rot: o.rot } : null);
  let sprDrawn = false;
  if (tv) { _drawVar(ctx, tv, 12, baby ? 20 : 21, wSpr, o.ox + mox, o.dy, xf); sprDrawn = true; }
  else if (drawSpr(ctx, sprKey, 12, baby ? 20 : 21, wSpr, o.ox + mox, o.dy, xf)) sprDrawn = true;
  else drawBody(px, gen.body.key, gen.pal, 12 + o.ox + mOff, cy, rx, ry + (o.ryAdd || 0), pose, o); // 兜底: 图未就位仍画程序化本体
  if (sprDrawn) regSpr(px, sprKey, 12, baby ? 20 : 21, wSpr, Math.round((o.ox || 0) + mox), Math.round(o.dy || 0)); // 精灵真实头顶缘登记进占用图: 光环/贴边元素不脱靶
  const tops = topAttrs(s);
  const trs = petTraits(s); // 签名特性(主属性≥14): 有特性的属性不再叠小配件, 避免糊脸
  const bodyTr = ['STR', 'INT', 'WIL'];
  const accAny = gen.rarity.stars >= 2;
  // v1.8.35 红条事故: 属性配件按程序化本体轮廓(rx/ry)落位, 豆包精灵轮廓宽高不同 → 水豚STR红头带横穿脸面。精灵本体自带细节, 配件只在程序化兜底时佩戴
  const acc1 = !sprDrawn && !trs.includes(tops[0] && tops[0].key);
  const acc2 = !sprDrawn && !trs.includes(tops[1] && tops[1].key);
  if (acc1 && (stage.key !== 'baby' || accAny) && tops[0] && tops[0].v > 3) drawAcc(px, tops[0].key, 12 + mOff, cy, rx, ry, gen.pal);
  if (acc2 && stage.key === 'adult' && tops[1] && tops[1].v > 4 && tops[1].key !== tops[0].key)
    drawAcc(px, tops[1].key, 12 + mOff, cy, rx, ry, gen.pal);
  for (const k of trs) if (bodyTr.includes(k)) drawTrait(px, k, 12 + mOff, cy, rx, ry, gen.pal);
  if (baby && ht >= HATCH_DUR) { // 孵化后残留壳片, 摆在窝两侧
    for (const [fx, fy] of [[6, 21], [7, 21], [7, 20], [16, 20], [17, 21], [18, 21]]) px.p(fx, fy, sh.tone);
  }
  // bottomRow/headTopRow 用基准值, 动画起伏不影响场景对齐; 精灵本体头顶按贴图几何推(程序化 headTop 在精灵上偏高 → SSR/UR光环会切入头)
  const r = { gen, stage, pose, bottomRow: baseCy + ry, headTopRow: sprDrawn ? (baby ? 20 : 21) + 1 - wSpr + Math.round(wSpr / 16) : baseCy - ry, kamo: o.kamo || '(・ω・)', bit: o.bit || null, bitPh: o.bitPh || 0, trait: trs, petGrid: 24 + mox + (o.ox || 0), reading: !poseOverride && _bh.phaseBit === 'read', treasure: (!isEgg0 && act.treasure) ? act.treasure : null };
  applyKamo(r.kamo, pose, gen.body.key);
  const sc = document.getElementById('petScene');
  if (sc) renderPetScene(sc, r); // 道具随动作实时切换(待机循环里场景也要重绘)
  // 状态文字随动作实时刷新(v1.8.23): 待机循环也更新, 不再只等 updateAll
  if (canvas.offsetParent) {
    const stEl = document.getElementById('petStatus');
    if (stEl) { const txt = petStatusText(gen, stage, pose, s, r); if (stEl.textContent !== txt) stEl.textContent = txt; }
  }
  return r;
}

let petIdleTimer = 0;
export function startPetIdle(canvas, kamoEl) {
  if (kamoEl) petKamoEl = kamoEl;
  if (petIdleTimer) return;
  petIdleTimer = setInterval(() => { if (!document.hidden && canvas.offsetParent) renderPet(canvas); }, 140);
}

// 点击气泡词
const PET_WORDS = [
  tl('今天也一起加油呀。', 'We got this today, too!'), tl('你完成的每个任务，我都记得。', 'I remember every task you finish.'),
  tl('休息一下也没关系，我在呢。', 'Rest a bit — I am right here.'), tl('再坚持一下，我想变成更厉害的样子。', 'One more push — I want to evolve!'),
  tl('你的习惯，就是我的模样。', 'Your habits shape what I become.'), tl('饿了吗？记得喝水。', 'Hungry? Do drink some water.'),
  tl('我们都在慢慢变好。', 'We are both getting better, slowly.'), tl('刚刚那下做得漂亮！', 'That was beautifully done!'),
  tl('明天想看你会做什么任务～', 'Wondering what you will do tomorrow~'), tl('别急，成长是慢慢来的。', 'No rush — growth takes its time.'),
  tl('你是我养过最努力的主人。', 'You are the hardest-working human ever!'), tl('晚安之前，记得早点睡。', 'Sleep early, okay? Good night.'),
];
export function petSay() {
  const perso = petPersonality(petGenome().body.key);
  const pool = Math.random() < 0.45 ? perso.words : PET_WORDS;
  const word = pool[Math.floor(Math.random() * pool.length)];
  const kp = MOOD_KAMO[perso.poke[1]] || MOOD_KAMO.happy;
  return `${kp[Math.floor(Math.random() * kp.length)]} ${word}`;
}
