// 服务器上核对 v0.5.49
const fs = require('fs');
const A = require('/opt/qms/自创蛊_算法.js');
const rt = JSON.parse(fs.readFileSync('/opt/qms/server/自创蛊_运行时.json', 'utf8'));
const M = rt.材料, P = rt.原型, R = rt.配方;
const codex = JSON.parse(fs.readFileSync('/opt/qms/修订图鉴数据.json', 'utf8')).蛊虫;
console.log('材料 ' + Object.keys(M).length + ' / 原型 ' + Object.keys(P).length + ' / 配方 ' + Object.keys(R).length + ' / 图鉴 ' + codex.length);
console.log('直撞蛊：图鉴 ' + codex.some(g => g.名称 === '直撞蛊') + ' / 原型 ' + !!P['直撞蛊'] + ' / 转数 ' + (P['直撞蛊'] || {}).T);
const eyes = Object.keys(M).filter(n => M[n].兽王眼);
const el = {}; eyes.forEach(n => { const k = Object.keys(M[n].E || {})[0]; el[k] = (el[k] || 0) + 1; });
console.log('兽王眼 ' + eyes.length + ' 只，流派分布 ' + JSON.stringify(el));
const c = {}, rng = { random: () => 0.5 };
const it = l => l.map(x => ({ 名称: x[0], 数量: x[1] }));
function go(id, l) {
  const r = R[id], d = A.refineDecision(r, it(l), M, P, P[r['输出蛊虫']], c, rng);
  console.log(id + ' ' + r['配方名'] + ' → ' + d['路径'] + ' ' + d['成功率'] + (d['基数契合'] ? (' 基数' + d['基数契合']['匹配度']) : ''));
}
go('HL145', [['横冲蛊', 1], ['直撞蛊', 1], ['狼筋', 1], ['猿王臂骨', 1], ['龙爪', 1]]);
go('HL009', [['月芒蛊', 1], ['血气蛊', 1], ['血瑰', 1], ['月兰精液', 1]]);
go('HL001', [['酒虫', 2], ['酸甜苦辣四味美酒', 1]]);
go('HL002', [['四味酒虫', 2], ['七味香粉', 1]]);
go('HL003', [['七香酒虫', 2], ['蜂王眼', 1], ['赤须松王眼', 1], ['铁牙犬王眼', 1], ['白骨骷髅王眼', 1], ['金甲犀王眼', 1], ['月兰蝶后眼', 1], ['玄水蟒王眼', 1], ['银背猿王眼', 1], ['老蚌精眼', 1]]);
/* 直撞蛊能不能拿到：赌石/蛊铺池由 REV_CODEX 推 */
const shopHit = codex.filter(g => Number(g.转数) === 3 && g.流派 === '力道').map(g => g.名称);
console.log('三转力道蛊（蛊铺/赌石池来源）：' + shopHit.join('、'));