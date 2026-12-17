/* v0.5.58 戳版本：BUILD_ID 三份副本 + 六份主客户端 build 戳 */
const fs = require('fs'), path = require('path');
const WB = path.join(__dirname, '..');
const VER = 'v0.5.58', PATCH = 58;

const 说明 = [
  '本次：寨内建筑收尾 —— 地图定型后，七处「已迁回寨内 · 功能挂起」的建筑全部开放：聚材坊（熊家/白家）改成寨属材料坊，1~3 转材料常驻、可熔料；花酒行商补上行商驻点，原来点开是「这里没有行商」；酒场/醉肆（打酒、接私活、推演杀招）、鱼鳞盘（取鳞）、蜂箱（取蜜）确认可用；',
  '寨内建筑一律不刷野怪，遇怪仍只在竹林格；本次不含地图、图鉴、材料与蛊虫改动。'
].join('');

const bid = JSON.parse(fs.readFileSync(path.join(WB, 'BUILD_ID.json'), 'utf8'));
bid.build_id = VER;
bid.hotfix_version = VER;
bid.patch = PATCH;
if (bid.base) bid.base = 'v0.5';
bid.说明 = 说明;
bid.版本提升记录 = {
  日期: '2026-12-16', 从: 'v0.5.57', 到: VER,
  依据: '七处寨内建筑开放真功能（聚材坊/花酒行商/酒场/醉肆/鱼鳞盘/蜂箱），寨内不刷野'
};
fs.writeFileSync(path.join(WB, 'BUILD_ID.json'), JSON.stringify(bid, null, 2) + '\n');
for (const d of ['app/src/main/assets', 'runtime', 'runtime/android/app/src/main/assets']) {
  fs.writeFileSync(path.join(WB, d, 'BUILD_ID.json'), JSON.stringify(bid, null, 2) + '\n');
}

const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];
for (const rel of CLIENTS) {
  const fp = path.join(WB, rel);
  let s = fs.readFileSync(fp, 'utf8');
  const re = /window\.QM_BUILD_ID='v0\.[0-9.]+';window\.QM_HOTFIX_VERSION='v0\.[0-9.]+';/;
  if (!re.test(s)) { console.log('!! 未命中', rel); continue; }
  const from = s.match(re)[0];
  s = s.replace(re, "window.QM_BUILD_ID='" + VER + "';window.QM_HOTFIX_VERSION='" + VER + "';");
  fs.writeFileSync(fp, s);
  console.log(rel, '→', VER, '（原', from.slice(21, from.indexOf("';window")), '）');
}
console.log('说明长度', 说明.length);
