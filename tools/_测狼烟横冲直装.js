const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

let pass = 0, fail = 0;
const chk = (n, c, d) => { if (c) { pass++; console.log('  ✓ ' + n + (d ? '  ' + d : '')); } else { fail++; console.log('  ✗ ' + n + (d ? '  ' + d : '')); } };

function run(gu, hp) {
  const g = E.GU_BATTLE.gu[gu];
  const me = { me: true, name: '我', id: 'me', hp: hp || 1000, max: 20000, atk: 100, speed: 10,
    shield: 0, evade: 0, hit: 0, reduce: 0, '减伤': 0, damageReduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
  const foe = { name: '木桩', hp: 60000, max: 60000, atk: 50, speed: 10, shield: 0, evade: 0, hit: 0,
    reduce: 0, '减伤': 0, damageReduce: 0, mods: [], traits: [], statuses: {}, turnNo: 0,
    isFoe: true, live: true, profile: { 名称: '木桩' }, tier: 'normal', kind: 'mob', id: 'f1' };
  const player = { zhuan: g['转数'], xiao: 0, zhenyuan: 999999, zhenyuanMax: 999999,
    equipped: [gu], cooldowns: {}, buffs: {}, hots: {}, dmgMul: 1, hp: me.hp, hpMax: me.max, wineUntilDays: 0 };
  const ctx = { units: [me, foe], player, worldDays: 1, rng: () => 0.5, target: 0 };
  const out = E.resolvePlayerAction(ctx, [gu], false, false);
  return { me, foe, player, logs: out.logs || [], g };
}

console.log('【狼烟蛊 → 恢复】');
{
  const r = run('狼烟蛊', 1000);
  chk('真元 11200', Number(r.g['真元']) === 11200, 'zy=' + r.g['真元']);
  chk('5 转', Number(r.g['转数']) === 5, '转=' + r.g['转数']);
  chk('回血约 9500', r.me.hp >= 9000, 'hp=' + r.me.hp);
  chk('不再打人', r.foe.hp === 60000, '敌剩=' + r.foe.hp);
  chk('效果是 heal', (r.g.effects || []).some(e => e.type === 'heal'), JSON.stringify((r.g.effects || []).map(e => e.type)));
}

console.log('【横冲蛊 → 三转】');
{
  const r = run('横冲蛊');
  chk('转数 3', Number(r.g['转数']) === 3, '转=' + r.g['转数']);
  chk('真元 700', Number(r.g['真元']) === 700, 'zy=' + r.g['真元']);
  chk('冷却 3', Number(r.g['冷却']) === 3, 'cd=' + r.g['冷却']);
  const d = 60000 - r.foe.hp;
  const _hc = E.GU_BATTLE.gu['横冲蛊'].effects.filter(f=>f.type==='damage')[0].value;
    chk('伤害 ' + _hc, Math.abs(d - _hc) <= _hc * 0.1, '实伤=' + d);
  chk('减速 -8', (r.foe.speed || 0) < 10, 'speed=' + r.foe.speed);
}

console.log('【直装蛊 → 新增三转】');
{
  const r = run('直装蛊');
  chk('引擎有条目', !!r.g);
  chk('转数 3', Number(r.g['转数']) === 3, '转=' + r.g['转数']);
  chk('真元 700', Number(r.g['真元']) === 700, 'zy=' + r.g['真元']);
  chk('冷却 3', Number(r.g['冷却']) === 3, 'cd=' + r.g['冷却']);
  chk('力量 +50 点', Math.abs((r.me.atk || 0) - 150) <= 2, 'atk=' + r.me.atk);
  chk('能结算出日志', r.logs.length > 0, r.logs[0]);
}

console.log('【三张表同步】');
{
  const codex = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''));
  const battle = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''));
  const rec = JSON.parse(fs.readFileSync('E:/安卓工程/修订蛊虫收录表.json', 'utf8').replace(/^\uFEFF/, ''));
  const c = codex['蛊虫'].find(x => x['名称'] === '直装蛊');
  chk('图鉴有直装蛊', !!c, c && ('转' + c['转数'] + ' ' + c['流派']));
  chk('战斗表有直装蛊', !!battle['蛊虫']['直装蛊']);
  chk('收录表有直装蛊', !!rec['蛊虫']['直装蛊']);
  chk('图鉴 666 条', codex['蛊虫'].length === 666, '共 ' + codex['蛊虫'].length);
  const ws = codex['蛊虫'].find(x => x['名称'] === '狼烟蛊');
  chk('狼烟蛊图鉴已改恢复', /恢复.*9,500/.test(ws['机制陈述']), ws['机制陈述'].slice(0, 40));
  const hc = codex['蛊虫'].find(x => x['名称'] === '横冲蛊');
  chk('横冲蛊图鉴转数 3', Number(hc['转数']) === 3, '转=' + hc['转数']);
}
console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(fail ? 1 : 0);