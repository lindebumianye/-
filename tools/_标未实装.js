// 把「图鉴有、游戏内无实际功能」的蛊标成 未实装；灵光一闪蛊标成 重复条目。
// 只改状态/落地/效果说明，不动转数、流派、数值。
const fs = require('fs');
const ROOT = 'E:/安卓工程';
const read = f => JSON.parse(fs.readFileSync(ROOT + '/' + f, 'utf8').replace(/^\uFEFF/, ''));
const write = (f, o) => fs.writeFileSync(ROOT + '/' + f, JSON.stringify(o, null, 2) + '\n', 'utf8');

const DEAD = ['白莲巨蚕蛊', '藤讯蛊', '饭袋草蛊', '酒囊花蛊'];
const DUP = '灵光一闪蛊';
const TAG_DEAD = '（未实装：图鉴已收录，游戏内暂未接入）';
const TAG_DUP = '（与「灵光一现蛊」是同一只蛊的异写，实际结算走灵光一现蛊）';

/* ---------- 1. 修订图鉴数据.json（客户端图鉴读这份） ---------- */
const C = read('修订图鉴数据.json');
const carr = Array.isArray(C.蛊虫) ? C.蛊虫 : Object.values(C.蛊虫);
let n1 = 0;
for (const g of carr) {
  if (DEAD.includes(g.名称)) {
    g.状态 = '已收录·未实装';
    g.校订状态 = '已收录·未实装';
    if (g.修订状态) g.修订状态.状态 = '已收录·未实装';
    if (!/游戏内暂未接入/.test(String(g.落地 || ''))) {
      g.落地 = String(g.落地 || '当前未实现对应玩法层') + ' · 游戏内暂未接入';
    }
    if (g.修订状态) g.修订状态.落地 = g.落地;
    if (!String(g.效果 || '').includes('未实装')) g.效果 = String(g.效果 || '') + TAG_DEAD;
    if (g.名称 === '藤讯蛊') { g.真元 = 0; g.真元说明 = '未实装，暂不消耗真元'; }
    n1++;
  }
  if (g.名称 === DUP) {
    g.状态 = '已收录·重复条目';
    g.校订状态 = '已收录·重复条目';
    if (g.修订状态) g.修订状态.状态 = '已收录·重复条目';
    if (!/灵光一现蛊/.test(String(g.落地 || ''))) {
      g.落地 = '与「灵光一现蛊」重复（同一只蛊的异写）：合炼加成实际由灵光一现蛊结算';
    }
    if (g.修订状态) g.修订状态.落地 = g.落地;
    if (!String(g.效果 || '').includes('异写')) g.效果 = String(g.效果 || '') + TAG_DUP;
    n1++;
  }
}
write('修订图鉴数据.json', C);
console.log('修订图鉴数据.json：改 ' + n1 + ' 条');

/* ---------- 2. 修订蛊虫收录表.json（服务端字段来源） ---------- */
const L = read('修订蛊虫收录表.json');
let n2 = 0;
for (const [k, g] of Object.entries(L.蛊虫 || {})) {
  if (DEAD.includes(k)) {
    g.状态 = '已收录·未实装';
    g.落地 = String(g.落地 || '图鉴登记') + ' · 游戏内暂未接入';
    g.备注 = String(g.备注 || '') + (String(g.备注 || '').includes('未实装') ? '' : '｜未实装：图鉴登记，游戏内暂未接入');
    n2++;
  }
  if (k === DUP) {
    g.状态 = '已收录·重复条目';
    g.落地 = '与「灵光一现蛊」重复（同一只蛊的异写），实际结算走灵光一现蛊';
    g.备注 = String(g.备注 || '') + '｜重复条目：与灵光一现蛊同一只蛊的两种写法';
    n2++;
  }
}
write('修订蛊虫收录表.json', L);
console.log('修订蛊虫收录表.json：改 ' + n2 + ' 条');

/* ---------- 3. 蛊虫图鉴.json（若含这 5 只） ---------- */
try {
  const G = read('蛊虫图鉴.json');
  const garr = Array.isArray(G.蛊虫) ? G.蛊虫 : Object.values(G.蛊虫 || G);
  let n3 = 0;
  for (const g of garr) {
    if (!g || !g.名称) continue;
    if (DEAD.includes(g.名称)) {
      g.状态 = '已收录·未实装';
      if (!String(g.效果 || '').includes('未实装')) g.效果 = String(g.效果 || '') + TAG_DEAD;
      n3++;
    }
  }
  if (n3) { write('蛊虫图鉴.json', G); console.log('蛊虫图鉴.json：改 ' + n3 + ' 条'); }
  else console.log('蛊虫图鉴.json：未含目标条目，跳过');
} catch (e) { console.log('蛊虫图鉴.json 跳过：' + e.message); }

/* ---------- 4. 回显 ---------- */
const C2 = read('修订图鉴数据.json');
const a2 = Array.isArray(C2.蛊虫) ? C2.蛊虫 : Object.values(C2.蛊虫);
for (const n of [...DEAD, DUP]) {
  const g = a2.find(x => x.名称 === n);
  console.log('· ' + n + ' → ' + (g ? g.状态 + '｜' + String(g.落地).slice(0, 60) : '未找到'));
}