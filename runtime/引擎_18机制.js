/* runtime/引擎_18机制.js —— engine.js 侧代码改造（幂等：已改过则跳过） */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const P = path.join(__dirname, '..', 'engine.js');
let s = fs.readFileSync(P, 'utf8');
const applied = [];

const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const crlf = t => t.split('\n').join(EOL);
function rep(name, from, to) {
  from = crlf(from); to = crlf(to);
  const n = s.split(from).length - 1;
  if (n === 0) {
    if (s.includes(to.slice(0, 60))) { console.log('… 已应用：' + name); return; }
    throw new Error('锚点未命中：' + name);
  }
  if (n > 1) throw new Error('锚点不唯一(' + n + ')：' + name);
  s = s.replace(from, to);
  applied.push(name);
  console.log('✓ ' + name);
}

/* ① equipPassiveOf：签名 + 命中/闪避 字段 */
rep('equipPassiveOf 签名',
`  function equipPassiveOf(names, worldDays) {
    const out = { add: 0, mul: 1, hpMax: 0, zhenyuanMax: 0, speed: 0,
      damageReduce: 0, logs: [], count: 0 };`,
`  function equipPassiveOf(names, worldDays, equipSince) {
    const out = { add: 0, mul: 1, hpMax: 0, zhenyuanMax: 0, speed: 0, hit: 0, dodge: 0,
      damageReduce: 0, logs: [], count: 0 };`);

/* ② equipPassiveOf：命中 / 闪避 / 每游戏天成长 */
rep('equipPassiveOf 命中闪避与成长',
`          else if (stat.indexOf('减伤') >= 0) out.damageReduce += v / 100;
          out.logs.push('【' + n + '】被动生效：' + (stat || e.raw || '装备加成') + ' ' + v);
        }
      }
    }
    return out;
  }`,
`          else if (stat.indexOf('减伤') >= 0) out.damageReduce += v / 100;
          else if (stat.indexOf('命中') >= 0) out.hit += v;
          else if (stat.indexOf('闪避') >= 0) out.dodge += v / 100;
          out.logs.push('【' + n + '】被动生效：' + (stat || e.raw || '装备加成') + ' ' + v);
        }
      }
      /* v0.4.14：白豕 / 黑豕 —— 装备后每游戏天成长，受上限约束（装备起始日由存档 equipSince 提供） */
      if (_e2v && _e2v.数值 && Number(_e2v.数值.每游戏天) > 0) {
        const per = Number(_e2v.数值.每游戏天) || 0;
        const cap = Number(_e2v.数值.上限) || 0;
        const since = Number((equipSince || {})[n]);
        const days = Number.isFinite(since) ? Math.max(0, (worldDays || 0) - since) : 0;
        const grow = Math.min(cap, Math.floor(days) * per);
        if (grow > 0) {
          out.count++;
          out.add += grow;
          out.logs.push('【' + n + '】成长 +' + grow + ' 力量（已装备 ' + Math.floor(days) + ' 游戏天）');
        }
      }
    }
    return out;
  }`);

/* ③ adventureOf：变异率 / 变异品质 */
rep('adventureOf 返回字段',
`    const r = { moveBonus: 0, canDirect: false, canChat: false, refineBoost: false,
                refineBonus: 0, lifeBonusDays: 0, kinds: [] };`,
`    const r = { moveBonus: 0, canDirect: false, canChat: false, refineBoost: false,
                refineBonus: 0, mutateBonus: 0, mutateQuality: 0, lifeBonusDays: 0, kinds: [] };`);

rep('adventureOf 变异加成',
`        r.refineBonus = Math.max(r.refineBonus, Number(_e2v.数值 && _e2v.数值.成功率) || 0);
      }`,
`        r.refineBonus = Math.max(r.refineBonus, Number(_e2v.数值 && _e2v.数值.成功率) || 0);
      }
      /* v0.4.14：一心多用蛊 / 灵光一现蛊 —— 合炼变异率与变异品质 */
      if (_e2v && _e2v.状态 === 'landed' && _e2v.数值) {
        if (Number(_e2v.数值.变异率) > 0) r.mutateBonus += Number(_e2v.数值.变异率);
        if (Number(_e2v.数值.变异品质) > 0) r.mutateQuality += Number(_e2v.数值.变异品质);
      }`);

/* ④ eat_burn 分支（吞火蛊） */
rep('eat_burn 分支',
`        case 'heal': case 'heal_pct': case 'regen': {`,
`        case 'eat_burn': {
          /* v0.4.14 吞火蛊：吃掉自身全部灼烧，每层回 perLayer 比例的血 */
          const lay = statusLayers(me, '灼烧');
          const hp0 = Math.round((me.max || 0) * (Number(q.perLayer) || 0.08) * lay);
          if (lay > 0) rmStatus(me, '灼烧', lay);
          me.hp = Math.min(me.max || 0, (me.hp || 0) + hp0);
          logs.push(tag + ' → 吞噬灼烧 ' + lay + ' 层，恢复 ' + hp0 + ' 血');
          break;
        }
        case 'heal': case 'heal_pct': case 'regen': {`);

/* ⑤ 一心两用：动态施放上限 */
rep('castLimitOf 函数',
`  function resolvePlayerAction(ctx, seq, doAttack, rest) {`,
`  /** v0.4.14：一心两用蛊 —— 空窍内有则每回合可施放两只蛊（否则 1 只） */
  function castLimitOf(player) {
    const eq = (player && player.equipped) || [];
    for (let i = 0; i < eq.length; i++) {
      const q = GU_EQUIP[eq[i]];
      if (q && q.状态 === 'landed' && q.通道 === 'rule_cast') {
        return Math.max(CFG.CAST_LIMIT, Number((q.数值 || {}).每回合施放数) || 2);
      }
    }
    return CFG.CAST_LIMIT;
  }
  function resolvePlayerAction(ctx, seq, doAttack, rest) {`);

rep('resolvePlayerAction 使用动态上限',
`    seq = (Array.isArray(seq) ? seq : []).slice(0, CFG.CAST_LIMIT);
    const { units, player } = ctx;`,
`    const { units, player } = ctx;
    seq = (Array.isArray(seq) ? seq : []).slice(0, castLimitOf(player));`);

fs.writeFileSync(P, s, 'utf8');
console.log('\n应用 ' + applied.length + ' 处；engine.js 已写回');