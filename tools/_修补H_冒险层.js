// 图鉴修补 H：非战斗向里能接的接上冒险层（藤讯蛊=传信、灵光一闪蛊=炼蛊），
//              接不了的 4 条在图鉴里如实标「玩法层未实现」，不再挂「待校订」
// 用法：node tools\_修补H_冒险层.js [--write]
const fs = require('fs');
const path = require('path');

const ROOT = 'E:\\安卓工程';
const RT = path.join(ROOT, 'runtime');
const WRITE = process.argv.includes('--write');
const BAK = path.join(ROOT, '.backup_图鉴修补H_20261214');

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
function saveJSON(file, obj) {
  const raw = fs.readFileSync(file, 'utf8');
  const trailing = /\n$/.test(raw);
  const out = (raw.startsWith('\uFEFF') ? '\uFEFF' : '') + JSON.stringify(obj, null, 2) + (trailing ? '\n' : '');
  if (WRITE) fs.writeFileSync(file, out, 'utf8');
}
const rel = f => path.relative(ROOT, f);
function backup(file) {
  if (!WRITE) return;
  if (!fs.existsSync(BAK)) fs.mkdirSync(BAK, { recursive: true });
  const dst = path.join(BAK, rel(file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}

// ① 接得上冒险层的两条
const ADV_ADD = {
  藤讯蛊: { 蛊名: '藤讯蛊', kinds: [{ kind: '传信', value: null }],
    raw: ['传信／标记｜藤讯蛊（信道）｜任意距离联络、标记目的地，配合直达蛊使用'] },
  灵光一闪蛊: { 蛊名: '灵光一闪蛊', kinds: [{ kind: '炼蛊', value: null }],
    raw: ['炼蛊｜灵光一闪蛊（智道）｜合炼时给一道灵光，提升成功率／变异率'] }
};

// ② 玩法层尚未实现、只能如实标注的四条
const NO_LAYER = {
  书虫: '信息类（吞食纸张永久储存所记信息）· 当前未实现信息／图鉴线索玩法层',
  饭袋草蛊: '食道产食（草袋中长出米饭）· 当前未实现食物／补给玩法层',
  酒囊花蛊: '食道产酒（花心分泌花蜜酒）· 当前未实现食物／补给玩法层',
  白莲巨蚕蛊: '魂道·当前未实现对应玩法层'
};
// ③ 已接冒险层的（用于回填图鉴标注）
const LAYER_OF = {
  藤讯蛊: '传信', 灵光一闪蛊: '炼蛊', 纸鹤蛊: '传信', 幡然蛊: '炼蛊', 灵光一现蛊: '炼蛊'
};

function patch2r(file) {
  if (!fs.existsSync(file)) { console.log('缺 ' + rel(file)); return; }
  const doc = readJSON(file);
  const adv = doc['冒险层效果'] = doc['冒险层效果'] || {};
  let n = 0;
  for (const k in ADV_ADD) { adv[k] = ADV_ADD[k]; n++; }
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(22) + ' 冒险层效果 → ' + Object.keys(adv).length + '（新增 ' + n + '）');
}

function fixCodex(arr) {
  const idx = {};
  arr.forEach((x, i) => { idx[x['名称']] = i; });
  let n = 0;
  for (const nm in LAYER_OF) {
    const x = arr[idx[nm]]; if (!x) continue;
    x['状态'] = '可用·非战斗';
    x['校订状态'] = '可用·非战斗';
    x['类别'] = '非战斗向';
    x['落地'] = '已接入冒险层：' + LAYER_OF[nm];
    x['修订状态'] = { 状态: '可用·非战斗', 类别: '非战斗向', 落地: '已接入冒险层：' + LAYER_OF[nm] };
    n++;
  }
  for (const nm in NO_LAYER) {
    const x = arr[idx[nm]]; if (!x) continue;
    x['状态'] = '已收录·未实装';
    x['校订状态'] = '已收录·未实装';
    x['落地'] = NO_LAYER[nm];
    x['修订状态'] = { 状态: '已收录·未实装', 类别: '非战斗向', 落地: NO_LAYER[nm] };
    n++;
  }
  return n;
}
function patchCodexJSON(file) {
  const doc = readJSON(file);
  const n = fixCodex(doc['蛊虫']);
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(22) + ' 同步 ' + n + ' 条');
}
function patchCodexJS(file, varName) {
  if (!fs.existsSync(file)) return;
  const src = fs.readFileSync(file, 'utf8');
  const tag = 'window.' + varName + ' = ';
  const i = src.indexOf(tag); if (i < 0) return;
  const gs = src.indexOf('{', i);
  let d = 0, ge = -1;
  for (let k = gs; k < src.length; k++) {
    const c = src[k];
    if (c === '{') d++; else if (c === '}') { d--; if (d === 0) { ge = k; break; } }
  }
  const doc = JSON.parse(src.slice(gs, ge + 1));
  const n = fixCodex(doc['蛊虫']);
  backup(file);
  if (WRITE) fs.writeFileSync(file, src.slice(0, gs) + JSON.stringify(doc, null, 2) + src.slice(ge + 1), 'utf8');
  console.log('  ' + rel(file).padEnd(22) + ' 同步 ' + n + ' 条');
}

// ④ 两张登记表的状态同步
function patchReg(file, isDict) {
  if (!fs.existsSync(file)) return;
  const doc = readJSON(file);
  const g = doc['蛊虫'];
  let n = 0;
  for (const nm in LAYER_OF) {
    if (isDict && g[nm]) { g[nm]['落地状态'] = '已接入冒险层：' + LAYER_OF[nm]; n++; }
    if (!isDict && g[nm]) {
      g[nm]['状态'] = 'landed'; g[nm]['通道'] = 'adventure_hook'; g[nm]['enabled'] = true;
      g[nm]['已生效通道'] = ['adventure.' + LAYER_OF[nm]]; n++;
    }
  }
  for (const nm in NO_LAYER) {
    if (isDict && g[nm]) { g[nm]['落地状态'] = '只登记（' + NO_LAYER[nm] + '）'; n++; }
    if (!isDict && g[nm]) { g[nm]['挂起原因'] = NO_LAYER[nm]; n++; }
  }
  backup(file); saveJSON(file, doc);
  console.log('  ' + rel(file).padEnd(22) + ' 同步 ' + n + ' 条');
}

console.log('=== ① 2r 冒险层 ===');
patch2r(path.join(ROOT, '2r数据.json'));
patch2r(path.join(RT, '2r数据.json'));
console.log('=== ② 修订图鉴数据 ===');
patchCodexJSON(path.join(ROOT, '修订图鉴数据.json'));
patchCodexJSON(path.join(RT, '修订图鉴数据.json'));
patchCodexJS(path.join(RT, '修订图鉴数据.js'), 'GU_REV_CODEX');
console.log('=== ③ 登记表 ===');
patchReg(path.join(ROOT, '非战斗向蛊虫表.json'), true);
patchReg(path.join(RT, '非战斗向蛊虫表.json'), true);
patchReg(path.join(ROOT, '蛊虫空窍效果表.json'), false);
patchReg(path.join(RT, '蛊虫空窍效果表.json'), false);
console.log('\n' + (WRITE ? '已写入。' : '【试运行】加 --write 才落盘'));