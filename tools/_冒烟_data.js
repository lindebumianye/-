// 线上数据级冒烟：用线上 engine + 线上图鉴跑 codexFilter / 多转 / 舍利 / 可拆解覆盖率
const fs = require('fs');
const E = require('/opt/qms/engine.js');
const REV = JSON.parse(fs.readFileSync('/opt/qms/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, '')).蛊虫 || [];
const DOC = JSON.parse(fs.readFileSync('/opt/qms/修订蛊虫收录表.json', 'utf8').replace(/^\uFEFF/, ''));
console.log('图鉴条数 =', REV.length, '| 收录表条数 =', Object.keys(DOC.蛊虫 || {}).length);
const all = E.codexFilter(REV, '全部', '全部');
console.log('codexFilter 返回 =', all.length);
const conv = E.codexSchools(REV);
console.log('codexSchools 流派数 =', Array.isArray(conv) ? conv.length : Object.keys(conv || {}).length);
console.log('GU_BATTLE 条数 =', Object.keys(E.GU_BATTLE.gu).length);
console.log('GU_EQUIP 条数 =', Object.keys(E.GU_EQUIP).length);
for (const n of ['白豕蛊', '黑豕蛊', '熊力蛊', '棕熊本力蛊', '十斤之力蛊', '一钧之力蛊', '十钧之力蛊', '书虫', '纸鹤蛊', '幡然蛊', '浪子蛊']) {
  const eq = E.GU_EQUIP[n];
  console.log('  ' + n.padEnd(8) + (eq ? '通道=' + eq.通道 + ' 数值=' + JSON.stringify(eq.数值 || {}) : '未登记'));
}
const king = E.makeEnemy('boarKing', 1000);
console.log('野猪王 boss =', king.boss);
console.log('野猪王 stats =', king.hp, king.atk, king.speed);
console.log('REFINE_RECIPES =', (E.REFINE_RECIPES || []).length, '条');
const ops = new Set((E.REFINE_RECIPES || []).map(r => r.输出));
console.log('可拆解产物 =', ops.size, '只');