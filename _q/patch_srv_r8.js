const fs = require('fs');
const SF = 'E:/安卓工程/server/index.js';
let raw = fs.readFileSync(SF, 'utf8');
const lf = !raw.includes('\r\n');
let s = lf ? raw : raw.replace(/\r\n/g, '\n');
function rep(a, b, label) { const n = s.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' for ' + label + ' :: ' + a.slice(0, 70)); s = s.split(a).join(b); console.log('ok', label); }

/* A 默认模板 */
rep("    soul: 1, soulImpurity: 0, soulDaily: {}, beastGroups: 0,", "    soul: 1, soulImpurity: 0, soulDaily: {}, beastGroups: 0, soulForms: [],", '默认 soulForms');

/* B INTENTS */
rep("for (const _t of ['pet_list', 'pet_release', 'battle_target', 'soul_swallow',\n  'ascend_step', 'aperture_enter', 'aperture_action', 'aperture_leave']) INTENTS.add(_t);",
    "for (const _t of ['pet_list', 'pet_release', 'battle_target', 'soul_swallow',\n  'ascend_step', 'aperture_enter', 'aperture_action', 'aperture_leave']) INTENTS.add(_t);\n// r8：魂形态蛊（一次性使用 → 魂魄铭刻，上限 9）\nINTENTS.add('soul_form_use');", 'INTENTS');

/* C soulView */
rep(`  const _sh = (typeof E.soulShapeOf === 'function') ? E.soulShapeOf(p) : null;
  const _shAll = (typeof E.SOUL_SHAPES === 'object' && E.SOUL_SHAPES) ? Object.keys(E.SOUL_SHAPES).map(k => ({ 蛊: k, 形: E.SOUL_SHAPES[k].形, 类: E.SOUL_SHAPES[k].类, 说明: E.SOUL_SHAPES[k].说明 })) : [];`,
`  /* r8：魂形态 = 一次性魂形蛊的使用记录（player.soulForms，上限 9）→ 每只 +1.5%，同类满 9 只合计 +18% */
  const _st = (typeof E.soulFormState === 'function') ? E.soulFormState(p) : { 已用: 0, 上限: 9, 每只: 0.015, 满额只数: 9, 满额额外: 0.045, 满额总计: 0.18, 记录: [], 频道: { 流派: {}, 兽: {}, 词: {}, 属: {} }, 记录原样: [] };
  const _docForm = (SOUL_DOC && SOUL_DOC.魂形态 && SOUL_DOC.魂形态.蛊) || {};
  const _shAll = (typeof E.SOUL_SHAPES === 'object' && E.SOUL_SHAPES) ? Object.keys(E.SOUL_SHAPES).map(k => ({ 蛊: k, 形: E.SOUL_SHAPES[k].形, 类: E.SOUL_SHAPES[k].类, 标: E.SOUL_SHAPES[k].标, 转: E.SOUL_SHAPES[k].转, 单只: (_docForm[k] && _docForm[k].单只) || '', 说明: E.SOUL_SHAPES[k].说明 })) : [];
  const _bagCnt = {}; (p.bag || []).forEach(n => { if (E.SOUL_SHAPES && E.SOUL_SHAPES[n]) _bagCnt[n] = (_bagCnt[n] || 0) + 1; });
  const _formBag = Object.keys(_bagCnt).map(k => ({ 蛊: k, 形: E.SOUL_SHAPES[k].形, 余: _bagCnt[k], 单只: (_docForm[k] && _docForm[k].单只) || '' }));`, 'soulView 头部');

rep(`    形态: _sh ? { 蛊: _sh.蛊, 名: _sh.形, 说明: _sh.说明 } : null, 魂形态表: _shAll,`,
`    魂形态: Object.assign({}, _st, { 背包: _formBag, 已满: (_st.已用 || 0) >= (_st.上限 || 9) }), 魂形态表: _shAll,`, 'soulView 返回');

/* D case soul_form_use：插在 soul_swallow case 之后（ascend_step 注释之前） */
const anchorD = "    /* ===== 新系统·升仙：碎窍 → 纳气 → 放蛊 → 师法自然 ===== */";
const CASE = `    /* ===== 新系统·魂形态（r8）：魂形态蛊一次性使用 → 从背包消耗一只 → 铭刻到魂魄（最多记录 9 条） ===== */
    case 'soul_form_use': {
      const gn = String(msg.gu || msg.name || '');
      if (!need(client, p.phase === 'world' && !p.dead && !p.fight, '当前不能使用魂形态蛊')) break;
      const sh = (E.SOUL_SHAPES && E.SOUL_SHAPES[gn]) || null;
      if (!need(client, sh, '【' + gn + '】不是魂形态蛊')) break;
      if (!need(client, (p.bag || []).includes(gn), '背包里没有【' + gn + '】')) break;
      if (!need(client, !(p.equipped || []).includes(gn), '【' + gn + '】正装在空窍里：请先卸下再使用（魂形态蛊是一次性消耗）')) break;
      p.soulForms = Array.isArray(p.soulForms) ? p.soulForms.slice(0, 9) : [];
      if (!need(client, p.soulForms.length < 9, '魂魄已铭刻 9 道魂形态（上限 9 只）：不能再使用魂形态蛊')) break;
      // 一次性：从背包移除一只；若曾炼化也一并移除（图鉴收录不动）
      const bi = p.bag.indexOf(gn); if (bi >= 0) p.bag.splice(bi, 1);
      if (Array.isArray(p.refinedGu)) { const ri = p.refinedGu.indexOf(gn); if (ri >= 0) p.refinedGu.splice(ri, 1); }
      p.soulForms.push(gn);
      const st = E.soulFormState(p);
      const rec = (st.记录.find(x => x.蛊 === gn)) || { 文本: '', 加成: 0.015, 次数: 1, 满额: false };
      log(p, '使用【' + gn + '】（一次性）→ 魂魄铭刻魂形态【' + sh.形 + '】 ' + st.已用 + '/9：' + rec.文本 + (rec.满额 ? '（同类满 9 只·额外 +4.5%）' : ''));
      client.send({ type: 'toast', ms: 4600, msg: '【' + gn + '】已使用：魂形态【' + sh.形 + '】铭刻 ' + st.已用 + '/9 · ' + rec.文本 + (rec.满额 ? '（满额！）' : '') });
      savePlayer(p); push(p); break;
    }
`;
rep(anchorD, CASE + anchorD, 'case soul_form_use');

