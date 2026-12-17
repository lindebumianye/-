/* v0.5.61 四味拆分 + 玉盘 UI 修复：客户端定点补丁
 * local：就地改 5 份同源 client（server/client.html、styles/base、runtime/server、app assets、runtime/android assets）
 * online：前/online_client.html → 推/online_client.html
 */
const fs = require('fs');
const ROOT = 'E:/安卓工程/';
const BK = ROOT + '_本轮修正_20261216_四味拆分/前/';
const OUT = ROOT + '_本轮修正_20261216_四味拆分/推/';
const MODE = process.argv[2] || 'local';
const FOUR = ['酸味美酒', '甜味美酒', '苦味美酒', '辣味美酒'];
const OLD = '酸甜苦辣四味美酒', OLD3 = '酸甜苦辣四味美酒（三转）';
function assert(c, m) { if (!c) throw new Error('断言失败: ' + m); }

const rtPath = MODE === 'online' ? OUT + 'online_自创蛊_运行时.json' : ROOT + 'server/自创蛊_运行时.json';
const rt = JSON.parse(fs.readFileSync(rtPath, 'utf8'));
const NEW_HL001 = JSON.parse(JSON.stringify(rt.配方.HL001));
assert(JSON.stringify(NEW_HL001.输入材料) === JSON.stringify(FOUR) && NEW_HL001.成功率 === 0.95, '运行时 HL001 未正确补丁');

function mustOnce(s, oldStr, newStr, tag) {
  const n = s.split(oldStr).length - 1;
  assert(n === 1, tag + ' 期望匹配 1 次，实际 ' + n + ' 次');
  return s.replace(oldStr, newStr);
}

