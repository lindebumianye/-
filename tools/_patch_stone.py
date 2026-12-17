# -*- coding: utf-8 -*-
"""第12批补丁B：商家城路面统一 —— 路格与石地格共用同一套「石面」掩码，消除两种石板拼贴。"""
import io

p = r'E:\安卓工程\server\client.html'
raw = io.open(p, 'rb').read().decode('utf-8')
nl = '\r\n' if '\r\n' in raw else '\n'
src = raw.replace('\r\n', '\n')

# 1) roadAt 用「石面」掩码：石地(6) 与 路(ground=1) 视作同一片石面
old = """    var idx=getTileIndex(computeMask(r,c)); if(idx<0)return false;"""
new = """    var sm=0;                                  /* 石面掩码：路格与石地格算同一种面，街道才连成一片 */
    if(stoneBit(r-1,c))sm|=1;
    if(stoneBit(r,c+1))sm|=2;
    if(stoneBit(r+1,c))sm|=4;
    if(stoneBit(r,c-1))sm|=8;
    if(!sm)return false;
    var idx=getTileIndex(sm); if(idx<0)return false;"""
assert old in src
src = src.replace(old, new, 1)

# 2) stoneBit 放 roadAt 前面
old2 = "  function roadAt(i,j,r,c){"
new2 = """  function stoneBit(r,c){                      /* 石面：石地材质 6，或任意路格 */
    return surface(r,c)===6||ground(r,c)===1;
  }
  function roadAt(i,j,r,c){"""
assert old2 in src
src = src.replace(old2, new2, 1)

# 3) 石地(6) 的边缘羽化压到很低，避免每格一个描边框
old3 = "    ctx.globalAlpha=(s===1)?0.10:((s===2||s===9||s===10||s===11||s===12||s===13)?0.12:0.55);"
new3 = "    ctx.globalAlpha=(s===1)?0.10:((s===6)?0.14:((s===2||s===9||s===10||s===11||s===12||s===13)?0.12:0.55));"
assert old3 in src
src = src.replace(old3, new3, 1)

io.open(p, 'wb').write(src.replace('\n', nl).encode('utf-8'))
print('patched: stone mask unify')