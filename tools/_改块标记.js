// 把块文件里的 5 等号标记换成 3 等号（嵌套在 QM_SETTINGS 块里，避免契约把 BEGIN/END 顺序打乱），并去掉 nb.title 赋值（契约静态审计禁止写 title）
const fs = require('fs');
const p = 'E:/安卓工程/tools/_QM_BUILDING_块.html';
let s = fs.readFileSync(p, 'utf8');
s = s.replace(/\/\* ===== (QM_BUILDING_(?:CSS|JS)_(?:BEGIN|END)) ===== \*\//g, '/* === $1 === */');
const t = "  nb.title=b.npc.t+' · 好感 '+b.fv+'（'+b.台词档+'）';\n";
if (s.indexOf(t) >= 0) { s = s.replace(t, ''); console.log('已删 nb.title 赋值'); }
fs.writeFileSync(p, s, 'utf8');
console.log('标记改为 3 等号：' + (s.indexOf('/* === QM_BUILDING_JS_BEGIN === */') > 0));
console.log('title 残留：' + (s.indexOf('nb.title') >= 0));