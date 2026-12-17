// v0.5.40 版本戳：材料体系 + 野怪体系分级重构
// 同时更新契约里的版本字面量（契约按版本戳替回，字面量必须跟着走）
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OLD = 'v0.5.39', NEW = 'v0.5.40';
const OLDP = 39, NEWP = 40;
const 说明 = 'v0.5.40 材料体系 + 野怪体系分级重构（1~5 转）：①新建材料总表 255 条、野怪分级 74 只 / 25 个点位；②材料与野怪统一标「转数 + 品相/阶级」，战斗卡名字前显示「三转·首领」；③掉落按玩家转数裁剪，高两转以上直接不掉；④补 5 转材料 30 种与 9 个空缺口元素，5 转可炼率 0→39%；⑤五转玩家进四转点「深处」承接强度。';

const bids = ['BUILD_ID.json', 'app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json',
  'runtime/android/app/src/main/assets/BUILD_ID.json'];
for (const f of bids) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) { console.log('缺文件 ' + f); continue; }
  const d = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  d.build_id = NEW; d.hotfix_version = NEW; d.patch = NEWP; d.说明 = 说明;
  d['版本提升记录'] = {
    '日期': '2026-12-15', '从': OLD, '到': NEW,
    '依据': '材料与野怪分级重构（1~5 转）', 'versionCode': NEWP,
    '备注': '客户端只加 QM_SETTINGS_JS 白名单块内的战斗名分级包装，基线未动'
  };
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n', 'utf8');
  console.log('已写 ' + f + ' → ' + d.build_id);
}

const clients = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
for (const f of clients) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) { console.log('缺文件 ' + f); continue; }
  let s = fs.readFileSync(p, 'utf8');
  const before = s.split(OLD).length - 1;
  s = s.split("window.QM_BUILD_ID='" + OLD + "';window.QM_HOTFIX_VERSION='" + OLD + "';")
       .join("window.QM_BUILD_ID='" + NEW + "';window.QM_HOTFIX_VERSION='" + NEW + "';");
  fs.writeFileSync(p, s, 'utf8');
  console.log('版本戳 ' + f + ' 命中 ' + before + ' 处');
}

const C = path.join(ROOT, '契约', 'check_contract.py');
let c = fs.readFileSync(C, 'utf8');
c = c.split(OLD).join(NEW);
c = c.split("['patch']==" + OLDP).join("['patch']==" + NEWP);
c = c.split('patch ' + OLDP).join('patch ' + NEWP);
fs.writeFileSync(C, c, 'utf8');
console.log('契约版本字面量 → ' + NEW);