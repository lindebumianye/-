/* v0.5.57 戳版本：BUILD_ID 三份副本 + 六份主客户端 build 戳 */
const fs = require('fs'), path = require('path');
const WB = path.join(__dirname, '..');
const VER = 'v0.5.57', PATCH = 57;

const 说明 = [
  '本次：野怪生态扩容 —— 地图新增的 32 处野外点位全部挂上怪表（黄果山、玄冥山、龟背山、白骨山、悬磁山·雷磁山、黄龙江入海口、花果山、雷流山、百兽山、紫竹山、凤凰山、火炭山、东南群山、人烟山脉、西部群山、百炼山、云竹山脉、栖凰顶、江心大漩涡·尸皇芋顶天、腐臭烂泥山、弑魂大凹地、悲风山脉、义天山、顽石滩、蜈蚣峡谷、三叉山、紫幽山、毒水瀑布、铁牙山、纯白雪山、飞猴山、剑断山谷），共 96 只野怪、32 只点位首领，各带一颗流派兽王眼；',
  '江滩九处（江口、江湾、深水、碧口、碧湾、深潭、黄湾、深淤、黄口）为平铺地块，首领不再只在「深处」刷，走在地块上即有 15% 概率撞见首领；',
  '十七处势力驻地（夏家、巴家、武家、铁家、商家城、侯家、翼家、影宗、柴家、乔家、池家、羊家·鬼手山、五毒教、姚家、飞家、罗家·天蓝山、蟾鸣山·贾家）改为安全区，不再套用野猪档遇怪；青茅山三寨只在竹林格遇怪；',
  '野怪分级/历练点/材料获取方式随之刷新：历练点 66、野怪 182、材料 555（含 65 种兽王眼）。本次不含图鉴、固定配方与地图改动。'
].join('');

const bid = JSON.parse(fs.readFileSync(path.join(WB, 'BUILD_ID.json'), 'utf8'));
bid.build_id = VER;
bid.hotfix_version = VER;
bid.patch = PATCH;
if (bid.base) bid.base = 'v0.5';
bid.说明 = 说明;
bid.版本提升记录 = {
  日期: '2026-12-16', 从: 'v0.5.56', 到: VER,
  依据: '新增 32 处野外点位生态；江滩九点首领平铺刷；势力驻地改安全区（不含图鉴/固定配方/地图）'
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