// 方向验证：高级材料炼低转蛊应被允许；低转材料炼本转蛊应达标（同料可重复投）
const a = require('E:/安卓工程/自创蛊_算法.js');
const rt = require('E:/安卓工程/server/自创蛊_运行时.json');
const mats = rt['材料'] || {}, protos = rt['原型'] || {};
function pool(elem, T) {
  return Object.values(mats).filter(m => m && (m.__kind || '材料') !== '蛊' && Number(m.T) === T &&
    Object.keys(m.E || {}).includes(elem)).sort((x, y) => (y.E[elem] || 0) - (x.E[elem] || 0)).map(m => m.名称);
}
function fill(elem, T, n) {
  const p = pool(elem, T); if (!p.length) return null;
  const out = []; for (let i = 0; i < n; i++) out.push(p[i % p.length]);
  return { names: out, src: p.slice(0, Math.min(p.length, n)) };
}
function run(target, pack) {
  const P = protos[target]; if (!P) return console.log('✗ 无原型 ' + target);
  if (!pack) return console.log('· ' + target + '：该元素该档无料，跳过');
  const items = pack.names.map(n => ({ 名称: n, 数量: 1 }));
  const r = a.refineVectorCheck(items, P, mats, null, null, { random: () => 0.5 });
  console.log((r['可自由合炼'] ? '✓' : '✗') + ' [' + P.T + '转] ' + target + ' ← ' + pack.names.join('+') +
    ' | 匹配=' + (r['匹配度'] != null ? r['匹配度'] : '-') + ' 有效=' + (r['有效匹配度'] != null ? r['有效匹配度'] : '-') +
    (r['原因'] ? ' | ' + r['原因'] : ''));
}
console.log('== 一转蛊 ← 一转专属料（应全部达标） ==');
run('旋风蛊', fill('风', 1, 3));
run('伤风蛊', fill('风', 1, 3));
run('风花蛊', fill('风', 1, 3));
run('清风轮蛊', fill('风', 1, 3));
run('碧风轮蛊', fill('风', 1, 3));
run('改良蛊', fill('炼', 1, 3));
run('幡然蛊', fill('炼', 1, 3));
run('书虫', fill('智', 1, 3));
run('纸鹤蛊', fill('信', 1, 3));
console.log('== 同一个一转蛊 ← 二转 / 三转料（应允许） ==');
run('旋风蛊', fill('风', 2, 3));
run('旋风蛊', fill('风', 3, 3));
run('书虫', fill('智', 2, 3));
run('书虫', fill('智', 3, 3));
run('纸鹤蛊', fill('信', 3, 3));
console.log('== 元素不对（应拒绝） ==');
run('纸鹤蛊', fill('炼', 1, 3));
run('书虫', fill('金', 1, 3));