// 自主行为引擎(v1.8.20): 宠物不再随机播放动作, 而是按「日程链」过日子——
// 困了睡、醒来玩、被注视会好奇然后表演。状态存进 petBrain 字段, 跨页签/重开连续。
import { todayKey, saveState } from './state.js';
import { t as tl } from './i18n.js';

const BRAIN_DEMO = (typeof location !== 'undefined' && location.search.match(/[?&]braindemo=([a-z]+)/) || [])[1] || null;

// 日程链: 阶段序列(bit=现有小动作库的id, 未知id由调用方回退; sleep=true 强制睡姿)
const CHAINS = {
  winddown: { pose: 'sleep', phases: [['yawn', 8000], ['stretch', 8000], ['drowsy', 8000], ['sleep', 0]] },
  wake:     { pose: null,    phases: [['stretch', 7000], ['groom', 7000], ['hop3', 6000]] },
  play:     { pose: null,    phases: [['hop3', 6000], ['sing', 7000], ['content', 7000]] },
  drowse:   { pose: null,    phases: [['yawn', 7000], ['drowsy', 9000], ['stretch', 6000]] },
  // 天气日程链(v1.8.23): 真实天气替换一条 play, 宠物跟着天过日子
  rainday:  { pose: null,    phases: [['umbrella', 8000], ['stare', 6000], ['content', 7000]] },
  snowday:  { pose: null,    phases: [['snowplay', 8000], ['hop3', 6000], ['content', 7000]] },
  windyday: { pose: null,    phases: [['kite', 8000], ['hop3', 6000], ['lookaround', 5000]] },
  fogday:   { pose: null,    phases: [['sniff', 6000], ['drowsy', 8000], ['stretch', 6000]] },
  // v1.8.34 读书链: 走到右侧读书角→坐下看书→梳理→再看→满足(书是世界道具, 行为与道具绑定)
  readtime: { pose: null,    phases: [['read', 11000], ['groom', 6000], ['read', 8000], ['content', 6000]] },
};
export const BRAIN_CHAINS = CHAINS;
// 天气→链: 深夜不用(睡觉最大)
const WK_CHAIN = { rain: 'rainday', storm: 'rainday', snow: 'snowday', wind: 'windyday', fog: 'fogday' };

// 当日链表: 作息随真实时钟(深夜=睡; 早晨=醒; 午后=困; 晚间=安稳); 天气替换中段 play
export function chainsOfDay(hour, wk, learn) {
  let list;
  if (hour >= 23 || hour < 6) list = ['winddown'];
  else if (hour < 9) list = ['wake', 'play', 'winddown'];
  else if (hour < 12) list = ['play', 'readtime', 'drowse', 'play'];
  else if (hour < 16) list = ['drowse', 'readtime', 'winddown'];
  else if (hour < 19) list = ['readtime', 'play', 'drowse'];
  else if (hour < 22) list = ['play', 'winddown'];
  else list = ['winddown'];
  // v1.8.34: 主人今天主任务是学习类 → 宠物白天随时也捧书自习(行为呼应)
  if (learn && hour >= 9 && hour < 22 && !list.includes('readtime')) list.splice(1, 0, 'readtime');
  const wc = WK_CHAIN[wk];
  if (wc) { const i = list.indexOf('play'); if (i >= 0) list[i] = wc; }
  return list;
}

export function brainToday(s) {
  const day = todayKey();
  const prev = s.petBrain && s.petBrain.day;
  if (!s.petBrain || s.petBrain.day !== day) {
    s.petBrain = { day, idx: 0, key: null, t0: 0, sleep: false };
    if (prev) petLifeDay(s, prev, day); // 跨天: 写日记/练功记账/心愿轮换(v1.8.27)
  }
  if (BRAIN_DEMO && CHAINS[BRAIN_DEMO]) {
    const b = s.petBrain;
    if (b.key !== BRAIN_DEMO) { b.key = BRAIN_DEMO; b.t0 = Date.now(); b.sleep = false; }
    return b;
  }
  return s.petBrain;
}

