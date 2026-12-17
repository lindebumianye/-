// 验收：奴道 18 条（第 1 批）描述与机制是否真结算
const fs = require('fs');
const vm = require('vm');
const src = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const sandbox = { window: {}, console, Math, JSON, Date, Object, Array, String, Number, Boolean, setTimeout };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: 'engine.js' });
const E = sandbox.ENGINE;

function mkFoe(name, hp, atk) {
  return { name, hp, max: hp, atk, speed: 10, shield: 0, evade: 0, hit: 0, reduce: 0,
    mods: [], traits: [], statuses: {}, turnNo: 0, isFoe: true, live: true,
    profile: { 名称: name }, tier: 'normal', kind: 'mob', id: 'f1' };
}
function mkMe(hp, atk) {
  return { me: true, name: '我', id: 'me', hp, max: hp, atk, speed: 10, shield: 0, evade: 0, hit: 0,
    reduce: 0, mods: [], traits: [], statuses: {}, turnNo: 0, live: true };
}
function run(gu, zhuan, opt) {
  opt = opt || {};
  const me = mkMe(opt.hp || 5000, 100);
  if (opt.max) me.max = opt.max;
  const foe = mkFoe(opt.foeName || '野猪', opt.foeHp || 8000, 50);
  const player = { zhuan, xiao: 0, zhenyuan: 999999, zhenyuanMax: 999999,
    equipped: [gu], cooldowns: {}, buffs: {}, hots: {},
    dmgMul: 1, hp: me.hp, hpMax: me.max, wineUntilDays: 0 };
  const ctx = { units: [me, foe], player, worldDays: 1, rng: () => 0.5, target: 0 };
  const out = E.resolvePlayerAction(ctx, [gu], false, false);
  return { me, foe, player, logs: out.logs || [], ctx };
}

let pass = 0, fail = 0;
function chk(name, cond, detail) {
  if (cond) { pass++; console.log('  ✓ ' + name + (detail ? '  ' + detail : '')); }
  else { fail++; console.log('  ✗ ' + name + (detail ? '  ' + detail : '')); }
}

console.log('【狼烟蛊】5转（原著为恢复型，2026-12-14 按用户口径改回治疗）');
{
  const r = run('狼烟蛊', 5, { hp: 2000, max: 20000 });
  chk('回血', r.me.hp > 2000, 'hp=' + r.me.hp);
  chk('不打人', r.foe.hp === 8000, '敌剩=' + r.foe.hp);
  chk('效果为 heal', (r.player && true) && (E.GU_BATTLE.gu['狼烟蛊'].effects || []).every(e => e.type !== 'damage'), JSON.stringify((E.GU_BATTLE.gu['狼烟蛊'].effects || []).map(e => e.type)));
}

console.log('【狼吞蛊】4转');
{
  const r = run('狼吞蛊', 4);
  chk('护盾落地', (r.me.shield || 0) > 0, 'shield=' + r.me.shield);
  chk('减伤落地', Math.abs((r.me.damageReduce || 0) - 0.15) < 1e-6, 'reduce=' + r.me.damageReduce);
}

console.log('【狼嚎蛊】4转');
{
  const r = run('狼嚎蛊', 4);
  chk('敌方攻击被削', (r.foe.atk || 0) < 50, 'foe.atk=' + r.foe.atk);
  chk('召唤位 +1', (r.me.summons || 0) > 0, 'summons=' + r.me.summons);
}

console.log('【狼图蛊】4转');
{
  const r = run('狼图蛊', 4);
  chk('目标被标记', Math.abs((r.foe.markedValue || 0) - 0.25) < 1e-6, 'markedValue=' + r.foe.markedValue);
  chk('自身命中上升', (r.me.hit || 0) > 0, 'hit=' + r.me.hit);
  chk('不带伤害', !r.logs.some(l => /→ \d+ 伤害/.test(l)));
}

