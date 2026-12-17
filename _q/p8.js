const fs=require('fs');
for (const f of ['E:/安卓工程/tools/_建新系统表.js']) {
  const g=fs.readFileSync(f,'utf8'); const L=(i)=>g.slice(0,i).split('\n').length;
  let c=-1; while((c=g.indexOf('狼魂蛊',c+1))>=0){ console.log(f.split('/').pop()+' @L'+L(c)+': '+g.slice(Math.max(0,c-80),c+200).replace(/\n/g,' ⏎ ')); }
}
// battle table entries
const bt=JSON.parse(fs.readFileSync('E:/安卓工程/蛊虫战斗表.json','utf8'));
console.log('top keys:', Object.keys(bt).slice(0,8));
const gu = bt.蛊虫 || bt.gu || bt;
const arr = Array.isArray(gu)?gu:Object.values(gu);
console.log('n=', Array.isArray(gu)?gu.length:Object.keys(gu).length);
const names=['狼魂蛊','虎魂蛊','龙魂蛊','冰魂蛊','月魂蛊','梦魂蛊','风魂蛊','云魂蛊','马魂蛊','英魂蛊','气魂蛊','体魂蛊'];
const get = (n)=>Array.isArray(gu)? gu.find(x=>x.名称===n || x.名称===n): gu[n];
for (const n of ['狼魂蛊','冰魂蛊','体魂蛊']) console.log(n, JSON.stringify(get(n)).slice(0,900));
