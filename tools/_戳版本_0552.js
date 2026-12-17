// 版本戳 v0.5.51 → v0.5.52
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.51'").join("window.QM_BUILD_ID='v0.5.52'")
       .split("window.QM_HOTFIX_VERSION='v0.5.51'").join("window.QM_HOTFIX_VERSION='v0.5.52'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.52'; B.hotfix_version = 'v0.5.52'; B.patch = 52;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.51', 到: 'v0.5.52', 依据: '九眼酒虫＝七香酒虫＋九种兽王眼（玉盘 10 格）＋六处江滩生态补全' };
B['说明'] = 'v0.5.52 内容：①九眼酒虫配方按原著改为「七香酒虫×1＋任意九颗兽王眼×9」，玉盘上限 9→10 格（十环 36°），成功率 0.90；②补全六处江滩生态——江口／碧口／江湾／碧湾／深水／深潭 接入历练点怪物表（13 只普通怪＋6 只首领，档位 1/2/2/3/4/5），掉落按玩家转数裁剪；③新增 17 味水系材料（赤鳞、江口蚌珠、碧鳞、鱼龙鳞、鱼龙血、水猿皮、蟒胆、鳄甲、鼍龙皮、鼍龙筋、鼍龙骨、鼍龙胆、龟甲、碧甲片、蛟筋、蛟珠、龙鱼须），全部写明掉落点，材料 500→517；④材料图鉴与获取方式同步，不留「未知」。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
/* 基线脚本与契约的版本回退串 */
let bl = fs.readFileSync(W + 'tools/_基线重算.js', 'utf8');
bl = bl.split("v0.5.51';window.QM_HOTFIX_VERSION='v0.5.51'").join("v0.5.52';window.QM_HOTFIX_VERSION='v0.5.52'");
fs.writeFileSync(W + 'tools/_基线重算.js', bl, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.51'").join("window\\.QM_BUILD_ID='v0\\.5\\.52'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.51'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.52'")
     .split('v0.5.51').join('v0.5.52')
     .split('patch 51').join('patch 52')
     .split("_BIDR['patch']==51").join("_BIDR['patch']==52")
     .split("_BIDA['patch']==51").join("_BIDA['patch']==52");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 基线脚本 / 契约已同步 v0.5.52');