// 当前(链, 阶段): 链走完自动进下一条。调用方每帧传入当日链表与允许动作池做回退。
// 返回 { chainKey, phaseBit, elapsed, sleep }
export function brainNow(b, hour, allowedBits, wk, learn) {
  const list = chainsOfDay(hour, wk, learn);
  // 锚点必须用 Date.now(): performance.now 从页面上次加载起算, 热重启后归零而 t0 已落盘 → elapsed 为负 → 永远卡链首(hop3)且相位取帧为 -1(宠物看似静止)。v1.8.25 根修。
  if (b.key === null || (!BRAIN_DEMO && !list.includes(b.key))) { b.key = list[Math.min(b.idx, list.length - 1)]; if (!b.t0) b.t0 = Date.now(); }
  let c = CHAINS[b.key];
  let el = Date.now() - b.t0;
  if (!(el >= 0) || el > 12 * 3600e3) { b.t0 = Date.now(); el = 0; } // 锚点异常(旧版 performance 存档/改系统钟): 自愈
  let total = c.phases.reduce((n, [, d]) => n + (d || 9000), 0);
  if (BRAIN_DEMO) el = el % total; // demo 循环播放便于观察
  if (el >= total && !BRAIN_DEMO) { // 换下一条链(落盘, 跨页签/重开连续); demo 链原地循环
    b.idx = (b.idx + 1) % list.length;
    b.key = list[b.idx];
    b.t0 = Date.now();
    c = CHAINS[b.key];
    el = 0;
    saveState();
  }
  let acc = 0, bit = null;
  for (const [pb, d] of c.phases) {
    if (el < acc + (d || 9000)) { bit = pb; break; }
    acc += d || 9000;
  }
  if (bit !== 'sleep' && allowedBits.indexOf(bit) < 0) bit = allowedBits[0];
  // (回退只用于该性格完全没有相近动作时; 见 pet.js 传入的日程动作池)
  b.sleep = c.phases.some(([pb, d]) => pb === bit && bit === 'sleep') || (c.pose === 'sleep' && bit === 'sleep');
  return { chainKey: b.key, phaseBit: bit, elapsed: el, sleep: !!b.sleep, pose: c.pose };
}

// ---------- 被注视: 总览可见时 4s 内有指针活动 = 它在被看 ----------
let lastTouch = 0;
export function brainTouch() {
  const n = performance.now();
  if (n - lastTouch > 800) lastTouch = n; // 节流
}
export function brainWatched() {
  const el = performance.now() - lastTouch;
  return el < 4500 ? el : -1; // -1=没在看; >=0=已看了N毫秒
}

