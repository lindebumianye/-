// 验收：变化道 37 条（第 3 批）
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

function run(gu, opt) {
  opt = opt || {};
  const g = E.GU_BATTLE.gu[gu];
  const me = { me: true, name: '我', id: 'me', hp: 20000, max: 20000, atk: 100, speed: 10,
    shield: 0, evade: 0, hit: 0, reduce: 0, '减伤': 0, damageReduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
  const foe = { name: '木桩', hp: 60000, max: 60000, atk: 50, speed: 10, shield: 0, evade: 0, hit: 0,
    reduce: 0, '减伤': opt.reduce || 0, damageReduce: opt.reduce || 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, isFoe: true, live: true,
    profile: { 名称: '木桩' }, tier: 'normal', kind: 'mob', id: 'f1' };
  const player = { zhuan: g['转数'], xiao: 0, zhenyuan: 999999, zhenyuanMax: 999999,
    equipped: [gu], cooldowns: {}, buffs: {}, hots: {}, dmgMul: 1, hp: me.hp, hpMax: me.max, wineUntilDays: 0 };
  const ctx = { units: [me, foe], player, worldDays: 1, rng: () => 0.5, target: 0 };
  const out = E.resolvePlayerAction(ctx, [gu], false, false);
  return { me, foe, player, logs: out.logs || [], g };
}
let pass = 0, fail = 0;
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? '  ' + d : '')); } };

const names = ['背甲蛊', '青丝蛊', '兽皮蛊', '衍化蛊', '黑鬃蛊', '假蛊', '鳞甲蛊', '青鬃蛊', '鱼鳞蛊', '鬃甲蛊',
  '钢鬃蛊', '金背狼皮蛊', '巨灵心蛊', '手刃蛊', '鹰翼蛊', '游龙蝶蛊', '龟胎蛊', '虹变蛊', '虎牙蛊', '虎爪蛊',
  '虎皮蛊', '虎尾蛊', '天青狼皮蛊', '象牙白甲蛊', '巨灵身蛊', '巨灵意蛊', '不坏钢鬃蛊', '风虎云龙蛊',
  '龟玉狼皮蛊', '豪烈乱舞蛊', '狐皮蛊', '金雄狮毛蛊', '芒刺在背蛊', '梦魇尸蛊', '五行熊皮蛊'];
console.log('【基础】35 条都能结算');
for (const nm of names) { const r = run(nm); chk(nm, r.logs.length > 0, (r.logs[0] || '').slice(0, 52)); }

console.log('\n【两个空壳做实】');
{
  const a = run('假蛊');
  chk('假蛊 不再是 flavor', (a.foe.hit || 0) < 0, '敌 hit=' + a.foe.hit);
  const b = run('鬃甲蛊');
  chk('鬃甲蛊 有护盾', (b.me.shield || 0) > 0, 'shield=' + b.me.shield);
  chk('鬃甲蛊 有反伤', (b.me.reflect || 0) > 0, 'reflect=' + b.me.reflect);
}

console.log('【7 条五转护盾各不相同】');
{
  const combos = {
    不坏钢鬃蛊: r => (r.me.shield === 16000 && Math.abs(r.me.damageReduce - 0.2) < 1e-6),
    龟玉狼皮蛊: r => (r.me.shield === 16000 && r.me.reflect > 0),
    狐皮蛊: r => (r.me.shield === 16000 && r.me.evade > 0),
    金雄狮毛蛊: r => (r.me.shield === 16000 && r.player.dmgMul > 1),
    芒刺在背蛊: r => (r.me.shield === 16000 && r.me.reflect >= 0.25),
    梦魇尸蛊: r => (r.me.shield === 16000 && r.foe.hit < 0),
    五行熊皮蛊: r => (r.me.shield === 16000 && r.me.atk > 100)
  };
  for (const nm in combos) { const r = run(nm); chk(nm + ' 专属组合', combos[nm](r), '盾' + r.me.shield + ' 减伤' + r.me.damageReduce + ' 反伤' + (r.me.reflect || 0) + ' 闪避' + (r.me.evade || 0) + ' 敌命中' + r.foe.hit); }
}

console.log('【破防两条】');
for (const nm of ['手刃蛊', '虎牙蛊']) {
  const free = run(nm);
  const guard = run(nm, { reduce: 0.5 });
  const d0 = 60000 - free.foe.hp, d1 = 60000 - guard.foe.hp;
  const keep = d1 / d0;
  chk(nm + ' 破防后仍留下六成以上', keep > 0.55, '无减伤 ' + d0 + ' / 半减伤 ' + d1 + ' = ' + Math.round(keep * 100) + '%（pierce 按比例削减减伤）');
}

console.log('【四转三条攻击各不相同】');
{
  const a = run('龟胎蛊'); chk('龟胎 力量+20%', a.me.atk > 100, 'atk=' + a.me.atk);
  const b = run('虹变蛊'); chk('虹变 闪避+15%', (b.me.evade || 0) > 0, 'evade=' + b.me.evade);
  const c = run('虎爪蛊'); chk('虎爪 敌减速', (c.foe.speed || 0) < 10, 'speed=' + c.foe.speed);
  const d = run('巨灵身蛊'); chk('巨灵身 有护盾', (d.me.shield || 0) > 0, 'shield=' + d.me.shield);
  const e = run('巨灵意蛊'); chk('巨灵意 全属性升', (e.me.atk || 0) > 100 && (e.me.speed || 0) > 10, 'atk=' + e.me.atk);
}

console.log('【图鉴两条如实标注】');
{
  const codex = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
  for (const nm of ['移步换形蛊', '鬼脸蛊']) {
    const x = codex['蛊虫'].find(y => y['名称'] === nm);
    chk(nm + ' 标未实装', !!x && /未实装/.test(x['机制陈述']), x ? x['机制陈述'].slice(-22) : '缺条目');
  }
  chk('图鉴 666 条未变', codex['蛊虫'].length === 666, '共 ' + codex['蛊虫'].length);
}
console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(fail ? 1 : 0);