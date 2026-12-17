// v0.5.33：①纸鹤蛊扣世界频道 ②幡然/浪子蛊拆解
// REFINE_RECIPES 已在 engine 导出，server 可直接反查，不改 engine。
// 用法：node tools\_修补MM_频道与拆解.js [--write]
const fs = require('fs');
const path = require('path');
const ROOT = 'E:/安卓工程';
const WRITE = process.argv.includes('--write');
const BAK = ROOT + '/.backup_频道与拆解_20261214';
fs.mkdirSync(BAK, { recursive: true });
function backup(file) {
  if (!WRITE) return;
  const dst = path.join(BAK, path.relative(ROOT, file).replace(/[\\/]/g, '_'));
  if (!fs.existsSync(dst)) fs.copyFileSync(file, dst);
}
const adapt = (tpl, s) => s.includes('\r\n') ? tpl.replace(/\n/g, '\r\n') : tpl;

const A_CHAT = `    case 'world_chat': {   // 阶段3b：大世界频道（服务端权威广播 + 留历史）
      const text = String(msg.text == null ? '' : msg.text).trim().slice(0, 120);
      if (!need(client, text, '消息不能为空')) break;`;
const B_CHAT = `    case 'world_chat': {   // 阶段3b：大世界频道（服务端权威广播 + 留历史）
      const text = String(msg.text == null ? '' : msg.text).trim().slice(0, 120);
      if (!need(client, text, '消息不能为空')) break;
      /* v0.5.33 纸鹤蛊：世界频道每人免费 50 条，之后每发一条耗一只纸鹤蛊 */
      if (p.freeChat == null) p.freeChat = 50;
      if (Number(p.freeChat) > 0) {
        p.freeChat = Number(p.freeChat) - 1;
      } else {
        const _yh = (p.bag || []).filter(x => x === '纸鹤蛊').length;
        if (!need(client, _yh > 0, '世界频道免费发言 50 条已用完，需要消耗一只【纸鹤蛊】才能继续发言')) break;
        let _l = 1;
        p.bag = (p.bag || []).filter(n => { if (n === '纸鹤蛊' && _l > 0) { _l--; return false; } return true; });
        log(p, '世界频道发言消耗一只【纸鹤蛊】');
      }`;

const A_CRAFT = `      ensureCraftInjected();
      const mode = msg.mode === 'refine' ? 'refine' : 'create';`;
const B_CRAFT = `      ensureCraftInjected();
      /* ===== v0.5.33 幡然蛊 / 浪子蛊：拆解通道 =====
         玉盘里放「一只待拆的蛊 + 一只幡然/浪子」共两只即可，不受三种材料门槛限制。
         幡然：返还低一转的蛊 + 一半材料；浪子：返还低一转的蛊 + 全部材料。
         配料来自该蛊在 REFINE_RECIPES 的炼制记录——没有记录就拆不开，不凭空生成。 */
      const _itN = (Array.isArray(msg.items) ? msg.items : [])
        .map(x => String((x && (x.名称 || x.name)) || ''));
      const _disName = _itN.find(n => n === '幡然蛊' || n === '浪子蛊');
      if (_disName) {
        const _tgt = _itN.find(n => n && n !== '幡然蛊' && n !== '浪子蛊');
        if (!need(client, !!_tgt, '拆解要两只蛊：一只待拆的蛊 + 一只【' + _disName + '】')) break;
        const _own = (n) => Number((p.inventory || {})[n] || 0)
          + (p.bag || []).filter(x => x === n).length
          + (p.equipped || []).filter(x => x === n).length
          + Number((p.guStock || {})[n] || 0);
        if (!need(client, _own(_tgt) >= 1, '背包里没有【' + _tgt + '】')) break;
        if (!need(client, _own(_disName) >= 1, '背包里没有【' + _disName + '】')) break;
        if (!need(client, !(p.equipped || []).includes(_tgt), '【' + _tgt + '】装在空窍里，先卸下来再拆')) break;
        let _rec = null;
        const _all = (E.REFINE_RECIPES || {});
        for (const _id in _all) if (_all[_id] && _all[_id].输出 === _tgt) { _rec = _all[_id]; break; }
        if (!need(client, !!_rec, '【' + _tgt + '】没有可考的炼制记录，拆不开（只拆得出有配方的蛊）')) break;
        const _back = (_rec.输入 || []).filter(x => x && x.n && !x.g);
        if (!need(client, _back.length > 0, '【' + _tgt + '】的配方里没有可返还的蛊，拆了也只剩材料')) break;
        const _isLang = _disName === '浪子蛊';
        const _allMats = (_rec.材料 || []).slice();
        const _giveMats = _isLang ? _allMats : _allMats.filter((_, i) => i % 2 === 0);
        for (const _nm of [_tgt, _disName]) {
          let _need = 1;
          const _bags = (p.bag || []).filter(x => x === _nm).length;
          if (_bags >= _need) {
            p.bag = (p.bag || []).filter(n => { if (n === _nm && _need > 0) { _need--; return false; } return true; });
          } else if (Number((p.inventory || {})[_nm] || 0) >= _need) {
            p.inventory[_nm] = Number(p.inventory[_nm]) - _need;
          } else if (Number((p.guStock || {})[_nm] || 0) >= _need) {
            p.guStock[_nm] = Number(p.guStock[_nm]) - _need;
          }
        }
        const _outGu = [];
        for (const _x of _back) {
          const _q = Math.max(1, Number(_x.q) || 1);
          for (let _i = 0; _i < _q; _i++) { grantGu(p, _x.n, '拆解'); _outGu.push(_x.n); }
        }
        p.inventory = p.inventory || {};
        for (const _m of _giveMats) p.inventory[_m] = (Number(p.inventory[_m]) || 0) + 1;
        const _say = '拆解【' + _tgt + '】→ ' + _outGu.join('、')
          + (_giveMats.length ? '；材料返还 ' + _giveMats.length + '/' + _allMats.length + ' 种' : '；无材料返还');
        log(p, _say);
        client.send({ type: 'toast', ms: 5800, msg: _say });
        savePlayer(p); push(p); break;
      }
      const mode = msg.mode === 'refine' ? 'refine' : 'create';`;

for (const f of ['server/index.js', 'runtime/server/index.js']) {
  const file = path.join(ROOT, f); if (!fs.existsSync(file)) continue;
  let s = fs.readFileSync(file, 'utf8');
  const a = s.includes(adapt(A_CHAT, s)), b = s.includes(adapt(A_CRAFT, s));
  if (a) s = s.replace(adapt(A_CHAT, s), adapt(B_CHAT, s));
  if (b) s = s.replace(adapt(A_CRAFT, s), adapt(B_CRAFT, s));
  console.log(f.padEnd(42) + ' 纸鹤=' + a + ' 拆解=' + b);
  backup(file); if (WRITE) fs.writeFileSync(file, s, 'utf8');
}
console.log(WRITE ? '\n✅ 已写入。' : '\n【试运行】加 --write 写入。');