/* runtime/测试_v0416_客户端.js —— v0.4.16 客户端静态断言（信件 / 退出登录）
 * 只查结构与文案是否落在页面里、5 份副本是否同源，不跑浏览器。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const FILES = ['server/client.html', 'styles/base/client.html', 'app/src/main/assets/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html'];

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  PASS ' + n + (e ? '  ' + e : '')); } else { fail++; console.log('  FAIL ' + n + (e ? ' → ' + e : '')); } };

const main = path.join(ROOT, 'server', 'client.html');
const t = fs.readFileSync(main, 'utf8');

console.log('== 退出登录 ==');
ok(t.includes('id="qmSetLogout"'), '设置面板有「退出登录」按钮');
ok(/退 出 登 录/.test(t), '按钮文案是「退 出 登 录」');
ok(t.includes("localStorage.removeItem('qm_login_3h')"), '退出时清掉应用内账号记忆');
ok(t.includes("localStorage.removeItem('qm_tap_account_id')"), '退出时清掉 TapTap 绑定记忆');
ok(/location\.reload\(\)/.test(t), '退出后重载回到登录界面');
ok(t.includes('qmLogoutYes') && t.includes('qmLogoutNo'), '退出前有二次确认');

console.log('== 信件入口 ==');
ok(t.includes("id='qmMailBtn'"), '好友面板标题栏会挂「信 件」按钮');
ok(t.includes("'#fr3Box .fr3-head'"), '挂在好友面板 fr3 标题栏上');
ok(t.includes('window.openMail'), '信件面板入口 openMail');
ok(t.includes("type==='mail_state'"), '会接收服务端 mail_state');
ok(t.includes("type:'mail_list'") || t.includes('type: \'mail_list\''), '打开面板会拉取列表');
ok(t.includes("type:'mail_claim'") || t.includes('type: \'mail_claim\''), '领取走 mail_claim');

console.log('== 样式与体积 ==');
ok(t.includes('.qmMailItem'), '信件卡片样式存在');
ok(t.includes('#qmMailBadge'), '未读红点样式存在');
const sizes = FILES.map(f => { const p = path.join(ROOT, f); return fs.existsSync(p) ? fs.statSync(p).size : -1; });
ok(new Set(sizes).size === 1 && sizes[0] > 0, '5 份 client.html 同体积', sizes.join(' / '));
const hashes = FILES.map(f => { const p = path.join(ROOT, f); return fs.existsSync(p) ? require('node:crypto').createHash('md5').update(fs.readFileSync(p)).digest('hex') : 'missing'; });
ok(new Set(hashes).size === 1, '5 份 client.html 同源 MD5', hashes[0].slice(0, 12) + '…');

console.log('\n结果：PASS ' + pass + ' / FAIL ' + fail);
process.exit(fail ? 1 : 0);