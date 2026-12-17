/* runtime/执行收敛.js —— 按 A0 真删清单（11 只）从各数据表里剔除
 *
 * 干跑：node runtime\执行收敛.js
 * 实写：node runtime\执行收敛.js --go
 *
 * 只删 A0 的 11 只；A1 分档、A2 改名、A3 补名单一律不动。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const GO = process.argv.includes('--go');
const R = __dirname;
const ROOT = path.join(R, '..');

const DEL = ['传奇蛊', '力气仙蛊', '灵涎蛊', '三气仙蛊', '熊力蛊',
  '地气仙蛊', '定仙游蛊', '人气仙蛊', '锁蛊', '天气仙蛊', '招灾蛊',
  // A2 异名副本：名单正名是「阴阳转身蛊」（四转治疗蛊，原著正文写法），
  // 游戏里另立了「阴阳转生蛊」且做成了 2850 伤害 —— 与治疗蛊定位相反，删副本留正名
  '阴阳转生蛊'];
const DELSET = new Set(DEL);

const log = [];
const L = s => { log.push(s); console.log(s); };

const readJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, o) => { if (GO) fs.writeFileSync(p, JSON.stringify(o, null, 2) + '\n', 'utf8'); };

/* ---------- ① object: 蛊名 -> 条目 ---------- */
function sweepObject(file, keyPath, label) {
  const p = path.join(R, file);
  if (!fs.existsSync(p)) { L('[跳过] ' + file + ' 不存在'); return; }
  const j = readJson(p);
  const box = keyPath ? j[keyPath] : j;
  if (!box || typeof box !== 'object' || Array.isArray(box)) { L('[跳过] ' + file + ' 结构不符'); return; }
  let n = 0;
  for (const k of DEL) if (k in box) { delete box[k]; n++; }
  L(label + ' :: 删 ' + n + ' / 原 ' + (Object.keys(box).length + n) + ' → ' + Object.keys(box).length);
  writeJson(p, j);
}

/* ---------- ② array: 每条有 名称/蛊名 字段 ---------- */
function sweepArray(file, keyPath, label) {
  const p = path.join(R, file);
  if (!fs.existsSync(p)) { L('[跳过] ' + file + ' 不存在'); return; }
  const j = readJson(p);
  const arr = keyPath ? j[keyPath] : j;
  if (!Array.isArray(arr)) { L('[跳过] ' + file + ' 不是数组'); return; }
  const before = arr.length;
  const kept = arr.filter(x => !DELSET.has(String(typeof x === 'string' ? x : (x.名称 || x.蛊名 || ''))));
  if (keyPath) j[keyPath] = kept; 
  L(label + ' :: 删 ' + (before - kept.length) + ' / 原 ' + before + ' → ' + kept.length);
  if (keyPath) writeJson(p, j);
}

/* ---------- ③ 递归清理任意结构里对 DEL 的引用 ---------- */
function sweepDeep(file, label) {
  const p = path.join(R, file);
  if (!fs.existsSync(p)) { L('[跳过] ' + file + ' 不存在'); return; }
  const j = readJson(p);
  let n = 0;
  const walk = node => {
    if (Array.isArray(node)) {
      for (const x of node) if (typeof x === 'string' && DELSET.has(x)) n++;
      return node.filter(x => !(typeof x === 'string' && DELSET.has(x)));
    }
    if (node && typeof node === 'object') {
      for (const k of Object.keys(node)) {
        if (DELSET.has(k)) { delete node[k]; n++; continue; }
        const v = node[k];
        if (typeof v === 'string' && DELSET.has(v)) { delete node[k]; n++; continue; }
        node[k] = walk(v);
      }
    }
    return node;
  };
  const out = walk(j);
  L(label + ' :: 清理引用 ' + n + ' 处');
  writeJson(p, out);
}

/* ---------- ④ 合炼配方：标停用而不是物理删 ---------- */
function stopRecipes(file, label) {
  const p = path.join(R, file);
  if (!fs.existsSync(p)) { L('[跳过] ' + file + ' 不存在'); return; }
  const j = readJson(p);
  const box = j.配方 || {};
  let n = 0;
  for (const id of Object.keys(box)) {
    const s = JSON.stringify(box[id]);
    const hit = DEL.filter(k => s.includes(k));
    if (hit.length) {
      box[id]['停用'] = true;
      box[id]['停用原因'] = '名单查无蛊参与：' + hit.join('、');
      n++;
      L('   配方 ' + id + ' 停用（' + hit.join('、') + '）');
    }
  }
  L(label + ' :: 停用配方 ' + n + ' 条');
  writeJson(p, j);
}

