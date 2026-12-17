# -*- coding: utf-8 -*-
"""第12批：G5a/G5c 断言跟随新实现（键改浅档码 + 三档衰减 + 渗色后处理）。"""
import io

p = r'E:\安卓工程\tools\测底图wang.js'
raw = io.open(p, 'rb').read().decode('utf-8')
nl = '\r\n' if '\r\n' in raw else '\n'
src = raw.replace('\r\n', '\n')

old1 = """    /return s===9\\|\\|s===12\\|\\|s===13;/.test(block) &&
    /if\\(s===9\\)return '12,26,12';/.test(block) &&
    /if\\(s===12\\)return '8,16,34';/.test(block) && /if\\(s===11\\)return '10,20,8';/.test(block));"""
new1 = """    /return s===9\\|\\|s===12\\|\\|s===13;/.test(block) &&
    /if\\(s===2\\)return '12,26,12';/.test(block) &&
    /if\\(s===10\\)return '8,16,34';/.test(block) && /if\\(s===11\\)return '10,20,8';/.test(block));"""
assert old1 in src
src = src.replace(old1, new1, 1)

old2 = """    /if\\(m>2\\)return false;/.test(block) && /\\(m===1\\)\\?0\\.26:0\\.13/.test(block) &&
    /if\\(isDeepSurf\\(s\\)\\)return false;/.test(block));"""
new2 = """    /if\\(m>3\\)return false;/.test(block) && /\\(m===1\\)\\?0\\.30:\\(\\(m===2\\)\\?0\\.19:0\\.09\\)/.test(block) &&
    /if\\(isDeepSurf\\(s\\)\\)return false;/.test(block) && /function bleedAt\\(/.test(block));"""
assert old2 in src
src = src.replace(old2, new2, 1)

io.open(p, 'wb').write(src.replace('\n', nl).encode('utf-8'))
print('patched test G5a/G5c')