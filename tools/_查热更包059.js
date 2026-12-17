const fs = require('fs');
const p = '_本轮修正_20261216_热更触发/推/client.html';
const s = fs.readFileSync(p, 'utf8');
const stamp = s.match(/window\.QM_BUILD_ID='([^']+)'/);
const hv = s.match(/window\.QM_HOTFIX_VERSION='([^']+)'/);
console.log('stamps:', stamp && stamp[1], hv && hv[1]);
for (const pat of ['window.QM_RECIPE_PATCH', 'QM_MAT_DEL', '酸甜苦辣四味美酒', '醉仙酿', '酸味美酒', 'min-height:72px', '/ 10 格']) {
  let n = 0, idx = s.indexOf(pat);
  while (idx >= 0) { n++; idx = s.indexOf(pat, idx + 1); }
  console.log('###', pat, 'count', n, 'first@', s.indexOf(pat));
  const i = s.indexOf(pat);
  if (i >= 0) console.log(s.slice(Math.max(0, i - 90), i + 360).replace(/\n/g, ' '));
}