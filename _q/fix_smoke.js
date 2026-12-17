const fs=require('fs'); const f='E:/压测/服_新系统/server/smoke-new-sys.js'; let s=fs.readFileSync(f,'utf8');
const pairs=[
 ["x.蛊 === '冰魂蛊' && x.余 === 12)","x.蛊 === '冰魂蛊' && x.余 === 11)"],
 ["背包可用的魂形蛊（冰魂蛊 余 12）","背包可用的魂形蛊（冰魂蛊 余 11）"],
 ["x.蛊 === '冰魂蛊' && x.余 === 11), 'soul_form_use 冰魂蛊×1：背包 13→12 只（消耗），魂魄铭刻 1/9，冰道 +1.5%'","x.蛊 === '冰魂蛊' && x.余 === 10), 'soul_form_use 冰魂蛊×1：背包 14→13 只（消耗），魂魄铭刻 1/9，冰道 +1.5%'"],
 ["s.player.bag.filter(n => n === '冰魂蛊').length === 3, '冰魂蛊 ×9：满额 9/9 → 13.5%+4.5% = +18%，背包余 3 只'","s.player.bag.filter(n => n === '冰魂蛊').length === 2, '冰魂蛊 ×9：满额 9/9 → 13.5%+4.5% = +18%，背包余 2 只'"],
 ["cl.snap().player.bag.filter(n => n === '冰魂蛊').length === 3, '已铭刻 9 条再使用被拦","cl.snap().player.bag.filter(n => n === '冰魂蛊').length === 2, '已铭刻 9 条再使用被拦"]
];
for(const [a,b] of pairs){ if(s.split(a).length!==2) throw new Error('anchor '+a.slice(0,40)); s=s.replace(a,b); }
fs.writeFileSync(f,s,'utf8'); console.log('fixed');
