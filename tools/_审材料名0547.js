// 材料名审查：找出「非正常材料名」候选，并统计各处引用
const fs = require('fs');
const W = 'E:/安卓工程/';
const MAT = require(W + '材料总表.json');
const RT = require(W + 'server/自创蛊_运行时.json');
const mats = MAT['材料'];
const names = Object.keys(mats);

const SUS = /赌石|传承|类材料|蛊材|配方|酒方|眼珠|香料|四味|三皇五帝|蛊蜕|蛊师心脏|人气|天气|山气|地气|水气|泥气|血瑰|黑鬃|百兽王/;
const sus = names.filter(n => SUS.test(n));
console.log('== 可疑命名 ' + sus.length + ' 条 ==');
sus.forEach(n => {
  const m = mats[n];
  console.log(' ' + n + ' | T' + m.转数 + ' | ' + m.分类 + ' | E=' + JSON.stringify(m.E) + ' | 品相' + m.品相 + ' | 来源状态' + m.来源状态);
});

// 引用统计：runtime 材料的配方引用次数 / 原型输入材料 / 配方表
const protoC = {};
Object.values(RT['原型'] || {}).forEach(p => {
  (p['输入材料'] || []).forEach(x => { const n = typeof x === 'string' ? x : (x && (x['名称'] || x.n)); if (n) protoC[n] = (protoC[n] || 0) + 1; });
  (p['输入蛊虫解析'] || []).forEach(x => { const n = x && x.n; if (n) protoC[n] = (protoC[n] || 0) + 1; });
});
const recC = {};
try {
  const R = require(W + '合炼配方表.json');
  const walk = (o) => {
    if (!o) return;
    if (Array.isArray(o)) return o.forEach(walk);
    if (typeof o === 'object') {
      const nm = o['材料'] || o['输入材料'] || o['材料名'];
      if (Array.isArray(nm)) nm.forEach(x => { const s = typeof x === 'string' ? x : (x && (x['名称'] || x.n)); if (s) recC[s] = (recC[s] || 0) + 1; });
      Object.values(o).forEach(walk);
    }
  };
  walk(R);
} catch (e) { console.log('（配方表读取失败：' + e.message + '）'); }

console.log('== 可疑项的外部引用 ==');
sus.forEach(n => {
  const rt = (RT['材料'] || {})[n] || {};
  console.log(' ' + n + ' | 运行时配方引用=' + (rt['配方引用次数'] || 0) + ' | 原型输入=' + (protoC[n] || 0) + ' | 配方表=' + (recC[n] || 0));
});

// 全库对「蛊」以外的引用点：直接在源码里数
const files = ['server/index.js', 'engine.js', 'server/client.html'];
console.log('== 源码硬引用（出现次数） ==');
sus.forEach(n => {
  let hit = 0;
  files.forEach(f => { try { const s = fs.readFileSync(W + f, 'utf8'); hit += s.split(n).length - 1; } catch (e) {} });
  if (hit) console.log(' ' + n + ' → ' + hit);
});
console.log('（未列出的＝源码无硬引用）');
console.log('== 一转 食/通用 家族（检查转数合理性） ==');
names.filter(n => mats[n].转数 === 1 && (mats[n]['主元素'] === '食' || mats[n]['主元素'] === '通用')).forEach(n => {
  console.log(' ' + n + ' | ' + mats[n].分类 + ' | ' + JSON.stringify(mats[n].E));
});