// 分析 v2：只认真正的「道」元素，输出 元素对 → 原型 / 最低转数
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', '自创蛊_运行时.json'), 'utf8'));
const norm = e => String(e == null ? '' : e).replace(/道$/, '');

// 真正的元素词（来自原型 vocabulary，去掉「通用」）
const ELEMS = ['力道', '星', '风', '光', '暗', '火', '魂', '律', '月', '水', '土', '画', '变化', '毒',
  '木', '血', '食', '阵', '骨', '气', '虚', '偷', '冰', '音', '宙', '雷', '炼', '金', '奴', '情',
  '刀', '剑', '智', '人', '魅', '云', '信', '宇', '兵', '梦', '运'];

function nameElems(name) {
  const s = String(name || '');
  const hits = [];
  let rest = s;
  for (const e of [...ELEMS].sort((a, b) => b.length - a.length)) {
    if (e.length >= 2 && rest.includes(e)) {
      const n = norm(e);
      if (!hits.includes(n)) hits.push(n);
      rest = rest.split(e).join('|');
    }
  }
  for (const e of ELEMS) {
    if (e.length === 1 && rest.includes(e)) {
      const n = norm(e);
      if (!hits.includes(n)) hits.push(n);
    }
  }
  return hits;
}

const matByElem = {};
for (const [k, v] of Object.entries(R['材料'])) for (const el of Object.keys(v.E || {})) {
  const n = norm(el); (matByElem[n] = matByElem[n] || []).push(k);
}

const pairs = {}; const noSignal = [];
for (const [name, p] of Object.entries(R['原型'])) {
  if (Number(p['元素需求数'] || 1) < 2) continue;
  const main = norm(p['主元素']);
  const second = nameElems(name).find(e => e !== main);
  if (!second) { noSignal.push(name); continue; }
  const key = [main, second].sort().join('+');
  pairs[key] = pairs[key] || { n: 0, minT: 9, main, second, names: [] };
  pairs[key].n++;
  pairs[key].minT = Math.min(pairs[key].minT, Number(p.T || 1));
  pairs[key].names.push(name + '(T' + p.T + ')');
}

const list = Object.entries(pairs).sort((a, b) => a[1].minT - b[1].minT || b[1].n - a[1].n);
console.log('元素对', list.length, '｜无名字信号的复合蛊', noSignal.length);
for (const [k, v] of list) {
  const hasA = (matByElem[v.main] || []).length, hasB = (matByElem[v.second] || []).length;
  console.log('  ' + k.padEnd(8) + ' T' + v.minT + ' 原型' + String(v.n).padEnd(2) +
    ' 材料(主' + hasA + '/次' + hasB + ')  ' + v.names.slice(0, 3).join(' '));
}
fs.writeFileSync(path.join(ROOT, '分析_元素配对.json'), JSON.stringify({ pairs, noSignal }, null, 1), 'utf8');