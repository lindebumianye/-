// 找出待删/待改名材料在运行时配方、合炼配方表里的具体位置
const W = 'E:/安卓工程/';
const RT = require(W + 'server/自创蛊_运行时.json');
const DEL = ['赌石', '白银赌石', '紫晶赌石', '黄金赌石', '赤铁赌石', '白骨山传承材料', '花酒传承', '花酿酒方', '九种百兽王眼珠', '七种香料'];
const REN = { '血瑰类材料': '血瑰', '黑鬃类材料': '黑鬃', '音道蛊材': '音魄砂', '音道蛊材（三转）': '音魄砂（三转）', '音道蛊材（四转）': '音魄砂（四转）' };
const ALL = DEL.concat(Object.keys(REN));

console.log('== 运行时 配方 段结构 ==');
const R = RT['配方'];
console.log('类型', Array.isArray(R) ? 'array(' + R.length + ')' : typeof R + ' 键数' + Object.keys(R || {}).length);
const sample = Array.isArray(R) ? R[0] : R[Object.keys(R)[0]];
console.log(JSON.stringify(sample).slice(0, 400));

function scan(obj, path, out) {
  if (!obj) return;
  if (Array.isArray(obj)) return obj.forEach((x, i) => scan(x, path + '[' + i + ']', out));
  if (typeof obj === 'object') {
    Object.keys(obj).forEach(k => {
      if (ALL.includes(k)) out.push(path + '.' + k);
      scan(obj[k], path + '.' + k, out);
    });
  }
}
const out = [];
scan(RT, 'rt', out);
console.log('== 运行时命中 ==');
out.forEach(x => console.log(' ' + x));

const F = require(W + '合炼配方表.json');
const out2 = [];
scan(F, 'fx', out2);
console.log('== 合炼配方表命中 ==');
out2.slice(0, 40).forEach(x => console.log(' ' + x));