function patchClient(s, tag) {
  // ---------- 1. 玉盘 qm-full CSS：结果/原型栏不再遮挡材料，材料格与信息栏均可纵向滑动 ----------
  s = mustOnce(s,
    '#modal.qm-full .jd-right{min-height:0 !important;gap:4px !important;overflow:hidden !important}',
    '#modal.qm-full .jd-right{min-height:0 !important;gap:4px !important;overflow-y:auto !important;overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;overscroll-behavior:contain !important}',
    tag + ' CSS.jd-right');
  s = mustOnce(s,
    '#modal.qm-full .jd-grid{flex:1 1 auto !important;min-height:0 !important;max-height:none !important;\n' +
    '  overflow:hidden !important;gap:3px !important;grid-auto-rows:minmax(26px,1fr) !important;\n' +
    '  align-content:stretch !important;grid-template-columns:repeat(auto-fill,minmax(64px,1fr)) !important}',
    '#modal.qm-full .jd-grid{flex:1 1 auto !important;min-height:72px !important;max-height:none !important;\n' +
    '  overflow-y:auto !important;overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;\n' +
    '  overscroll-behavior:contain !important;touch-action:pan-y !important;gap:3px !important;\n' +
    '  grid-auto-rows:minmax(30px,auto) !important;align-content:start !important;\n' +
    '  grid-template-columns:repeat(auto-fill,minmax(64px,1fr)) !important}',
    tag + ' CSS.jd-grid');
  s = mustOnce(s,
    '#modal.qm-full .jd-info{flex:0 0 auto !important;max-height:78px !important;overflow:hidden !important;\n' +
    '  padding:3px 6px !important}',
    '#modal.qm-full .jd-info{flex:0 0 auto !important;max-height:64px !important;overflow-y:auto !important;\n' +
    '  overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;overscroll-behavior:contain !important;\n' +
    '  padding:3px 6px !important}',
    tag + ' CSS.jd-info');
  s = mustOnce(s,
    '#modal.qm-full .jd-putlist{flex:0 0 auto !important;max-height:46px !important;overflow:hidden !important;\n' +
    '  margin:0 !important;padding:3px 5px !important}',
    '#modal.qm-full .jd-putlist{flex:0 0 auto !important;max-height:56px !important;overflow-y:auto !important;\n' +
    '  overflow-x:hidden !important;-webkit-overflow-scrolling:touch !important;overscroll-behavior:contain !important;\n' +
    '  margin:0 !important;padding:3px 5px !important}',
    tag + ' CSS.jd-putlist');
  s = mustOnce(s,
    '  #modal.qm-full .jd-tabs .mini{font-size:8.5px !important;padding:2px 7px !important}\n}',
    '  #modal.qm-full .jd-tabs .mini{font-size:8.5px !important;padding:2px 7px !important}\n' +
    '  #modal.qm-full .jd-grid{min-height:62px !important}\n' +
    '  #modal.qm-full .jd-info{max-height:54px !important}\n' +
    '  #modal.qm-full .jd-putlist{max-height:44px !important}\n}',
    tag + ' CSS.media');

  // ---------- 2. 已投格数文案 8 → 10 ----------
  s = mustOnce(s, "' 种 / 8 格 · 点击格子 +1，点玉盘小圆移除</span></div>'+",
    "' 种 / 10 格 · 点击格子 +1，点玉盘小圆移除</span></div>'+", tag + ' 已投文案');

  // ---------- 3. 行级数据补丁 ----------
  const L = s.split('\n');
  function lineIdx(prefix) {
    const idxs = []; L.forEach((l, i) => { if (l.startsWith(prefix)) idxs.push(i); });
    assert(idxs.length === 1, tag + ' ' + prefix + ' 唯一行数=' + idxs.length);
    return idxs[0];
  }
  // 3a. GU_CRAFT_DATA 基线里 HL001 / HL134 的旧料与旧率（QMRP 还会覆盖一次，这里清掉基线残留）
  {
    const i = lineIdx('window.GU_CRAFT_DATA = ');
    let l = L[i];
    l = mustOnce(l,
      '"输入材料":["酸甜苦辣四味美酒"],"输出蛊虫":"四味酒虫","输出转数":2,"成功率":0.85',
      '"输入材料":["酸味美酒","甜味美酒","苦味美酒","辣味美酒"],"输入材料原文":"酸味美酒＋甜味美酒＋苦味美酒＋辣味美酒","输出蛊虫":"四味酒虫","输出转数":2,"成功率":0.95',
      tag + ' 基线HL001');
    l = mustOnce(l,
      '"输入材料":["瀑心水珠＋狮王心"],"输出蛊虫":"风酒吼蛊","输出转数":3,"成功率":0.7',
      '"输入材料":["瀑心水珠","狮王心","醉仙酿"],"输入材料原文":"瀑心水珠＋狮王心＋醉仙酿","输出蛊虫":"风酒吼蛊","输出转数":3,"成功率":0.93',
      tag + ' 基线HL134');
    L[i] = l;
  }
  // 3b. QM_MAT_PATCH：删除合计材料两条
  {
    const prefix = 'window.QM_MAT_PATCH = ';
    const i = lineIdx(prefix);
    let j = L[i].slice(prefix.length).replace(/;\s*$/, '');
    const obj = JSON.parse(j);
    assert(JSON.stringify(obj) === j, tag + ' QM_MAT_PATCH 往返不一致');
    assert(obj[OLD] && obj[OLD3], tag + ' QM_MAT_PATCH 缺旧条目');
    delete obj[OLD]; delete obj[OLD3];
    L[i] = prefix + JSON.stringify(obj) + ';';
  }
  // 3c. QM_MAT_DEL + 删除 IIFE：旧名加入清理清单
  {
    const before = s.length;
    let cnt = 0;
    for (let i = 0; i < L.length; i++) {
      if (L[i].startsWith('window.QM_MAT_DEL = ') || L[i].startsWith('(function(){try{var _d=[')) {
        assert(L[i].includes('"三皇五帝酒"]'), tag + ' 删除清单锚点缺失');
        L[i] = L[i].replace('"三皇五帝酒"]', '"三皇五帝酒","酸甜苦辣四味美酒","酸甜苦辣四味美酒（三转）"]');
        cnt++;
      }
    }
    assert(cnt === 2, tag + ' 删除清单行数=' + cnt);
  }
  // 3d. QM_RECIPE_PATCH：HL134 换醉仙酿；补 HL001（四味美酒版，率 95%）
  {
    const prefix = 'window.QM_RECIPE_PATCH = ';
    const i = lineIdx(prefix);
    let j = L[i].slice(prefix.length).replace(/;\s*$/, '');
    const obj = JSON.parse(j);
    assert(JSON.stringify(obj) === j, tag + ' QM_RECIPE_PATCH 往返不一致');
    const r2 = obj.HL134;
    assert(r2 && r2.输入材料 && r2.输入材料.includes(OLD3), tag + ' QM_RECIPE_PATCH.HL134 不符: ' + JSON.stringify(r2 && r2.输入材料));
    r2.输入材料 = ['瀑心水珠', '狮王心', '醉仙酿'];
    r2.输入材料原文 = '瀑心水珠＋狮心＋醉仙酿'.replace('狮心', '狮王心');
    r2.新增材料 = [];
    r2.成功率 = 0.93;
    obj.HL001 = JSON.parse(JSON.stringify(NEW_HL001));
    L[i] = prefix + JSON.stringify(obj) + ';';
  }
  s = L.join('\n');

  // ---------- 4. 终检 ----------
  const left = s.split(OLD).length - 1;
  assert(left === 6, tag + ' 旧名残留次数应为 6（两份删除清单各 3 条），实际 ' + left);
  assert(s.includes('#modal.qm-full .jd-grid{flex:1 1 auto !important;min-height:72px'), tag + ' CSS 未生效');
  return s;
}

if (MODE === 'local') {
  const files = ['server/client.html', 'styles/base/client.html', 'runtime/server/client.html',
    'app/src/main/assets/client.html', 'runtime/android/app/src/main/assets/client.html'];
  const out = [];
  for (const f of files) {
    const s = fs.readFileSync(ROOT + f, 'utf8');
    const o = patchClient(s, f);
    fs.writeFileSync(ROOT + f, o, 'utf8');
    out.push(f + ':' + Buffer.byteLength(o));
  }
  console.log('OK local client\n' + out.join('\n'));
} else if (MODE === 'online') {
  const s = fs.readFileSync(BK + 'online_client.html', 'utf8');
  const o = patchClient(s, 'online');
  fs.writeFileSync(OUT + 'online_client.html', o, 'utf8');
  console.log('OK online client bytes', Buffer.byteLength(o));
} else throw new Error('未知模式');