/* v0.4.18 服务端补丁：奖励改走信件
 * 1) sendMail 支持 tag（幂等标记）
 * 2) 两处建号分支：直接加元石 → 发一封「测试服福利」信（玩家手动领）
 * 3) 新增 /admin/mail_all：给所有已建角色发信，同 tag 不重发
 * 幂等：重复执行不会重复插入。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'server', 'index.js');
let s = fs.readFileSync(SRC, 'utf8');
const before = s;
const done = [];
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const fix = (t) => (EOL === '\r\n' ? t.replace(/\n/g, '\r\n') : t);

function must(from, to, label) {
  const f = fix(from), t = fix(to);
  if (!s.includes(f)) throw new Error('定位失败：' + label);
  s = s.replace(f, t);
  done.push(label);
}

/* ---------- 1) sendMail 支持 tag ---------- */
if (!s.includes("if (o.tag) m.tag = String(o.tag)")) {
  must(
    "  p.mail.unshift(m);\n  mailCleanup(p);",
    "  if (o.tag) m.tag = String(o.tag).slice(0, 40);   // v0.4.18：运营信幂等标记\n" +
    "  p.mail.unshift(m);\n  mailCleanup(p);",
    'sendMail.tag'
  );
}

/* ---------- 2) TapTap 建号：改发信 ---------- */
if (!s.includes("tag: 'welcome_stones', from: '蛊仙传', title: '测试服福利'")) {
  must(
    "    if (NEW_PLAYER_STONES > 0) {                        // v0.4.17 测试服福利：元石 +1000（TapTap 建号）\n" +
    "      p.stones = Number(p.stones || 0) + NEW_PLAYER_STONES;\n" +
    "      log(p, '测试服福利：元石 +' + NEW_PLAYER_STONES);\n" +
    "    }\n",
    "    if (NEW_PLAYER_STONES > 0) {                        // v0.4.18：福利改走信件，玩家手动领取\n" +
    "      sendMail(p, { tag: 'welcome_stones', from: '蛊仙传', title: '测试服福利',\n" +
    "        body: '欢迎来到蛊仙传测试服。\\n这是测试服的新人福利，点下方「领 取」即可把元石收进账。',\n" +
    "        stones: NEW_PLAYER_STONES });\n" +
    "      log(p, '收到【测试服福利】信件 · 内含元石 ' + NEW_PLAYER_STONES + '，请在信件里领取');\n" +
    "    }\n",
    'tap.newPlayerMail'
  );
}

/* ---------- 3) 应用内建号：改发信 ---------- */
if (!s.includes("tag: 'welcome_stones', from: '蛊仙传', title: '测试服福利',\n        body: '欢迎来到蛊仙传测试服。\\n这是测试服的新人福利，点下方「领 取」即可把元石收进账。',")) {
  must(
    "      if (NEW_PLAYER_STONES > 0) {                      // v0.4.17 测试服福利：元石 +1000（建号）\n" +
    "        p.stones = Number(p.stones || 0) + NEW_PLAYER_STONES;\n" +
    "        log(p, '测试服福利：元石 +' + NEW_PLAYER_STONES);\n" +
    "      }\n",
    "      if (NEW_PLAYER_STONES > 0) {                      // v0.4.18：福利改走信件，玩家手动领取\n" +
    "        sendMail(p, { tag: 'welcome_stones', from: '蛊仙传', title: '测试服福利',\n" +
    "          body: '欢迎来到蛊仙传测试服。\\n这是测试服的新人福利，点下方「领 取」即可把元石收进账。',\n" +
    "          stones: NEW_PLAYER_STONES });\n" +
    "        log(p, '收到【测试服福利】信件 · 内含元石 ' + NEW_PLAYER_STONES + '，请在信件里领取');\n" +
    "      }\n",
    'app.newPlayerMail'
  );
}

/* ---------- 4) /admin/mail_all ---------- */
if (!s.includes("u === '/admin/mail_all'")) {
  const anchor = "    } else if (u === '/admin/stones_all') {\n";
  const block =
    "    } else if (u === '/admin/mail_all') {\n" +
    "      // v0.4.18：给所有已建角色的账号发一封运营信（可带元石/物品附件）。\n" +
    "      // 参数：tag（幂等标记，同 tag 的玩家不会重复收）/ title / body / stones / items=名:数量,名:数量\n" +
    "      const tag = String(q.get('tag') || '').trim();\n" +
    "      const title = String(q.get('title') || '系统信件');\n" +
    "      const body = String(q.get('body') || '');\n" +
    "      const stones = Math.max(0, Math.floor(Number(q.get('stones') || 0)) || 0);\n" +
    "      const items = String(q.get('items') || '').split(',').map(x => x.trim()).filter(Boolean).map(x => {\n" +
    "        const i = x.lastIndexOf(':');\n" +
    "        if (i < 0) return { n: x, k: 1 };\n" +
    "        return { n: x.slice(0, i).trim(), k: Number(x.slice(i + 1)) || 1 };\n" +
    "      }).filter(x => x.n);\n" +
    "      const list = store.accounts() || [];\n" +
    "      let done = 0, skipped = 0, dup = 0;\n" +
    "      const seen = {};\n" +
    "      for (const a of list) {\n" +
    "        const id = String(a.account_id || a.accountId || '');\n" +
    "        if (!id || seen[id]) continue;\n" +
    "        seen[id] = 1;\n" +
    "        const p = playerOf(id);\n" +
    "        if (!p) { skipped++; continue; }                     // 只建了账号、还没创角\n" +
    "        if (tag && Array.isArray(p.mail) && p.mail.some(m => m && m.tag === tag)) { dup++; continue; }\n" +
    "        sendMail(p, { tag, title, body, stones, items, from: '蛊仙传' });\n" +
    "        push(p); done++;\n" +
    "      }\n" +
    "      store.flush();\n" +
    "      store.audit('', 'admin_mail_all', { tag, title, stones, items: items.length, done, skipped, dup }, 'sent');\n" +
    "      out = { ok: true, tag, title, stones, done, skipped, dup,\n" +
    "        note: '只发给已建角色的账号；同 tag 不会重复发，重发换一个 tag' };\n";
  must(anchor, block + anchor, 'admin.mail_all');
}

if (s === before) {
  console.log('无改动（已是目标状态）');
} else {
  fs.writeFileSync(SRC, s, 'utf8');
  console.log('已改：' + done.join(' / '));
}
// 同源：复制到 runtime/server
const RT = path.join(ROOT, 'runtime', 'server', 'index.js');
fs.copyFileSync(SRC, RT);
console.log('已同步 runtime/server/index.js');