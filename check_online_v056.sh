#!/bin/bash
for u in /health /engine.js /client.html /BUILD_ID.json /hotfix/manifest.json /hotfix/v0.5.56.zip; do
  printf '%-24s ' "$u"
  curl -s -o /tmp/o -w '%{http_code} %{size_download}B\n' -m 10 "http://127.0.0.1:8787$u"
done
echo '--- manifest 版本 ---'
curl -s -m 10 http://127.0.0.1:8787/hotfix/manifest.json | head -c 260
echo
echo '--- 引擎里九处江滩计数 ---'
curl -s -m 20 http://127.0.0.1:8787/engine.js > /tmp/e.js
for k in 江口 江湾 深水 碧口 碧湾 深潭 黄口 黄湾 深淤 羊家·鬼手山 杨家; do
  printf '%-12s ' "$k"
  grep -o "$k" /tmp/e.js | wc -l
done