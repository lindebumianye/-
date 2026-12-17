// 探一片候选坐标的地表构成，挑草/水/山/林/土混合的落点
const E = require('E:/压测/服_新系统/engine.js');
const W = E.WORLD;
const names = W.SURFACE_NAMES;
const spots = [[192,270],[161,246],[201,80],[161,240],[150,250],[190,260],[180,230],[170,260]];
for (const [r,c] of spots) {
  const cnt = {};
  for (let dr=-7; dr<=7; dr++) for (let dc=-7; dc<=7; dc++) {
    const rr=r+dr, cc=c+dc;
    if (rr<0||cc<0||rr>=W.rows||cc>=W.cols) continue;
    const s=W.surfaceOf(rr,cc);
    cnt[names[s]||s]=(cnt[names[s]||s]||0)+1;
  }
  console.log(`r${r} c${c}`, JSON.stringify(cnt));
}
