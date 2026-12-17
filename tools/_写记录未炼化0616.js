// 0616m：追加更新说明.md 与 待办事项.md 记录（幂等）
const fs = require('fs');
const ROOT = 'E:/安卓工程/';

/* ---------- 更新说明.md ---------- */
{
  const f = ROOT + '更新说明.md';
  let s = fs.readFileSync(f, 'utf8');
  const MARK = '## 在线数据修正：未炼化的蛊也可以作为合炼材料（只推改动文件 · 2026-12-16）';
  if (s.includes(MARK)) { console.log('更新说明.md 已含本节，跳过'); }
  else {
    const sec = [
      '',
      '',
      MARK,
      '',
      '> 用户反馈「没被炼化的蛊也可以作为材料进行合炼」：新获得 / 掉落 / 自炼的蛊默认未炼化，此前在玉盘与固定配方都会被「尚未炼化，不能参与合炼」拦下。',
      '',
      '### 一、服务端（2 处放开）',
      '',
      '- `server/index.js` · `craftCheckItems`（玉盘自由合炼 / 定向合炼共用）：删除 `!(p.refinedGu||[]).includes(n) && !(p.customGu||{})[n]` → `【X】尚未炼化，不能参与合炼` 拦截；未炼化的蛊（在背包里）可直接投料，按持有量校验、按名称从背包扣除。`可作材料===false` 的禁投蛊（阴阳转身蛊等 45 只）与舍利蛊产出限制不变。',
      '- `server/index.js` · `case \'refine_start\'`（固定配方合炼）：删除 `const unr = (r0.输入||[]).find(...)` 的未炼化拦截；未炼化输入蛊可按数量直接开炉（`gu` 计数本就只取 `p.bag`，空窍 / 蛊库里的不参与）。',
      '- 保留不动：`equip_set`「未炼化的蛊不能装入空窍」、`shop_trade` 上架「尚未炼化…」、`gu_refine` 手动炼化流程、悬赏提交「需已炼化」口径、开礼盒 / 图鉴处「未炼化」说明；未炼化蛊作材料不享受本命蛊 +10%（本命蛊必为已炼化）。',
      '- 成功率口径：未炼化普通蛊与已炼化普通蛊同价（不额外加减成）；玉盘 `craftDeduct` 与固定配方扣蛊均从背包按名称扣除，同名多只（已炼化 / 未炼化）按 `refinedGu` 名字级模型统一计。',
      '',
      '### 二、客户端（1 处文案）',
      '',
      '- 蛊虫介绍 note（`server/client.html` 及同源四份 `styles/base`、`runtime/server`、`app assets`、`runtime/android assets`）：「未炼化的蛊不能装入空窍、不能在战斗中使用」后补充「**但可以作为合炼材料**（玉盘、固定配方都能投入）」。',
      '- 玉盘取料 `srcGridHTML` / `add()` 本就按 `bag + equipped + guStock` 列出全部蛊、未按 `refinedGu` 过滤，无需改；`tools/_补未炼化_client0616.js` 幂等打五份，四份基线逐字同源、server 份剥 `qm-new-sys` 后同源（md5：server `ba7427c850`，四份基线 `d4f8ecc044`）。',
      '- `node tools/重算INTEGRITY.js` 重算两份 INTEGRITY。',
      '',
      '### 三、验证与上线',
      '',
      '- 本地：`node --check server/index.js`；`tools/_校验client脚本0616.js`（server/client 35 块、base 34 块，仅 2 个既有 text/plain 皮肤块报错）；`_同源校验0616.js` 通过；`tools/_测未炼化合炼0616.js` 20/20（玉盘未炼化蛊可投料 / 可扣除、持有量校验照旧、禁投蛊仍禁投、自创蛊照旧；固定配方 HL001 未炼化酒虫×2 开炉率 0.85、已炼化含本命回归 0.95）；`_测本命蛊0616.js` 23/23、`_测本命蛊_refine_start0616.js` 14/14 回归通过。',
      '- 线上（只推 2 个改动文件，仍 v0.5.58，不含本地新系统 r8–r12 / 立绘）：`/opt/qms/server/index.js`（`0e838ebe1d`）、`/opt/qms/server/client.html`（`de88366aef`）；改前 `/opt/qms/server/index.js` `8098dd9a9e`、`client.html` `56e911942f`，备份 `/tmp/backup_before_unrefined0616.tgz`；`pm2 restart qms` 后 `/health` ok、`GET /client.html` 200；线上源码 `不能参与合炼` 0 处；线上跑 `_测未炼化_online0616.js` 20/20。',
      '- 回滚：`tar xzf /tmp/backup_before_unrefined0616.tgz -C /opt/qms && pm2 restart qms`。',
      '- 本轮备份 `_本轮修正_20261216_未炼化合炼\\前\\`；补丁脚本 `tools/_补未炼化_server0616.js`、`tools/_补未炼化_client0616.js`。',
      ''
    ].join('\n');
    const tail = s.endsWith('\n') ? '' : '\n';
    fs.writeFileSync(f, s + tail + sec, 'utf8');
    console.log('更新说明.md 已追加本节');
  }
}

