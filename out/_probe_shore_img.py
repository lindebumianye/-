# -*- coding: utf-8 -*-
# 探针：确认 shore_cell.png 在浏览器内可加载，并离线复刻 E/W 旋转条几何。
import os, json
from playwright.sync_api import sync_playwright

OUT = r"E:\安卓工程\预览\核查_1216\A1打样"
BASE = "http://127.0.0.1:8795/client.html"
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="msedge", headless=True)
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.add_init_script("""
      (()=>{const W=window.WebSocket; window.WebSocket=function(u,p){ try{ if(String(u).includes('8.138.91.66')) u='ws://127.0.0.1:8795'; }catch(e){} return p?new W(u,p):new W(u); };
       window.WebSocket.prototype=W.prototype; window.WebSocket.OPEN=W.OPEN; window.WebSocket.CLOSED=W.CLOSED; window.WebSocket.CONNECTING=W.CONNECTING;})();
    """)
    pg.goto(BASE, wait_until="load", timeout=30000); pg.wait_for_timeout(2500)
    res = pg.evaluate("""async ()=>{
      const out={};
      for (const u of ['shore_cell.png','river_shore.png','grass_tile.png']) {
        const im=new Image();
        await new Promise(r=>{im.onload=im.onerror=r; im.src=u;});
        out[u]={ok:im.complete&&!!im.naturalWidth, w:im.naturalWidth, h:im.naturalHeight};
      }
      // 复刻一个 100×100 格，画 E 向旋转条，采样右边缘像素
      const c=document.createElement('canvas'); c.width=100; c.height=100;
      const x=c.getContext('2d');
      const im=document.querySelector('img');
      const src=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src='shore_cell.png';});
      const SB=74, BH=15, cw=100, ch=100;
      x.translate(50,50); x.rotate(Math.PI/2);
      x.drawImage(src,0,0,512,SB,-cw/2,-ch/2,cw,BH);
      // 转回去采样：右边缘 x=99
      const data=x.getImageData(0,0,100,100).data;
      const px=(xx,yy)=>[data[(yy*100+xx)*4],data[(yy*100+xx)*4+1],data[(yy*100+xx)*4+2],data[(yy*100+xx)*4+3]];
      out.eStrip={rightEdge:px(99,50), center:px(50,50), leftEdge:px(1,50)};
      return out;
    }""")
    print(json.dumps(res, ensure_ascii=False, indent=1))
    b.close()
