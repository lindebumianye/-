const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync('E:/安卓工程/runtime/server/data/qingmao.db');
const E = require('E:/安卓工程/runtime/engine.js');
const st = E.levelStats(1, 0);
for (const id of ['ceshi_jia', 'ceshi_yi']) {
  const r = db.prepare('SELECT snapshot FROM players WHERE account_id=?').get(id);
  if (!r) { console.log('missing', id); continue; }
  const p = JSON.parse(r.snapshot);
  p.phase = 'world';
  p.kai = { step: 5, round: 3, results: [], picked: 0, done: true, settled: true, holding: false };
  p.aptitude = '丙等'; p.aptitudeTag = '丙等'; p.seaRatio = 0.6; p.talentRate = 1;
  p.qiaoCap = st.qiaoCap; p.speed = st.speed;
  p.zhenyuanMax = 600; p.zhenyuan = 600;
  // 联调用临时强化：高血高攻，保证能打赢 1 转委托怪
  p.hpMax = 60000; p.hp = 60000; p.power = 1200;
  db.prepare('UPDATE players SET snapshot=? WHERE account_id=?').run(JSON.stringify(p), id);
  console.log('patched', id, p.phase, 'zhuan', p.zhuan, p.xiao, 'hp', p.hp, 'power', p.power);
}
db.close();