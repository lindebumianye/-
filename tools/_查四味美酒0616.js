const fs = require('fs'), path = require('path');
const exts = /\.(json|js|md|txt|py|html)$/;
const hits = [];
function walk(d, depth) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const n = f.name;
    if (n.startsWith('.') || n.startsWith('_') || ['预览', '美术源', '契约', 'hotfix', 'tools', 'node_modules'].includes(n)) continue;
    const p = path.join(d, n);
    if (f.isDirectory()) { if (depth < 2) walk(p, depth + 1); continue; }
    if (!exts.test(n)) continue;
    if (['更新说明.md', '待办事项.md', '设定口径.md'].includes(n)) continue;
    let s; try { s = fs.readFileSync(p, 'utf8'); } catch (e) { continue; }
    const c = s.split('酸甜苦辣四味美酒').length - 1;
    if (c) hits.push(p + '  x' + c);
  }
}
walk('E:/安卓工程', 0);
console.log(hits.sort().join('\n'));