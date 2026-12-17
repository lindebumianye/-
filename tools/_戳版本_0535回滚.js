// v0.5.35 回滚戳：把 BUILD_ID 四处副本改成 v0.5.35，说明写清「回滚图鉴线」
const fs = require('fs');
const ROOT = 'E:/安卓工程';
const VER = 'v0.5.35';
const PATCH = 35;
const 说明 = 'v0.5.35 回滚：v0.5.34 把本地 engine.js 整体推上线时，连带带上了尚未完成的 v0.5.35「蛊铺 / 行商 / 赌石」配置块，导致地图点位与界面布局被改。本版把 engine.js 恢复成 v0.5.33 线上基线（逐字节一致），服务端 engine.js / server/index.js / 图鉴数据同时回退到 v0.5.33 备份。图鉴线与蛊虫机制的改动仍留在本机（.backup_v0534_图鉴引擎/engine.v0534.js 已留档），待按「只合并图鉴差异、不带无关区块」的方式重新发布。';

const files = ['BUILD_ID.json', 'app/src/main/assets/BUILD_ID.json', 'runtime/BUILD_ID.json', 'runtime/android/app/src/main/assets/BUILD_ID.json'];
for (const f of files) {
  const p = ROOT + '/' + f;
  if (!fs.existsSync(p)) { console.log('缺文件 ' + f); continue; }
  const d = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  d.build_id = VER; d.hotfix_version = VER; d.patch = PATCH; d.说明 = 说明;
  d['版本提升记录'] = {
    '日期': '2026-12-14',
    '从': 'v0.5.34',
    '到': VER,
    '依据': '用户反馈：地图与界面布局被覆盖，要求回滚',
    'versionCode': PATCH,
    '备注': 'engine.js 恢复 v0.5.33 基线；图鉴线退回本机待重新合并'
  };
  fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n', 'utf8');
  console.log('已写 ' + f + ' → ' + d.build_id);
}