// 真实天气层(v1.8.23): IP 城市定位(零权限) + Open-Meteo(零密钥)。
// 产品红线: 体积极小、不阻塞启动、离线/失败一律静默降级(保留上次缓存, 没有缓存就没有天气层)。
// 数据节奏: 2 小时刷新一次; 冷启动 + 回前台 + 30 分钟定时器三个触发点都在 main.js。
import { saveState } from './state.js';

let _inflight = false;

function fetchJson(url) {
  return new Promise((res, rej) => {
    let ctl, t;
    try { ctl = new AbortController(); } catch (e) { /* 极老 WebView 无 AbortController */ }
    t = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} rej(0); }, 4500);
    fetch(url, ctl ? { signal: ctl.signal } : undefined)
      .then(r => r.json())
      .then(v => { clearTimeout(t); res(v); })
      .catch(e => { clearTimeout(t); rej(e); });
  });
}

// WMO 天气代码 → 场景类别
export function wmoKind(c) {
  if (c == null) return null;
  if (c <= 2) return 'clear';
  if (c === 3) return 'cloud';
  if (c <= 48) return 'fog';
  if (c <= 67) return 'rain';      // 毛毛雨~中大雨
  if (c <= 77) return 'snow';
  if (c <= 82) return 'rain';      // 阵雨
  if (c <= 86) return 'snow';      // 阵雪
  return 'storm';                  // 95-99 雷暴
}

// 返回刷新后的 weather(或 null=本次没拿到); 失败绝不抛
export async function refreshWeather(s) {
  if (_inflight) return null;
  const now = Date.now();
  if (s.weather && now - (s.weather.at || 0) < 2 * 3600e3) return s.weather;
  _inflight = true;
  try {
    // 坐标: 先试 ipinfo(本网络实测可达); 失败沿用上次的坐标(旅行时随 IP 漂移)
    let lat = s.weather && s.weather.lat, lon = s.weather && s.weather.lon;
    try {
      const j = await fetchJson('https://ipinfo.io/json');
      if (j && typeof j.loc === 'string' && j.loc.includes(',')) {
        const a = j.loc.split(',');
        const la = +a[0], lo = +a[1];
        if (la && lo) { lat = la; lon = lo; }
      }
    } catch (e) { /* 保留旧坐标 */ }
    if (!lat || !lon) return null; // 完全不知道在哪: 无天气层
    const w = await fetchJson('https://api.open-meteo.com/v1/forecast?latitude=' + lat.toFixed(3) +
      '&longitude=' + lon.toFixed(3) + '&current=temperature_2m,weather_code,is_day,wind_speed_10m&timezone=auto');
    const c = w && w.current;
    if (!c || c.weather_code == null) return null;
    let k = wmoKind(c.weather_code);
    // 大风的晴天=放风风筝日(阈值 18km/h)
    if (k === 'clear' && (c.wind_speed_10m || 0) >= 18) k = 'wind';
    s.weather = { k, t: Math.round(c.temperature_2m), day: !!c.is_day, code: c.weather_code,
      lat, lon, city: (s.weather && s.weather.city) || '', at: now };
    saveState();
    return s.weather;
  } catch (e) {
    return null;
  } finally {
    _inflight = false;
  }
}
