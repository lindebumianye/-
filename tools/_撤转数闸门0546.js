// v0.5.46：撤掉「投料转数超标」硬闸门（高级材料应允许炼低转蛊），只保留「低转可自足」的核查口径
const fs = require('fs');

function cut(file, startMarker, endMarker, label) {
  let s = fs.readFileSync(file, 'utf8');
  const i = s.indexOf(startMarker);
  if (i < 0) { console.log('· ' + label + '：未找到起点，跳过'); return; }
  const j = s.indexOf(endMarker, i);
  if (j < 0) { console.log('· ' + label + '：未找到终点，跳过'); return; }
  const before = s.length;
  s = s.slice(0, i) + s.slice(j + endMarker.length);
  fs.writeFileSync(file, s, 'utf8');
  console.log('✓ ' + label + '：删除 ' + (before - s.length) + ' 字符');
}

// 1) 服务端 / 共用算法
const algoStart = "    /* v0.5.45：低转蛊不许用高转材料——材料转数不得高于目标蛊转数（蛊回炉不受此限） */";
const algoEnd = "    }\n";
cut('E:/安卓工程/自创蛊_算法.js', algoStart, algoEnd, '算法闸门');

// 2) 客户端建筑块包裹
const blkStart = "try{\n  /* v0.5.45：低转蛊不许用高转材料（客户端预览与服务端同一口径）";
const blkEnd = "    _G.__qmTierCap=1;\n  }\n}catch(e){}\n";
cut('E:/安卓工程/tools/_QM_BUILDING_块.html', blkStart, blkEnd, '客户端包裹');

// 3) 复核残留
['E:/安卓工程/自创蛊_算法.js', 'E:/安卓工程/tools/_QM_BUILDING_块.html'].forEach(f => {
  const t = fs.readFileSync(f, 'utf8');
  console.log('· 残留检查 ' + f.split('/').pop() + '：投料转数超标=' + (t.includes('投料转数超标') ? '有' : '无') +
    ' / __qmTierCap=' + (t.includes('__qmTierCap') ? '有' : '无'));
});
console.log('算法文件字节：' + fs.statSync('E:/安卓工程/自创蛊_算法.js').size);