const fs = require('fs');
const SF = 'E:/压测/服_新系统/server/smoke-new-sys.js';
let s = fs.readFileSync(SF, 'utf16le');
// detect encoding
if (!/mkPlayer/.test(s)) s = fs.readFileSync(SF, 'utf8');
const lf = !s.includes('\r\n'); if (!lf) s = s.replace(/\r\n/g, '\n');
function rep(a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' for ' + label); s = s.split(a).join(b); console.log('ok', label); }

rep("bag: ['驭兽蛊', '小魂蛊', '冰魂蛊'], equipped: ['驭兽蛊', '冰魂蛊'],", "bag: ['驭兽蛊', '小魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊', '冰魂蛊'], equipped: ['驭兽蛊'],", 'mkPlayer bag');
rep("soul: 999, soulDaily: {}, beastGroups: 0, ascend: null,", "soul: 999, soulDaily: {}, beastGroups: 0, soulForms: [], ascend: null,", 'mkPlayer soulForms');

rep("  chk(!!s && s.player.soul.形态 && s.player.soul.形态.名 === '冰魂' && s.player.soul.形态.蛊 === '冰魂蛊' && s.player.soul.魂形态表.length === 12, '魂形态快照：空窍带冰魂蛊 → 形态【冰魂】；魂形态表 12 只', s && JSON.stringify(s.player.soul.形态));",
`  const sf0 = s && s.player.soul.魂形态;
  chk(!!sf0 && sf0.已用 === 0 && sf0.上限 === 9 && sf0.每只 === 0.015 && sf0.满额额外 === 0.045 && sf0.记录.length === 0 && Array.isArray(sf0.背包) && sf0.背包.some(x => x.蛊 === '冰魂蛊' && x.余 === 12) && s.player.soul.魂形态表.length === 12 && !('形态' in s.player.soul), '魂形态快照（r8）：已用 0/9、背包可用的魂形蛊（冰魂蛊 余 12）、魂形态表 12 只；不再有旧「形态」字段', s && JSON.stringify(sf0));

  // ②r8 魂形态蛊：一次性使用 → 背包消失 1 只 + 魂魄铭刻记录（上限 9）；1 只 +1.5%，满 9 只 +18%
  const bagBefore = (s && s.player.bag || []).length;
  cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(300);
  let sf = (cl.snap() && cl.snap().player.soul.魂形态) || {};
  let rec = (sf.记录 || [])[0] || {};
  chk(sf.已用 === 1 && rec.蛊 === '冰魂蛊' && Math.abs(rec.加成 - 0.015) < 1e-9 && rec.满额 === false && cl.snap().player.bag.length === bagBefore - 1 && sf.背包.some(x => x.蛊 === '冰魂蛊' && x.余 === 11), 'soul_form_use 冰魂蛊×1：背包 13→12 只（消耗），魂魄铭刻 1/9，冰道 +1.5%', JSON.stringify({ sf: sf.记录, bag: cl.snap().player.bag.length, err: cl.newErr() }));
  for (let i = 0; i < 8; i++) { cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(140); }
  s = await cl.till(x => x.player.soul.魂形态 && x.player.soul.魂形态.已用 === 9, 4000);
  sf = (s && s.player.soul.魂形态) || {}; rec = (sf.记录 || [])[0] || {};
  chk(!!s && sf.已用 === 9 && sf.已满 === true && rec.次数 === 9 && rec.满额 === true && Math.abs(rec.加成 - 0.18) < 1e-9 && s.player.bag.filter(n => n === '冰魂蛊').length === 3, '冰魂蛊 ×9：满额 9/9 → 13.5%+4.5% = +18%，背包余 3 只', JSON.stringify(rec));
  cl.send({ type: 'soul_form_use', gu: '冰魂蛊' }); await sleep(300);
  chk(/上限 9/.test(cl.newErr()) && cl.snap().player.soul.魂形态.已用 === 9 && cl.snap().player.bag.filter(n => n === '冰魂蛊').length === 3, '已铭刻 9 条再使用被拦：背包不扣、记录不加', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_use', gu: '驭兽蛊' }); await sleep(250);
  chk(/不是魂形态蛊/.test(cl.newErr()), '非魂形蛊（驭兽蛊）使用被拦', cl.errs().slice(-1)[0]);
  cl.send({ type: 'soul_form_use', gu: '狼魂蛊' }); await sleep(250);
  chk(/背包里没有/.test(cl.newErr()), '背包没有的魂形蛊（狼魂蛊）被拦', cl.errs().slice(-1)[0]);`, 'snapshot + soul_form_use 段');

rep("    chk(!!s && /流派感悟/.test(cl.logs().slice(-3).join('|')), '师法自然·感悟：全蛊伤永久 +5%');",
`    chk(!!s && /流派感悟/.test(cl.logs().slice(-3).join('|')), '师法自然·感悟：全蛊伤永久 +5%');
    chk(!!s && s.player.soul.魂形态 && s.player.soul.魂形态.已用 === 9 && Math.abs(s.player.soul.魂形态.记录[0].加成 - 0.18) < 1e-9, '升仙（碎窍/纳气/放蛊）后魂魄魂形态记录原样保留：9/9、+18%');`, 'ascend 保留断言');

fs.writeFileSync(SF, s, 'utf8');
console.log('smoke written len=' + s.length, 'LF=' + lf);