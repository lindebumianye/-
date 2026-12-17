const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/engine.js', 'utf8');
const grep = ['狼烟蛊', '狼吞蛊', '狼嚎蛊', '狼图蛊', '狼奔蛊', '狼顾蛊', '天青狼毛蛊', '狗胆蛊', '狗胆包天蛊', '狗胆包山蛊', '狗胆包海蛊', '驭犬蛊', '驭熊蛊', '驭狼蛊', '驭狐蛊', '御鹤蛊', '兽语蛊', '兽力胎盘蛊'];
for (const nm of grep) {
  const re = new RegExp('"' + nm + '":(\\{[^}]*?\\})', 'g');
  let m, best = null;
  while ((m = re.exec(s))) { if (!best) best = m[1]; }
  if (!best) { console.log(nm + '  ← 引擎缺'); continue; }
  let o; try { o = JSON.parse(best); } catch (e) { o = null; }
  if (!o) { console.log(nm + '  解析失败'); continue; }
  console.log(nm.padEnd(8) + ' ' + String(o['转数']).padStart(2) + '转  真元 ' + String(o['真元']).padStart(6) + '  冷却 ' + String(o['冷却']).padStart(2) + '  持续 ' + String(o['持续']).padStart(2) + '  fx ' + JSON.stringify((o.effects || []).map(x => x.type)));
}