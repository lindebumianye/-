// 一次性：把 _补本命蛊_server0616.js 里的 settleRefineJobs-fail 改成双版本通用（区间替换）
const fs = require('fs');
const f = 'E:/安卓工程/tools/_补本命蛊_server0616.js';
let s = fs.readFileSync(f, 'utf8');
if (s.indexOf('function repBlock(') < 0) {
  const anchor = 'function replaceBetween(name, startMark, endMark, newText) {';
  const helper = "function repBlock(name, startMark, endMark, to) {\n" +
    "  const i = s.indexOf(startMark);\n" +
    "  if (i < 0 || s.indexOf(startMark, i + 1) >= 0) throw new Error('[' + name + '] 区间起点缺失/不唯一');\n" +
    "  const j = s.indexOf(endMark, i + startMark.length);\n" +
    "  if (j < 0) throw new Error('[' + name + '] 区间终点缺失');\n" +
    "  s = s.slice(0, i) + to + s.slice(j + endMark.length);\n" +
    "  log.push(name);\n" +
    "}\n";
  if (s.indexOf(anchor) < 0) throw new Error('anchor helper missing');
  s = s.replace(anchor, helper + anchor);
  const a = s.indexOf("repOnce('settleRefineJobs-fail',\n");
  const bMark = "`,\n`    /* v0.5.59：本命蛊合炼失败绝不损失";
  const b = s.indexOf(bMark, a);
  if (a < 0 || b < 0) throw new Error('无法定位 settleRefineJobs-fail 旧调用');
  const repl = "repBlock('settleRefineJobs-fail', '    // 阶段3a：本命蛊合炼失败绝不死亡', " +
    "\"      log(p, '合炼失败【' + j.名称 + '】· 30% 参与蛊死亡，不返还；材料不返还');\\n    }\",\n";
  s = s.slice(0, a) + repl + s.slice(b + 3); // skip past "`,\n"
  fs.writeFileSync(f, s, 'utf8');
  console.log('patched patch script');
} else console.log('already patched');