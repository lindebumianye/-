/* tools\_fix_舍利与掉落名单.js —— v0.5.7
 * 1) 舍利蛊五档（青铜1／赤铁2／白银3／黄金4／紫晶5）效果统一为「只升小阶、不升转」
 * 2) 图鉴/收录表补齐 青铜舍利蛊、赤铁舍利蛊；GUDOC 补 赤铁舍利蛊
 * 3) 舍利是 world 阶段消耗品：从蛊虫战斗表与 engine GU_BATTLE 移除（黄金舍利蛊原带「闪避+25%」错误效果）
 * 4) 掉落/商店/礼盒池只取图鉴内蛊（server/index.js），防止拿到图鉴查不到的蛊
 * 用法：node tools\_fix_舍利与掉落名单.js [--write]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');

const CN = ['', '一', '二', '三', '四', '五'];
const SARI = [
  { n: '青铜舍利蛊', z: 1, zy: 40, look: '圆球状，青铜色，只有拇指大小，表面有细密的铜锈纹路，内里透出一点浊光，足肢收拢不动。' },
  { n: '赤铁舍利蛊', z: 2, zy: 55, look: '圆球状，赤铁色，比拇指略大，铁面有锻打的暗红纹，边缘泛出一点火星似的微光。' },
  { n: '白银舍利蛊', z: 3, zy: 70, look: null },
  { n: '黄金舍利蛊', z: 4, zy: 100, look: null },
  { n: '紫晶舍利蛊', z: 5, zy: 150, look: null },
];
const mech = s => `仅限${CN[s.z]}转使用，立即提升一个小阶，原本的经验不消耗，使用后消耗自身，无冷却，消耗${s.zy}点真元；${CN[s.z]}转巅峰时不能使用（舍利蛊只升小阶，不能提升大阶）`;
const brief = s => `人道：舍利温养修为，只升小阶、不升大转（仅限${CN[s.z]}转使用，消耗${s.zy}点真元）`;
const adv = () => ['修为：立即提升 1 个小阶，原本经验不消耗'];

function readJson(p) {
  const raw = fs.readFileSync(p, 'utf8');
  const bom = raw.charCodeAt(0) === 0xFEFF;
  const o = JSON.parse(bom ? raw.slice(1) : raw);
  return { o, bom, tail: raw.endsWith('\n') };
}
function writeJson(p, o, bom, tail) {
  const s = (bom ? '\uFEFF' : '') + JSON.stringify(o, null, 2) + (tail ? '\n' : '');
  fs.writeFileSync(p, s, 'utf8');
}
const log = (...a) => console.log(...a);

/* ---------- 1. 修订图鉴数据.json（图鉴主列表） ---------- */
{
  const p = path.join(ROOT, '修订图鉴数据.json');
  const { o, bom, tail } = readJson(p);
  const arr = o['蛊虫'];
  const base = arr.find(g => g['名称'] === '白银舍利蛊');
  let changed = 0, added = 0;
  for (const s of SARI) {
    let e = arr.find(g => g['名称'] === s.n);
    const M = mech(s);
    if (!e) {
      e = JSON.parse(JSON.stringify(base));
      e['名称'] = s.n;
      e['转数'] = s.z;
      e['转数原文'] = CN[s.z] + '转';
      e['出现次数'] = s.n === '青铜舍利蛊' ? 5 : 1;
      e['形态考据'] = [`舍利蛊系列第 ${s.z} 档（青铜一／赤铁二／白银三／黄金四／紫晶五），沿用白银舍利蛊口径补录`];
      e['来源'] = '舍利系列补录（v0.5.7）';
      e['外观描述'] = s.look || base['外观描述'];
      arr.push(e); added++;
    } else if (s.look) { e['外观描述'] = s.look; }
    const set = (k, v) => { if (JSON.stringify(e[k]) !== JSON.stringify(v)) { e[k] = v; changed++; } };
    set('流派', '人道'); set('流派原文', '人道');
    set('描述', M);
    set('机制陈述', M);
    set('修订机制陈述', `原著｜ ${M} ｜  消耗型：使用后立即提升一个小阶，原本经验不消耗，自身消失`);
    set('机制分句', [`仅限${CN[s.z]}转使用`, '立即提升一个小阶', '原本的经验不消耗', '使用后消耗自身']);
    set('简介', brief(s));
    set('机制原文', `〔来源〕原著｜〔使用〕${M} ｜ 〔词条〕增幅：修为小阶提升`);
    set('冒险层', adv());
    set('类别', '非战斗向');
    set('收录册', '非战斗向');
    set('词条', '辅助');
    set('状态', '可用·使用');
    set('校订状态', '可用·使用');
    set('落地', 'GU_EQUIP → gu_use（世界阶段消耗）');
    set('修订状态', { 状态: '可用·使用', 类别: '非战斗向', 落地: 'GU_EQUIP → gu_use（世界阶段消耗）' });
    set('形态类别', `器形矿物形（圆球状）`);
  }
  o['数量'] = arr.length;
  log(`图鉴主列表：新增 ${added} 只，字段改动 ${changed} 处，总 ${arr.length} 条`);
  if (WRITE) writeJson(p, o, bom, tail);
}

