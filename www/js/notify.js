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

async function ensureChannel(N) {
  try {
    await N.registerChannel({ channels: [{
      id: CHANNEL, name: '每日提醒', description: '每天到点轻轻提醒你一句',
      importance: 4, visibility: 1, vibration: true
    }] });
  } catch (e) {}
}

export async function syncDailyNotification() {
  const N = LN(); if (!N) return;
  try { await N.cancel({ notifications: [{ id: NOTIFY_ID }] }); } catch (e) {}
  const s = getState();
  const t = s.notifyTime;
  if (!t) return;
  try {
    const perm = await N.checkPermissions();
    if (!perm || perm.display !== 'granted') return;
    await ensureChannel(N);
    const [hh, mm] = String(t).split(':').map(Number);
    const next = new Date();
    next.setHours(hh || 20, mm || 30, 0, 0);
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

// 自检: 5 秒后发一条测试通知。返回状态供 UI 提示
export async function testNotify() {
  const N = LN(); if (!N) return 'unsupported';
  const ok = await ensurePermission();
  if (!ok) return 'no_perm';
  try {
    await ensureChannel(N);
    await N.schedule({ notifications: [{
      id: 1720, title: 'Life RPG', body: '测试成功——到点就会这样提醒你',
      channelId: CHANNEL, schedule: { at: new Date(Date.now() + 5000), allowsWhileIdle: true }
    }] });
    return 'ok';
  } catch (e) { return 'fail'; }
}
