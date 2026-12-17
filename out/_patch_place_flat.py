# -*- coding: utf-8 -*-
"""静态白名单只放行一级根目录文件（publicAllowed: parts.length===1）→ 点位整体贴图改扁平文件名：
   place_art_<skin>_<slug>.png（与 qm_tiles_pixel.png 同级，放在 client.html 同目录）。
   本脚本改运行时 URL + 生成器输出路径，并重排/清理旧子目录。"""
import os, re, shutil

ROOT = r'E:\安卓工程'

# 1) qm_skins.js URL
p = os.path.join(ROOT, r'styles\skins\qm_skins.js')
t = open(p, encoding='utf-8').read()
old = """'url("place_art/'+skin+'/'+pa.slug+'.png")'"""
new = """'url("place_art_'+skin+'_'+pa.slug+'.png")'"""
assert t.count(old) == 1, t.count(old)
t = t.replace(old, new)
open(p, 'w', encoding='utf-8', newline='\n').write(t)
print('qm_skins.js URL flattened')

# 2) 五份 client QM_GROUND URL
CLIENTS = [r'styles\base\client.html', r'server\client.html', r'runtime\server\client.html',
           r'app\src\main\assets\client.html', r'runtime\android\app\src\main\assets\client.html']
oldc = "im.src='place_art/qingyan/'+slug+'.png';"
newc = "im.src='place_art_qingyan_'+slug+'.png';"
for rel in CLIENTS:
    fp = os.path.join(ROOT, rel)
    s = open(fp, encoding='utf-8').read()
    assert s.count(oldc) == 1, (rel, s.count(oldc))
    s = s.replace(oldc, newc)
    open(fp, 'w', encoding='utf-8', newline='\n').write(s)
print('5 clients URL flattened')

# 3) 生成器：输出扁平文件到 styles/place_art/place_art_<skin>_<slug>.png
gp = os.path.join(ROOT, r'tools\建点位整体图.py')
g = open(gp, encoding='utf-8').read()
oldg = """        for skin, im in outs.items():
            d = os.path.join(ART, skin)
            os.makedirs(d, exist_ok=True)
            p = os.path.join(d, slug + '.png')
            im.save(p, optimize=True)"""
newg = """        for skin, im in outs.items():
            p = os.path.join(ART, 'place_art_%s_%s.png' % (skin, slug))   # 扁平：静态白名单只放行根目录一级文件
            im.save(p, optimize=True)"""
assert g.count(oldg) == 1
g = g.replace(oldg, newg)
open(gp, 'w', encoding='utf-8', newline='\n').write(g)
print('generator output path flattened')

# 4) 清理旧子目录输出（styles/place_art/{dark,qingyan,pixel_a} 及各处副本的 place_art/ 子目录）
olddirs = [os.path.join(ROOT, 'styles', 'place_art'),
           os.path.join(ROOT, 'server', 'place_art'), os.path.join(ROOT, 'runtime', 'place_art'),
           os.path.join(ROOT, 'runtime', 'server', 'place_art'), os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'place_art'),
           os.path.join(ROOT, 'runtime', 'android', 'app', 'src', 'main', 'assets', 'place_art'),
           r'E:\压测\服_新系统\place_art', r'E:\压测\服_新系统\server\place_art']
for d in olddirs:
    if os.path.isdir(d):
        # 保留 manifest.json
        for sub in ('dark', 'qingyan', 'pixel_a'):
            sd = os.path.join(d, sub)
            if os.path.isdir(sd): shutil.rmtree(sd)
        if d != os.path.join(ROOT, 'styles', 'place_art'):
            shutil.rmtree(d, ignore_errors=True)
print('old subdirs cleaned')