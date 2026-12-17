/* runtime/服务端_gu_use.js —— 新增 gu_use 意图：血瑰蛊（一次性） / 舍利蛊五档（升一小阶） */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const P = path.join(__dirname, '..', 'server', 'index.js');
let s = fs.readFileSync(P, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const crlf = t => t.split('\n').join(EOL);

const FROM = `      log(p, '空窍装备更新：' + (p.equipped.length ? p.equipped.join('、') : '（空）'));
      savePlayer(p); push(p); break;
    }`;

const TO = `      log(p, '空窍装备更新：' + (p.equipped.length ? p.equipped.join('、') : '（空）'));
      savePlayer(p); push(p); break;
    }
    // ===== v0.4.14：消耗型蛊虫使用（血瑰蛊 / 舍利蛊五档） =====
    case 'gu_use': {
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能使用蛊虫')) break;
      const gn = String(msg.name || '');
      const gq = E.GU_EQUIP[gn];
      if (!need(client, gq && gq.状态 === 'landed' && gq.通道 === 'use_once', '【' + gn + '】不是可使用型蛊虫')) break;
      if (!need(client, (p.bag || []).includes(gn), '背包里没有【' + gn + '】')) break;
      const gv = gq.数值 || {};
      let done = false;
      // ① 血瑰蛊：每位玩家限一次，永久 +10% 最大生命（基数为初始最大生命，随其提升而提升）
      if (Number(gv.最大生命比例) > 0) {
        if (!need(client, !p.bloodRose, '【血瑰蛊】每位玩家只能使用一次')) break;
        p.bloodRose = 1; done = true;
        recalcStats(p); p.hp = p.hpMax;
        log(p, '使用【血瑰蛊】→ 永久提升最大生命 10%，当前上限 ' + p.hpMax);
        client.send({ type: 'toast', ms: 4200,
          msg: '【血瑰蛊】生效：最大生命永久 +10%（现 ' + p.hpMax + '）' });
      }
      // ② 舍利蛊：同转限一次，提升一个小阶，不升转
      if (Number(gv.限转) > 0) {
        const z = Number(gv.限转);
        if (!need(client, p.zhuan === z, '【' + gn + '】只对 ' + z + ' 转蛊师有效（当前 ' + p.zhuan + ' 转）')) break;
        p.sariUsed = p.sariUsed || {};
        if (!need(client, !p.sariUsed[z], z + ' 转已经用过舍利蛊（每转限一次）')) break;
        if (!need(client, (Number(p.xiao) || 0) < MAX_XIAO, '已是 ' + z + ' 转巅峰：舍利蛊只升小阶、不能升转')) break;
        p.sariUsed[z] = 1; done = true;
        p.xiao = (Number(p.xiao) || 0) + 1;
        p.exp = 0; p.expNeed = E.winExpOf(p.zhuan, p.xiao);
        recalcStats(p);
        log(p, '使用【' + gn + '】→ 修为提升一个小境界：' + E.realmName(p.zhuan, p.xiao) + '（不升转）');
        client.send({ type: 'toast', ms: 4600,
          msg: '【' + gn + '】生效：' + E.realmName(p.zhuan, p.xiao) + '（舍利蛊不升转）' });
      }
      if (!need(client, done, '【' + gn + '】没有可结算的效果')) break;
      p.bag = (p.bag || []).filter(x => x !== gn);
      p.equipped = (p.equipped || []).filter(x => x !== gn);
      if (p.equipSince) delete p.equipSince[gn];
      savePlayer(p); push(p); break;
    }`;

const F = crlf(FROM), T = crlf(TO);
const n = s.split(F).length - 1;
if (n === 0) {
  if (s.includes(crlf(`    case 'gu_use': {`))) console.log('… 已应用');
  else throw new Error('锚点未命中');
} else if (n > 1) throw new Error('锚点不唯一 ' + n);
else { s = s.replace(F, T); fs.writeFileSync(P, s, 'utf8'); console.log('✓ gu_use 已插入'); }
console.log('MAX_XIAO 定义检查：' + /MAX_XIAO\s*=/.test(s));