// v0.5.42 版本戳：舍利锁定修复 + 建筑与掌柜（全图 389 个建筑格）
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OLD = 'v0.5.41', NEW = 'v0.5.42';
const OLDP = 41, NEWP = 42;
const 说明 = 'v0.5.42 建筑与掌柜 + 舍利锁定修复：①舍利系（青铜/赤铁/白银/黄金/紫晶）只走野外与秘境，自由合炼、定向合炼、赌石、蛊铺、行商一律不出（此前「金人骨×3」就能炼出白银舍利蛊）；②同批堵住 45 只「可产出=false」的仙蛊/伪蛊被自由炼出的漏洞；③全图 45 种、389 个建筑格接入建筑体系（掌柜姓名/称号、三档台词、好感、情报）；④10 处「只认寨内那一格」的精确地块判定改成建筑类型判定，商家城一~五城与外城的商铺/客栈/酒肆/悬赏/演武/家族堂全部可用；⑤新增治疗、缴罚金、铸器、早点、缴税、取蜜、取鳞、胜场榜等真功能；⑥蛊铺/材料铺按城档进货（一城5转 二城4转 三城3转 四城2转 五城1转 外城1转）；⑦顺带修好 v0.5.36~39 蛊铺/行商/赌石三个面板读不到 window.me/world 的问题。';

const bids = ['BUILD_ID.json', 'app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json',
  'runtime/android/app/src/main/assets/BUILD_ID.json'];
for (const f of bids) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const d = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  d.build_id = NEW; d.hotfix_version = NEW; d.patch = NEWP; d.说明 = 说明;
  d['版本提升记录'] = { 日期: '2026-12-15', 从: OLD, 到: NEW, 依据: '建筑与掌柜 + 舍利锁定修复', versionCode: NEWP, 备注: '客户端新增 QM_BUILDING 两段（并入 QM_SETTINGS 块内）' };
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