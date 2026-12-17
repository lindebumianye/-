#!/bin/bash
set -u
B=/opt/qms/backup_v0.5.58
sudo mkdir -p $B
copy() { [ -f "$1" ] && sudo cp -p "$1" "$B/$(basename "$1")" || echo "跳过（无）$1"; }
copy /opt/qms/engine.js
copy /opt/qms/client.html
sudo cp -p /opt/qms/server/client.html $B/server_client.html 2>/dev/null || echo '跳过 server/client.html'
copy /opt/qms/BUILD_ID.json
sudo cp -p /opt/qms/server/index.js $B/server_index.js 2>/dev/null || echo '跳过 server/index.js'
copy /opt/qms/历练点怪物表.json
copy /opt/qms/野怪分级.json 2>/dev/null
copy /opt/qms/自创蛊_算法.js
copy /opt/qms/hotfix/manifest.json
copy /opt/qms/hotfix/v0.5.58.zip

echo '--- 新定版备份 ---'
sudo ls -la $B
echo
echo '--- 删除旧备份 ---'
before=$(sudo du -sm /opt/qms 2>/dev/null | cut -f1)
sudo rm -rf /opt/qms/backup_v0.5.50 /opt/qms/backup_v0.5.55 /opt/qms/backup_v0.5.56 \
            /opt/qms/.bak_v056_20261213 /opt/qms/hotfix_bak_12031144 /opt/qms/hotfix_bak_12031357 \
            /opt/qms/hotfix.bak.20261204-041238
sudo find /opt/qms -maxdepth 2 -name '*.bak.*' -type f -delete
after=$(sudo du -sm /opt/qms 2>/dev/null | cut -f1)
echo "目录体积 ${before}MB -> ${after}MB"
echo
echo '--- 残留检查 ---'
sudo ls -d /opt/qms/backup_* /opt/qms/.bak_* /opt/qms/hotfix.bak.* /opt/qms/hotfix_bak_* 2>/dev/null
echo "剩余 *.bak.* 文件数: $(sudo find /opt/qms -maxdepth 2 -name '*.bak.*' -type f | wc -l)"
echo "剩余 hotfix 包数: $(ls /opt/qms/hotfix/*.zip 2>/dev/null | wc -l)"
echo
echo '--- 服务仍在跑吗 ---'
curl -s -m 6 http://127.0.0.1:8787/health | head -c 90; echo