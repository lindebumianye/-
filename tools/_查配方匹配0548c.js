const fs = require('fs');
const s = fs.readFileSync('E:/安卓工程/server/index.js', 'utf8').split('\n');
s.forEach((l, i) => {
  if (/REFINE_RECIPES|CRAFT\.配方|配方表|matchRecipe|pickRecipe/.test(l)) console.log((i + 1) + ': ' + l.trim().slice(0, 150));
});