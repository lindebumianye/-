// 验证首领标记：野猪王=boss、普通水蜗=非boss、水蜗王=boss；驭兽蛊抓 boss 被拒、奴隶蛊放行
const fs = require('fs');
const vm = require('vm');
const ROOT = 'E:/安卓工程';
const src = fs.readFileSync(ROOT + '/engine.js', 'utf8');
const box = { console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Boolean, parseInt, parseFloat, isNaN, RegExp, Error };
box.window = box; box.globalThis = box; box.self = box;
vm.createContext(box);
vm.runInContext(src, box, { timeout: 30000 });
const E = box.ENGINE || box.window.ENGINE;
let pass = 0, fail = 0;
const t = (n, c, e) => { if (c) { pass++; console.log('  ✔ ' + n); } else { fail++; console.log('  ✘ ' + n + (e !== undefined ? ' → ' + e : '')); } };

const D = JSON.parse(fs.readFileSync(ROOT + '/历练点怪物表.json', 'utf8').replace(/^\uFEFF/, ''));
// 找山溪瀑布的水蜗（普通）与水蜗王（首领）
let normal = null, bossP = null;
const walk = (o) => {
  if (!o || typeof o !== 'object') return;
  if (Array.isArray(o)) { o.forEach(walk); return; }
  if (o['名称'] === '水蜗') normal = o;
  if (o['名称'] && String(o['名称']).includes('水蜗王')) bossP = o;
  for (const k in o) walk(o[k]);
};
walk(D);
console.log('普通水蜗: ' + (normal ? 'HP ' + normal.HP + ' 首领特性名=' + (normal['首领特性名'] || '无') : '未找到'));
console.log('水蜗王: ' + (bossP ? 'HP ' + bossP.HP + ' 首领特性名=' + (bossP['首领特性名'] || '无') : '未找到'));

console.log('\n【一】makeEnemy 的 boss 标记');
const king = E.makeEnemy('boarKing', 1000);
t('野猪王 boss === true', king.boss === true, king.boss);
const boar = E.makeEnemy('boar', 1000);
t('普通野猪 boss 不为 true', !boar.boss, boar.boss);
if (normal) {
  const u = E.makeEnemy('profile', 1000, normal, 'e1');
  t('普通水蜗 boss === false', u.boss === false, u.boss);
}
if (bossP) {
  const u2 = E.makeEnemy('profile', 1000, bossP, 'e2');
  t('水蜗王 boss === true', u2.boss === true, u2.boss);
}

console.log('\n【二】tryTame 的实际拦截');
const mkCtx = () => ({ units: [], progress: {}, rng: () => 0.01 });
const mkPlayer = () => ({ cooldowns: {}, pets: {}, pets: {} });
const mkMe = () => ({ id: 'me' });
const mkFoe = (boss) => ({ id: 'e1', name: 'X', hp: 50, max: 100, atk: 10, speed: 5, boss });
const t1 = E.tryTame(mkCtx(), mkPlayer(), mkMe(), mkFoe(true), { guName: '驭兽蛊（二转）', bonus: 0.15, allowBoss: false });
t('驭兽蛊抓首领被拒', !t1.ok && t1.blocked === true, t1.msg);
const t2 = E.tryTame(mkCtx(), mkPlayer(), mkMe(), mkFoe(true), { guName: '奴隶蛊（二转）', bonus: 0, allowBoss: true });
t('奴隶蛊抓首领放行（掷点成功）', t2.ok === true, t2.msg);
const t3 = E.tryTame(mkCtx(), mkPlayer(), mkMe(), mkFoe(false), { guName: '驭兽蛊（二转）', bonus: 0.15, allowBoss: false });
t('驭兽蛊抓普通野兽放行', t3.ok === true, t3.msg);

console.log('\n' + (fail ? '❌ ' : '✅ ') + pass + '/' + (pass + fail) + ' 通过');
process.exit(fail ? 1 : 0);