// 分析：复合元素蛊的「第二个元素」缺口 + 材料元素覆盖
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', '自创蛊_运行时.json'), 'utf8'));
const norm = e => String(e == null ? '' : e).replace(/道$/, '');

// 元素词表：取自原型里出现过的元素 + 常见名用字
const ELEMS = ['力道', '力', '星', '风', '光', '暗', '火', '魂', '律', '月', '水', '土', '画', '变化', '毒',
  '木', '血', '食', '阵', '骨', '气', '虚', '偷', '冰', '音', '宙', '雷', '炼', '金', '奴', '情',
  '刀', '剑', '智', '人', '魅', '云', '信', '宇', '兵', '梦', '运', '雨', '雪', '雾', '沙', '石',
  '铁', '铜', '银', '日', '阳', '阴', '影', '花', '草', '虫', '兽', '鸟', '鱼', '蛇', '狼', '虎'];
const ELEM_SET = new Set(ELEMS.map(norm));

function nameElems(name) {
  const s = String(name || '');
  const hits = [];
  // 长词优先，避免「力道」被拆成「力」
  const sorted = [...ELEMS].sort((a, b) => b.length - a.length);
  let rest = s;
  for (const e of sorted) {
    if (e.length >= 2 && rest.includes(e)) {
      const n = norm(e);
      if (ELEM_SET.has(n) && !hits.includes(n)) hits.push(n);
      rest = rest.split(e).join('|');
    }
  }
  for (const e of sorted) {
    if (e.length === 1 && rest.includes(e)) {
      const n = norm(e);
      if (ELEM_SET.has(n) && !hits.includes(n)) hits.push(n);
    }
  }
  return hits;
}

// 材料元素覆盖
const matByElem = {};
for (const [k, v] of Object.entries(R['材料'])) {
  for (const el of Object.keys(v.E || {})) {
    const n = norm(el);
    (matByElem[n] = matByElem[n] || []).push(k);
  }
}

const pairStat = {}, single = [], conflict = [];
let compound = 0, inferred = 0;
for (const [name, p] of Object.entries(R['原型'])) {
  const need = (p['必需元素'] || []).map(norm).filter(e => e && e !== '通用');
  const want2 = Number(p['元素需求数'] || 1) >= 2;
  if (!want2) continue;
  compound++;
  const main = norm(p['主元素']);
  const hits = nameElems(name).filter(e => e !== main);
  if (!hits.length) { single.push(name); continue; }
  const second = hits[0];
  inferred++;
  const key = [main, second].sort().join('+');
  pairStat[key] = (pairStat[key] || 0) + 1;
  const cover = (matByElem[main] || []).length && (matByElem[second] || []).length;
  if (!cover) conflict.push([name, main, second]);
}

const rows = Object.entries(pairStat).sort((a, b) => b[1] - a[1]);
console.log('复合元素蛊', compound, '｜名字能看出第二元素的', inferred, '｜看不出的', single.length);
console.log('不同元素对', rows.length);
console.log('按原型数排序（对 / 原型数）:');
for (const [k, n] of rows) console.log('  ' + k + '  ' + n);
console.log('\n第二元素在材料里完全没有的:', conflict.length);
console.log(conflict.slice(0, 12).map(x => x.join(' ')).join(' ｜ '));
console.log('\n元素 → 材料条数:');
console.log(Object.entries(matByElem).sort((a, b) => b[1].length - a[1].length)
  .map(([k, v]) => k + ':' + v.length).join(' '));
fs.writeFileSync(path.join(ROOT, '分析_元素配对.json'), JSON.stringify({ pairStat, single, conflict }, null, 1), 'utf8');