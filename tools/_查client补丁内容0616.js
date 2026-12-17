const fs = require('fs');
const f = process.argv[2];
const L = fs.readFileSync(f, 'utf8').split('\n');
function grab(prefix) {
  const l = L.find(x => x.startsWith(prefix));
  if (!l) return null;
  let s = l.slice(prefix.length).trim();
  if (s.endsWith(';')) s = s.slice(0, -1);
  return JSON.parse(s);
}
const mp = grab('window.QM_MAT_PATCH = ');
const rp = grab('window.QM_RECIPE_PATCH = ');
console.log(f);
console.log(' MAT_PATCH 四味keys:', Object.keys(mp).filter(k => k.includes('四味美酒')));
for (const k of ['酸甜苦辣四味美酒', '酸甜苦辣四味美酒（三转）', '酸味美酒', '醉仙酿']) console.log('  ', k, JSON.stringify(mp[k]));
console.log(' RECIPE_PATCH has HL001:', !!rp.HL001, 'HL134:', !!rp.HL134, 'keys', Object.keys(rp).length);
console.log('  HL001 patch:', rp.HL001 ? JSON.stringify({ 输入材料: rp.HL001.输入材料, 输入材料原文: rp.HL001.输入材料原文, 新增材料: rp.HL001.新增材料, 成功率: rp.HL001.成功率 }) : '无');
console.log('  HL134 patch:', rp.HL134 ? JSON.stringify({ 输入材料: rp.HL134.输入材料, 输入材料原文: rp.HL134.输入材料原文, 新增材料: rp.HL134.新增材料, 成功率: rp.HL134.成功率 }) : '无');
// 也看 GU_CRAFT_DATA 基线配方里的 HL001/HL134
const gl = L.find(x => x.startsWith('window.GU_CRAFT_DATA = '));
if (gl) {
  const base = JSON.parse(gl.slice('window.GU_CRAFT_DATA = '.length).replace(/;\s*$/, ''));
  console.log(' 基线材料四味keys:', Object.keys(base.材料).filter(k => k.includes('四味美酒')));
  for (const id of ['HL001', 'HL134']) {
    const r = base.配方[id];
    console.log(' 基线配方', id, r ? JSON.stringify({ 输入材料: r.输入材料, 输入材料原文: r.输入材料原文, 成功率: r.成功率 }) : '无');
  }
}