// 结构探针：材料图鉴 / 2r数据 / 历练点怪物表 的容器形态
const W = 'E:/安卓工程/';
const a = require(W + '材料图鉴.json');
const b = require(W + '2r数据.json');
const c = require(W + '历练点怪物表.json');
const shape = (o) => Array.isArray(o) ? 'array(' + o.length + ')' : (o && typeof o === 'object' ? 'object:' + Object.keys(o).slice(0, 6).join(',') : typeof o);
console.log('材料图鉴 顶层 ' + shape(a));
Object.keys(a).slice(0, 6).forEach(k => console.log('  ' + k + ' → ' + shape(a[k])));
const mk = Object.keys(a).find(k => Array.isArray(a[k]));
if (mk) console.log('  样本 ' + mk + '[0] = ' + JSON.stringify(a[mk][0]).slice(0, 220));
console.log('2r数据 顶层 ' + shape(b));
Object.keys(b).slice(0, 8).forEach(k => console.log('  ' + k + ' → ' + shape(b[k])));
if (b.基础材料商铺) console.log('  基础材料商铺 样本 ' + JSON.stringify(Array.isArray(b.基础材料商铺) ? b.基础材料商铺[0] : Object.entries(b.基础材料商铺)[0]).slice(0, 220));
console.log('历练点怪物表 顶层 ' + shape(c));
const ck = Object.keys(c).slice(0, 4);
ck.forEach(k => console.log('  ' + k + ' → ' + shape(c[k])));
const first = c[ck[0]];
if (first && typeof first === 'object') console.log('  样本 ' + JSON.stringify(first).slice(0, 400));