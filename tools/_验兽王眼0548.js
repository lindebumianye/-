// v0.5.48：九眼酒虫「任意九颗兽王眼」口径自测
const fs = require('fs');
const W = 'E:/安卓工程/';
const rd = f => JSON.parse(fs.readFileSync(W + f, 'utf8').replace(/^\uFEFF/, ''));
const A = require(W + '自创蛊_算法.js');
const rt = rd('server/自创蛊_运行时.json');
const mats = rt.材料, protos = rt.原型, R = rt.配方;

const eyes = Object.keys(mats).filter(n => mats[n].兽王眼);
console.log('兽王眼清单（' + eyes.length + '）：' + eyes.map(n => n + '[' + mats[n].T + ']').join('、'));

const c = { refineMatchMin: 0.55, refineFreePenalty: 0.2, refineRateFloor: 0.05, refineMaxQty: 8 };
const rng = { random: () => 0.5 };

function run(label, items) {
  const r = A.refineDecision(R.HL003, items, mats, null, protos['九眼酒虫'], c, rng);
  console.log('【' + label + '】' + r['路径'] + ' / 可合炼=' + r['可合炼'] + ' / 成功率=' + r['成功率'] + ' / 缺=' + JSON.stringify(r['固定路径缺口']));
  return r;
}

const gu = [{ 名称: '七香酒虫', 数量: 2 }];
run('九颗不同兽王眼', gu.concat(eyes.slice(0, 9).map(n => ({ 名称: n, 数量: 1 }))));
run('八颗（差一颗）', gu.concat(eyes.slice(0, 8).map(n => ({ 名称: n, 数量: 1 }))));
run('九颗但含非兽王眼（替换一颗为普通料）', gu.concat(eyes.slice(0, 8).map(n => ({ 名称: n, 数量: 1 })), [{ 名称: '月兰花瓣', 数量: 1 }]));
run('缺七香酒虫', eyes.slice(0, 9).map(n => ({ 名称: n, 数量: 1 })));
run('旧名九目兽王珠', gu.concat([{ 名称: '九目兽王珠', 数量: 1 }]));

/* 客户端基线里 HL003 旧口径是否已被补丁覆盖（读模板） */
const tpl = fs.readFileSync(W + 'tools/_QM_BUILDING_块.html', 'utf8');
console.log('模板含类别闸门：' + /__qmCatHook/.test(tpl) + '；含 QM_MAT_DEL 九目兽王珠：' + /九目兽王珠/.test(tpl));