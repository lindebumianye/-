// v0.5.47：只把 QM_MAT_PATCH / QM_PROTO_PATCH 两段 JSON 换掉，其它字节一律不动（避免覆盖正在改的地图/界面）
const fs = require('fs');
const W = 'E:/安卓工程/';
const TPL = W + 'tools/_QM_BUILDING_块.html';
const tpl = fs.readFileSync(TPL, 'utf8');
const pick = (begin, end) => {
  const i = tpl.indexOf(begin), j = tpl.indexOf(end);
  if (i < 0 || j < 0) throw new Error('模板缺标记 ' + begin);
  return tpl.slice(i, j + end.length);
};
const matBlock = pick('/*QM_MAT_PATCH_BEGIN*/', '/*QM_MAT_PATCH_END*/');
const proBlock = pick('/*QM_PROTO_PATCH_BEGIN*/', '/*QM_PROTO_PATCH_END*/');

const CLIENTS = ['server/client.html', 'app/src/main/assets/client.html', 'runtime/client.html',
  'runtime/android/app/src/main/assets/client.html', 'runtime/server/client.html', 'styles/base/client.html'];

function swap(txt, b, e, block) {
  const i = txt.indexOf(b), j = txt.indexOf(e);
  if (i < 0 || j < 0) return { txt, ok: false };
  return { txt: txt.slice(0, i) + block + txt.slice(j + e.length), ok: true };
}

CLIENTS.forEach(f => {
  const p = W + f;
  let s = fs.readFileSync(p, 'utf8');
  const before = s.length;
  const a = swap(s, '/*QM_MAT_PATCH_BEGIN*/', '/*QM_MAT_PATCH_END*/', matBlock);
  s = a.txt;
  const b = swap(s, '/*QM_PROTO_PATCH_BEGIN*/', '/*QM_PROTO_PATCH_END*/', proBlock);
  s = b.txt;
  fs.writeFileSync(p, s, 'utf8');
  console.log(f + ' 换段 ' + (Number(a.ok) + Number(b.ok)) + '/2 · ' + before + '→' + s.length + ' 字节');
});

const BAD = ['七种香料', '九种百兽王眼珠', '血瑰类材料', '黑鬃类材料', '音道蛊材', '赌石', '白骨山传承材料'];
CLIENTS.forEach(f => {
  const s = fs.readFileSync(W + f, 'utf8');
  const hits = BAD.filter(x => s.includes('"' + x + '"'));
  const okNew = ['七味香粉', '音魄砂', '血瑰', '黑鬃', '九目兽王珠'].filter(x => s.includes('"' + x + '"')).length;
  console.log('  ' + f + ' 旧名残留=' + (hits.length ? hits.join('、') : '0') + ' / 新名命中 ' + okNew + '/5');
});