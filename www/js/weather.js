// 真实天气层(v1.8.23): IP 城市定位(零权限) + Open-Meteo(零密钥)。
// 产品红线: 体积极小、不阻塞启动、离线/失败一律静默降级(保留上次缓存, 没有缓存就没有天气层)。
// 数据节奏: 2 小时刷新一次; 冷启动 + 回前台 + 30 分钟定时器三个触发点都在 main.js。
// v1.8.24: 国内网络适配——定位双源链 ipinfo→pconline(省级坐标, GBK 解码); open-meteo 联通北京实测 1s 可达。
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

// 国内兜底定位: 太平洋电脑网 ipJson(2026-12-07 联通北京实测 https 可达 0.3s, 返回 GBK)。
// 只取省码 → 省政府中心坐标(天气雨带是天气尺度, 省级精度够用; ipinfo 主源仍是首选高精度源)
const PROV = { '11': [39.90, 116.40], '12': [39.10, 117.20], '13': [38.04, 114.51], '14': [37.87, 112.55],
  '15': [40.84, 111.75], '21': [41.80, 123.43], '22': [43.88, 125.32], '23': [45.75, 126.65],
  '31': [31.23, 121.47], '32': [32.06, 118.80], '33': [30.27, 120.15], '34': [31.86, 117.28],
  '35': [26.07, 119.30], '36': [28.68, 115.86], '37': [36.67, 117.02], '41': [34.76, 113.66],
  '42': [30.59, 114.31], '43': [28.21, 112.98], '44': [23.13, 113.26], '45': [22.82, 108.32],
  '46': [20.02, 110.33], '50': [29.56, 106.55], '51': [30.57, 104.07], '52': [26.60, 106.71],
  '53': [25.04, 102.71], '54': [29.65, 91.13], '61': [34.26, 108.94], '62': [36.06, 103.83],
  '63': [36.62, 101.78], '64': [38.47, 106.27], '65': [43.77, 87.62], '71': [25.03, 121.51],
  '81': [22.32, 114.17], '82': [22.20, 113.54] };
export async function geoByPconline() {
  let raw;
  try {
    raw = await new Promise((res, rej) => {
      let ctl, t;
      try { ctl = new AbortController(); } catch (e) {}
      t = setTimeout(() => { try { ctl && ctl.abort(); } catch (e) {} rej(0); }, 3500);
      fetch('https://whois.pconline.com.cn/ipJson.jsp?json=true', ctl ? { signal: ctl.signal } : undefined)
        .then(r => r.arrayBuffer()).then(b => { clearTimeout(t); res(b); })
        .catch(e => { clearTimeout(t); rej(e); });
    });
  } catch (e) { return null; }
  let j;
  try { // 响应是 GBK: TextDecoder('gbk') 解码(Chromium WebView 支持); 不支持时退 UTF-8(中文乱码但 proCode 是数字仍可用)
    let txt;
    try { txt = new TextDecoder('gbk').decode(raw); } catch (e) { txt = new TextDecoder().decode(raw); }
    j = JSON.parse(txt.replace(/^[\s\S]*?(?=\{)/, '').replace(/\}[\s\S]*$/, '}'));
  } catch (e) { return null; }
  if (!j || !j.proCode) return null; // 海外 IP 无省码: 放弃这条源
  const c = PROV[String(j.proCode).slice(0, 2)];
  return c ? { lat: c[0], lon: c[1], city: j.pro || '' } : null;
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
    // 坐标: ipinfo(实测国内联通可达 ~0.8s) → 失败用 pconline(国内 0.3s, 省级坐标) → 再失败沿用上次的坐标
    let lat = s.weather && s.weather.lat, lon = s.weather && s.weather.lon;
    try {
      const j = await fetchJson('https://ipinfo.io/json');
      if (j && typeof j.loc === 'string' && j.loc.includes(',')) {
        const a = j.loc.split(',');
        const la = +a[0], lo = +a[1];
        if (la && lo) { lat = la; lon = lo; }
      }
    } catch (e) { /* 转国内兜底 */ }
    if (!lat || !lon) {
      const g = await geoByPconline();
      if (g) { lat = g.lat; lon = g.lon; }
    }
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
