/* Task #7「渠道可获得性 CI 断言」：纯静态，不启服务端、不依赖网络。
 * 断言全部仙材（条数读 覆盖自检.材料数）每条至少一条可执行来源，且该来源的概率/价格/门槛在 运行数值 中真实存在。
 * 用法：node tools/_task7_coverage_ci.js  （失败 exit 1） */
const fs = require('fs');
const d = JSON.parse(fs.readFileSync('仙材渠道.json', 'utf8').replace(/^\uFEFF/, ''));
const n = d.运行数值 || {}, mats = d.材料 || [], grades = n.品级顺序 || [];
const A = [];
const t = (name, pass, detail) => A.push({ name, pass: !!pass, detail: detail == null ? '' : String(detail) });

/* 材料总数改为读配置表权威字段，避免与 21→24→27 的扩容脱节（三仙级材料入表后自动跟随） */
const expectCount = Number((d.覆盖自检 || {}).材料数);
t('材料总数=覆盖自检.材料数', Number.isFinite(expectCount) && expectCount > 0 && mats.length === expectCount, mats.length + '/' + expectCount);
t('天然元泉不参与', !mats.some(m => m.材料名 === '天然元泉'));
t('品级顺序完整', grades.length === 4, grades.join('/'));
t('品级加成四档齐', grades.every(g => Number((n.品级加成 || {})[g]) > 0), JSON.stringify(n.品级加成));
t('宝黄天三档数值齐', ['6', '7', '8', '9'].every(z =>
  Number((((n.宝黄天拍卖 || {}).在售概率) || {})[z]) > 0 &&
  Number((((n.宝黄天拍卖 || {}).售价仙元石) || {})[z]) > 0 &&
  Number((((n.宝黄天拍卖 || {}).月购买上限) || {})[z]) > 0));
t('天庭四档数值齐', ['6', '7', '8', '9'].every(z =>
  Number((((n.天庭流通 || {}).功勋门槛) || {})[z]) > 0 &&
  Number((((n.天庭流通 || {}).售价仙元石) || {})[z]) > 0));
t('日/月上限均>0', Number(((n.仙窍产出 || {}).日上限 || {})['矿脉与灵田']) > 0 &&
  Number(((n.仙窍产出 || {}).日上限 || {})['猎荒兽']) > 0 &&
  grades.every(g => Number(((n.福地特产 || {}).月上限 || {})[g]) > 0));

const seen = new Set();
for (const m of mats) {
  const name = m.材料名, hs = m.挂点 || [];
  seen.add(name);
  t('[' + name + ']至少一条挂点', hs.length > 0, hs.map(h => h.T).join('/'));
  for (const h of hs) {
    if (h.T === '宝黄天') {
      t('[' + name + ']宝黄天档位有效', Number((((n.宝黄天拍卖 || {}).在售概率) || {})[String(h.档)]) > 0, '档' + h.档);
    } else if (h.T === '天庭') {
      t('[' + name + ']天庭档位有效', Number((((n.天庭流通 || {}).功勋门槛) || {})[String(h.档)]) > 0, '档' + h.档);
    } else if (h.T === '月结') {
      const ok = (h.门槛 == null || Number(h.门槛) < grades.length) &&
        grades.some(g => Number((h.概率 || {})[g]) > 0);
      t('[' + name + ']月结门槛/概率有效', ok, '门槛' + h.门槛 + ' 概率' + JSON.stringify(h.概率));
    } else if (['矿脉', '灵田', '猎荒兽'].includes(h.T)) {
      t('[' + name + ']' + h.T + '概率有效', Number(h.概率) > 0, h.概率);
    } else if (h.T === '凝结') {
      t('[' + name + ']凝结渠道已知', name === '仙元石', name);
    } else {
      t('[' + name + ']未知挂点类型', false, h.T);
    }
  }
}
t('材料名无重复', seen.size === mats.length, seen.size);

// ===== Task #8：产物落点语义断言（防「扣费但产物写进死条目」）=====
t('落点字段' + mats.length + '条齐全', mats.every(m => m.落点 === '仙元石货币' || m.落点 === '背包材料'));
const stones = mats.filter(m => m.材料名 === '仙元石');
t('仙元石唯一且落点为货币', stones.length === 1 && stones[0].落点 === '仙元石货币');
t('其余' + (mats.length - stones.length) + '条落背包', mats.filter(m => m.材料名 !== '仙元石').every(m => m.落点 === '背包材料'));
t('仙元石天庭挂点免石价', !!(stones[0] && (stones[0].挂点 || []).some(h => h.T === '天庭' && h.免仙元石价 === true)));
t('落点口径表存在', !!(d.落点口径 && d.落点口径.仙元石货币 && d.落点口径.背包材料));
const src = fs.readFileSync('server/index.js', 'utf8');
const xg = src.slice(src.indexOf('function xcGrant'), src.indexOf('/** 仙窍三挂点'));
t('xcGrant 按落点分流到货币字段', /mat\.落点/.test(xg) && /landing === '仙元石货币'/.test(xg) && /p\.xianyuanStone\s*=/.test(xg));
const currencyBranch = xg.match(/if \(landing === '仙元石货币'\) \{([\s\S]*?)\n  \} else/);
t('xcGrant 货币分支不写 inventory',
  !!currencyBranch && !/p\.inventory/.test(currencyBranch[1]), currencyBranch ? currencyBranch[1].trim().slice(0, 80) : '分支未找到');

const pass = A.filter(x => x.pass).length;
console.log('===== TASK7 COVERAGE CI =====');
for (const x of A) if (!x.pass) console.log('FAIL ' + x.name + ' | ' + x.detail);
console.log(pass + '/' + A.length + ' ASSERTIONS PASS · ' + mats.length + ' 条每条≥1 条可执行来源');
if (pass !== A.length) process.exitCode = 1;
