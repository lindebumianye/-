#!/bin/bash
echo '--- health ---'
curl -s -m 8 http://127.0.0.1:8787/health | head -c 220; echo
echo '--- 关键文件时间/体积 ---'
ls -la --time-style=+%m-%d_%H:%M /opt/qms/engine.js /opt/qms/client.html /opt/qms/BUILD_ID.json \
  /opt/qms/历练点怪物表.json /opt/qms/hotfix/manifest.json /opt/qms/hotfix/v0.5.56.zip 2>&1
echo '--- BUILD_ID 版本 ---'
grep -o '"build_id": *"[^"]*"' /opt/qms/BUILD_ID.json
grep -o '"hotfix_version": *"[^"]*"' /opt/qms/BUILD_ID.json
echo '--- 线上 engine 里江滩遇怪文案 ---'
for k in 江口 黄湾 深淤; do
  printf '%-4s ' "$k"
  grep -o "\"名称\":\"$k\"[^}]*" /opt/qms/engine.js | head -1 | cut -c1-150
done
echo '--- WORLD_REV ---'
grep -n "const WORLD_REV" /opt/qms/server/index.js
echo '--- 进程 ---'
sudo pm2 list | sed -n '4,5p'