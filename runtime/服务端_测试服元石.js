/* runtime/服务端_测试服元石.js —— v0.4.17（测试服福利）
 * ① 新增常量 NEW_PLAYER_STONES = 1000
 * ② 两处建号（TapTap / 应用内账号）各送 1000 元石
 * ③ 新增 /admin/stones_all?n=1000：给所有已建角色的账号一次性发放
 * 幂等（重复执行只会跳过）。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const F = path.join(ROOT, 'server', 'index.js');
let t = fs.readFileSync(F, 'utf8').replace(/\r\n/g, '\n');
const hits = [];

// ① 常量
if (!t.includes('NEW_PLAYER_STONES')) {
  const a1 = "const GIFT_ITEM = '开窍礼盒';\n";
  if (!t.includes(a1)) throw new Error('锚点①未命中');
  t = t.replace(a1, a1 +
    '\n// v0.4.17 测试服福利：新注册角色直接到账的元石。正式服把它改回 0 即可停发。\n' +
    'const NEW_PLAYER_STONES = 1000;\n');
  hits.push('① 常量');
}

// ② TapTap 建号
if (!t.includes("测试服福利：元石 +1000（TapTap 建号）")) {
  const a2 = `    for (let i = 0; i < 10; i++) p.bag.push(GIFT_ITEM);   // v0.1.0 开窍礼盒
    savePlayer(p);
    log(p, 'TapTap 身份建号成功，进入开窍大典');`;
  if (!t.includes(a2)) throw new Error('锚点②未命中');
  t = t.replace(a2, `    for (let i = 0; i < 10; i++) p.bag.push(GIFT_ITEM);   // v0.1.0 开窍礼盒
    if (NEW_PLAYER_STONES > 0) {                        // v0.4.17 测试服福利：元石 +1000（TapTap 建号）
      p.stones = Number(p.stones || 0) + NEW_PLAYER_STONES;
      log(p, '测试服福利：元石 +' + NEW_PLAYER_STONES);
    }
    savePlayer(p);
    log(p, 'TapTap 身份建号成功，进入开窍大典');`);
  hits.push('② TapTap 建号');
}

// ③ 应用内账号建号
if (!t.includes("测试服福利：元石 +1000（建号）")) {
  const a3 = `      log(p, '获得【' + GIFT_ITEM + '】×10 · 在背包点开可任选一转蛊');
      savePlayer(p);
      log(p, '账号注册成功，进入开窍大典');`;
  if (!t.includes(a3)) throw new Error('锚点③未命中');
  t = t.replace(a3, `      log(p, '获得【' + GIFT_ITEM + '】×10 · 在背包点开可任选一转蛊');
      if (NEW_PLAYER_STONES > 0) {                      // v0.4.17 测试服福利：元石 +1000（建号）
        p.stones = Number(p.stones || 0) + NEW_PLAYER_STONES;
        log(p, '测试服福利：元石 +' + NEW_PLAYER_STONES);
      }
      savePlayer(p);
      log(p, '账号注册成功，进入开窍大典');`);
  hits.push('③ 应用内建号');
}

// ④ /admin/stones_all
const ADMIN = `    } else if (u === '/admin/stones_all') {
      // v0.4.17 测试服：给所有已建角色的账号发元石。n 缺省 1000。
      const n = Math.floor(Number(q.get('n') || 1000));
      const list = store.accounts() || [];
      let done = 0, skipped = 0;
      const seen = {};
      for (const a of list) {
        const id = String(a.account_id || a.accountId || '');
        if (!id || seen[id]) continue;
        seen[id] = 1;
        const p = playerOf(id);
        if (!p) { skipped++; continue; }          // 只建了账号、还没创角
        p.stones = Number(p.stones || 0) + n;
        log(p, '测试服福利：元石 +' + n);
        savePlayer(p); push(p); done++;
      }
      store.flush();
      store.audit('', 'admin_stones_all', { n, done, skipped }, 'sent');
      out = { ok: true, n, done, skipped, note: '只发给已建角色的账号；未创角账号已跳过' };
`;
if (!t.includes("u === '/admin/stones_all'")) {
  const a4 = "    } else if (u === '/admin/codes')";
  if (!t.includes(a4)) throw new Error('锚点④未命中');
  t = t.replace(a4, ADMIN + a4);
  hits.push('④ /admin/stones_all');
}

fs.writeFileSync(F, t.replace(/\n/g, '\r\n'));
fs.copyFileSync(F, path.join(ROOT, 'runtime', 'server', 'index.js'));
console.log('已改 server/index.js：' + (hits.length ? hits.join(' / ') : '无（已是新版）'));
console.log('已同步 runtime/server/index.js');