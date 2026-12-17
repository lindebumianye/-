// 定位残留：打印 JSON 路径 + 字段值
const fs = require('fs');
const W = 'E:/安卓工程/';
const BAD = ['七种香料', '九种百兽王眼珠', '血瑰类材料', '黑鬃类材料', '音道蛊材', '音道蛊材（三转）', '音道蛊材（四转）',
  '酸甜苦辣四味美酒（二转）', '白骨山传承材料', '花酒传承', '花酿酒方', '赌石', '白银赌石', '紫晶赌石', '黄金赌石', '赤铁赌石'];
const FILES = ['材料总表.json', '材料图鉴.json', '2r数据.json', '历练点怪物表.json', 'server/自创蛊_运行时.json',
  '合炼配方表.json', '材料获取方式.json', '新增材料掉落明细.json', '材料挂点表.json'];
function walk(o, p, out) {
  if (typeof o === 'string') { BAD.forEach(b => { if (o.includes(b)) out.push(p + ' = ' + o.slice(0, 90)); }); return; }
  if (Array.isArray(o)) return o.forEach((x, i) => walk(x, p + '[' + i + ']', out));
  if (o && typeof o === 'object') Object.keys(o).forEach(k => { BAD.forEach(b => { if (k === b) out.push(p + '.<key ' + b + '>'); }); walk(o[k], p + '.' + k, out); });
}
FILES.forEach(f => {
  let o; try { o = JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { return; }
  const out = []; walk(o, f, out);
  if (out.length) { console.log('== ' + f + ' =='); out.slice(0, 12).forEach(x => console.log('  ' + x)); }
});