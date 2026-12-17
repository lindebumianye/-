// 把超长行（GU_BATTLE / 数据块）替换成占位符后输出，便于结构 diff
const fs = require('fs');
const crypto = require('crypto');
function mask(src, dst) {
  const s = fs.readFileSync(src, 'utf8');
  const out = s.split('\n').map((l, i) => {
    if (l.length > 1500) {
      const h = crypto.createHash('md5').update(l).digest('hex').slice(0, 8);
      return `<<LONGLINE len=${l.length} md5=${h}>>`;
    }
    return l;
  }).join('\n');
  fs.writeFileSync(dst, out, 'utf8');
  console.log(dst + ' 超长行已遮蔽');
}
mask('E:/安卓工程/tools/_rollback/engine.live.js', 'E:/安卓工程/tools/_rollback/engine.live.masked.js');
mask('E:/安卓工程/.backup_v0534_图鉴引擎/engine.v0534.js', 'E:/安卓工程/tools/_rollback/engine.new.masked.js');
mask('E:/安卓工程/tools/_rollback/server.live.js', 'E:/安卓工程/tools/_rollback/server.live.masked.js');
mask('E:/安卓工程/server/index.js', 'E:/安卓工程/tools/_rollback/server.new.masked.js');
