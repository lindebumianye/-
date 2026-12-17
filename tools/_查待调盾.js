const { loadGu } = require('E:/安卓工程/tools/_guReader.js');
const gu = loadGu('E:/安卓工程/engine.js');
const LIST = ['泥蛊', '背甲蛊', '兽皮蛊', '火衣蛊', '一气金光虫', '月霓裳', '光栅蛊', '土墙蛊', '炎胄蛊', '肋骨盾蛊', '飞骨盾蛊',
  '水罩蛊', '雷盾蛊', '金背狼皮蛊', '箫蛊', '酒阵蛊', '地力蛊', '巨灵身蛊', '铁壁蛊', '地气仙蛊'];
for (const nm of LIST) {
  const g = gu[nm]; if (!g) { console.log(nm + ' → 无'); continue; }
  console.log(String(nm).padEnd(12) + g['转数'] + '转 真元' + String(g['真元']).padStart(6) + ' cd' + g['冷却'] + '  ' +
    (g.effects || []).map(f => f.type + (f.value != null ? '=' + f.value : '') + (f.stat ? ':' + f.stat + (f.delta > 0 ? '+' : '') + f.delta : '') + (f.name ? ':' + f.name + '×' + (f.layers || 1) : '')).join(' | '));
}