// ---------- 空间与抓眼球动作(v1.8.21): 走动/入场/吸引注意/开箱 ----------
// 会话级单例(不进存档): x=相对中心格偏移, wp=行走目标
const ACT_DEMO = (typeof location !== 'undefined' && location.search.match(/[?&]actdemo=([a-z]+)/) || [])[1] || null;
const sess = { x: 0, state: 'idle', until: 0, nextBust: 0, bustStep: 0, treasPhase: 'none', poseUntil: 0, pose: null, peeked: false };
export function petX() { return sess.x; }
export function petAction() { return sess; }
export function petPoseUntil() { return sess.poseUntil; }
// 完成任务召唤(B3): 跳到跟前+欢呼6秒
export function petCelebrate() {
  const n = performance.now();
  sess.state = 'bust'; sess.bustStep = 0; sess.until = n + 900;
  sess.pose = 'happy'; sess.poseUntil = n + 6000;
  if (sess.x > 3) sess.x = 2; // 在宝地区就回身跑到你身边(视觉跳变可接受)
}
const TREAS_PROPS = ['peck', 'dig', 'juggle', 'flex', 'groom', 'paintwave', 'slide', 'umbrella', 'snowman', 'kite', 'balloon'];
function dateSeed(key) { let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }
export function treasureProp(s) {
  const k = todayKey() + '|' + (s.petSeed | 0);
  return TREAS_PROPS[Math.abs(dateSeed(k)) % TREAS_PROPS.length];
}
// 开箱后的气泡文案(点它=互动; 不催不指责)
export function treasureLine(prop) {
  const L = {
    peck: tl('我捡到一把谷粒！你要来一口吗？', 'Found a handful of grain! Want a bite?'),
    dig: tl('哐——挖到铲子。今天挖点什么好呢?', 'CLANG — a shovel! What shall we dig today?'),
    juggle: tl('看！我会抛球了，练了一整晚。', 'Look! I learned juggling — practiced all night.'),
    flex: tl('这个壶铃好重……但我举起来了！', 'This kettlebell is heavy… but I lifted it!'),
    groom: tl('捡到一面小镜子，里面的小家伙很可爱。', 'Found a tiny mirror. Cute little guy inside.'),
    paintwave: tl('我捡到了调色盘！想画你今天的样子。', 'Found a palette! Want to paint how today looked.'),
    slide: tl('滑板！预备——冲!(放心,摔了会爬起来)', 'A skateboard! Ready—go! (If I fall, I get up.)'),
    umbrella: tl('一把小雨伞！下雨天我们就有屋顶了。', 'A little umbrella! Rainy days have a roof now.'),
    snowman: tl('我捏了个迷你雪人！别碰,它会化。', 'I sculpted a mini snowman! Do not touch — it melts.'),
    kite: tl('一只风筝！风大的日子归它表演。', 'A kite! Windy days belong to it.'),
    balloon: tl('红色气球!它想去旅行,我先收好。', 'A red balloon! It wants to travel — grounded for now.'),
  };
  return L[prop] || tl('我今天发现了好东西！', 'I found something great today!');
}
// 每帧驱动: 入场探头 -> 开箱散步 -> 日常吸引注意爆发; 返回 {moveDy, walking, treasure}
export function brainAct(s, now, hour, egg, phaseBit) { // v1.8.33: cat-like 节奏(活跃/安静双相) + 读书相不乱跑
  const out = { moveDy: 0, walking: false, treasure: null };
  if (egg) { sess.x = 0; return out; } // 蛋期钉在窝里: 不走路/不开箱/不跳 (孵化后第一帧才走入场)
  const seed = s.petSeed | 0;
  if (sess.treasPhase === 'none' && s.petFindDay === todayKey()) sess.treasPhase = 'done'; // 今天已捡过宝: 直接进散步档(v1.8.26)
  if (!sess.mood || now > sess.mood.until) { // 猫式作息: 活跃期(疯跑溜达)与安静期(舔毛打盹)交替
    const a = (Math.abs(seed) + Math.floor(now / 997)) % 10 < 7;
    sess.mood = { m: a ? 'a' : 'c', until: now + (a ? 60000 + Math.abs(seed * 7) % 100000 : 25000 + Math.abs(seed * 3) % 40000) };
    sess.nextStroll = Math.min(sess.nextStroll || Infinity, now + (a ? 2500 + Math.abs(seed) % 5000 : 14000 + Math.abs(seed) % 16000));
  }
  if (!sess.peeked) { // 开场从左侧走进来(1.4s): 第一眼就是活物
    sess.peeked = true; sess.state = 'walkin'; sess.until = now + 1400; sess.x = -4;
  }
  if (!sess.nextBust) sess.nextBust = now + 40000 + (Math.abs(seed) % 25000);
  if (sess.nextStroll === undefined) sess.nextStroll = now + 2500 + (Math.abs(seed >> 4) % 6000); // v1.8.33: 首溜2.5~8.5s, 之后按猫节奏排班
  if (sess.treasPhase === 'none' && !s.petFindDay) {
    sess.treasPhase = 'walk'; sess.until = now + (ACT_DEMO === 'treasure' ? 300 : 2600); // 走到右侧宝地区
    sess.treasT0 = now;
  }
  switch (sess.state) {
    case 'walkin': {
      const p = 1 - Math.max(0, (sess.until - now)) / 1400;
      sess.x = -4 + 4 * Math.min(1, p);
      sess.walking = true;
      if (now > sess.until) { sess.state = 'idle'; sess.x = 0; } // 入场结束必须交还状态机, 否则永远卡在 walkin
      break;
    }
    case 'idle': {
      // 开箱叙事: 10s 后出门散步捡宝
      if (sess.treasPhase === 'walk' && now - sess.treasT0 > (ACT_DEMO === 'treasure' ? 1200 : 9000)) {
        sess.state = 'walk'; sess.xFrom = sess.x; sess.xTo = 4; sess.walkDur = 1600; sess.until = now + 1600; sess.after = 'treasure';
      } else if (phaseBit === 'read') { // 读书相(v1.8.34): 走到右侧读书角(x≈2.2)坐下看书, 不再钉窝前
        if (!(sess.x > 1.8 && sess.x < 2.6)) { sess.state = 'walk'; sess.xFrom = sess.x; sess.xTo = 2.2; sess.walkDur = 1300; sess.until = now + 1300; sess.after = null; }
      } else if (now > sess.nextBust) { // 吸引注意: 原地大跳→走过去→再跳
        sess.state = 'bust'; sess.bustStep = 0; sess.until = now + 900;
      } else if (sess.treasPhase === 'done' && hour >= 6 && hour < 22 && !(s.petBrain && s.petBrain.sleep) && (ACT_DEMO === 'stroll' || now > (sess.nextStroll || Infinity))) { // 日常溜达(v1.8.33): 活跃期高频随机游走, 可能连环溜达不回家
        const T = [-4, -3, -2, -1, 1, 2, 3, 4];
        const tx = T[Math.abs((seed >> 2) + Math.floor(now / 1000)) % T.length];
        if (Math.abs(tx - sess.x) < 1) { sess.nextStroll = now + 3000; break; }
        const dart = sess.mood.m === 'a' && (Math.abs(seed >> 6) + Math.floor(now / 1000)) % 4 === 0; // 猫式猛冲: 短促高速+落地扑一下
        sess.dart = dart;
        sess.state = 'walk'; sess.xFrom = sess.x; sess.xTo = tx; sess.walkDur = dart ? 900 + Math.abs(seed % 400) : 2000 + Math.abs(seed % 1600); sess.until = now + sess.walkDur; sess.after = 'strollpause';
      }
      break;
    }
    case 'walk': {
      const wd = sess.walkDur || 1600;
      const p = Math.min(1, (now - (sess.until - wd)) / wd);
      const d = sess.xTo - sess.xFrom;
      sess.x = sess.xFrom + d * p;
      sess.walking = true;
      sess.dir = d > 0 ? 1 : -1;
      out.moveDy = (Math.floor(now / 200) % 2) ? -1 : 0; // 走路起伏, 不是平移滑行(v1.8.26)
      if (p >= 1) {
        sess.state = 'idle';
        if (sess.after === 'treasure') {
          sess.treasPhase = 'play'; sess.until = now + 5200;
          s.petFindDay = todayKey(); s.petFindProp = TREAS_PROPS[Math.abs(dateSeed(todayKey() + '|' + seed)) % TREAS_PROPS.length];
          saveState();
        } else if (sess.after === 'strollpause') {
          if (sess.dart) sess.pounceUntil = now + 420; // 猛冲落地: 扑一下(v1.8.33 猫科猎捕感)
          if (sess.mood.m === 'a' && (Math.abs(seed >> 2) + Math.floor(now / 700)) % 10 < 5) { // 活跃期连环游走: 不回家, 下一站
            const T2 = [-4, -3, -2, -1, 1, 2, 3, 4].filter(t => Math.abs(t - sess.x) >= 2);
            const tx2 = T2[Math.abs(seed + Math.floor(now / 1000)) % T2.length];
            const dart2 = Math.abs(seed >> 5) % 4 === 0;
            sess.dart = dart2;
            sess.state = 'walk'; sess.xFrom = sess.x; sess.xTo = tx2; sess.walkDur = dart2 ? 900 + Math.abs(seed % 400) : 1800 + Math.abs(seed % 1200); sess.until = now + sess.walkDur; sess.after = 'strollpause';
          } else {
            sess.state = 'pause'; sess.until = now + (sess.mood.m === 'a' ? 900 + Math.abs(seed) % 1600 : 2200 + (Math.abs(seed) % 2600)); // 途中歇脚张望
          }
        } else if (sess.after === 'homeward') {
          sess.nextStroll = now + (sess.mood.m === 'a' ? 4000 + Math.abs(seed >> 3) % 8000 : 16000 + Math.abs(seed >> 3) % 18000); // 到家: 活跃期4~12s再出门, 安静期16~34s(v1.8.33)
        }
        sess.after = null;
      }
      break;
    }
    case 'pause': {
      if (now > sess.until) { sess.state = 'walk'; sess.xFrom = sess.x; sess.xTo = 0; sess.walkDur = 1800; sess.until = now + 1800; sess.after = 'homeward'; }
      break;
    }
    case 'bust': {
      const el = performance.now() - (sess.until - 900);
      if (sess.bustStep === 0) { out.moveDy = el < 450 ? -3 : -1; if (el > 900) { sess.bustStep = 1; sess.bustX0 = sess.x; sess.until = performance.now() + 900; } }
      else if (sess.bustStep === 1) {
        const bp = Math.min(1, el / 900);
        sess.x = sess.bustX0 + (0 - sess.bustX0) * bp; // 真的走到你身边(v1.8.26)
        sess.walking = true; out.moveDy = -1;
        if (performance.now() > sess.until) { sess.bustStep = 2; sess.until = performance.now() + 900; }
      } else {
        const el2 = performance.now() - (sess.until - 900);
        out.moveDy = el2 < 450 ? -4 : -1;
        if (performance.now() > sess.until) { sess.state = 'idle'; sess.nextBust = performance.now() + (sess.mood && sess.mood.m === 'a' ? 18000 + (Math.abs(seed) % 27000) : 50000 + (Math.abs(seed) % 40000)); }
      }
      break;
    }
  }
  if (sess.x < -4) sess.x = -4; else if (sess.x > 5) sess.x = 5; // 位置钳制, 不许溜出舞台(v1.8.26)
  if (sess.treasPhase === 'walk') { /* waiting for idle trigger */ }
  if (s.petFindDay === todayKey() && s.petFindProp) out.treasure = s.petFindProp; // 当日宝贝全天常驻展示(v1.8.26): 说滑板就该看得见滑板
  if (sess.treasPhase === 'play' && performance.now() > sess.until) {
    sess.treasPhase = 'done';
    sess.state = 'walk'; sess.xFrom = sess.x; sess.xTo = 0; sess.walkDur = 1600; sess.until = performance.now() + 1600; // 回家
    sess.pose = 'happy'; sess.poseUntil = performance.now() + 4000; // 到家欢呼, 引你去点它
  }
  if (sess.treasPhase === 'treasure') out.treasure = s.petFindProp;
  if (performance.now() < sess.poseUntil) { out.pose = sess.pose; }
  if (sess.x < -4) sess.x = -4; if (sess.x > 4) sess.x = 4; // 活动范围±4格: 精灵半宽8格, 再大会被24格宠物画布裁身; 右缘恰好够到道具带(x36起)
  if (sess.pounceUntil && performance.now() < sess.pounceUntil) out.moveDy = -3; // 猛冲后扑身: 三帧大跳(v1.8.33)
  if (sess.walking) out.moveDy = -Math.round(Math.abs(Math.sin(now / 130))) * 1;
  sess.walking = false;
  return out;
}

