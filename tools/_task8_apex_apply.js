/**
 * Task #8 落地脚本：图鉴展示配额重构到 86 条（62 凡 + 24 仙）——幂等，可重跑。
 * 只改 材料图鉴.json（展示数组 + meta 计数）；总表/渠道/获取方式/server/client 一律不动。
 * 权威：裁定清单 §② 每转展示名单 + §3.2 移出清单 + 配置 A1~A12。
 * 构造规则：凡级条目优先复用当前图鉴同名条目的展示文案；当前图鉴无同名者从材料总表构造。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\uFEFF/, '');
const write = (f, o) => fs.writeFileSync(path.join(ROOT, f), JSON.stringify(o, null, 2) + '\n', 'utf8');

// §② 最终名单（转数 1~5，共 14+12+12+12+12=62）
const LIST = {
  1: ['元石','月兰花瓣','玉石','野猪牙','杨梅酒','黄金蜜酒','苦贝酒','白粮液','星屑草','生机叶','幽火蛇胆','蟒皮','灰烬','蜂蜜'],
  2: ['九叶生机草','龙鳞土','狼眼','七种香料','腐臭沼泥','狼皮（二转）','玉须土（二转）','蛇骨（二转）','蟒皮（二转）','兽王精血','太清露','幻竹叶'],
  3: ['百兽王的眼珠','龙鳞','龙爪','九叶生机草（三转）','星屑草（三转）','知心草（三转）','醉仙酿','上古魂晶','古战纹','犀角','花灵露','炎核'],
  4: ['星屑草（四转）','蛇骨（四转）','道痕残片','地魁兽经皮','山吸草','晦潮花','火晶核','火炭石','灵泉精华','玄水珠','雷磁核','火凰眼'],
  5: ['九叶生机草（五转）','蜂蜜（五转）','太清露（五转）','归元涎（五转）','八角星钻','朝阳荣耀之光','碧空玉竹','万象阵盘','万载玄冰核','九天云母','星陨铁','宙光晶']
};

const tj = JSON.parse(read('材料图鉴.json'));
const zt = JSON.parse(read('材料总表.json'));
const cur = new Map(tj.材料.map(m => [m.名称, m]));
const M = zt.材料;

// 构造凡级条目
const fan = [];
const problems = [];
for (const [turn, names] of Object.entries(LIST)) {
  for (const n of names) {
    const src = M[n];
    if (!src) { problems.push('总表缺 ' + n); continue; }
    if (Number(src.转数) !== Number(turn)) problems.push('转数不符 ' + n + '(总表' + src.转数 + '≠' + turn + ')');
    if (src.仙材) problems.push('名单含仙材 ' + n);
    if (cur.has(n)) {
      // 复用当前图鉴条目，强制校正玩法转数/品相/仙材，保证 A6
      const e = Object.assign({}, cur.get(n));
      e.仙材 = false; e.玩法转数 = Number(turn); e.品相 = src.品相 || e.品相;
      fan.push(e);
    } else {
      // 从总表构造
      fan.push({
        分类: src.分类 || '特殊物质 / 能量',
        出现次数: null,
        求证: '已核实',
        作用说明: src.说明 || (n + '，' + (src.品相 || '凡') + '级材料'),
        仙材: false,
        名称: n,
        亦见于分类: [],
        获取方式: src.获取文案 || src.旧来源文案 || '',
        玩法转数: Number(turn),
        品相: src.品相 || '凡'
      });
    }
  }
}
if (problems.length) { console.error('名单校验失败，终止：\n' + problems.join('\n')); process.exit(1); }

// 保留仙级 24 条（#7 已补齐），按仙转数/名称排序稳定
const xian = tj.材料.filter(m => m.仙材 === true);
if (xian.length !== 24) { console.error('仙级条目数=' + xian.length + '≠24，终止'); process.exit(1); }

// 分类小计（按 分类 字段重新统计 86 条）
const catKeys = ['植物 / 草类','矿物 / 石料','兽材 / 血肉','火焰（仙材）','美酒 / 香料','特殊物质 / 能量'];
const all = fan.concat(xian);
const catCount = {};
for (const e of all) {
  let c = e.分类;
  if (!catKeys.includes(c)) {
    // 总表里的细分分类（如 律道／仙级、兽材 / 首领、宙属 / 晶）归入六大类
    if (/植物|草|药/.test(c)) c = '植物 / 草类';
    else if (/矿|石|晶|金属|土/.test(c)) c = '矿物 / 石料';
    else if (/兽|血肉|首领/.test(c)) c = '兽材 / 血肉';
    else if (/火/.test(c)) c = '火焰（仙材）';
    else if (/酒|香料/.test(c)) c = '美酒 / 香料';
    else c = '特殊物质 / 能量';
  }
  catCount[c] = (catCount[c] || 0) + 1;
}
// 补齐六大类中为 0 的键，保证 meta 结构完整
for (const k of catKeys) if (!(k in catCount)) catCount[k] = 0;

// 写回展示数组（凡级按转数升序、组内名单顺序；仙级保持原顺序）
tj.材料 = fan.concat(xian);

// meta 同步
const n = tj.材料.length; // 应为 86
tj.meta.标称总数 = n;
tj.meta.分类小计之和 = n;
tj.meta.实际列出行数 = n;
tj.meta.去重后收录 = n;
tj.meta['分类小计（标称）'] = Object.assign({}, tj.meta['分类小计（标称）'], catCount);
tj.meta['分类小计（实际）'] = Object.assign({}, tj.meta['分类小计（实际）'], catCount);
tj.meta.数字口径 = '以实际收录 ' + n + ' 条为准（62 凡 + 24 仙；Task #7 补 3 条七转仙材、Task #8 展示配额重构 84→' + n + '）';

write('材料图鉴.json', tj);

const fd = {};
for (const m of fan) fd[m.玩法转数] = (fd[m.玩法转数] || 0) + 1;
console.log('图鉴 84 → ' + n + '（凡 ' + fan.length + ' / 仙 ' + xian.length + '）');
console.log('凡级转数分布', JSON.stringify(fd));
console.log('分类小计', JSON.stringify(catCount));
console.log('=== Task #8 落地完成 ===');
