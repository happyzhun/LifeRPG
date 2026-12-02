// 状态管理与持久化
const STORAGE_KEY = 'liferpg…y_v4';

export function todayKey(d = new Date()) {
  // 本地日期 YYYY-MM-DD（修复 v3-2 用 toDateString() 受语言环境影响的 bug）
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function dayOffsetKey(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return todayKey(d);
}

const DEFAULT_STATE = () => ({
  level: 1, xp: 0, gold: 0, totalXP: 0, totalGold: 0, totalCompleted: 0,
  streak: 0, lastActiveDate: null, streakAfterBreak: false,
  nightOwl: false, earlyBird: false, customCreated: 0,
  taskPartDone: {}, taskGiveUp: {}, shieldCount: 0,
  attributes: { STR: 5, INT: 5, WIL: 5, CHA: 5, FOC: 5, CRE: 5 },
  catCompleted: { health: 0, learning: 0, efficiency: 0, social: 0, finance: 0, mindset: 0, creation: 0 },
  earnedBadges: [], badgeDates: {}, logs: [], tasks: [],
  name: '冒险者', bio: '', avatar: 'a1', goalLevel: 50,
  dailyCheckins: {}, taskCompletions: {}, taskCount: {},
  daily: { date: '', xp: 0, gold: 0 }, lastNudge: '',
  tempAttrPoint: 0, shopRecord: {}, customChests: [],
});

let state = DEFAULT_STATE();

export function getState() { return state; }

export function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...DEFAULT_STATE(), ...JSON.parse(raw) };
  } catch (e) { console.warn('load failed', e); }
  return state;
}

export function replaceState(next) {
  state = { ...DEFAULT_STATE(), ...next };
  saveState();
  return state;
}