/* ---------- 2. 修订蛊虫收录表.json ---------- */
{
  const p = path.join(ROOT, '修订蛊虫收录表.json');
  const { o, bom, tail } = readJson(p);
  const rec = o['蛊虫'];
  const base = rec['白银舍利蛊'];
  let added = 0, changed = 0;
  for (const s of SARI) {
    if (!rec[s.n]) {
      rec[s.n] = Object.assign({}, base, { '蛊名': s.n, '转数原文': CN[s.z] + '转' });
      added++;
    }
    const e = rec[s.n];
    const set = (k, v) => { if (JSON.stringify(e[k]) !== JSON.stringify(v)) { e[k] = v; changed++; } };
    set('类别', '非战斗向'); set('流派', '人道'); set('流派原文', '人道');
    set('词条', '辅助');
    set('简介', brief(s));
    set('机制原文', `〔来源〕原著｜〔使用〕${mech(s)} ｜ 〔词条〕增幅：修为小阶提升`);
    set('战斗效果', mech(s));
    set('状态', '可用·使用');
    set('落地', 'GU_EQUIP → gu_use（世界阶段消耗）');
    set('备注', '舍利蛊五档：只升小阶、不升转；不能合炼，不能培养蜕变升转');
  }
  if (o['统计'] && typeof o['统计'] === 'object' && !Array.isArray(o['统计'])) {
    if ('收录总数' in o['统计']) o['统计']['收录总数'] = Object.keys(rec).length;
  }
  log(`收录表：新增 ${added} 只，字段改动 ${changed} 处，总 ${Object.keys(rec).length} 条`);
  if (WRITE) writeJson(p, o, bom, tail);
}

/* ---------- 3. 蛊虫图鉴.json（GUDOC） ---------- */
{
  const p = path.join(ROOT, '蛊虫图鉴.json');
  const { o, bom, tail } = readJson(p);
  const arr = o['蛊虫'];
  const qi = arr.findIndex(g => g['名称'] === '青铜舍利蛊');
  let added = 0, changed = 0;
  const base = qi >= 0 ? arr[qi] : null;
  const onlyAdd = new Set(['赤铁舍利蛊']); // GUDOC 只补赤铁（黄金/紫晶以图鉴主列表为准，避免撑大 GUDOC）
  for (const s of SARI) {
    let e = arr.find(g => g['名称'] === s.n);
    if (!e && base && !onlyAdd.has(s.n)) continue;
    if (!e && base) {
      e = JSON.parse(JSON.stringify(base));
      e['名称'] = s.n; e['转数'] = s.z; e['流派原文'] = '人道';
      e['机制摘要'] = `人道，仅限${CN[s.z]}转使用，立即提升一个小阶，原本的经验不消耗，使用后消耗自身。`;
      arr.push(e); added++;
    }
    if (!e) { log('  !! GUDOC 无模板，跳过 ' + s.n); continue; }
    const set = (k, v) => { if (JSON.stringify(e[k]) !== JSON.stringify(v)) { e[k] = v; changed++; } };
    set('流派', '人道');
    set('机制陈述', mech(s));
    set('机制摘要', `人道，仅限${CN[s.z]}转使用，立即提升一个小阶，原本的经验不消耗，使用后消耗自身。`);
    set('冒险层', adv());
    set('转数', s.z);
  }
  log(`GUDOC：新增 ${added} 只，字段改动 ${changed} 处，总 ${arr.length} 条`);
  if (WRITE) writeJson(p, o, bom, tail);
}