console.log('【狼奔蛊】4转');
{
  const r = run('狼奔蛊', 4);
  chk('速度上升', (r.me.speed || 0) > 10, 'speed=' + r.me.speed);
}

console.log('【狼顾蛊】4转');
{
  const r = run('狼顾蛊', 4);
  chk('反伤比例落地', Math.abs((r.me.reflect || 0) - 0.4) < 1e-6, 'reflect=' + r.me.reflect);
  chk('闪避上升', (r.me.evade || 0) > 0, 'evade=' + r.me.evade);
}

console.log('【天青狼毛蛊】4转');
{
  const r = run('天青狼毛蛊', 4);
  chk('护盾 6000', Math.round(r.me.shield || 0) === 6000, 'shield=' + r.me.shield);
  chk('减伤 18%', Math.abs((r.me.damageReduce || 0) - 0.18) < 1e-6, 'reduce=' + r.me.damageReduce);
}

console.log('【狗胆系】4 条');
for (const [gu, z, dmg] of [['狗胆蛊', 5, 10], ['狗胆包天蛊', 5, 15], ['狗胆包山蛊', 3, 10], ['狗胆包海蛊', 4, 10]]) {
  const r = run(gu, z);
  const layers = E.statusLayers(r.me, '威慑免疫');
  chk(gu + ' 威慑免疫 +1', layers === 1, 'layers=' + layers);
  chk(gu + ' 伤害 +' + dmg + '%', Math.abs((r.player.dmgMul || 1) - (1 + dmg / 100)) < 1e-6, 'dmgMul=' + r.player.dmgMul);
}

console.log('【驭兽系】6 条');
for (const [gu, z] of [['驭犬蛊', 1], ['驭熊蛊', 2], ['驭狼蛊', 5], ['驭狐蛊', 5]]) {
  const r = run(gu, z);
  chk(gu + ' 走奴役', r.logs.some(l => /奴役|满血/.test(l)), r.logs[0]);
}
{
  const r = run('御鹤蛊', 5);
  chk('御鹤蛊 召唤落地', (r.me.summons || 0) > 0, 'summons=' + r.me.summons);
  chk('御鹤蛊 消耗自身', (r.player.cooldowns['御鹤蛊'] || 0) >= 990, 'cd=' + r.player.cooldowns['御鹤蛊']);
  chk('御鹤蛊 真元已补', Number(E.GU_BATTLE.gu['御鹤蛊']['真元']) === 11200, 'zy=' + E.GU_BATTLE.gu['御鹤蛊']['真元']);
}
{
  const r = run('兽语蛊', 5);
  chk('兽语蛊 召唤落地', (r.me.summons || 0) > 0, 'summons=' + r.me.summons);
}

console.log('【护盾减伤 bug】47 条带减伤的盾');
for (const nm of ['兽皮蛊', '炎胄蛊', '铁壁蛊', '地气仙蛊']) {
  const g = E.GU_BATTLE.gu[nm];
  const z = g['转数'];
  const r = run(nm, z);
  chk(nm + ' 减伤生效', (r.me.damageReduce || 0) > 0, 'reduce=' + r.me.damageReduce);
}

console.log('【数值空壳】17 条真元');
for (const nm of ['火油蛊', '画意蛊', '焦雷土豆蛊', '赶尸蛊', '冰爆蛊', '星芽蛊', '木本蛊', '水源蛊', '浑金蛊', '熊豪蛊', '爆燃蛊', '璞玉蛊', '曝光蛊', '棕熊本力蛊', '骨翼蛊', '御鹤蛊', '血幕天华蛊']) {
  const g = E.GU_BATTLE.gu[nm];
  chk(nm + ' 真元>0', g && Number(g['真元']) > 0, 'zy=' + (g && g['真元']));
}

console.log('\n通过 ' + pass + ' / ' + (pass + fail));
process.exit(fail ? 1 : 0);