const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const L = s.split('\n');
function show(pat, max = 8, ctx = 90) {
  const re = new RegExp(pat, 'g'); let m, n = 0;
  while ((m = re.exec(s)) && n < max) {
    const l = s.slice(0, m.index).split('\n').length;
    console.log('[' + pat + '] @' + l + ': ' + s.slice(Math.max(0, m.index - ctx), m.index + ctx).replace(/\n/g, ' | ').slice(0, 240));
    n++;
  }
}
show("move_path", 8);
console.log('---- action bar');
show("id=\"actBar\"|id='actBar'|actBar|actionBar", 6);
console.log('---- ferry UI hooks');
show("乘船过江|data-ferry|ferry", 10);
console.log('---- tile class bridge');
show("cl\\+='bridge'|cl\\+='dock'", 8);