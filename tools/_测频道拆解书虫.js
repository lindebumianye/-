const fs = require('fs');
const ROOT = 'E:/安卓工程';
const vm = require('vm');
const src = fs.readFileSync(ROOT + '/engine.js', 'utf8');
const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
box.window = box; box.globalThis = box; box.self = box;
vm.createContext(box);
vm.runInContext(src, box, { timeout: 30000 });
const E = box.ENGINE || box.window.ENGINE;
let pass = 0, fail = 0;
const t = (n, c, e) => { if (c) { pass++; console.log('  ✔ ' + n); } else { fail++; console.log('  ✘ ' + n + (e !== undefined ? ' → ' + e : '')); } };

console.log('\n【一】纸鹤蛊 · 世界频道');
const sv = fs.readFileSync(ROOT + '/server/index.js', 'utf8');
t('world_chat 有 freeChat 初始化 50', sv.includes("p.freeChat == null) p.freeChat = 50"));
t('免费次数 > 0 时递减', sv.includes('p.freeChat = Number(p.freeChat) - 1'));
t('耗尽后查纸鹤蛊', sv.includes("x === '纸鹤蛊'"));
t('无纸鹤时拒绝并提示', sv.includes('世界频道免费发言 50 条已用完'));

console.log('\n【二】幡然 / 浪子 · 拆解');
t('gu_craft 里识别幡然/浪子', sv.includes("n === '幡然蛊' || n === '浪子蛊'"));
t('反查 REFINE_RECIPES 按输出', sv.includes("_all[_id].输出 === _tgt"));
t('无配方拒绝', sv.includes('没有可考的炼制记录，拆不开'));
t('幡然退一半（向下取整）', sv.includes('Math.floor(_allMats.length / 2)'));
t('浪子退全部', sv.includes('_isLang ? _allMats :'));
t('拆解不受三种材料限制（在 craftCheckItems 之前）', sv.indexOf('_disName') < sv.indexOf('const chk = craftCheckItems'));
t('空窍里的蛊先卸下', sv.includes('装在空窍里，先卸下来再拆'));

console.log('\n【三】书虫 · 抄录配方');
t('GU_EQUIP 有书虫', !!E.GU_EQUIP['书虫']);
t('书虫通道 use_once', E.GU_EQUIP['书虫'].通道 === 'use_once');
t('书虫数值 记录配方=1', E.GU_EQUIP['书虫'].数值.记录配方 === 1);
t('settleCraftJobs 记 lastCraft', sv.includes('p.lastCraft = {'));
t('书虫抄录生成 手抄配方·', sv.includes("'手抄配方·'"));
t('同一配方只抄一份', sv.includes('同一份配方只抄一份'));
t('手抄配方 可挂摊', sv.includes('/^手抄配方·/.test(_name0)'));

console.log('\n【四】拆解覆盖范围（能被拆的蛊）');
const R = E.REFINE_RECIPES || {};
const outs = new Set();
for (const id in R) if (R[id].输出 && (R[id].输入 || []).some(x => x && x.n && !x.g)) outs.add(R[id].输出);
console.log('  配方共 ' + Object.keys(R).length + ' 条，可拆解的产物 ' + outs.size + ' 只');
const d = JSON.parse(fs.readFileSync(ROOT + '/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
const inCodex = [...outs].filter(n => d['蛊虫'].some(x => x['名称'] === n));
console.log('  其中在图鉴里的 ' + inCodex.length + ' 只');
console.log('  样例：' + [...outs].slice(0, 8).join('、'));

console.log('\n【五】图鉴四条');
for (const nm of ['书虫', '纸鹤蛊', '幡然蛊', '浪子蛊']) {
  const x = d['蛊虫'].find(i => i['名称'] === nm);
  t(nm + ' 在册', !!x);
  if (x) console.log('     ' + x['转数'] + '转 ' + x['流派'] + ' | ' + x['效果']);
}
console.log('  图鉴总数 ' + d['蛊虫'].length);

console.log('\n' + (fail ? '❌ ' : '✅ ') + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);