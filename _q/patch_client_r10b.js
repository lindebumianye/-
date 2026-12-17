const fs = require('fs');
const CF = 'E:/安卓工程/tools/新系统客户端块.js';
let raw = fs.readFileSync(CF, 'utf8');
const lf = !raw.includes('\r\n');
let b = lf ? raw : raw.replace(/\r\n/g, '\n');
function rep(a, c, label) { const n = b.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' :: ' + label); b = b.split(a).join(c); console.log('ok', label); }

rep("' · 仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗（1 石 = ' + (ap.仙元石比 || 1) + ' 仙元）</div>';",
    "' · 仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗（1 颗本转仙元 ↔ ' + (ap.仙元石比 || 1) + ' 颗仙元石；1 石 = ' + (({ 1: '1', 2: '0.5', 4: '0.25', 8: '0.125' })[ap.仙元石比 || 1] || ('1/' + (ap.仙元石比 || 1))) + ' 颗' + (ap.仙元名 || '青提仙元') + '）</div>';", 'ascend 步5 石折算');
rep("    h += '<div class=\"dim\">仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗 · 当前比例 1 颗仙元石 = ' + (ap.仙元石比 || 1) + ' 仙元（六转青提 1:1，转数越高比例越高；凝结与吸收同比例）· 地图在本地按 seed 生成并缓存</div>';",
    "    var xr = ap.仙元石比 || 1, xrF = ({ 1: '1', 2: '0.5', 4: '0.25', 8: '0.125' })[xr] || ('1/' + xr), xyn = ap.仙元名 || '青提仙元';\n    h += '<div class=\"dim\">仙元石 <b>' + fmt(ap.仙元石 || 0) + '</b> 颗 · 当前比例：1 颗' + xyn + ' → ' + xr + ' 颗仙元石（1 颗仙元石 = ' + xrF + ' 颗' + xyn + '；六转青提 1:1，转数越高比例越高：七转 1→2、八转 1→4、九转 1→8；凝结与吸收同比例）· 地图在本地按 seed 生成并缓存</div>';", 'apex 石比例');
rep("    h += '<button class=\"b\" data-ap=\"condense\">凝结仙元石（' + (ap.仙元石比 || 1) + ' 仙元 → 1 石）</button>';\n    h += '<button class=\"b\" data-ap=\"absorb\">吸收仙元石（1 石 → ' + (ap.仙元石比 || 1) + ' 仙元）</button>';",
    "    h += '<button class=\"b\" data-ap=\"condense\">凝结仙元石（1 仙元 → ' + (ap.仙元石比 || 1) + ' 石）</button>';\n    h += '<button class=\"b\" data-ap=\"absorb\">吸收仙元石（' + (ap.仙元石比 || 1) + ' 石 → 1 仙元）</button>';", 'apex 按钮方向');
fs.writeFileSync(CF, lf ? b : b.replace(/\n/g, '\r\n'));
console.log('client r10b written LF=' + lf);