/* E castKillmove */
rep(`  const _soulCore = km.soulCore != null ? !!km.soulCore : !!(_coreSk && /魂道/.test(String(_coreSk.流派 || '')));
  const fx = [{ type: 'damage', target: 'enemy_all', value: km.value, count: 1,
    school: _soulCore ? '魂' : undefined,
    raw: '造成 ' + km.value + ' 点杀招伤害' + (_soulCore ? '（魂伤·按双方魂档差结算）' : '') }];`,
`  const _soulCore = km.soulCore != null ? !!km.soulCore : !!(_coreSk && /魂道/.test(String(_coreSk.流派 || '')));
  /* r8：魂形态加成也会作用于杀招——核心蛊流派决定吃哪一道的流派加成（如核心蛊为冰道蛊 → 冰魂铭刻的冰道加伤生效）；
     核心蛊名带「龙」→ 吃龙魂；杀招打在狼/虎类野兽身上 → 吃狼/虎人魂。取流派第一段（「冰道」→「冰」；「魂道」→「魂」）。 */
  const _coreSchool = _soulCore ? '魂' : String((_coreSk && _coreSk.流派) || '').split(/[／\\/、,，\\s]+/)[0].replace(/道$/, '');
  const _wordMul = (typeof E.soulFormWordMul === 'function') ? E.soulFormWordMul(p, _coreN) : 1;
  const fx = [{ type: 'damage', target: 'enemy_all', value: km.value, count: 1,
    school: _coreSchool || undefined, word: _coreN || undefined,
    raw: '造成 ' + km.value + ' 点杀招伤害' + (_soulCore ? '（魂伤·按双方魂档差结算）' : '') + (_wordMul > 1 ? '（龙魂 +' + (Math.round((_wordMul - 1) * 1000) / 10) + '%）' : '') }];`, 'castKillmove fx');

rep(`        const _sch = (typeof E.schoolMulOf === 'function') ? E.schoolMulOf(p, '魂') : 1;
        d = Math.max(1, Math.round(km.value * mul * (p && p.dmgMul || 1) * _sch * _sm * _sr));`,
`        const _sch = (typeof E.schoolMulOf === 'function') ? E.schoolMulOf(p, '魂') : 1;
        const _bmS = (typeof E.soulFormBeastMul === 'function') ? E.soulFormBeastMul(p, e.name) : 1;
        d = Math.max(1, Math.round(km.value * mul * (p && p.dmgMul || 1) * _sch * _bmS * _sm * _sr));`, 'castKillmove 补刀 魂核');

rep(`      } else d = Math.max(1, Math.round(km.value * mul * (1 - (e.减伤 || 0))));`,
`      } else {
        // r8：非魂道核心杀招 → 同口径吃「核心流派」魂形态加成 + 龙魂（核心蛊带龙）+ 狼/虎人魂（目标为狼/虎类）+ 全蛊伤（英魂等）
        const _ks = (_coreSchool && typeof E.schoolMulOf === 'function') ? E.schoolMulOf(p, _coreSchool) : 1;
        const _wmk = (typeof E.soulFormWordMul === 'function') ? E.soulFormWordMul(p, _coreN) : 1;
        const _bmk = (typeof E.soulFormBeastMul === 'function') ? E.soulFormBeastMul(p, e.name) : 1;
        const _dm = (p && p.dmgMul) || 1;
        const _formAll = _ks * _wmk * _bmk;
        d = Math.max(1, Math.round(km.value * mul * _dm * _formAll * (1 - (e.减伤 || 0))));
        if (_formAll > 1.0001) _tag = ' 伤害〔魂形态加成 ×' + (Math.round(_formAll * 1000) / 1000) + '〕';
      }`, 'castKillmove 补刀 非魂核');

/* F spar stk */
rep(`          equipped: p.equipped || [], soul: p.soul != null ? p.soul : 1, dmgMul: 1, schoolMul: {} };
        const res = castKillmove({ units: [us[mi], us[oi]], player: stk, worldDays: WORLD.days }, km, p);`,
`          equipped: p.equipped || [], soul: p.soul != null ? p.soul : 1, soulForms: (p.soulForms || []).slice(), dmgMul: 1, schoolMul: {} };
        const res = castKillmove({ units: [us[mi], us[oi]], player: stk, worldDays: WORLD.days }, km, p);`, 'spar stk killmove');

rep(`        equipped: p.equipped || [], worldDays: WORLD.days };   // v0.4.11：切磋同口径吃空窍被动`,
`        equipped: p.equipped || [], soul: p.soul != null ? p.soul : 1, soulForms: (p.soulForms || []).slice(), worldDays: WORLD.days };   // v0.4.11：切磋同口径吃空窍被动；r8 带魂形态记录`, 'spar stk action');

fs.writeFileSync(SF, lf ? s : s.replace(/\n/g, '\r\n'));
console.log('server/index.js written LF=' + lf + ' len=' + s.length);