// pixify — 把界面上的 emoji 统一替换为像素图标(实测24px过线的才入表;
// select/option/输入框内的 emoji 保留,原生控件无法渲染图片)
import { PIX_URL } from './pixel-icons.js';

// emoji → 像素图 key(只映射"实物即含义"级,歧义项保留 emoji)
const EMOJI2PIX = {
  '📜':'bell','📚':'openbook','💬':'chat2','⏰':'alarm','🌅':'sunrise','🧘':'dart',

  '🏠': 'home', '📋': 'quests', '⚔️': 'sword', '⚙️': 'gear', '🏅': 'medal', '🎁': 'gift',
  '📊': 'chart', '📜': 'book', '📦': 'box', '💭': null, '💰': 'coin', '💎': 'gem',
  '⚡': 'bolt', '✅': 'check', '✕': 'close', '➕': 'plus', '⬆️': 'arrowup', '🔥': 'flame',
  '✨': 'sparkle', '💫': 'sparkle', '🌟': 'star', '★': null, '🌌': 'star', '🎉': 'party',
  '🌙': 'moon', '☀️': 'sun', '🌅': 'sun', '🌱': 'sprout', '🌿': 'leaf', '🌳': 'tree',
  '🏔️': 'mountain', '🎋': 'bamboo', '🦉': 'owl', '🐦': 'bird', '🔄': 'refresh',
  '💚': 'heart', '🤍': 'heart', '💙': 'book', '💛': 'clock', '🕐': 'clock', '📚': 'book',
  '💗': 'chat', '💬': 'chat', '💜': 'coin', '💠': 'gem', '🎯': 'target', '💡': 'bulb',
  '💪': 'muscle', '🏃': 'run', '🧠': 'brain', '🔒': 'lock', '👤': 'user', '💾': 'save',
  '📤': 'export', '📥': 'import', '🗑️': 'trash', '🗡️': 'sword', '🛡️': 'shield',
  '👑': 'crown', '🏆': 'trophy', '🌈': 'grid', '🎨': 'palette', '❤️': 'palette',
  '🔹': 'close', '🔸': 'plus', '🥚': 'egg', '🐣': 'chick', '🌐': 'world', '✏️': 'edit',
};

// 只保留有像素图且图确实存在的项
for (const [e, k] of Object.entries(EMOJI2PIX)) {
  if (!k || !PIX_URL[k]) delete EMOJI2PIX[e];
}

function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
const keys = Object.keys(EMOJI2PIX).sort((a, b) => b.length - a.length);
const RE2 = new RegExp('(?:' + keys.map(esc).join('|') + ')', 'g');

const SKIP = new Set(['SELECT', 'OPTION', 'TEXTAREA', 'INPUT', 'TITLE', 'STYLE', 'SCRIPT', 'NOSCRIPT']);

function pixifyNode(node) {
  const text = node.nodeValue;
  if (!text || !RE2.test(text)) { RE2.lastIndex = 0; return; }
  RE2.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0, m;
  while ((m = RE2.exec(text))) {
    if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
    const img = document.createElement('img');
    img.className = 'pixicon';
    img.src = PIX_URL[EMOJI2PIX[m[0]]];
    img.alt = '';
    frag.appendChild(img);
    last = m.index + m[0].length;
  }
  if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
  node.parentNode.replaceChild(frag, node);
}

function walk(root) {
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const todo = [];
  let n;
  while ((n = tw.nextNode())) {
    if (!RE2.test(n.nodeValue)) { RE2.lastIndex = 0; continue; }
    RE2.lastIndex = 0;
    let skip = false, p = n.parentNode;
    while (p && p !== root) { if (SKIP.has(p.tagName)) { skip = true; break; } p = p.parentNode; }
    if (!skip && n.nodeValue) todo.push(n);
  }
  todo.forEach(pixifyNode);
}

let queued = false;
function schedule() {
  if (queued) return;
  queued = true;
  setTimeout(() => { queued = false; walk(document.body); }, 50);
}

export function startPixify() {
  walk(document.body);
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true });
}
