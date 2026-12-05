// 每日本地通知: 只发"进度牵引"文案, 不发愧疚文案; 默认关闭, 用户在设置里开启
import { getState } from './state.js';
import { BADGES, badgeProgress } from './data.js';
import { t as tl } from './i18n.js';

const LN = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
export const NOTIFY_ID = 1719;

export async function ensurePermission() {
  const N = LN(); if (!N) return false;
  try {
    const p = await N.requestPermissions();
    return p && (p.display === 'granted' || p.granted === true);
  } catch (e) { return false; }
}

function pullMessage(s) {
  // 1) 最易够到的勋章(牵引)
  try {
    let best = null;
    for (const b of BADGES) {
      if ((s.earnedBadges || []).includes(b.id)) continue;
      const p = badgeProgress(b, s);
      const left = p.target - p.cur;
      if (left > 0 && left <= 10 && (!best || left < best.left)) best = { left };
    }
    if (best) return tl(`最近的一枚勋章只差 ${best.left} 个任务就点亮了`, `One badge is only ${best.left} quests away`);
  } catch (e) {}
  // 2) 纪录在望(牵引, 非指责)
  if ((s.streak || 0) > 0 && s.lastActiveDate !== new Date().toISOString().slice(0, 10)) {
    return tl(`今天完成 1 个，连续纪录就到 ${s.streak + 1} 天了`, `One quest today extends your streak to ${s.streak + 1}`);
  }
  // 3) 中性开场
  return tl('新的一天。随手完成一个，就算数。', 'A new day. One quest counts.');
}

const CHANNEL = 'liferpg-daily';

// 安卓真实方法面(dex 实证): createChannel / schedule / checkExactNotificationSetting / changeExactNotificationSetting
// registerChannel 与 local 不存在 —— 用错会被 catch 静默吞掉, 通知永远不响
async function ensureChannel(N) {
  try {
    await N.createChannel({
      id: CHANNEL, name: '每日提醒', description: '每天到点轻轻提醒你一句',
      importance: 4, visibility: 1, vibration: true
    });
  } catch (e) {}
}

async function ensureExact(N) {
  // Android 12+: 每日重复闹钟需要"闹钟和提醒"权限; 未授予时打开系统设置页引导
  try {
    if (!N.checkExactNotificationSetting) return true;
    const r = await N.checkExactNotificationSetting();
    if (r && r.value === false) { await N.changeExactNotificationSetting(); return false; }
  } catch (e) { /* 老系统无此概念 */ }
  return true;
}

const RM = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Reminder;

// 系统日历通道: 写一个每日重复日程, 由系统日历(不会被冻结)到点弹提醒。
// 权限弹窗每次 App 会话最多问一次, 被拒后不再骚扰。
async function attachCalendarChannel(R, hh, mm, s) {
  if (!R || !R.syncCalendar) return;
  try {
    let r = await R.syncCalendar({ hour: hh, minute: mm, title: tl('Life RPG · 你的世界在等你回来', 'Life RPG · Your world awaits'), body: pullMessage(s) });
    if (r && r.needPerm && R.requestCalendar && !sessionStorage.getItem('calPermAsked')) {
      sessionStorage.setItem('calPermAsked', '1');
      const g = await R.requestCalendar();
      if (g && g.granted) r = await R.syncCalendar({ hour: hh, minute: mm, title: tl('Life RPG · 你的世界在等你回来', 'Life RPG · Your world awaits'), body: pullMessage(s) });
    }
  } catch (e) { console.warn('calendar channel failed', e); }
}

// 通道决策(2026-12-05): 直达 App 的通知链路走不通(vivo 冻结后台广播), 日历代发被否决(链路断裂),
// 整条提醒功能暂时下线。每次启动调用 cancelDaily 彻底清场: 闹钟/守护服务/日历事件全部拆掉。
// 要恢复只需把开关置 true 并重新真机验证。
export const NOTIFY_FEATURE_ON = false;

export async function syncDailyNotification() {
  const N = LN(); const R = RM();
  try { if (N) await N.cancel({ notifications: [{ id: NOTIFY_ID }] }); } catch (e) {}
  if (!NOTIFY_FEATURE_ON) {
    // 全量拆场: 双闹钟 + 守护服务 + 日历事件 + 看门狗, 用户无感知
    try { if (R) await R.cancelDaily(); } catch (e) {}
    try { if (N) await N.cancel({ notifications: [{ id: 1721 }] }); } catch (e) {}
    return;
  }
  const s = getState();
  const t = s.notifyTime;
  if (!t) { try { if (R) await R.cancelDaily(); } catch (e) {} return; }
  // 首选原生 AlarmManager 精确闹钟(v1.7.0+, 用户真机实证插件 repeats 定时不响而即时 schedule 正常)
    if (R) {
      try {
        const [hh, mm] = String(t).split(':').map(Number);
        const H = Number.isFinite(hh) ? hh : 20, M = Number.isFinite(mm) ? mm : 30; // 禁 hh||20: 0点/0分会被误换成默认值(用户设12:00实排12:30 的根因)
        const res = await R.syncDaily({ hour: H, minute: M, title: 'Life RPG', body: pullMessage(s) });
        if (res && res.exact === false && N) ensureExact(N); // 无闹钟权限: 已退化为非精确, 同时引导去开启
        return;
      } catch (e) { console.warn('native reminder failed, fallback to plugin', e); }
    }
  if (!N) return;
  try {
    const perm = await N.checkPermissions();
    if (!perm || perm.display !== 'granted') return;
    await ensureChannel(N);
    if (!(await ensureExact(N))) return;
    const [hh, mm] = String(t).split(':').map(Number);
    const next = new Date();
    next.setHours(Number.isFinite(hh) ? hh : 20, Number.isFinite(mm) ? mm : 30, 0, 0);
    if (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);
    await N.schedule({
      notifications: [{
        id: NOTIFY_ID, title: 'Life RPG', body: pullMessage(s),
        channelId: CHANNEL,
        schedule: { at: next, repeats: true, every: { count: 1, type: 'day' }, allowsWhileIdle: true }
      }]
    });
  } catch (e) { console.warn('notify schedule failed', e); }
}

// 自检: 原生可用时走原生闹钟链(与每日提醒完全同机制, 3 秒后弹); 否则插件链 2 秒。返回状态供 UI 提示
export async function testNotify(delaySeconds) {
  const R = RM();
  if (R && R.testNow) {
    try {
      const r = await R.testNow({ delay: delaySeconds || 3 });
      if (r && r.exact === false) { // 没精确权限: 直接带用户去开关页
        const N = LN(); if (N) ensureExact(N);
        return 'ok_native_inexact';
      }
      return 'ok_native';
    }
    catch (e) { console.warn('native test failed, fallback to plugin', e); }
  }
  const N = LN(); if (!N) return 'unsupported';
  const ok = await ensurePermission();
  if (!ok) return 'no_perm';
  try {
    await ensureChannel(N);
    if (!(await ensureExact(N))) return 'no_exact';
    await N.schedule({ notifications: [{
      id: 1720, title: 'Life RPG', body: '能在这条看到, 通知通道就通了',
      channelId: CHANNEL, schedule: { at: new Date(Date.now() + 2000), allowsWhileIdle: true }
    }] });
    return 'ok';
  } catch (e) { return 'fail: ' + (e && e.message ? e.message : e); }
}
