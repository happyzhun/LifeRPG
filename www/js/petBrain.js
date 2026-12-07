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
};
export const BRAIN_CHAINS = CHAINS;

// 当日链表: 作息随真实时钟(深夜=睡; 早晨=醒; 午后=困; 晚间=安稳)
export function chainsOfDay(hour) {
  if (hour >= 23 || hour < 6) return ['winddown'];
  if (hour < 9) return ['wake', 'play', 'winddown'];
  if (hour < 12) return ['play', 'drowse', 'play'];
  if (hour < 16) return ['drowse', 'play', 'winddown'];
  if (hour < 19) return ['play', 'play', 'drowse'];
  if (hour < 22) return ['play', 'winddown'];
  return ['winddown'];
}

export function brainToday(s) {
  const day = todayKey();
  if (!s.petBrain || s.petBrain.day !== day) s.petBrain = { day, idx: 0, key: null, t0: 0, sleep: false };
  if (BRAIN_DEMO && CHAINS[BRAIN_DEMO]) {
    const b = s.petBrain;
    if (b.key !== BRAIN_DEMO) { b.key = BRAIN_DEMO; b.t0 = performance.now(); b.sleep = false; }
    return b;
  }
  return s.petBrain;
}

// 当前(链, 阶段): 链走完自动进下一条。调用方每帧传入当日链表与允许动作池做回退。
// 返回 { chainKey, phaseBit, elapsed, sleep }
export function brainNow(b, hour, allowedBits) {
  const list = chainsOfDay(hour);
  if (b.key === null || (!BRAIN_DEMO && !list.includes(b.key))) { b.key = list[Math.min(b.idx, list.length - 1)]; if (!b.t0) b.t0 = performance.now(); }
  let c = CHAINS[b.key];
  let el = performance.now() - b.t0;
  let total = c.phases.reduce((n, [, d]) => n + (d || 9000), 0);
  if (BRAIN_DEMO) el = el % total; // demo 循环播放便于观察
  if (el >= total && !BRAIN_DEMO) { // 换下一条链(落盘, 跨页签/重开连续); demo 链原地循环
    b.idx = (b.idx + 1) % list.length;
    b.key = list[b.idx];
    b.t0 = performance.now();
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
export function openingLine(s) {
  const day = todayKey();
  if (!s.petBrainOpenDay && _lastSeen) {
    const last = new Date(_lastSeen + 'T12:00:00');
    const now = new Date(day + 'T12:00:00');
    const gap = Math.max(0, Math.round((now - last) / 86400000));
    let line = null;
    if (gap === 1) line = tl('又是新的一天！我先把昨天的事忘一半，陪你从头来。', 'A brand-new day! I forgot half of yesterday — we start fresh together.');
    else if (gap >= 2 && gap <= 4) line = tl(`我睡了${gap}个长觉，梦里还在练动作。`, `I took ${gap} long naps — kept practicing in my dreams.`);
    else if (gap >= 5) line = tl('好久不见！我把自己照顾得很好，你也是吧？', 'Long time no see! I took good care of myself. You too, right?');
    if (line) { s.petBrainOpenDay = day; return line; } // 每天只演一次
  }
  return null;
}
