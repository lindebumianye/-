const fs=require('fs'); const f='E:/安卓工程/tools/_测魂道系统.js'; let s=fs.readFileSync(f,'utf8');
function rep(a,b){ if(s.split(a).length!==2) throw new Error('anchor '+a.slice(0,50)); s=s.replace(a,b); }
rep("const r = E.resolvePlayerAction({ units: [me, foe], player, progress: { me: 0, e1: 0 }, target: 'e1', worldDays: 0 }, [guName], false, false);\n    const m0 = String((r.logs || [])[0] || '').match(/→\\s*(\\d+)\\s*(?:伤害|魂伤)/);\n    const dealt = m0 ? Number(m0[1]) : (100000 - foe.hp);",
    "const r = E.resolvePlayerAction({ units: [me, foe], player, progress: { me: 0, e1: 0 }, target: 'e1', worldDays: 0, rng: () => 0.9 }, [guName], false, false);\n    const dealt = 100000 - foe.hp;   /* 固定随机源 + 直接量血量差（避免暴击随机与日志格式波动） */");
rep("const r = E.resolvePlayerAction({ units: [me, foe], player: p, progress: { me: 0, e1: 0 }, target: 'e1', worldDays: 0, killmove: true }, [null], false, false);",
    "const r = E.resolvePlayerAction({ units: [me, foe], player: p, progress: { me: 0, e1: 0 }, target: 'e1', worldDays: 0, killmove: true, rng: () => 0.9 }, [null], false, false);");
fs.writeFileSync(f,s,'utf8'); console.log('patched deterministic');
