// 打印每种体型成年/幼年的 ASCII 剪影, 便于人工核对轮廓
import { Px, drawBody, PALETTES, BODY_SIZE } from './js/pet.js';

const pal = PALETTES[0];

function dump(kind, rx, ry, label) {
  const grid = new Map();
  let cur = '';
  const ctx = {};
  Object.defineProperty(ctx, 'fillStyle', { set(v) { cur = v; }, get() { return cur; } });
  ctx.fillRect = (x, y, w, h) => {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) grid.set((y + j) * 24 + (x + i), cur);
  };
  const px = new Px(ctx, 24, 24);
  drawBody(px, kind, pal, 12, 21 - ry, rx, ry, 'open', {});
  let out = `--- ${kind} ${label} ---\n`;
  for (let y = 0; y < 24; y++) {
    let row = '';
    for (let x = 0; x < 24; x++) {
      const h = grid.get(y * 24 + x);
      if (!h) { row += ' '; continue; }
      if (h === pal.body) row += '#';
      else if (h === pal.dark) row += 'x';
      else if (h === pal.light) row += '.';
      else if (h === '#5b4a42' || h === '#3f3a38') row += '@';
      else if (h === '#e8a54b') row += 'O';
      else if (h === '#c9852f') row += 'o';
      else if (h === '#f4f0e6') row += 'W';
      else if (h === '#e8a598') row += 'r';
      else row += '?';
    }
    if (row.trim()) out += row + '\n';
  }
  return out;
}

for (const k of (process.argv.length > 2 ? process.argv.slice(2) : Object.keys(BODY_SIZE))) {
  const s = BODY_SIZE[k] || [7, 7, 5, 5];
  console.log(dump(k, s[0], s[1], 'adult'));
  console.log(dump(k, s[2], s[3], 'baby'));
}
