// 版本戳 v0.5.50 → v0.5.51
const fs = require('fs');
const W = 'E:/安卓工程/';
const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
let n = 0;
for (const f of CLIENTS) {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s;
  s = s.split("window.QM_BUILD_ID='v0.5.50'").join("window.QM_BUILD_ID='v0.5.51'")
       .split("window.QM_HOTFIX_VERSION='v0.5.50'").join("window.QM_HOTFIX_VERSION='v0.5.51'");
  if (s !== before) { fs.writeFileSync(p, s, 'utf8'); n++; }
  console.log(f + ' ' + (s === before ? '未变' : '已戳') + ' ' + Buffer.byteLength(s, 'utf8'));
}
const B = JSON.parse(fs.readFileSync(W + 'BUILD_ID.json', 'utf8'));
B.build_id = 'v0.5.51'; B.hotfix_version = 'v0.5.51'; B.patch = 51;
B['版本提升记录'] = { 日期: '2026-12-15', 从: 'v0.5.50', 到: 'v0.5.51', 依据: '九眼酒虫＝九种兽王眼（玉盘 9 格）＋酒虫系列统一效果与转数门槛＋删人窍＋三皇五帝酒改名' };
B['说明'] = 'v0.5.51 内容：①九眼酒虫配方改为「任意九颗兽王眼×9」纯类别投料，不再搭七香酒虫；玉盘上限 8→9 格，客户端九环按 40° 重排；②酒虫一系（酒虫／四味酒虫／七香酒虫／九眼酒虫）效果统一为「所有蛊虫伤害 + 修炼速度」，数值 10%／15%／20%／25%，并按蛊自身转数封顶——N 转酒虫只对 N 转及以下蛊师生效，转数更高时自动不生效（日志会提示）；③「人窍」不是普通材料，已从材料表（501→500）、怪物掉落、兽力胎盘蛊配方与引擎中全部移除；④原三转「三皇五帝酒」更名为「青竹酿」，原著八转三皇五帝酒不再出现在本作。';
const btxt = JSON.stringify(B, null, 2) + '\n';
fs.writeFileSync(W + 'BUILD_ID.json', btxt, 'utf8');
for (const f of ['app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'])
  fs.writeFileSync(W + f, btxt, 'utf8');
let c = fs.readFileSync(W + '契约/check_contract.py', 'utf8');
const before = c.length;
c = c.split("window\\.QM_BUILD_ID='v0\\.5\\.50'").join("window\\.QM_BUILD_ID='v0\\.5\\.51'")
     .split("window\\.QM_HOTFIX_VERSION='v0\\.5\\.50'").join("window\\.QM_HOTFIX_VERSION='v0\\.5\\.51'")
     .split('v0.5.50').join('v0.5.51')
     .split('patch 50').join('patch 51')
     .split("_BIDR['patch']==50").join("_BIDR['patch']==51")
     .split("_BIDA['patch']==50").join("_BIDA['patch']==51");
fs.writeFileSync(W + '契约/check_contract.py', c, 'utf8');
console.log('client 戳了 ' + n + ' 份；BUILD_ID / 契约已同步 v0.5.51（契约长度 ' + before + '→' + c.length + '）');