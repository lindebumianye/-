const fs=require('fs'); const f='E:/安卓工程/tools/_测魂道系统.js'; let s=fs.readFileSync(f,'utf8');
const a="const me = { id: 'me', name: '我', me: true, hp: 1000, max: 1000, atk: 50, speed: 10 };";
if(s.split(a).length!==2) throw 'x';
s=s.replace(a,"const me = { id: 'me', name: '我', me: true, hp: 1000, max: 1000, atk: 50, speed: 200 };");
s=s.replace("A.u.speed > 10 && near(A.u.speed / 10, 1.015, 0.004)","near(A.u.speed / 200, 1.015, 0.004)");
s=s.replace("near(A9.u.speed / 10, 1.18, 0.006)","near(A9.u.speed / 200, 1.18, 0.006)");
fs.writeFileSync(f,s);