/* ---------- 4. 蛊虫战斗表.json：核对是否混入舍利（world 消耗品不参战） ---------- */
{
  const p = path.join(ROOT, '蛊虫战斗表.json');
  const { o } = readJson(p);
  const g = o['蛊虫'];
  const keys = Array.isArray(g) ? g.map(x => x && x['名称']) : Object.keys(g);
  const hit = keys.filter(k => k && /舍利蛊$/.test(k));
  log(`战斗表：舍利条目 ${hit.length} 个${hit.length ? '（' + hit.join('、') + '）' : '（无，符合预期：舍利走 GU_EQUIP.use_once）'}`);
}

/* ---------- 5. engine.js：核对 GU_BATTLE.gu 未混入舍利 ---------- */
{
  const p = path.join(ROOT, 'engine.js');
  const s = fs.readFileSync(p, 'utf8');
  const a = s.indexOf('/* === GU_BATTLE_BEGIN');
  const b = s.indexOf('GU_BATTLE_END');
  const blk = s.slice(a, b);
  const j = blk.indexOf('{', blk.indexOf('gu:'));
  let d = 0, k = j;
  for (; k < blk.length; k++) { const c = blk[k]; if (c === '{') d++; else if (c === '}') { d--; if (!d) break; } }
  const gu = JSON.parse(blk.slice(j, k + 1));
  const hit = Object.keys(gu).filter(n => /舍利蛊$/.test(n));
  log(`engine GU_BATTLE.gu：${Object.keys(gu).length} 条，舍利条目 ${hit.length} 个${hit.length ? '（' + hit.join('、') + '）' : '（无，符合预期）'}`);
}

/* ---------- 6. server/index.js：掉落/商店/礼盒池只取图鉴内蛊 ---------- */
{
  const p = path.join(ROOT, 'server', 'index.js');
  let s = fs.readFileSync(p, 'utf8');
  const EOL = s.includes('\r\n') ? '\r\n' : '\n';
  const anchor = "const REV_CODEX = JSON.parse(fs.readFileSync(path.join(ROOT, '修订图鉴数据.json'), 'utf8')).蛊虫 || [];";
  const add = [
    '',
    '/* v0.5.7：掉落 / 商店 / 转生礼盒池只取「图鉴主列表」里的蛊 ——',
    ' * 旧版 GU_LIST 直接取 GUDOC（275 条），其中 30 余条不在图鉴（书虫、熊力蛊、',
    ' * 乞丐蛾（五转档）等），玩家掉落拿到却查不到条目。这里以图鉴为权威名单过滤。 */',
    'const CODEX_NAMES = new Set((REV_CODEX || []).map(g => g && g.名称).filter(Boolean));',
    'if (CODEX_NAMES.size) {',
    '  const _before = GU_LIST.length;',
    '  const _kept = GU_LIST.filter(g => CODEX_NAMES.has(g.名称));',
    '  if (_kept.length) { GU_LIST.splice(0, GU_LIST.length, ..._kept); }',
    '  const _dropped = _before - GU_LIST.length;',
    '  if (_dropped > 0) console.log(\'[蛊仙传] 掉落池按图鉴过滤：\' + _before + \' → \' + GU_LIST.length + \'（剔除 \' + _dropped + \' 条图鉴外蛊）\');',
    '}',
  ].map(l => l.split('\n').map(x => x).join('')).join(EOL);
  if (s.includes('const CODEX_NAMES = new Set(')) { log('server：图鉴过滤已存在，跳过'); }
  else if (!WRITE) { log('server：待插入图鉴过滤（dry run，未写入）'); }
  else {
    const i = s.indexOf(anchor);
    if (i < 0) throw new Error('未找到 REV_CODEX 锚点');
    const j = i + anchor.length;
    fs.writeFileSync(p, s.slice(0, j) + add + s.slice(j), 'utf8');
    log('server：已在 REV_CODEX 之后插入图鉴过滤（掉落入池按图鉴名单）');
  }
}

