// 流派校正落地：把 修订图鉴数据_流派校正.json 的 转数 / 流派 同步到所有数据源
// 用法：node tools\流派校正落地.js [--write]
// 覆盖：修订图鉴数据(json/js) · 修订蛊虫收录表(json/js) · 蛊虫战斗表 · 四至五转蛊虫表 ·
//       蛊虫图鉴(GUDOC) · server\自创蛊_运行时(原型 / 投料视图)
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');

const calib = JSON.parse(fs.readFileSync(path.join(RT, '修订图鉴数据_流派校正.json'), 'utf8'))['蛊虫'] || [];
const map = new Map();
for (const g of calib) map.set(g['名称'], g);

const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const zhuanOf = n => (CN[Number(n) - 1] ? CN[Number(n) - 1] : String(n)) + '转';
const mainSchool = s => String(s || '').split(/[／/、·,，]/)[0].trim();
const hasSchool = a => !!(a && a['流派'] && String(a['流派']).trim());

function readJSON(f) { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); }
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  const out = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : '');
  if (WRITE) fs.writeFileSync(file, out, 'utf8');
}

const total = { z: 0, s: 0 };
function report(label, file, r) {
  console.log(`${label.padEnd(12)} ${path.relative(ROOT, file).padEnd(34)} 命中 ${String(r.n).padStart(3)}  转数改 ${String(r.dz).padStart(2)}  流派改 ${String(r.ds).padStart(3)}`);
  total.z += r.dz; total.s += r.ds;
}

function applyTo(o, a, keyName) {
  let dz = 0, ds = 0;
  if (Number(o['转数']) !== Number(a['转数'])) dz++;
  o['转数'] = a['转数'];
  o['转数原文'] = a['转数原文'] || zhuanOf(a['转数']);
  if (hasSchool(a)) {
    if ((o['流派'] || '') !== a['流派']) ds++;
    o['流派'] = a['流派'];
  }
  return { dz, ds };
}

// ① 修订图鉴数据.json
function doRevCodex(file) {
  const doc = readJSON(file);
  const arr = doc['蛊虫'] || [];
  let n = 0, dz = 0, ds = 0;
  for (const g of arr) {
    const a = map.get(g['名称']); if (!a) continue;
    const r = applyTo(g, a); dz += r.dz; ds += r.ds; n++;
  }
  saveJSON(file, doc);
  report('图鉴主列表', file, { n, dz, ds });
}
// ② 蛊虫战斗表.json
function doBattle(file) {
  const doc = readJSON(file);
  const gu = doc['蛊虫'] || {};
  let n = 0, dz = 0, ds = 0;
  for (const k of Object.keys(gu)) {
    const a = map.get(gu[k]['名称'] || k); if (!a) continue;
    const r = applyTo(gu[k], a); dz += r.dz; ds += r.ds; n++;
  }
  saveJSON(file, doc);
  report('战斗表', file, { n, dz, ds });
}
// ③ 四至五转蛊虫表.json
function doGU45(file) {
  const doc = readJSON(file);
  const arr = doc['蛊虫'] || [];
  let n = 0, dz = 0, ds = 0;
  for (const g of arr) {
    const a = map.get(g['名称']); if (!a) continue;
    const r = applyTo(g, a); dz += r.dz; ds += r.ds; n++;
  }
  saveJSON(file, doc);
  report('四至五转表', file, { n, dz, ds });
}
// ④ 蛊虫图鉴.json（GUDOC）
function doGUDOC(file) {
  const doc = readJSON(file);
  const arr = doc['蛊虫'] || [];
  let n = 0, dz = 0, ds = 0;
  for (const g of arr) {
    const a = map.get(g['名称']); if (!a) continue;
    const r = applyTo(g, a); dz += r.dz; ds += r.ds; n++;
  }
  saveJSON(file, doc);
  report('蛊虫图鉴', file, { n, dz, ds });
}
// ⑤ 修订蛊虫收录表.json
function doShouLu(file) {
  const doc = readJSON(file);
  const gu = doc['蛊虫'] || {};
  let n = 0, dz = 0, ds = 0;
  for (const k of Object.keys(gu)) {
    const a = map.get(gu[k]['蛊名'] || k); if (!a) continue;
    const want = a['转数原文'] || zhuanOf(a['转数']);
    if (gu[k]['转数原文'] !== want) dz++;
    gu[k]['转数原文'] = want;
    if (hasSchool(a)) {
      if ((gu[k]['流派'] || '') !== a['流派']) ds++;
      gu[k]['流派'] = a['流派'];
    }
    n++;
  }
  saveJSON(file, doc);
  report('修订收录表', file, { n, dz, ds });
}
// ⑥ server\自创蛊_运行时.json（原型 / 投料视图）
function doCraft(file) {
  const doc = readJSON(file);
  const proto = doc['原型'] || {}, feed = doc['投料视图'] || {};
  let n = 0, dz = 0, ds = 0;
  function fix(o, name) {
    const a = map.get(name); if (!a) return false;
    const t = Number(a['转数']);
    let touched = false;
    if (hasSchool(a)) {
      const main = mainSchool(a['流派']);
      if (o['流派'] !== main) { o['流派'] = main; ds++; touched = true; }
      if (o['流派原文'] !== undefined && o['流派原文'] !== a['流派']) { o['流派原文'] = a['流派']; touched = true; }
      if (main) {
        /* v0.5.7 修正：元素键必须是「单字元素」（火／金／人…），不能写成「火道」——
         * 材料表的元素词表是单字，写成 X道 会让合炼元素交集恒为空（合炼矩阵 T2 掉到 0%）。*/
        const VOC = new Set(['食', '通用', '木', '星', '人', '气', '光', '火', '水', '血', '骨', '冰', '阵', '土', '暗', '金', '魂', '毒', '力道', '月', '雷',
          '风', '画', '变化', '运', '奴', '律', '炼', '偷', '音', '智', '刀', '剑', '信', '云', '宇', '宙', '梦', '情', '魅', '兵', '虚', '阴阳']);
        const nb = k => {
          if (typeof k !== 'string' || !k) return k;
          if (VOC.has(k)) return k;
          if (k.endsWith('道')) { const b = k.slice(0, -1); if (VOC.has(b)) return b; }
          return k;
        };
        const E = o['E'];
        if (E && typeof E === 'object') {
          const keys = Object.keys(E);
          if (keys.some(k => nb(k) !== k)) {
            const ne = {}; for (const k of keys) ne[nb(k)] = (ne[nb(k)] || 0) + E[k];
            o['E'] = ne; touched = true;
          }
        }
        if (typeof o['主元素'] === 'string' && nb(o['主元素']) !== o['主元素']) { o['主元素'] = nb(o['主元素']); touched = true; }
        if (Array.isArray(o['必需元素'])) {
          const n2 = o['必需元素'].map(nb);
          if (JSON.stringify(n2) !== JSON.stringify(o['必需元素'])) { o['必需元素'] = n2; touched = true; }
        }
      }
    }
    const zt = a['转数原文'] || zhuanOf(t);
    if (o['转数原文'] !== zt) { o['转数原文'] = zt; dz++; touched = true; }
    if (o['T'] !== undefined && o['T'] !== Math.min(t, 5)) { o['T'] = Math.min(t, 5); touched = true; }
    if (t > 5) {
      if (!o['仙蛊']) { o['仙蛊'] = true; touched = true; }
      o['可产出'] = false;
      if (o['可作材料'] !== undefined) o['可作材料'] = false;
    } else if (o['仙蛊']) { delete o['仙蛊']; touched = true; }
    return touched;
  }
  for (const name of Object.keys(proto)) { if (fix(proto[name], proto[name]['名称'] || name)) n++; }
  for (const name of Object.keys(feed)) { if (fix(feed[name], feed[name]['名称'] || name)) n++; }
  saveJSON(file, doc);
  report('自创蛊运行时', file, { n, dz, ds });
}

