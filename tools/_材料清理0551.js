// v0.5.51：删「人窍」材料；「三皇五帝酒」从游戏内下线，三转生态位改名「青竹酿」
const fs = require('fs');
const W = 'E:/安卓工程/';
const OLD = '三皇五帝酒', NEW = '青竹酿';

function walk(o, fn) {
  if (Array.isArray(o)) {
    for (let i = o.length - 1; i >= 0; i--) {
      if (typeof o[i] === 'string') { if (fn.str) o[i] = fn.str(o[i]); }
      else walk(o[i], fn);
    }
    return o;
  }
  if (o && typeof o === 'object') {
    for (const k of Object.keys(o)) {
      const nv = fn.str ? fn.str(k) : k;
      let v = o[k];
      if (typeof v === 'string') v = fn.str(v);
      else walk(v, fn);
      if (nv !== k) { delete o[k]; o[nv] = v; } else o[k] = v;
    }
  }
  return o;
}
const strFn = s => s.split(OLD).join(NEW);

/* ① 材料总表：删 人窍，改名 三皇五帝酒→青竹酿 并补注 */
let mt = JSON.parse(fs.readFileSync(W + '材料总表.json', 'utf8'));
const M = mt['材料'];
console.log('材料总表 原 ' + Object.keys(M).length + ' 条');
if (M['人窍']) { delete M['人窍']; console.log('  删 人窍 ✓'); }
if (M[OLD]) {
  const e = M[OLD];
  delete M[OLD];
  e['名称'] = NEW;
  e['分类'] = '美酒';
  e['来源'] = '自拟（顶替原著八转「三皇五帝酒」的三转酒类生态位）';
  e['转数依据'] = '三转·凡；原有数值与商铺位不变，仅改名（三皇五帝酒按原著为八转，本轮从游戏内下线）';
  e['获取文案'] = '【三转·凡】购买：三寨商铺常驻（180 元石）／城内材料铺常驻';
  e['说明'] = '青竹酿：青茅山青竹酒坊所酿的三转酒，酒虫一系的基础引子；原著「三皇五帝酒」为八转，已从本作移除';
  M[NEW] = e;
  console.log('  三皇五帝酒 → 青竹酿 ✓');
}
walk(mt, { str: strFn });
fs.writeFileSync(W + '材料总表.json', JSON.stringify(mt, null, 1), 'utf8');
console.log('材料总表 现 ' + Object.keys(M).length + ' 条');

/* ② 图鉴 / 获取方式 / 掉落表 / 怪物表：改名 + 删人窍 */
for (const f of ['材料图鉴.json', '材料获取方式.json', '掉落表.json', '历练点怪物表.json']) {
  let d = JSON.parse(fs.readFileSync(W + f, 'utf8'));
  let removed = 0;
  // 删 掉落 数组里的 人窍
  (function drop(o) {
    if (Array.isArray(o)) {
      for (let i = o.length - 1; i >= 0; i--) {
        if (o[i] === '人窍') { o.splice(i, 1); removed++; continue; }
        if (o[i] && typeof o[i] === 'object') {
          if (o[i]['名称'] === '人窍' || o[i]['材料'] === '人窍') { o.splice(i, 1); removed++; continue; }
          drop(o[i]);
        }
      }
      return;
    }
    if (o && typeof o === 'object') for (const k of Object.keys(o)) {
      if (k === '人窍') { delete o[k]; removed++; continue; }
      drop(o[k]);
    }
  })(d);
  const before = JSON.stringify(d).split(OLD).length - 1;
  walk(d, { str: strFn });
  fs.writeFileSync(W + f, JSON.stringify(d, null, 1), 'utf8');
  console.log(f + '：删 人窍 ' + removed + ' 处 · 三皇五帝酒→青竹酿 ' + before + ' 处');
}