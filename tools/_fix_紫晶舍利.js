// 紫晶舍利蛊：流派校正为人道后，机制介绍仍写「对敌方单体造成 9,500 点伤害」→ 改为人道口径（回血 + 增幅）
// 只动这一只，按对象定位改字段，不做全仓文本替换。用法：node tools\_fix_紫晶舍利.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const WRITE = process.argv.includes('--write');
const NAME = '紫晶舍利蛊';

const NEW = {
  效果: '回复自身 9,500 点气血，并使自身力量+20%，持续3回合，冷却5回合，消耗150点真元',
  简介: '人道：以紫晶舍利温养己身，回复气血并增幅力量',
  冒险: '人道：以舍利续命，赶路时缓慢回复气血',
  备注: '人道口径：舍利温养己身，不伤敌手｜沿用手册已设定的战斗层数值',
};

const hits = {};
function note(f) { hits[f] = (hits[f] || 0) + 1; }
function replText(s) {
  let out = String(s);
  out = out.replace(/对敌方单体造成\s*9,?500\s*点伤害/g, '回复自身 9,500 点气血');
  out = out.replace(/负重／搬运改为力量增益/g, '人道口径：舍利温养己身');
  return out;
}

function walk(node, file, keysPath) {
  if (!node || typeof node !== 'object') return;
  const isGu = node['名称'] === NAME || node['蛊名'] === NAME;
  if (isGu) {
    let touched = 0;
    for (const k of Object.keys(node)) {
      const v = node[k];
      if (typeof v === 'string') {
        const nv = replText(v);
        if (nv !== v) { node[k] = nv; touched++; }
      } else if (Array.isArray(v)) {
        v.forEach((x, i) => {
          if (typeof x === 'string') {
            const nv = replText(x);
            if (nv !== x) { v[i] = nv; touched++; }
          }
        });
      }
    }
    // 简介：只有原本是「负重搬运」的才改
    if (typeof node['简介'] === 'string' && /负重搬运/.test(node['简介'])) { node['简介'] = NEW['简介']; touched++; }
    // 冒险栏
    for (const k of ['冒险', '冒险层', '形态考据']) {
      const v = node[k];
      if (typeof v === 'string' && /负重|破障/.test(v)) { node[k] = NEW['冒险']; touched++; }
      else if (Array.isArray(v)) v.forEach((x, i) => { if (typeof x === 'string' && /负重|破障/.test(x)) { v[i] = NEW['冒险']; touched++; } });
    }
    // 收录表的「备注」
    if (typeof node['备注'] === 'string' && /负重|力量增益/.test(node['备注'])) { node['备注'] = NEW['备注']; touched++; }
    // 自创蛊原型：形态 + 基础数值键名
    if (node['形态'] === '攻击' && node['基础数值']) { node['形态'] = '治疗'; touched++; }
    if (node['基础数值'] && typeof node['基础数值'] === 'object' && node['基础数值']['伤害'] !== undefined) {
      const bv = node['基础数值'];
      const nv = {};
      for (const k of Object.keys(bv)) nv[k === '伤害' ? '治疗' : k] = bv[k];
      node['基础数值'] = nv; touched++;
    }
    if (touched) note(file);
  }
  for (const k of Object.keys(node)) walk(node[k], file, keysPath + '/' + k);
}

const FILES = [
  '修订图鉴数据.json', '修订蛊虫收录表.json', '四至五转蛊虫表.json', '蛊虫图鉴.json',
  'server/自创蛊_运行时.json',
];
for (const rel of FILES) {
  for (const dir of [ROOT, path.join(ROOT, 'runtime')]) {
    const p = path.join(dir, rel);
    if (!fs.existsSync(p)) { console.log('  -- 缺文件 ' + p); continue; }
    const raw = fs.readFileSync(p, 'utf8');
    const doc = JSON.parse(raw.replace(/^\uFEFF/, ''));
    walk(doc, path.relative(ROOT, p), '');
    if (WRITE) {
      const trailing = /\n$/.test(raw);
      fs.writeFileSync(p, (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(doc, null, 2) + (trailing ? '\n' : ''), 'utf8');
    }
  }
}
console.log('命中文件：', hits);
console.log(WRITE ? '已写入' : '试运行（加 --write 才落盘）');