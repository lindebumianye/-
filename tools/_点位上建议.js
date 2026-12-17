/* 点位建议转数：把 野怪分级.json 的点位档位注入 engine.js（生成块 MT），并导出 placeHint
 * 用法：node tools\_点位上建议.js [--write]
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const WRITE = process.argv.includes('--write');
const rd = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, ''));

const GR = rd('野怪分级.json');
const E = require(path.join(ROOT, 'engine.js'));
const worldNames = Object.keys(E.WORLD.PLACES || {});

/* 历练点名 → 引擎地点名 */
const ALIAS = {
  '山脚草甸': '山鹿草甸', '刺猬岭': '刺棘林', '深潭·黄贝': '深潭·苦贝',
  '溪湾分支': '溪流分支', '花酒行者遗迹': '花酒行商',
  '地下溶洞·灵泉': '地下溶洞·灵泉', '轰雷山·禁地': '轰雷山·禁地'
};
const ALIAS2 = { '深潭 · 黄贝': '深潭·苦贝', '深潭·黄贝': '深潭·苦贝' };
function toWorld(name) {
  if (worldNames.includes(name)) return name;
  if (ALIAS2[name] && worldNames.includes(ALIAS2[name])) return ALIAS2[name];
  if (ALIAS[name] && worldNames.includes(ALIAS[name])) return ALIAS[name];
  const flat = name.replace(/（[^）]*）/g, '').replace(/[\s·]/g, '');
  for (const w of worldNames) {
    const fw = w.replace(/[\s·]/g, '');
    if (fw === flat || fw.startsWith(flat) || flat.startsWith(fw)) return w;
  }
  return '';
}
const MAP = {}, miss = [];
Object.values(GR.点位).forEach(p => {
  const w = toWorld(p.名称);
  if (!w) { miss.push(p.名称); return; }
  MAP[w] = p.转数;
});
console.log('点位映射 ' + Object.keys(MAP).length + ' / ' + Object.keys(GR.点位).length +
  (miss.length ? ('；未映射：' + miss.join('、')) : '；全部映射'));
console.log(JSON.stringify(MAP));

const engPath = path.join(ROOT, 'engine.js');
let src = fs.readFileSync(engPath, 'utf8');
const MARK = '/* === 2W_END === */';
const at = src.indexOf(MARK);
if (at < 0) { console.error('找不到 2W_END 锚点'); process.exit(1); }
const json = JSON.stringify(MAP);
const block = '\n  /* === MT_BEGIN === 阶段3a：点位建议转数（随生成器注入，勿手改） === */\n' +
  '  const PLACE_TIER = ' + json + ';\n' +
  '  /** 地图悬停提示：返回「 ｜ 建议三转」，未登记返回空串 */\n' +
  '  function placeHint(t) {\n' +
  '    const n = PLACE_TIER[t];\n' +
  '    if (!n) return \'\';\n' +
  '    const W = { 1: \'一\', 2: \'二\', 3: \'三\', 4: \'四\', 5: \'五\' };\n' +
  '    return \' ｜ 建议\' + (W[n] || n) + \'转\';\n' +
  '  }\n' +
  '  /* === MT_END === */';

let out = src;
const old = src.match(/\/\* === MT_BEGIN[\s\S]*?\/\* === MT_END === \*\//);
if (old) {
  out = src.replace(old[0], block.trim().replace(/^\n/, ''));
  console.log('替换已有 MT 块');
} else {
  out = src.slice(0, at + MARK.length) + block + src.slice(at + MARK.length);
  console.log('插入新 MT 块');
}

/* 导出 placeHint */
if (!/placeHint\s*,/.test(out)) {
  const exp = out.indexOf('placeInfo, guTier,');
  if (exp < 0) { console.error('找不到导出锚点 placeInfo, guTier,'); process.exit(1); }
  out = out.replace('placeInfo, guTier,', 'placeInfo, placeHint, guTier,');
  console.log('已导出 placeHint');
} else console.log('placeHint 已导出');

fs.writeFileSync(WRITE ? engPath : path.join(ROOT, 'tools', '_tmp_engine_preview.js'), out, 'utf8');
console.log(WRITE ? '已写盘 engine.js' : '（预览写到 tools/_tmp_engine_preview.js）');