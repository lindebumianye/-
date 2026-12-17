// 逐表比对「线上有 / 本地有」的名称差集，确认本地删掉的是否就是重名蛊
const fs = require('fs');
const load = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const dir = 'E:/安卓工程/tools/_online/';
function namesOf(o) {
  // 兼容 array / {蛊虫:{}} / {蛊虫:[]} / {怪物:{}} / 纯对象键
  if (Array.isArray(o)) return o.map(x => x && (x.名称 || x.蛊名 || x.名)).filter(Boolean);
  if (o && typeof o === 'object') {
    if (Array.isArray(o.蛊虫)) return o.蛊虫.map(x => x && (x.名称 || x.蛊名)).filter(Boolean);
    if (o.蛊虫 && typeof o.蛊虫 === 'object') return Object.keys(o.蛊虫);
    if (Array.isArray(o.怪物)) return o.怪物.map(x => x && (x.名称 || x.名)).filter(Boolean);
    if (o.怪物 && typeof o.怪物 === 'object') return Object.keys(o.怪物);
    return Object.keys(o);
  }
  return [];
}
function diff(n, pick) {
  const A = load('E:/安卓工程/' + n), B = load(dir + n);
  const a = new Set(namesOf(pick ? pick(A) : A)), b = new Set(namesOf(pick ? pick(B) : B));
  const onlyLocal = [...a].filter(x => !b.has(x)), onlyOnline = [...b].filter(x => !a.has(x));
  console.log('=== ' + n + ' ===');
  console.log('  本地 ' + a.size + ' / 线上 ' + b.size);
  console.log('  只在本地(' + onlyLocal.length + '): ' + (onlyLocal.slice(0, 14).join('、') || '无'));
  console.log('  只在线上(' + onlyOnline.length + '): ' + (onlyOnline.slice(0, 14).join('、') || '无'));
}
diff('蛊虫图鉴.json');
diff('四至五转蛊虫表.json');
diff('蛊虫空窍效果表.json');
diff('不可使用蛊虫表.json', o => o.蛊虫);
const A2 = load('E:/安卓工程/2r数据.json'), B2 = load(dir + '2r数据.json');
const ka = new Set(Object.keys(A2.冒险层效果 || {})), kb = new Set(Object.keys(B2.冒险层效果 || {}));
console.log('=== 2r数据 冒险层效果 ===');
console.log('  只在本地: ' + ([...ka].filter(x => !kb.has(x)).join('、') || '无'));
console.log('  只在线上: ' + ([...kb].filter(x => !ka.has(x)).join('、') || '无'));