/* ---------- 7. server/自创蛊_运行时.json：舍利五档统一口径、不可产出、不互转 ---------- */
{
  const p = path.join(ROOT, 'server', '自创蛊_运行时.json');
  const { o, bom, tail } = readJson(p);
  const proto = o['原型'] || {};
  const base = proto['白银舍利蛊'];
  let added = 0, changed = 0;
  for (const s of SARI) {
    if (!proto[s.n] && base) {
      proto[s.n] = JSON.parse(JSON.stringify(base));
      proto[s.n]['名称'] = s.n;
      proto[s.n]['T'] = s.z;
      proto[s.n]['转数原文'] = CN[s.z] + '转';
      added++;
    }
    const e = proto[s.n];
    if (!e) { log('  !! 自创蛊原型缺模板，跳过 ' + s.n); continue; }
    const set = (k, v) => { if (JSON.stringify(e[k]) !== JSON.stringify(v)) { e[k] = v; changed++; } };
    set('流派', '人道');
    set('E', { 人: 5 });
    set('主元素', '人'); set('主元素值', 5); set('必需元素', ['人']);
    set('形态', '辅助');
    set('基础数值', { 消耗: s.zy, 冷却: 0 });
    set('简介', brief(s));
    set('机制', `〔来源〕原著｜〔使用〕${mech(s)} ｜ 〔词条〕辅助：修为小阶提升`);
    set('词条', '辅助');
    set('产物类别', '消耗型蛊（非战斗）');
    set('可产出', false);
    set('数值来源', 'GU_EQUIP.数值（升阶 1，不升转）');
    set('effects数', 0);
    if (Array.isArray(e['变体池'])) {
      const keep = e['变体池'].filter(x => !(x && /舍利蛊$/.test(x['名称'] || '')));
      if (keep.length !== e['变体池'].length) { e['变体池'] = keep; changed++; }
    }
  }
  log(`自创蛊原型：新增 ${added} 只，字段改动 ${changed} 处`);
  if (WRITE) writeJson(p, o, bom, tail);
}

/* ---------- 8. 自创蛊元素向量修复：流派校正把 E 键写成「X道」，与材料词表（单字）对不上 ---------- */
{
  const p = path.join(ROOT, 'server', '自创蛊_运行时.json');
  const { o, bom, tail } = readJson(p);
  const bk = path.join(ROOT, '.backup_流派校正_20261213', 'server_自创蛊_运行时.json');
  const VOCAB = new Set(['食', '通用', '木', '星', '人', '气', '光', '火', '水', '血', '骨', '冰', '阵', '土', '暗', '金', '魂', '毒', '力道', '月', '雷',
    '风', '画', '变化', '运', '奴', '律', '炼', '偷', '音', '智', '刀', '剑', '信', '云', '宇', '宙', '梦', '情', '魅', '兵', '虚', '阴阳']);
  const norm = k => {
    if (VOCAB.has(k)) return k;
    if (k.length > 1 && k.endsWith('道')) { const b = k.slice(0, -1); if (VOCAB.has(b)) return b; }
    return k;
  };
  const KEYS = ['E', '主元素', '主元素值', '必需元素', '元素需求数', '元素推导', '复合元素蛊'];
  const src = fs.existsSync(bk) ? readJson(bk).o : null;
  let restored = 0, fixed = 0;
  for (const bucket of ['原型', '投料视图']) {
    const cur = o[bucket] || {};
    const old = src && src[bucket] ? src[bucket] : {};
    for (const name of Object.keys(cur)) {
      const e = cur[name];
      if (old[name]) {
        let same = true;
        for (const k of KEYS) if (JSON.stringify(e[k]) !== JSON.stringify(old[name][k])) same = false;
        if (!same) { for (const k of KEYS) if (k in old[name]) e[k] = JSON.parse(JSON.stringify(old[name][k])); restored++; }
      }
      // 归一化残留的「X道」键
      if (e.E && typeof e.E === 'object') {
        const keys = Object.keys(e.E);
        if (keys.some(k => k !== norm(k))) {
          const ne = {}; for (const k of keys) ne[norm(k)] = (ne[norm(k)] || 0) + e.E[k];
          e.E = ne; fixed++;
        }
      }
      if (Array.isArray(e['必需元素'])) {
        const n2 = e['必需元素'].map(norm);
        if (JSON.stringify(n2) !== JSON.stringify(e['必需元素'])) { e['必需元素'] = n2; fixed++; }
      }
      if (typeof e['主元素'] === 'string' && e['主元素'] !== norm(e['主元素'])) { e['主元素'] = norm(e['主元素']); fixed++; }
    }
  }
  log(`自创蛊元素：从校正前备份恢复 ${restored} 条，键名归一 ${fixed} 处`);
  if (WRITE) writeJson(p, o, bom, tail);
}

log(WRITE ? '\n已写入。' : '\n（未写入，加 --write 生效）');