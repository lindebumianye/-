/* runtime/服务端_信件.js —— v0.4.16：信件系统（奖励 / 物品发放）
 * 四处插入（幂等）：
 *   ① INTENTS 补 mail_list / mail_read / mail_claim
 *   ② playerOf 之前加 ensureMail / mailCleanup / sendMail
 *   ③ gu_use 分支之前加三个 case
 *   ④ adminRoute 加 /admin/mail（仅本机可访问，运维发信用）
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const F = path.join(ROOT, 'server', 'index.js');
let t = fs.readFileSync(F, 'utf8').replace(/\r\n/g, '\n');
let hits = [];

// ① 意图白名单
if (!t.includes("'mail_list', 'mail_read', 'mail_claim'")) {
  const a1 = "for (const _t of ['pet_list', 'pet_release', 'battle_target']) INTENTS.add(_t);\n";
  if (!t.includes(a1)) throw new Error('锚点①未命中');
  t = t.replace(a1, a1 + "// v0.4.16：信件（收件箱 / 标记已读 / 领取附件）\nfor (const _t of ['mail_list', 'mail_read', 'mail_claim']) INTENTS.add(_t);\n");
  hits.push('① INTENTS');
}

// ② 信件工具函数
const FUNCS = `// ---------- v0.4.16：信件（运营发奖励 / 物品的通道） ----------
const MAIL_MAX = 60;
function ensureMail(p) { if (!Array.isArray(p.mail)) p.mail = []; return p.mail; }
/** 超过上限时先丢最旧的「已领取」，不够再从旧到新丢 */
function mailCleanup(p) {
  const list = ensureMail(p);
  if (list.length <= MAIL_MAX) return;
  list.sort((a, b) => (b.ts || 0) - (a.ts || 0));
  const keep = list.filter(m => !m.claimed);
  p.mail = (keep.length >= MAIL_MAX ? keep : keep.concat(list.filter(m => m.claimed))).slice(0, MAIL_MAX);
}
/** 发一封：o = { title, body, stones, items:[{n,k}], from } */
function sendMail(p, o) {
  ensureMail(p);
  const items = (o.items || []).filter(x => x && x.n && Number(x.k) > 0)
    .map(x => ({ n: String(x.n), k: Math.max(1, Math.floor(Number(x.k) || 1)) }));
  const stones = Math.max(0, Math.floor(Number(o.stones) || 0));
  const m = {
    id: 'M' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex'),
    from: String(o.from || '蛊仙传').slice(0, 20),
    title: String(o.title || '系统信件').slice(0, 40),
    body: String(o.body || '').slice(0, 600),
    stones, items, ts: Date.now(), read: false,
    claimed: !(stones > 0 || items.length > 0)   // 无附件直接视为已领
  };
  p.mail.unshift(m);
  mailCleanup(p);
  savePlayer(p);
  return m;
}

`;
if (!t.includes('function sendMail(p, o)')) {
  const a2 = 'function playerOf(id) {';
  if (!t.includes(a2)) throw new Error('锚点②未命中');
  t = t.replace(a2, FUNCS + a2);
  hits.push('② sendMail');
}

// ③ 三个 case
const CASES = `    // ===== v0.4.16：信件 =====
    case 'mail_list': {
      ensureMail(p); mailCleanup(p);
      client.send({ type: 'mail_state', mail: p.mail.slice() });
      break;
    }
    case 'mail_read': {
      ensureMail(p);
      const m = p.mail.find(x => x.id === String(msg.id || ''));
      if (m && !m.read) { m.read = true; savePlayer(p); }
      client.send({ type: 'mail_state', mail: p.mail.slice() });
      break;
    }
    case 'mail_claim': {
      ensureMail(p);
      const m = p.mail.find(x => x.id === String(msg.id || ''));
      if (!m) { need(client, false, '信件不存在'); break; }
      if (m.claimed) { need(client, false, '这封信的附件已经领过了'); break; }
      m.claimed = true; m.read = true;
      const got = [];
      if (Number(m.stones) > 0) { p.stones = Number(p.stones || 0) + Number(m.stones); got.push('元石 ' + m.stones); }
      for (const x of (m.items || [])) {
        p.inventory[x.n] = Number(p.inventory[x.n] || 0) + Number(x.k || 1);
        got.push(x.n + ' ×' + x.k);
      }
      log(p, '领取信件【' + m.title + '】：' + (got.join('、') || '无附件'));
      client.send({ type: 'toast', ms: 4000, msg: '已领取：' + (got.join('、') || '无附件') });
      client.send({ type: 'mail_state', mail: p.mail.slice() });
      savePlayer(p); push(p);
      break;
    }
`;
if (!t.includes("case 'mail_list': {")) {
  const a3 = "    case 'gu_use': {";
  if (!t.includes(a3)) throw new Error('锚点③未命中');
  t = t.replace(a3, CASES + a3);
  hits.push('③ mail cases');
}

// ④ /admin/mail
const ADMIN = `    } else if (u === '/admin/mail') {
      // v0.4.16：运维发信。参数：id 或 nick；title / body / stones / items=名:数量,名:数量
      const id = String(q.get('id') || q.get('account_id') || '').trim();
      const nick = String(q.get('nick') || '').trim();
      let pid = id;
      if (!pid && nick) {
        const a = store.accounts().find(x => String(x.nick || x.nickname || '') === nick);
        pid = a && (a.accountId || a.account_id || a.id);
      }
      const p = pid ? playerOf(String(pid)) : null;
      if (!p) out = { ok: false, msg: '找不到该玩家：id 无效，或该昵称还没登录过一次' };
      else {
        const items = String(q.get('items') || '').split(',').map(s => s.trim()).filter(Boolean).map(s => {
          const i = s.lastIndexOf(':');
          if (i < 0) return { n: s, k: 1 };
          return { n: s.slice(0, i).trim(), k: Number(s.slice(i + 1)) || 1 };
        }).filter(x => x.n);
        const m = sendMail(p, {
          title: q.get('title') || '系统信件', body: q.get('body') || '',
          stones: Number(q.get('stones') || 0), items, from: '管理员'
        });
        push(p);
        store.audit(String(pid), 'admin_mail', { mail: m.id, title: m.title }, 'sent');
        out = { ok: true, to: String(pid), mail: m, note: '玩家在线会立即看到；离线下次登录也能领' };
      }
`;
if (!t.includes("u === '/admin/mail'")) {
  const a4 = "    } else if (u === '/admin/codes')";
  if (!t.includes(a4)) throw new Error('锚点④未命中');
  t = t.replace(a4, ADMIN + a4);
  hits.push('④ /admin/mail');
}

fs.writeFileSync(F, t.replace(/\n/g, '\r\n'));
console.log('已改 server/index.js：' + (hits.length ? hits.join(' / ') : '无（已是新版）'));
fs.copyFileSync(F, path.join(ROOT, 'runtime', 'server', 'index.js'));
console.log('已同步 runtime/server/index.js');