/**
 * Task #6 M-1 修复脚本：清理 材料图鉴.json / 材料总表.json 的「天庭」文案残留（幂等）。
 * 只改文案字符串，不碰任何数值/字段/条数；三气走月结、其余仙材渠道串去天庭、仙元石说明去天庭出产。
 * 备份：_bak_task6_m1_20261218/    权威：team-lead M-1 写死规则 + 配置_六转玩法.json 货币口径.仙元石来源
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, '');
const write = (f, o) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(o, null, 2) + '\n', 'utf8');

const SANQI = new Set(['天气', '地气', '人气']);
const OLD_CH = '仙级渠道：宝黄天拍卖／仙窍产出／福地特产／天庭流通；凡世商铺不售';
const NEW_CH = '仙级渠道：宝黄天拍卖／仙窍产出／福地特产／荒兽产出；凡世商铺不售';
const NEW_CH_SANQI = '仙级渠道：仙窍月结；凡世商铺不售';
const OLD_XYS_DESC = '仙级货币，天庭出产，补充仙元；非炼蛊材料';
const NEW_XYS_DESC = '仙级货币，仙元凝结／猎荒兽产出／宝黄天交易获得，补充仙元；非炼蛊材料';

// 替换单个字符串：三气用月结串、其余用四段式；保留前缀（如【仙6转·仙材】）
function fixStr(s, name, field) {
  if (typeof s !== 'string' || !s.includes('天庭')) return { v: s, n: 0 };
  let v = s, n = 0;
  if (v === OLD_XYS_DESC) {  // 该串唯一（图鉴字段名=作用说明 / 总表字段名=说明），不限定字段名
    v = NEW_XYS_DESC; n = 1;
  } else if (v.includes(OLD_CH)) {
    const replacement = SANQI.has(name) ? NEW_CH_SANQI : NEW_CH;
    // 逐处替换（一个字段内一般只 1 处）
    while (v.includes(OLD_CH)) { v = v.replace(OLD_CH, replacement); n++; }
  }
  return { v, n };
}

let total = 0;
// 三份数据源（材料获取方式.json 为 codex_query 获取方式字段的权威来源，team-lead 选项A授权纳入）
for (const [f, fields] of [
  ['材料图鉴.json', ['仙级渠道', '获取方式', '作用说明']],
  ['材料总表.json', ['仙级渠道', '获取文案', '说明']]
]) {
  const d = JSON.parse(read(f));
  const rows = Array.isArray(d.材料) ? d.材料 : Object.values(d.材料);
  let cnt = 0;
  for (const m of rows) {
    const name = m.名称 || m.材料名;
    for (const field of fields) {
      if (typeof m[field] === 'string' && m[field].includes('天庭')) {
        const r = fixStr(m[field], name, field);
        m[field] = r.v; cnt += r.n;
      }
    }
  }
  write(f, d);
  const after = (read(f).match(/天庭/g) || []).length;
  console.log('[' + f + '] 替换 ' + cnt + ' 处；残留「天庭」= ' + after);
  total += cnt;
}
// 材料获取方式.json：{ 获取方式: { 材料名: 字符串 } }
{
  const f = '材料获取方式.json';
  const d = JSON.parse(read(f));
  const map = d.获取方式 || {};
  let cnt = 0;
  for (const name of Object.keys(map)) {
    if (typeof map[name] === 'string' && map[name].includes('天庭')) {
      const r = fixStr(map[name], name, '获取方式');
      map[name] = r.v; cnt += r.n;
    }
  }
  write(f, d);
  const after = (read(f).match(/天庭/g) || []).length;
  console.log('[' + f + '] 替换 ' + cnt + ' 处；残留「天庭」= ' + after);
  total += cnt;
}
console.log('=== M-1 文案清理完成，共替换 ' + total + ' 处（预期 107 = 43+43+21）===');
