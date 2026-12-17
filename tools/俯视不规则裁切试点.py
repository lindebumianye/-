# -*- coding: utf-8 -*-
"""俯视化 + 不规则硬裁切试点：
   新俯视源画在 blob 边缘做草坡侵入，阈值硬切，不羽化、不加外圈暗边框。"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = r'E:\安卓工程'
NAME, SLUG = '轰雷山·禁地', 'w76'
CELL = 40
man = json.load(open(os.path.join(ROOT, 'styles', 'place_art', 'manifest.json'), encoding='utf-8'))
b = man['点位'][NAME]
w,h = b['w'],b['h']

old = Image.open(os.path.join(ROOT,'美术源','点位整体图','源',NAME+'.png')).convert('RGB').resize((w*CELL,h*CELL),Image.LANCZOS)
new = Image.open(os.path.join(ROOT,'美术源','点位整体图','源_俯视试点',NAME+'.png')).convert('RGB').resize((w*CELL,h*CELL),Image.LANCZOS)
grass = Image.open(os.path.join(ROOT,'grass_tile.png')).convert('RGB').resize((CELL,CELL),Image.LANCZOS)
gbg = Image.new('RGB',(w*CELL,h*CELL))
for r in range(h):
    for c in range(w):
        gbg.paste(grass,(c*CELL,r*CELL))

cm = np.zeros((h,w),np.uint8)
for r,row in enumerate(b['mask']):
    for c,ch in enumerate(row):
        if ch!='.': cm[r,c]=1
S = np.kron(cm,np.ones((CELL,CELL),np.uint8)).astype(bool)

# 内部到外部的距离
INF=1e4
din=np.where(S,INF,0.0)
for y in range(1,h*CELL):
    din[y,:]=np.minimum(din[y,:],din[y-1,:]+1)
    din[y,1:]=np.minimum(din[y,1:],din[y,:-1]+1)
    din[y,1:]=np.minimum(din[y,1:],din[y-1,:-1]+1.414)
    din[y,:-1]=np.minimum(din[y,:-1],din[y-1,1:]+1.414)
for y in range(h*CELL-2,-1,-1):
    din[y,:]=np.minimum(din[y,:],din[y+1,:]+1)
    din[y,:-1]=np.minimum(din[y,:-1],din[y,1:]+1)
    din[y,:-1]=np.minimum(din[y,:-1],din[y+1,1:]+1.414)
    din[y,1:]=np.minimum(din[y,1:],din[y+1,:-1]+1.414)

rng=np.random.default_rng(76076)
step=11
gh,gw=h*CELL//step+3,w*CELL//step+3
noise=np.asarray(Image.fromarray((rng.random((gh,gw))*255).astype(np.uint8)).resize((w*CELL,h*CELL),Image.BILINEAR)).astype(float)/255
yy,xx=np.mgrid[0:h*CELL,0:w*CELL]
hf=(((xx*73856093)^(yy*19349663)^0x7676)&65535)/65535
# 边缘 0~11px 深度内形成草坡指状侵入；全部硬阈值
depth=2.0+9.0*noise+1.5*(hf-.5)
keep=S & (din>depth)
# 极少量岩块留在草坡侵入区，避免一条干净草线
rock_island=(~keep)&S&(din<CELL*0.9)&(hf>0.992)&(noise>.55)
keep |= rock_island

irreg=gbg.copy()
irreg.paste(new,(0,0),Image.fromarray((keep*255).astype(np.uint8)))

# 旧版按格 mask
cellmask=Image.new('L',(w*CELL,h*CELL),0)
md=ImageDraw.Draw(cellmask)
for r,row in enumerate(b['mask']):
    for c,ch in enumerate(row):
        if ch!='.': md.rectangle([c*CELL,r*CELL,(c+1)*CELL-1,(r+1)*CELL-1],fill=255)
old_crop=gbg.copy(); old_crop.paste(old,(0,0),cellmask)
new_crop=gbg.copy(); new_crop.paste(new,(0,0),cellmask)

scale=2; pad=22; lh=42
cw,ch=w*CELL*scale,h*CELL*scale
sheet=Image.new('RGB',(cw*3+pad*4,ch+lh+pad*2),(235,240,236))
d=ImageDraw.Draw(sheet)
font=ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',22)
for i,(im,t) in enumerate([
    (old_crop,'旧侧视源画 + 格硬切'),
    (new_crop,'新俯视源画 + 格硬切'),
    (irreg,'新俯视 + 草坡不规则侵入（无羽化）')]):
    x=pad+i*(cw+pad); y=pad+lh
    d.text((x,pad),t,font=font,fill=(28,38,34))
    sheet.paste(im.resize((cw,ch),Image.NEAREST),(x,y))
    d.rectangle([x,y,x+cw-1,y+ch-1],outline=(90,104,96),width=2)
out=os.path.join(ROOT,'预览','核查_1216','A1打样','俯视不规则裁切_w76.png')
sheet.save(out)
print(out,sheet.size)
