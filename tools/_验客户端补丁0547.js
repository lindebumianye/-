// 校验客户端补丁段能正常执行：QM_MAT_PATCH / QM_MAT_DEL 生效，旧名从 GU_CRAFT_DATA 消失
const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const i = s.indexOf('/*QM_MAT_PATCH_BEGIN*/'), j = s.indexOf('/*QM_MAT_PATCH_END*/');
const seg = s.slice(i, j);
const code = seg.replace('/*QM_MAT_PATCH_BEGIN*/', '').replace('/*QM_MAT_PATCH_END*/', '');

// 造一个基线：把旧名塞进 GU_CRAFT_DATA
const win = {
  GU_CRAFT_DATA: {
    材料: { '赌石': { 名称: '赌石' }, '七种香料': { 名称: '七种香料' }, '音道蛊材': {}, '白骨山传承材料': {}, '正常料': { 名称: '正常料' } },
    原型: {}
  }
};
const fn = new Function('window', code);
fn(win);
const M = win.GU_CRAFT_DATA.材料;
console.log('QM_MAT_PATCH 条数：' + Object.keys(win.QM_MAT_PATCH || {}).length);
console.log('QM_MAT_DEL 条数：' + (win.QM_MAT_DEL || []).length);
console.log('旧名是否还在材料表：');
['赌石', '七种香料', '音道蛊材', '白骨山传承材料', '正常料'].forEach(n => console.log('  ' + n + ' → ' + (n in M ? '在' : '已删')));
console.log('新名是否注入：');
['七味香粉', '音魄砂', '血瑰', '黑鬃', '九目兽王珠', '熊胆', '雷击木'].forEach(n => console.log('  ' + n + ' → ' + (n in M ? '有 T' + M[n].T : '缺')));