# -*- coding: utf-8 -*-
"""生成「设置面板」外观预览页（_set预览.html）。

做法：
  · 设置面板骨架（版本 / 皮肤 / 我们新加的「战斗特效」 / 账号）从 client.html 里
    的 mask.innerHTML 字符串原样抽出，避免两处手写不一致；
  · 「战斗特效」控件在本脚本里手写，但生成前会核对 id 集合必须与 client.html
    里 mountFxSet() 的 id 集合完全一致，不一致就报错退出。
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "server", "client.html")
OUT = os.path.join(ROOT, "_set预览.html")

H = open(SRC, encoding="utf-8").read()

# ---- 1. 抽 qmSettingsCss 整块 ----
m = re.search(r'<style id="qmSettingsCss">(.*?)</style>', H, re.S)
if not m:
    sys.exit("找不到 qmSettingsCss")
CSS = m.group(1)

# ---- 2. 抽 mask.innerHTML（纯静态字符串拼接；用 qmSetPanel 定位，仓库里还有别的 mask） ----
m2 = re.search(r"mask\.innerHTML=\s*'<div id=\"qmSetPanel\">.*?</div></div>';", H, re.S)
if not m2:
    sys.exit("找不到 qmSetPanel 骨架")
blob = m2.group(0)
parts = re.findall(r"'([^']*)'", blob)
PANEL = "".join(parts)
if '<div id="qmSetPanel">' not in PANEL:
    sys.exit("面板骨架抽取失败")

# ---- 3. 战斗特效小节（手写，但 id 必须与 client 一致） ----
FX_SEC = (
    '<div class="qmSetSec">战 斗 特 效</div>'
    '<div id="qmFxSetWrap">'
    '<div class="qmFxSt">'
    '<button type="button" data-fx-style="ink">写 意</button>'
    '<button type="button" data-fx-style="glow">荧 光</button>'
    '<button type="button" data-fx-style="vivid" class="on">艳 丽</button>'
    '</div>'
    '<div class="qmFxSl"><span>粒子密度</span>'
    '<input type="range" id="qmFxSetDen" min="0" max="2" step="0.1" value="1">'
    '<b id="qmFxSetDenV">1.0</b></div>'
    '<div class="qmFxSl"><span>粒子速度</span>'
    '<input type="range" id="qmFxSetSpd" min="0.5" max="2" step="0.1" value="1">'
    '<b id="qmFxSetSpdV">1.0</b></div>'
    '<div class="qmFxSl"><span>特效强度</span>'
    '<input type="range" id="qmFxSetPow" min="0.6" max="1.6" step="0.1" value="1.1">'
    '<b id="qmFxSetPowV">1.1</b></div>'
    '<button id="qmFxSetOn" type="button" class="on">战 斗 特 效：开</button>'
    '<div class="qmSetTip">只影响战斗特效演出，不改任何战斗数值。默认「艳丽」，选择保存在本机。</div>'
    '</div>'
)

# 一致性核对：client 里 mountFxSet 生成的控件 id == 预览里的 id
seg = H[H.index("function mountFxSet"):H.index("function ensureFxSet")]
cli_ids = set(re.findall(r'id="(qmFxSet\w*)"', seg)) | set(re.findall(r"\.id='(qmFxSet\w*)'", seg))
pre_ids = set(re.findall(r'id="(qmFxSet\w*)"', FX_SEC))
if cli_ids != pre_ids:
    sys.exit("id 不一致：client=%s 预览=%s" % (sorted(cli_ids), sorted(pre_ids)))

# ---- 4. 插到「账 号」小节之前（与 mountFxSet 同规则） ----
k = PANEL.index("账 号")
k = PANEL.rindex('<div class="qmSetSec">', 0, k)
PANEL = PANEL[:k] + FX_SEC + PANEL[k:]

HTML = """<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>设置面板 · 战斗特效</title>
<style>%s</style></head>
<body class="qm-phase-world" style="margin:0;background:#0b0d10;min-height:100vh">
<div id="qmSetMask" class="on" style="position:static;display:flex;align-items:flex-start;justify-content:center;padding:18px 0">
%s</div>
</body></html>""" % (CSS, PANEL)

open(OUT, "w", encoding="utf-8", newline="\n").write(HTML)
print("写入", OUT, len(HTML), "字符")