/* ---------- 待办事项.md ---------- */
{
  const f = ROOT + '待办事项.md';
  let s = fs.readFileSync(f, 'utf8');
  const BULLET = '- **线上例外（2026-12-16 用户指示「只更新改了的文件」· 第四次）**：未炼化的蛊也可以作为合炼材料 —— 只推 2 个文件：`/opt/qms/server/index.js`（`0e838ebe1d`）、`/opt/qms/server/client.html`（`de88366aef`），版本号仍 v0.5.58，不含本地新系统 r8–r12 / 立绘。去掉玉盘 `craftCheckItems` 与固定配方 `refine_start` 的「尚未炼化，不能参与合炼」拦截；蛊虫介绍 note 补「可以作为合炼材料」；装空窍 / 战斗 / 上架仍须已炼化。改前线上备份 `/tmp/backup_before_unrefined0616.tgz`；线上单测 20/20。本地五份 client 同源（server `ba7427c850`，四份基线 `d4f8ecc044`），INTEGRITY 已重算。详见 `更新说明.md`「在线数据修正：未炼化的蛊也可以作为合炼材料」节。';
  if (s.includes('线上例外（2026-12-16 用户指示「只更新改了的文件」· 第四次）')) console.log('待办事项.md 已有第四次例外，跳过');
  else {
    const eolT = s.includes('\r\n') ? '\r\n' : '\n';
    const lines = s.split(eolT);
    const li = lines.findIndex(x => x.includes('线上例外（2026-12-16 用户指示「只更新改了的文件」· 第三次）'));
    if (li < 0) throw new Error('找不到第三次例外行');
    lines.splice(li + 1, 0, BULLET);
    s = lines.join(eolT);
    console.log('待办事项.md 已插入第四次线上例外（第 ' + (li + 2) + ' 行）');
  }
  const DONE = '- 2026-12-16｜v0.5.58 在线数据修正（未升版本号、只推 2 个改动文件）：未炼化的蛊也可作为合炼材料（玉盘自由 / 定向合炼 + 固定配方 refine_start 去掉未炼化拦截；蛊虫介绍 note 补提示「未炼化可作为合炼材料」；装空窍 / 战斗 / 上架仍须已炼化）；本地五份 client 同源，INTEGRITY 重算；已重启线上，线上单测 20/20。';
  if (s.includes('未炼化的蛊也可作为合炼材料（玉盘自由 / 定向合炼')) console.log('待办事项.md 已完成已有本轮条目，跳过');
  else {
    const eolT2 = s.includes('\r\n') ? '\r\n' : '\n';
    const lines2 = s.split(eolT2);
    const di = lines2.findIndex(x => x.trim() === '## 已完成');
    if (di < 0) throw new Error('找不到 已完成 段');
    let ins = di + 1;
    while (ins < lines2.length && lines2[ins].trim() === '') ins++;
    lines2.splice(ins, 0, DONE);
    s = lines2.join(eolT2);
    console.log('待办事项.md 已完成 已加本轮条目（第 ' + (ins + 1) + ' 行）');
  }
  fs.writeFileSync(f, s, 'utf8');
}