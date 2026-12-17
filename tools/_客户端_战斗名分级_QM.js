// 把战斗界面的野怪名改成「三转·首领 金甲犀王」样式。
// 只允许写进 QM_SETTINGS_JS 白名单块（契约：client 基础层一字节不改）。
// 用法：node tools/_客户端_战斗名分级_QM.js [--write]
const fs = require('fs');
const path = require('path');
const WB = path.resolve(__dirname, '..');
const WRITE = process.argv.includes('--write');

const MARK_BEGIN = '/* === QM_TIER_LABEL_BEGIN === */';
const MARK_END = '/* === QM_TIER_LABEL_END === */';

const patch = [
  MARK_BEGIN,
  '(function(){',
  '  if(window.__qmTierLabel)return; window.__qmTierLabel=1;',
  '  function tag(u){ if(!u||!u.label)return u; if(u.__qmTL)return u;',
  '    var c={}; for(var k in u)c[k]=u[k]; c.name=u.label+" "+u.name; c.__qmTL=1; return c; }',
  '  function wrap(name,idx,isArr){ var f=window[name]; if(typeof f!=="function"||f.__qmTLW)return;',
  '    var w=function(){ var a=[].slice.call(arguments);',
  '      if(isArr){ var arr=a[idx]; if(arr&&arr.length)a[idx]=[].map.call(arr,tag); }',
  '      else a[idx]=tag(a[idx]);',
  '      return f.apply(this,a); }; w.__qmTLW=1; window[name]=w; }',
  '  wrap("btCardHTML",0,false); wrap("btTrackHTML",0,true); wrap("openBtUnit",0,false);',
  '})();',
  MARK_END,
].join('\r\n');

let changed = 0;
const files = ['server/client.html'];
for (const rel of files) {
  const p = path.join(WB, rel);
  if (!fs.existsSync(p)) { console.log('缺文件', rel); continue; }
  let s = fs.readFileSync(p, 'utf8');
  const endMark = '// ===== QM_SETTINGS_JS_END =====';
  const i = s.indexOf(endMark);
  if (i < 0) { console.log('找不到 QM_SETTINGS_JS_END', rel); continue; }
  const existA = s.indexOf(MARK_BEGIN), existB = s.indexOf(MARK_END);
  if (existA >= 0 && existB > existA) {
    s = s.slice(0, existA) + patch + s.slice(existB + MARK_END.length);
    console.log('替换已有补丁', rel);
  } else {
    s = s.slice(0, i) + patch + '\r\n\r\n' + s.slice(i);
    console.log('插入补丁', rel);
  }
  changed++;
  if (WRITE) fs.writeFileSync(p, s, 'utf8');
}
console.log(WRITE ? `已写入 ${changed} 份` : '试运行（加 --write 落盘）');