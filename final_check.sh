#!/bin/bash
echo '--- 线上 engine.js sha256 ---'
curl -s -m 30 http://127.0.0.1:8787/engine.js | sha256sum
echo '--- 线上 hotfix zip sha256 ---'
sha256sum /opt/qms/hotfix/v0.5.56.zip
echo '--- 怪表 ---'
sha256sum /opt/qms/历练点怪物表.json
echo '--- 最近错误日志（有则打印）---'
sudo pm2 logs qms --lines 400 --nostream 2>/dev/null | grep -iE "error|throw|undefined is not|cannot read" | tail -8
echo '--- 进程 ---'
sudo pm2 list | sed -n '4,6p'