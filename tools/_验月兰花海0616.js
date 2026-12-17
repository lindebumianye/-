const fs = require('fs');
const W = 'E:/安卓工程/';
for (const f of ['历练点怪物表.json', '掉落表.json']) {
  const s = fs.readFileSync(W + f, 'utf8');
  let i = 0; console.log('\n' + f);
  while ((i = s.indexOf('月兰坡', i)) >= 0) { console.log('  ' + s.slice(Math.max(0, i - 50), i + 30).replace(/\n/g, ' ')); i += 3; }
}
// 验 2r 自映射与掉落池
const D2 = JSON.parse(fs.readFileSync(W + '2r数据.json', 'utf8'));
console.log('\n2r 地点映射[月兰花海]=', D2.地点映射['月兰花海'], ' 池里有?', !!D2.点位掉落池[D2.地点映射['月兰花海']]);
// 验 悬赏任务池 怪表点位仍能在历练点表里找到
const T = JSON.parse(fs.readFileSync(W + '历练点怪物表.json', 'utf8'));
const P = new Set(T.历练点.map(x => x.名称));
const S = JSON.parse(fs.readFileSync(W + '悬赏任务池·第二辑.json', 'utf8'));
const bad = [];
(function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { for (const [k, v] of Object.entries(o)) { if ((k === '怪表点位' || k === '战斗怪') && typeof v === 'string' && v && !P.has(v)) bad.push(v); else walk(v); } } })(S);
console.log('悬赏里找不到的怪表点位:', bad.length ? [...new Set(bad)].join('、') : '（无）');
// 历练点 地点映射 月兰 & 名称含月兰
console.log('历练点名称含月兰:', T.历练点.map(x => x.名称).filter(n => /月兰/.test(n)));
console.log('地点映射 月兰:', JSON.stringify(T.地点映射.filter(r => JSON.stringify(r).includes('月兰'))));
// 材料总表 月兰花瓣 获取文案抽查
const M = JSON.parse(fs.readFileSync(W + '材料总表.json', 'utf8')).材料;
console.log('\n月兰花瓣 获取文案:', M['月兰花瓣'].获取文案);
console.log('月兰花瓣 来源:', JSON.stringify(M['月兰花瓣'].来源));