for (const [file, fn] of [
  ['修订图鉴数据.json', doRevCodex],
  ['蛊虫战斗表.json', doBattle],
  ['四至五转蛊虫表.json', doGU45],
  ['蛊虫图鉴.json', doGUDOC],
  ['修订蛊虫收录表.json', doShouLu],
]) {
  for (const dir of [ROOT, RT]) {
    const p = path.join(dir, file);
    if (fs.existsSync(p)) fn(p); else console.log('  -- 缺文件 ' + p);
  }
}
for (const p of [path.join(ROOT, 'server', '自创蛊_运行时.json'), path.join(RT, 'server', '自创蛊_运行时.json')]) {
  if (fs.existsSync(p)) doCraft(p); else console.log('  -- 缺文件 ' + p);
}

// ⑦ runtime 的两份 .js 副本与 JSON 同源
function syncJS(jsonFile, jsFile, header, varname) {
  if (!fs.existsSync(jsonFile)) return;
  const doc = readJSON(jsonFile);
  const out = header + '\n' + varname + ' = ' + JSON.stringify(doc, null, 2) + ';\n';
  if (WRITE) fs.writeFileSync(jsFile, out, 'utf8');
  console.log('  js 副本 ' + path.relative(ROOT, jsFile));
}
syncJS(path.join(RT, '修订图鉴数据.json'), path.join(RT, '修订图鉴数据.js'),
  '/* 阶段2t+新分类：与 修订图鉴数据.json 同源；2026-12-11 按核查后转数重排、2026-12-13 流派校正 */', 'window.GU_REV_CODEX');
syncJS(path.join(RT, '修订蛊虫收录表.json'), path.join(RT, '修订蛊虫收录表.js'),
  '/* 阶段2s/2t/2u+新分类：与 修订蛊虫收录表.json 同源 */', 'window.GU_REV');

console.log(`\n合计：转数改 ${total.z} 处 · 流派改 ${total.s} 处`);
console.log('模式：' + (WRITE ? '已写入' : '试运行（加 --write 才落盘）'));