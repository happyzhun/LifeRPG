// 无感知自动备份: 原生端把快照写进公共 Documents/LifeRPG/, 卸载重装也能救回
// 浏览器端全部函数为 no-op, 零副作用
import { getState } from './state.js';

const FSX = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem;
const DIR = 'DOCUMENTS', SUB = 'LifeRPG';   // DIRECTORY_DOCUMENTS 的字符串值
let timer = null;

export function scheduleSnapshot() {
  if (!FSX()) return;
  clearTimeout(timer);
  timer = setTimeout(writeSnapshot, 10000);
}

async function writeSnapshot() {
  const FS = FSX(); if (!FS) return;
  try {
    const name = 'backup_' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12) + '.json';
    await FS.writeFile({ directory: DIR, path: SUB + '/' + name, data: JSON.stringify(getState()), recursive: true });
    // 滚动保留最近 10 份
    const r = await FS.readdir({ directory: DIR, path: SUB });
    const files = (r.files || []).map(f => f.name || String(f)).filter(n => n.startsWith('backup_')).sort();
    while (files.length > 10) {
      const old = files.shift();
      try { await FS.deleteFile({ directory: DIR, path: SUB + '/' + old }); } catch (e) {}
    }
  } catch (e) { console.warn('snapshot failed', e); }
}

function hasProgress(d) {
  return !!d && ((d.totalCompleted > 0) || (d.level > 1) || (d.totalXP > 0) || ((d.tasks || []).length > 0));
}

// 空存档 + 有快照 => 静默恢复(装新apk/清缓存后的找回路径)
export async function autoRestoreIfEmpty(replaceFn) {
  const FS = FSX(); if (!FS) return false;
  if (hasProgress(getState())) return false;
  try {
    const r = await FS.readdir({ directory: DIR, path: SUB });
    const files = (r.files || []).map(f => f.name || String(f)).filter(n => n.startsWith('backup_')).sort();
    if (!files.length) return false;
    const f = await FS.readFile({ directory: DIR, path: SUB + '/' + files[files.length - 1], encoding: 'utf8' });
    const data = JSON.parse(typeof f.data === 'string' ? f.data : new TextDecoder().decode(f.data));
    if (!hasProgress(data)) return false;
    replaceFn(data);
    return true;
  } catch (e) { console.warn('auto restore failed', e); return false; }
}
