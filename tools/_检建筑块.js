const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/client.html', 'utf8');
const b = s.slice(s.indexOf('QM_BUILDING_JS_BEGIN'), s.indexOf('QM_BUILDING_JS_END'));
const start = b.indexOf('*/') + 2;
const end = b.lastIndexOf('/*');
const src = b.slice(start, end);
try { new Function(src); console.log('QM_BUILDING_JS 语法通过，长度 ' + src.length); }
catch (e) { console.log('语法错误：' + e.message); }
// 顺带确认块成对、包裹标签正确
const cnt = n => s.split(n).length - 1;
console.log('BEGIN/END CSS：' + cnt('QM_BUILDING_CSS_BEGIN') + '/' + cnt('QM_BUILDING_CSS_END'));
console.log('BEGIN/END JS ：' + cnt('QM_BUILDING_JS_BEGIN') + '/' + cnt('QM_BUILDING_JS_END'));
console.log('包裹标签：' + (s.indexOf('<style id="qmBuildingCss">') > 0) + ' / ' + (s.indexOf('<script id="qmBuildingJs">') > 0));