const fs = require('fs');
/* smoke */
const F = 'E:/压测/服_新系统/server/smoke-new-sys.js';
let s = fs.readFileSync(F, 'utf8');
const anchor = "    cl.send({ type: 'aperture_action', op: 'condense', count: 2 });";
if (s.split(anchor).length - 1 !== 1) throw new Error('smoke anchor');
s = s.replace(anchor, `    const _mR = fs.readFileSync(path.join(__dirname, 'index.js'), 'utf8').match(/function xyStoneRatioOf\\(p\\) \\{[^\\n]*\\}/);
    const _fnR = _mR ? new Function('ASCEND_DOC', _mR[0] + '; return xyStoneRatioOf;')(JSON.parse(fs.readFileSync(path.join(__dirname, '..', '升仙.json'), 'utf8'))) : null;
    chk(!!_fnR && _fnR({ zhuan: 6 }) === 1 && _fnR({ zhuan: 7 }) === 2 && _fnR({ zhuan: 8 }) === 4 && _fnR({ zhuan: 9 }) === 8, '仙元石比例方向订正：1 颗本转仙元 → N 颗仙元石（六转 1 青提=1 石；七转 1 红枣=2 石，即 1 石=0.5 颗七转仙元；八转 1=4、九转 1=8）');
` + anchor);
s = s.replace("chk(!!s && s.player.xianyuan === xyB - 2 && /仙元凝结/.test(cl.logs().slice(-2).join('|')), '凝结仙元石：消耗 2 仙元 → 仙元石 +2（六转 1:1）', cl.newErr());",
  "chk(!!s && s.player.xianyuan === xyB - 2 && /仙元凝结/.test(cl.logs().slice(-2).join('|')), '凝结仙元石：消耗 2 颗青提仙元 → 仙元石 +2（六转 1 仙元 → 1 石）', cl.newErr());");
s = s.replace("chk(!!s && s.player.xianyuan === xyB - 1 && /吸收仙元石/.test(cl.logs().slice(-2).join('|')), '吸收仙元石：仙元石 -1 → 仙元 +1（六转 1:1）', cl.newErr());",
  "chk(!!s && s.player.xianyuan === xyB - 1 && /吸收仙元石/.test(cl.logs().slice(-2).join('|')), '吸收仙元石：仙元石 -1 → 仙元 +1（六转 1 石 → 1 仙元）', cl.newErr());");
fs.writeFileSync(F, s, 'utf8');
console.log('smoke r10b patched');

/* shot */
const P = 'E:/压测/_qmns_harness/shot_qmns.py';
let t = fs.readFileSync(P, 'utf8');
function rp(a, b) { if (t.split(a).length - 1 !== 1) throw new Error('py count ' + a.slice(0, 60)); t = t.split(a).join(b); }
rp(`"1 颗仙元石 = 1 仙元" in ta, "凝结仙元石（1 仙元 → 1 石）" in ta`, `"1 颗青提仙元 → 1 颗仙元石" in ta, "1 颗仙元石 = 1 颗青提仙元" in ta, "凝结仙元石（1 仙元 → 1 石）" in ta`);
rp(`and "1 颗仙元石 = 1 仙元" in ta and "凝结仙元石（1 仙元 → 1 石）" in ta`, `and "1 颗青提仙元 → 1 颗仙元石" in ta and "1 颗仙元石 = 1 颗青提仙元" in ta and "凝结仙元石（1 仙元 → 1 石）" in ta`);
rp(`assert "本作月结 1~2 颗/月" in t5 and "上月 +1" in t5 and "仙元石 2" in t5 and "1 石 = 1 仙元" in t5 and "日结" not in t5, "step5 月结/仙元石文案"`,
   `assert "本作月结 1~2 颗/月" in t5 and "上月 +1" in t5 and "仙元石 2" in t5 and "1 颗本转仙元 ↔ 1 颗仙元石" in t5 and "1 石 = 1 颗青提仙元" in t5 and "日结" not in t5, "step5 月结/仙元石文案"`);
fs.writeFileSync(P, t, 'utf8');
console.log('shot r10b patched');