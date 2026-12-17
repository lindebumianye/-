const fs = require('fs');
const W = 'E:/安卓工程/';
function chk(f, fn) {
  const s = fs.readFileSync(W + f, 'utf8');
  const d = JSON.parse(s.replace(/^\uFEFF/, ''));
  const r1 = JSON.stringify(d, null, 2);
  const r2 = r1 + '\n';
  console.log(f, '| BOM:', s.charCodeAt(0) === 0xFEFF, '| 尾换行:', s.endsWith('\n'),
    '| roundtrip:', s === r1 ? '完全一致' : (s === r2 ? '一致(+\\n)' : (s.replace(/^\uFEFF/, '') === r2 ? '一致(去BOM+\\n)' : '不一致')) ,
    '| CRLF:', s.includes('\r\n'));
  return d;
}
chk('野怪分级.json');
chk('历练点怪物表.json');
chk('怪物战斗表现.json');
chk('app/src/main/assets/怪物战斗表现.json');
chk('2r数据.json');
chk('悬赏任务池·第二辑.json');
chk('_定版备份_v0.5.58_20261216/野怪分级.json');
const T = JSON.parse(fs.readFileSync(W + '历练点怪物表.json', 'utf8'));
console.log('\n地点映射 月兰:', JSON.stringify(T.地点映射.filter(r => JSON.stringify(r).includes('月兰'))));
const D2 = JSON.parse(fs.readFileSync(W + '2r数据.json', 'utf8'));
console.log('2r 地点映射 月兰:', JSON.stringify(Object.entries(D2.地点映射).filter(([k, v]) => /月兰/.test(k + v))));
console.log('2r 点位掉落池 keys 含月兰:', Object.keys(D2.点位掉落池).filter(k => /月兰/.test(k)));