// ---------- 离线开场(C1): 打开App它先说一句「你不在时我在干嘛」 ----------
// dailyCheck 会在加载时把 lastActiveDate 刷成今天, 必须初始化最早期抓一次上次日期
let _lastSeen = null;
export function captureLastActive(s) {
  if (_lastSeen === null) {
    try { // 直接读存储: boot 的 loadState 可能晚于模块求值
      const o = JSON.parse(localStorage.getItem('liferpg' + '_state_legacy_v4'));
      _lastSeen = (o && o.lastActiveDate) || null;
    } catch (e) { /* 存储不可用(浏览器隐私模式等) */ }
    if (_lastSeen === null && s && s._loaded) _lastSeen = s.lastActiveDate || null;
  }
}
// ---------- 小生活(v1.8.27): 它有日记/心愿/练功天数, 也记得你的离开和回来 ----------
const WK_CN = { clear: '大晴天', cloud: '多云', rain: '下雨', storm: '暴风雨', snow: '下雪', wind: '起风', fog: '起雾' };
const FIND_CN = { peck: '一把谷粒', dig: '一把小铲', juggle: '两只杂耍球', flex: '一个壶铃', groom: '一面小镜子', paintwave: '一块调色盘', slide: '一块滑板', umbrella: '一把小雨伞', snowman: '一个迷你雪人', kite: '一只风筝', balloon: '一只红气球' };
const WISH_POOL = [
  ['想攒一片特别的叶子', 'a special leaf to keep'],
  ['想集齐七种小石头', 'seven kinds of little stones'],
  ['想学会一个倒立', 'to learn a handstand'],
  ['想攒一罐夏天的声音', 'a jar of summer sounds'],
  ['想要一枚亮亮的纽扣', 'a shiny button'],
  ['想和你一起数一次星星', 'to count stars with you once'],
  ['想要一根风筝的备用线', 'a spare kite string'],
  ['想画一幅小小的你', 'a tiny portrait of you'],
];
export function petLifeInit(s) {
  if (!s.petSkill) s.petSkill = { song: 1, juggle: 1, songDone: false, juggleDone: false, bornDay: todayKey() };
  if (!s.petWish) s.petWish = { wi: Math.abs(dateSeed('wish|' + todayKey())) % WISH_POOL.length, day: todayKey(), made: false };
}
function dayGapK(a, b) { // 真实日差(勿用每月31天近似: 跨月会差1-2天, 纪念日会错日)
  const pa = Date.parse(a + 'T12:00:00'), pb = Date.parse(b + 'T12:00:00');
  if (isNaN(pa) || isNaN(pb)) return 0;
  return Math.round((pb - pa) / 86400000);
}
export function petWishText(s) {
  petLifeInit(s);
  const w = s.petWish;
  if (!w || w.made) return null;
  const p = WISH_POOL[w.wi % WISH_POOL.length];
  return tl('它的心愿: ' + p[0], 'Its wish: ' + p[1]);
}
function diaryFor(s, d) {
  const n = (s.logs || []).filter(l => l.date === d).length;
  const bits = [];
  const wk = WK_CN[(s.weather || {}).k];
  if (wk) bits.push(tl('天气' + wk, 'weather: ' + wk));
  if (s.petFindDay === d) bits.push(tl('我捡到了' + (FIND_CN[s.petFindProp] || '好东西'), 'I found ' + (s.petFindProp || 'a treasure')));
  bits.push(n ? tl('你完成了' + n + '件事, 我跟着转了好几圈', 'You finished ' + n + ' things — I ran laps with you')
    : tl('你没来, 我把道具摆整齐了', 'You were away — I tidied the props'));
  return { d, t: bits.join(' · ') };
}
export function petLifeDay(s, prev, day) {
  petLifeInit(s);
  s.petSkill.song++; s.petSkill.juggle++;
  const w = s.petWish;
  if (w && !w.made && dayGapK(w.day, day) >= 6) { w.wi = Math.abs(dateSeed('wish|' + day)) % WISH_POOL.length; w.day = day; } // 放太久的心愿会干, 再许一个
  s.petDiary = s.petDiary || [];
  const gap = dayGapK(prev, day);
  if (gap >= 2) s.petDiary.unshift({ d: prev, t: tl('连着' + gap + '天没见到你, 这里很安静', gap + ' quiet days without you') });
  s.petDiary.unshift(diaryFor(s, prev));
  if (s.petDiary.length > 14) s.petDiary.length = 14;
}
export function openingLine(s) {
  const day = todayKey();
  petLifeInit(s);
  const ev = (s.petLifeEv = s.petLifeEv || {});
  const sk = s.petSkill;
  // 1) 练功突破: 它自己的事, 优先报喜
  if (sk.song >= 4 && !sk.songDone) { sk.songDone = true; return tl('那首歌练了四天, 今天终于顺下来了——你听!', 'That song — four days of practice — it finally flows. Listen!'); }
  if (sk.juggle >= 6 && !sk.juggleDone) { sk.juggleDone = true; return tl('四个球! 杂耍我练成了——只看一次, 失手那次不许笑。', 'Four balls! Juggling learned — one look only, no laughing at the drop.'); }
  // 2) 心愿实现: 你完成任务=帮它实现, 它记很久
  const w = s.petWish;
  if (w && !w.made) {
    const done = (s.logs || []).some(l => dayGapK(w.day, l.date) >= 1 && dayGapK(l.date, day) >= 0);
    if (done) {
      w.made = true;
      s.petKeeps = s.petKeeps || []; s.petKeeps.push(w.wi); if (s.petKeeps.length > 6) s.petKeeps.shift();
      const p = WISH_POOL[w.wi % WISH_POOL.length];
      return tl('你帮我实现了愿望(' + p[0] + ')。我收好了, 会记得很久。', 'You made my wish (' + p[1] + ') come true. Keeping it — I will remember.');
    }
  }
  // 3) 纪念日: 它记得你们之间的日子
  const age = dayGapK(sk.bornDay, day) + 1;
  if ((age === 10 || age === 30 || age === 100) && !ev['age' + age]) { ev['age' + age] = 1; return tl('今天是我来到这里的第' + age + '天。谢谢你没把我当成摆设。', 'Day ' + age + ' since I arrived. Thanks for never treating me as decoration.'); }
  if (s.streak >= 7 && s.lastActiveDate === day && !ev['stk' + day]) { ev['stk' + day] = 1; return tl('连击第' + s.streak + '天。这天值得记下来——我记了。', 'Streak day ' + s.streak + '. Worth recording — noted.'); }
  // 4) 当天离开几小时: 回归台词(小时级)
  const seen = s.petSeenMs;
  if (!s.petBrainOpenDay && seen && dayGapK(todayKey(new Date(seen)), day) === 0) {
    const gh = Math.floor((Date.now() - seen) / 3600000);
    if (gh >= 4) { s.petBrainOpenDay = day; return tl('你走了' + gh + '个小时。我睡了午觉、出去转了两圈, 都好好的。', 'You were gone ' + gh + ' hours. I napped and strolled twice. All good.'); }
  }
  // 5) 隔日回归: 不指责, 它把家保持成你的样子
  if (!s.petBrainOpenDay && _lastSeen) {
    const gap = dayGapK(_lastSeen, day);
    let line = null;
    if (gap === 1) line = tl('又是新的一天！我先把昨天的事忘一半，陪你从头来。', 'A brand-new day! I forgot half of yesterday — we start fresh together.');
    else if (gap >= 2 && gap <= 4) line = tl('我睡了' + gap + '个长觉, 把道具都擦了一遍。你回来正好。', 'I took ' + gap + ' long naps and dusted every prop. You are back at just the right time.');
    else if (gap >= 5) line = tl('好久不见。我把自己照顾得很好, 这里也一直是你的样子。你也是吧?', 'Long time no see. I kept myself well, and this place stayed just as you left it. You too, right?');
    if (line) { s.petBrainOpenDay = day; return line; }
  }
  return null;
}
