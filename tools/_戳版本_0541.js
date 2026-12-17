// v0.5.41 版本戳：复合元素蛊的必需元素修正 + 双属性材料 / 流派补料
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OLD = 'v0.5.40', NEW = 'v0.5.41';
const OLDP = 40, NEWP = 41;
const 说明 = 'v0.5.41 自由炼制的元素对口：①33 只复合元素蛊的必需元素补全（血月蛊 = 血 + 月，不再能拿两把月道材料蒙过去）；②新增 30 条双属性材料（30 个元素对各一条，只在历练点掉）；③新增 30 条流派补料（宙/刀/剑/云/信/宇/兵/情/虚 九个流派此前一条材料都没有）；④材料总数 250 → 310；⑤按「必需元素覆盖」重做可炼性核查：14/667 → 474/667（71.1%），同时血月类双元素蛊单元素投料必定失败。';

const bids = ['BUILD_ID.json', 'app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json',
  'runtime/android/app/src/main/assets/BUILD_ID.json'];
for (const f of bids) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const d = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  d.build_id = NEW; d.hotfix_version = NEW; d.patch = NEWP; d.说明 = 说明;
  d['版本提升记录'] = { 日期: '2026-12-15', 从: OLD, 到: NEW, 依据: '复合蛊元素对口 + 双属性/流派材料补档', versionCode: NEWP, 备注: '客户端本轮未改' };
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n', 'utf8');
  console.log('BUILD_ID →', f);
}

for (const f of ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html']) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, 'utf8');
  s = s.split("window.QM_BUILD_ID='" + OLD + "';window.QM_HOTFIX_VERSION='" + OLD + "';")
       .join("window.QM_BUILD_ID='" + NEW + "';window.QM_HOTFIX_VERSION='" + NEW + "';");
  fs.writeFileSync(p, s, 'utf8');
  console.log('客户端戳 →', f);
}

const C = path.join(ROOT, '契约', 'check_contract.py');
let c = fs.readFileSync(C, 'utf8');
c = c.split(OLD).join(NEW);
c = c.split(OLD.replace(/\./g, '\\.')).join(NEW.replace(/\./g, '\\.'));
c = c.split("['patch']==" + OLDP).join("['patch']==" + NEWP);
c = c.split('patch ' + OLDP).join('patch ' + NEWP);
fs.writeFileSync(C, c, 'utf8');
console.log('契约字面量 →', NEW);