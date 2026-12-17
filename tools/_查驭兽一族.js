const fs = require('fs');
const cx = JSON.parse(fs.readFileSync('E:/安卓工程/修订图鉴数据.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const bt = JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json', 'utf8').replace(/^\uFEFF/, ''))['蛊虫'];
const hit = l => l.filter(x => /驭兽|奴隶/.test(x['名称']));
console.log('=== 图鉴 ' + hit(cx).length + ' 条 ===');
for (const x of hit(cx)) console.log('  ' + x['名称'] + '  ' + x['转数'] + '转 ' + x['流派'] + ' 真元' + x['真元'] + ' | ' + String(x['效果'] || x['描述'] || '').slice(0, 60));
console.log('\n=== 战斗表 ' + hit(Object.values(bt)).length + ' 条 ===');
for (const x of hit(Object.values(bt))) console.log('  ' + x['名称'] + '  ' + x['转数'] + '转 真元' + x['真元'] + ' ' + JSON.stringify(x.effects || []).slice(0, 110));
// GU_PATCH 段
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const a = s.indexOf('/* === GU_PATCH_V0412_BEGIN');
const b = s.indexOf('/* === GU_PATCH_V0412_END === */');
console.log('\n=== GU_PATCH 段（' + (b - a) + ' 字符）===');
console.log(s.slice(a, Math.min(b + 40, a + 2000)));