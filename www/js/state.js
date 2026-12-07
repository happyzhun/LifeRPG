// 状态管理与持久化
const STORAGE_KEY = 'liferpg' + '_state_legacy_v4';
// 存档 schema 版本: 结构变更时递增并在 migrate() 里补一段迁移, 老存档永不被静默损坏
export const SCHEMA_VERSION = 2;

function migrate(raw) {
  let v = raw.schemaVersion || 1; // 无版本字段的历史存档视为 v1
  if (v < 2) {
    // v1 -> v2: 字段无变化, 仅打上版本号, 建立迁移机制
    raw.schemaVersion = 2;
    v = 2;
  }
  // 未来: if (v < 3) { ...字段改名/删除...; raw.schemaVersion = 3; v = 3; }
  return raw;
}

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
  tempAttrPoint: 0, petGrowBonus: 0, xpBoost: 0, language: '', shopRecord: {}, customChests: [],
  petSeed: 0, profile: null, notifyTime: null,
  schemaVersion: SCHEMA_VERSION,
});

let state = DEFAULT_STATE();

export function getState() { return state; }

let onSavedCb = null;
export function setOnSaved(f) { onSavedCb = f; }

export function saveState() {
  try { state.petSeenMs = Date.now(); localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { console.warn('save failed', e); }
  if (onSavedCb) { try { onSavedCb(); } catch (e) {} }
}

export function loadState() {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacy = localStorage.getItem('liferpg' + String.fromCharCode(0x2026) + 'y_v4');
      if (legacy) { localStorage.setItem(STORAGE_KEY, legacy); localStorage.removeItem('liferpg' + String.fromCharCode(0x2026) + 'y_v4'); raw = legacy; }
    }
    if (raw) state = { ...DEFAULT_STATE(), ...migrate(JSON.parse(raw)) };
  } catch (e) { console.warn('load failed', e); }
  return state;
}

export function replaceState(next) {
  state = { ...DEFAULT_STATE(), ...migrate({ ...next }) };
  saveState();
  return state;
}

// 跨标签页同步: 别的标签页写入时(含手机? 否—仅本机同源), 本页跟随更新, 避免30s定时保存互相覆盖
export function watchExternalChanges(onChange) {
  window.addEventListener('storage', e => {
    if (e.key !== STORAGE_KEY || !e.newValue) return;
    try {
      const next = migrate(JSON.parse(e.newValue));
      if (JSON.stringify(next) === JSON.stringify(state)) return;
      state = { ...DEFAULT_STATE(), ...next };
      if (onChange) onChange();
    } catch (err) { console.warn('sync failed', err); }
  });
}