/* ---------- ⑤ engine.js ---------- */
function findObj(str, start) {
  let d = 0, i = start, quote = null, esc = false;
  while (i < str.length) {
    const ch = str[i];
    if (quote) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === '`') quote = ch;
    else if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return [start, i]; }
    i++;
  }
  throw new Error('括号未闭合');
}

/* GU_EQUIP 是纯 JSON 单行，可 parse 后删 key */
function sweepEquip(file, label) {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) { L('[跳过] ' + file + ' 不存在'); return; }
  let src = fs.readFileSync(p, 'utf8');
  const tag = 'const GU_EQUIP = ';
  const i = src.indexOf(tag);
  if (i < 0) { L(label + ' :: GU_EQUIP 未找到'); return; }
  const start = i + tag.length;
  const end = src.indexOf('};\n', start);
  const obj = JSON.parse(src.slice(start, end + 1));
  const before = Object.keys(obj).length;
  let n = 0;
  for (const k of DEL) if (k in obj) { delete obj[k]; n++; }
  src = src.slice(0, start) + JSON.stringify(obj) + src.slice(end + 1);
  L(label + ' :: GU_EQUIP 删 ' + n + '（' + before + '→' + Object.keys(obj).length + '）');
  if (GO) fs.writeFileSync(p, src, 'utf8');
}

/* GU_SKILLS 手写段是 JS 字面量（单引号 key、可能有注释），按括号匹配逐条摘除 */
function sweepSkillsHand(file, label) {
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) { L('[跳过] ' + file + ' 不存在'); return; }
  let src = fs.readFileSync(p, 'utf8');
  const tag = 'const GU_SKILLS = ';
  const a = src.indexOf(tag) + tag.length;
  if (a < tag.length) { L(label + ' :: GU_SKILLS 未找到'); return; }
  const [i, j] = findObj(src, a);
  let seg = src.slice(i, j + 1);
  const before = (seg.match(/'[^']+'\s*:/g) || []).length;
  let n = 0;
  for (const k of DEL) {
    const keyPos = seg.indexOf("'" + k + "'");
    if (keyPos < 0) continue;
    const brace = seg.indexOf('{', keyPos);
    const [, bj] = findObj(seg, brace);
    let st = keyPos;
    while (st > 0 && /[ \t\r\n]/.test(seg[st - 1])) st--;
    let en = bj + 1;
    while (en < seg.length && /[ \t]/.test(seg[en])) en++;
    if (seg[en] === ',') {
      en++;
      while (en < seg.length && /[ \t\r\n]/.test(seg[en])) en++;
    } else if (seg[st - 1] === ',') {
      st--;
      while (st > 0 && /[ \t\r\n]/.test(seg[st - 1])) st--;
    }
    seg = seg.slice(0, st) + seg.slice(en);
    n++;
  }
  try { new Function('return ' + seg); } catch (e) { L('!! GU_SKILLS 手写段语法校验失败：' + e.message); return; }
  const after = (seg.match(/'[^']+'\s*:/g) || []).length;
  L(label + ' :: GU_SKILLS 手写段删 ' + n + '（' + before + '→' + after + '）语法校验通过');
  if (GO) fs.writeFileSync(p, src.slice(0, i) + seg + src.slice(j + 1), 'utf8');
}

/* ---------- 执行 ---------- */
L('=== 目标：删除 ' + DEL.length + ' 只 ===');
L(DEL.join('、'));
L('');

sweepObject('蛊虫战斗表.json', '蛊虫', '蛊虫战斗表.json');
sweepArray('修订图鉴数据.json', '蛊虫', '修订图鉴数据.json');
sweepObject('修订蛊虫收录表.json', '蛊虫', '修订蛊虫收录表.json');
sweepArray('蛊虫加强表.json', '蛊虫', '蛊虫加强表.json');
sweepArray('四至五转蛊虫表.json', '蛊虫', '四至五转蛊虫表.json');
sweepObject('非战斗向蛊虫表.json', '蛊虫', '非战斗向蛊虫表.json');
sweepObject('蛊虫空窍效果表.json', '蛊虫', '蛊虫空窍效果表.json');
sweepObject('server/自创蛊_运行时.json', '原型', '自创蛊_运行时.原型');
sweepObject('server/自创蛊_运行时.json', '投料视图', '自创蛊_运行时.投料视图');
stopRecipes('合炼配方表.json', '合炼配方表.json');
sweepDeep('掉落表.json', '掉落表.json');
sweepDeep('新增材料掉落明细.json', '新增材料掉落明细.json');
sweepSkillsHand('engine.js', 'engine.js');
sweepEquip('engine.js', 'engine.js');

L('');
L('=== ' + (GO ? '已写入' : '干跑，未写入') + ' ===');