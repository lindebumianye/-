// v0.5.43：材料总表 → 自创蛊_运行时.json + engine.js MAT_SOURCES 同步
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const doc = JSON.parse(fs.readFileSync(path.join(ROOT, '材料总表.json'), 'utf8').replace(/^\uFEFF/, ''));
const M = doc.材料;
const CN = ['', '一', '二', '三', '四', '五'];

// 1) 数值补空
Object.values(M).forEach(m => {
  if (m.R == null) m.R = 1;
  if (m.S == null) m.S = 0;
  if (m.F == null) m.F = 3;
  if (m.M == null) m.M = 3;
});
fs.writeFileSync(path.join(ROOT, '材料总表.json'), JSON.stringify(doc, null, 2), 'utf8');

// 2) 运行时材料表
const RF = path.join(ROOT, 'server', '自创蛊_运行时.json');
const rt = JSON.parse(fs.readFileSync(RF, 'utf8').replace(/^\uFEFF/, ''));
const mats = rt.材料 || (rt.材料 = {});
let add = 0, upd = 0;
Object.keys(M).forEach(name => {
  const m = M[name];
  if (m.可作材料 === false) return;
  const mainEl = m.主元素 || Object.keys(m.E || {})[0] || '通用';
  const ev = (m.E && m.E[mainEl] != null) ? m.E[mainEl] : (3 + 2 * (Number(m.转数) || 1));
  const old = mats[name] || {};
  mats[name] = {
    名称: name,
    E: m.E || {},
    主元素: mainEl,
    主元素值: ev,
    F: Number(m.F) || 3,
    形态: old.形态 || '辅助',
    M: Number(m.M) || 3,
    作用方式: old.作用方式 || '持续',
    T: Number(m.转数) || 1,
    R: Number(m.R) || 1,
    S: Number(m.S) || 0,
    来源: old.来源 || '材料总表',
    获取方式: m.获取文案,
    推导置信度: old.推导置信度 || '高（材料总表人工定档）',
    配方引用次数: old.配方引用次数 || 0,
    仙材: !!m.仙材,
    品相: m.品相 || '凡',
    分类: m.分类 || '其他'
  };
  if (m.兽王眼) { mats[name].兽王眼 = true; }
  if (old.名称) upd++; else add++;
});
fs.writeFileSync(RF, JSON.stringify(rt, null, 2), 'utf8');
console.log('运行时材料：' + Object.keys(mats).length + '（新增 ' + add + ' / 更新 ' + upd + '）');

// 3) engine.js MAT_SOURCES
const map = {};
Object.keys(M).sort().forEach(n => { map[n] = M[n].获取文案 || ''; });
const line = '  const MAT_SOURCES = ' + JSON.stringify(map) + ';';
const EF = path.join(ROOT, 'engine.js');
let es = fs.readFileSync(EF, 'utf8');
const re = /  const MAT_SOURCES = \{[\s\S]*?\};\r?\n/;
if (!re.test(es)) { console.log('✗ engine.js 未找到 MAT_SOURCES 单行'); process.exit(1); }
es = es.replace(re, line + '\n');
// 兜底也改成读新表的获取文案（避免图鉴条目自带「未知」压过真源）
es = es.replace(
  /function matSourceOf\(d\) \{[\s\S]*?\n  \}/,
  'function matSourceOf(d) {\n' +
  '    if (!d) return \'\';\n' +
  '    const v = d.获取方式 && d.获取方式 !== \'未知\' ? d.获取方式 : MAT_SOURCES[d.名称];\n' +
  '    return (v && String(v).trim()) ? v : \'\';\n' +
  '  }'
);
fs.writeFileSync(EF, es, 'utf8');
console.log('MAT_SOURCES 条目：' + Object.keys(map).length + '，engine.js ' + fs.statSync(EF).size + ' 字节');