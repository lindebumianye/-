/* v0.4.18 客户端/数据静态断言（不连网）
 * 用法：node runtime\测试_v0418_客户端.js
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? '  → ' + extra : '')); }
}
function md5(p) { return crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex'); }

const COPIES = [
  'server/client.html', 'styles/base/client.html',
  'app/src/main/assets/client.html', 'runtime/android/app/src/main/assets/client.html',
  'runtime/server/client.html',
];

console.log('【1】client.html 五份同源');
const hashes = COPIES.map(c => md5(path.join(ROOT, c)));
ok('5 份 MD5 一致', new Set(hashes).size === 1, hashes.join(' / '));
ok('体积 > 2MB', fs.statSync(path.join(ROOT, COPIES[0])).size > 2000000);

const H = fs.readFileSync(path.join(ROOT, 'server/client.html'), 'utf8');
const cnt = (s, p) => s.split(p).length - 1;

console.log('\n【2】追加块语法与标记');
function scriptBlock(id) {
  const open = '<script id="' + id + '">';
  const i = H.indexOf(open);
  if (i < 0) return null;
  const s = i + open.length;
  const e = H.indexOf('</script>', s);
  return H.slice(s, e);
}
const js = scriptBlock('qmSettingsJs');
ok('qmSettingsJs 存在', !!js);
let syntaxOk = true, err = '';
try { new Function(js); } catch (e) { syntaxOk = false; err = e.message; }
ok('qmSettingsJs 语法通过', syntaxOk, err);
ok('CSS 结束标记只有 1 处', cnt(H, 'QM_SETTINGS_CSS_END') === 1);
ok('JS 结束标记只有 1 处', cnt(H, 'QM_SETTINGS_JS_END') === 1);

console.log('\n【3】信件入口三处');
ok('主界面玩家面板按钮 qmMailBtn2', H.includes("b.id='qmMailBtn2'"));
ok('设置面板入口 qmMailBtn3', H.includes("b.id='qmMailBtn3'"));
ok('好友面板标题栏按钮 qmMailBtn', H.includes("b.id='qmMailBtn'"));
ok('包装 openFriends（渲染后立刻补按钮）', H.includes('__qmWrapped'));
ok('三处红点样式 qmMailBadge2/3', H.includes('#qmMailBadge2') && H.includes('#qmMailBadge3'));
ok('mail_state 缓存给红点用', H.includes('__qmMailList'));

console.log('\n【4】fixFriends 不再抹掉子元素');
ok('改为文字节点替换', H.includes('只改文字节点'));
ok('旧版 textContent 覆盖已消失',
   !H.includes("    if(h&&h.textContent.indexOf('仙 友')>=0)\n      h.textContent=h.textContent.replace('仙 友','好 友');\n"));

console.log('\n【5】服务端：奖励走信件');
const S = fs.readFileSync(path.join(ROOT, 'server', 'index.js'), 'utf8');
ok('sendMail 支持 tag', S.includes('if (o.tag) m.tag = String(o.tag)'));
ok('/admin/mail_all 端点', S.includes("u === '/admin/mail_all'"));
ok('新号发欢迎信（两处建号）', cnt(S, "tag: 'welcome_stones'") === 2, '出现 ' + cnt(S, "tag: 'welcome_stones'") + ' 次');
ok('建号分支不再直接加元石',
   !S.includes('p.stones = Number(p.stones || 0) + NEW_PLAYER_STONES;'));
ok('同 tag 幂等跳过', S.includes('m.tag === tag'));
ok('空 tag / 空信被拒绝（不广播）', S.includes('tag 必填（幂等标记），且 stones 与 items 至少要有一个'));
ok('拒绝分支不再有裸 return（必须走 send）', !/out = \{ ok: false,\s*\n\s*error: 'tag 必填[\s\S]{0,200}?return;/.test(S));

console.log('\n【6】怪表：六个补挂点位');
const T = JSON.parse(fs.readFileSync(path.join(ROOT, '历练点怪物表.json'), 'utf8'));
const WANT = ['山溪瀑布', '赤炎坡', '毒虫崖', '寒潭', '铁鳞坡', '轰雷山·禁地'];
for (const n of WANT) {
  const p = T.历练点.find(x => x.名称 === n);
  const m = T.地点映射.find(x => x.地图地点 === n);
  ok(n + ' 有点位/普通怪/首领/已挂载',
     !!(p && (p.普通怪 || []).length >= 2 && p.首领 && m && m.已挂载));
}
const unwrapped = T['地图未挂怪表的地点'] || [];
ok('未挂清单不含这 6 个点', !WANT.some(n => unwrapped.includes(n)), unwrapped.join('、'));

console.log('\n结果：通过 ' + pass + ' / 失败 ' + fail);
process.exit(fail ? 1 : 0);