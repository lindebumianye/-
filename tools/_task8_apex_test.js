/* =============================================================================
 * Task #8（图鉴展示配额重构：凡 + 仙）第一层 QA
 * 条数期望均读配置表权威字段（图鉴 meta.标称总数 / 覆盖自检.材料数与仙转数分布 / 统计.总数）
 * 用法：node tools/_task8_apex_test.js
 * 验收口径：裁定清单 §⑤ A1~A12（本轮重点 A9 经 MAT_ALIAS 归一后验）
 * 纯静态断言（图鉴/总表/渠道/别名/合炼/五份 client），不启服务端、无测试后门。
 * ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const R = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));

let pass = 0, fail = 0;
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS  ' + name + (detail ? '  [' + detail + ']' : '')); }
  else { fail++; console.log('  FAIL  ' + name + (detail ? '  [' + detail + ']' : '')); }
}

const MOVE = ['参须','知心草','金簪草','九宫花','鬼脸葵','仙人掌','斑斓霸王花','木兰','丹青香','星屑草籽','问鼎石','铜汁','玉须土','笑石','金矿','黄金','青铜','地沟黑油','野猪獠牙','熊皮','狼皮','蟒筋','蟒血','玉眼石猴','牛角','蛇鳞','蛇骨','象皮','鲜血','青竹酒','星光','月光','黑泥','黄泥','山气','水气','幽冥水母','泥气'];
const JIU = ['孪生冰心','乌青墨石','霸铜'];
const WINE4 = ['杨梅酒','黄金蜜酒','苦贝酒','白粮液'];
const CLIENTS = ['app/src/main/assets/client.html','server/client.html','styles/base/client.html','runtime/server/client.html','runtime/android/app/src/main/assets/client.html'];

(function main() {
  console.log('=== Task #8 QA：图鉴展示配额（条数读配置权威字段） ===');
  let tj, zt, xc, alias, hl, way;
  for (const [f, set] of [['材料图鉴.json','tj'],['材料总表.json','zt'],['仙材渠道.json','xc'],['材料别名表.json','alias'],['合炼配方表.json','hl'],['材料获取方式.json','way']]) {
    let d = null, err = '';
    try { d = R(f); } catch (e) { err = e.message; }
    ok(f + ' JSON.parse', !!d, err);
    if (set === 'tj') tj = d; else if (set === 'zt') zt = d; else if (set === 'xc') xc = d;
    else if (set === 'alias') alias = d; else if (set === 'hl') hl = d; else way = d;
  }
  if (!tj || !zt || !xc || !alias || !hl) { console.log('关键文件缺失，终止'); process.exit(2); }

  // 备份
  ok('备份目录 _bak_task8_apex_20261218 存在', fs.existsSync(path.join(ROOT, '_bak_task8_apex_20261218')));
  ok('备份含 材料图鉴.json', fs.existsSync(path.join(ROOT, '_bak_task8_apex_20261218', '材料图鉴.json')));

  const M = zt.材料;
  const fan = tj.材料.filter(m => !m.仙材);
  const xian = tj.材料.filter(m => m.仙材 === true);
  // 权威期望值：扩容（图鉴 81→86→89、仙材 21→24→27）后脚本自动跟随
  const expectCodex = Number((tj.meta || {}).标称总数);
  const expectXian = Number((xc.覆盖自检 || {}).材料数);
  const expectFan = expectCodex - expectXian;
  const expectDist = {};
  for (const m of String((xc.覆盖自检 || {}).仙转数分布 || '').matchAll(/(null|\d+)\s*×\s*(\d+)/g)) expectDist[m[1]] = Number(m[2]);

  // A2 总量读图鉴 meta.标称总数
  ok('A2 图鉴总量=meta.标称总数(' + expectCodex + ')', tj.材料.length === expectCodex, String(tj.材料.length));
  ok('A2b 凡' + expectFan + '+仙' + expectXian,
    fan.length === expectFan && xian.length === expectXian, '凡' + fan.length + ' 仙' + xian.length);

  // A1 每凡转 ∈ [10,14] 且=14/12/12/12/12
  const fd = {}; for (const m of fan) fd[m.玩法转数] = (fd[m.玩法转数] || 0) + 1;
  const a1range = [1,2,3,4,5].every(t => fd[t] >= 10 && fd[t] <= 14);
  const a1exact = fd[1] === 14 && fd[2] === 12 && fd[3] === 12 && fd[4] === 12 && fd[5] === 12;
  ok('A1 每凡转∈[10,14]', a1range, JSON.stringify(fd));
  ok('A1b 分布=14/12/12/12/12', a1exact, JSON.stringify(fd));

  // A3 各转下限语义保留；非转数条数改为与 覆盖自检.仙转数分布 对齐
  const xd = {}; for (const m of xian) { const k = m.仙转数 == null ? 'null' : String(m.仙转数); xd[k] = (xd[k] || 0) + 1; }
  ok('A3 仙6≥6/7≥4/8≥4/9≥3/非转数=配置(' + expectDist['null'] + ')',
    (xd['6']||0) >= 6 && (xd['7']||0) >= 4 && (xd['8']||0) >= 4 && (xd['9']||0) >= 3 &&
    (xd['null']||0) === expectDist['null'],
    '实际 ' + JSON.stringify(xd) + ' / 配置 ' + JSON.stringify(expectDist));
  // A4 七转条数读配置 + #7 必留三条
  ok('A4 七转仙材=' + expectDist['7'], xd['7'] === expectDist['7'], String(xd['7']));
  const names = new Set(tj.材料.map(m => m.名称));
  ok('A4b #7 三条七转必留', JIU.every(n => names.has(n)), JIU.join(','));
  // HL001 四味酒必留（归一盲区修正核心）
  ok('A-HL001 四味酒全部在展示名单', WINE4.every(n => names.has(n)), WINE4.join(','));

  // A5 展示项在总表同名存在
  const missTotal = tj.材料.filter(m => !M[m.名称]).map(m => m.名称);
  ok('A5 展示项总表同名存在（缺失=0）', missTotal.length === 0, '缺失 ' + missTotal.length + (missTotal.length ? ':' + missTotal.join(',') : ''));

  // A6 转数一致（凡按玩法转数↔总表转数；仙按仙转数↔渠道表仙转数）
  const xcByName = {}; for (const m of xc.材料) xcByName[m.材料名] = m;
  const badTurn = [];
  for (const m of tj.材料) {
    const src = M[m.名称];
    if (!src) continue;
    if (!m.仙材 && Number(m.玩法转数) !== Number(src.转数)) badTurn.push(m.名称 + '(展示' + m.玩法转数 + '≠总表' + src.转数 + ')');
    if (m.仙材) {
      const c = xcByName[m.名称];
      if (c && c.仙转数 != null && m.仙转数 !== c.仙转数) badTurn.push(m.名称 + '(展示仙转' + m.仙转数 + '≠渠道' + c.仙转数 + ')');
    }
  }
  ok('A6 展示项转数一致（不符=0）', badTurn.length === 0, '不符 ' + badTurn.length + (badTurn.length ? ':' + badTurn.join(',') : ''));

  // A7 移出 38 条仍在总表且来源状态未变（与备份对比）
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, '_bak_task8_apex_20261218', '材料总表.json'), 'utf8').replace(/^\uFEFF/, ''));
  const missInTotal = MOVE.filter(n => !M[n]);
  const statusChanged = MOVE.filter(n => M[n] && bak.材料[n] && M[n].来源状态 !== bak.材料[n].来源状态);
  ok('A7 移出38条仍在总表（缺失=0）', missInTotal.length === 0, '缺失 ' + missInTotal.length + (missInTotal.length ? ':' + missInTotal.join(',') : ''));
  ok('A7b 移出38条来源状态未变', statusChanged.length === 0, '变更 ' + statusChanged.length);
  const moveStillShown = MOVE.filter(n => names.has(n));
  ok('A7c 移出38条已摘展示（仍展示=0）', moveStillShown.length === 0, '仍展示 ' + moveStillShown.length + (moveStillShown.length ? ':' + moveStillShown.join(',') : ''));

  // A8 合炼链未断：输入材料按 ＋ 拆分、归一后，有效材料名都在总表存在。
  // 说明：配方 输入材料 字段混有考据原文串（如「青泽腐土＋八荒血粉」「人窍＋柳石黄三两＋雪球蛊×30」）、
  // 蛊名（含「蛊」）与数量/标记后缀；裁定清单 A8 的「同名条目在总表」针对可落地材料名，
  // 考据残词（青泽腐土/八荒血粉/人窍/柳石黄三两，总表与别名表均未登记）非材料，列白名单不强求。
  const one = alias.一对一 || {};
  const norm = n => one[n] || n;
  const groupZheng = (alias.组 || []).map(g => g.正名);
  const KAOJU = new Set(['青泽腐土','八荒血粉','人窍','柳石黄三两']);
  const inputs = new Set();
  for (const r of Object.values(hl.配方)) {
    for (const raw of (r.输入材料 || [])) {
      for (const part of String(raw).split(/[＋+]/)) {
        let n = part.trim().replace(/\[[^\]]*\]/g, '').replace(/[×xX*]\s*\d+\s*$/, '').trim();
        if (!n || /蛊/.test(n) || KAOJU.has(n)) continue;
        inputs.add(norm(n));
      }
    }
    for (const c of (r.输入类别 || [])) if (typeof c === 'string') inputs.add(norm(c));
  }
  for (const g of groupZheng) inputs.add(g);
  const brokenInputs = [...inputs].filter(n => !M[n] && !KAOJU.has(norm(n)));
  ok('A8 合炼链未断（有效材料名∉总表=0）', brokenInputs.length === 0,
    '有效输入 ' + inputs.size + ' / 断链 ' + brokenInputs.length + (brokenInputs.length ? ':' + brokenInputs.slice(0,8).join(',') : '') + ' / 考据残词白名单 ' + KAOJU.size);

  // A9 移出清单经 MAT_ALIAS 归一后 ∩ 合炼归一输入 = ∅（本轮修正重点）
  const a9hit = MOVE.map(norm).filter(n => inputs.has(n));
  ok('A9 移出清单归一后∩合炼输入=∅', a9hit.length === 0, '命中 ' + a9hit.length + (a9hit.length ? ':' + a9hit.join(',') : ''));

  // A10 三条补料渠道可执行（非天庭挂点≥1）
  for (const n of JIU) {
    const m = xc.材料.find(x => x.材料名 === n);
    const reach = m && (m.挂点 || []).some(h => h.T !== '天庭');
    ok('A10 补料渠道可执行 ' + n, !!reach, m ? (m.挂点 || []).map(h => h.T).join(',') : '缺失');
  }

  // A12 凡世商铺仙材=0（图鉴仙材条目不得带凡铺买价；总表仙材商铺买价=0）
  const xianInShop = [...new Set(xian.map(m => m.名称))].filter(n => M[n] && Number(M[n].商铺 && M[n].商铺.买价) > 0);
  ok('A12 凡世商铺命中仙材=0', xianInShop.length === 0, '命中 ' + xianInShop.length);

  // 静态纪律：server 无后门、总表/渠道条目数与统计字段一致、client 同源
  const src = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
  ok('正式 server 无 t8_ 后门', !src.includes("case 't8_setup'") && !src.includes("case 't8_probe'"));
  ok('总表条目数=统计.总数（移出展示≠删数据）', Object.keys(M).length === zt.统计.总数,
    String(Object.keys(M).length) + ' / 统计 ' + zt.统计.总数);
  ok('仙材渠道=覆盖自检.材料数（本轮不动）', xc.材料.length === expectXian,
    String(xc.材料.length) + ' / 权威 ' + expectXian);
  const crypto = require('crypto');
  const hashes = CLIENTS.map(p => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex'));
  ok('五份 client 同源（Task #8 不改 client）', new Set(hashes).size === 1, hashes[0].slice(0, 16) + '…');

  // meta 计数一致（标称总数权威；其余字段须与之一致，实际数据错仍 FAIL）
  ok('meta 标称/实际/去重=' + expectCodex,
    tj.meta.实际列出行数 === expectCodex && tj.meta.去重后收录 === expectCodex && tj.meta.分类小计之和 === expectCodex,
    [tj.meta.标称总数, tj.meta.分类小计之和, tj.meta.实际列出行数, tj.meta.去重后收录].join('/'));
  const catSum = Object.values(tj.meta['分类小计（实际）']).reduce((a,b) => a + b, 0);
  ok('meta 分类小计之和=' + expectCodex, catSum === expectCodex, String(catSum));

  console.log('\n五份 client sha256（本任务未改 client）: ' + hashes[0]);
  console.log('\n=== 结果：PASS ' + pass + ' / FAIL ' + fail + ' ===');
  process.exit(fail === 0 ? 0 : 1);
})();
