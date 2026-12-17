#!/bin/bash
echo '--- manifest 全文 ---'
curl -s -m 8 http://127.0.0.1:8787/hotfix/manifest.json
echo
echo '--- zip 内容 ---'
unzip -l /opt/qms/hotfix/v0.5.58.zip
echo '--- 日志里 hotfix 请求（最近 400 行输出中匹配）---'
sudo pm2 logs qms --lines 400 --nostream 2>/dev/null | grep -i 'hotfix' | tail -20
echo '--- 日志格式抽样（看是否有访问日志）---'
sudo pm2 logs qms --lines 30 --nostream 2>/dev/null | tail -12