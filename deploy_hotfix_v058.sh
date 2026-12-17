#!/bin/bash
set -e
echo "=== 部署前 ==="
ls -l /opt/qms/hotfix/v0.5.58.zip /opt/qms/hotfix/manifest.json
# 原子替换：先落到临时名，再 mv 覆盖，避免玩家下载到半个包
mv /tmp/v0.5.58.new.zip /opt/qms/hotfix/v0.5.58.zip
cp /tmp/manifest.new.json /opt/qms/hotfix/manifest.json
chmod 644 /opt/qms/hotfix/v0.5.58.zip /opt/qms/hotfix/manifest.json
echo
echo "=== 部署后 ==="
ls -l /opt/qms/hotfix
echo "--- 本地文件 sha256"
sha256sum /opt/qms/hotfix/v0.5.58.zip
echo
echo "=== HTTP 实测 ==="
curl -s -o /tmp/dl.zip -w "zip  %{http_code}  %{size_download} 字节  %{time_total}s\n" http://127.0.0.1:8787/hotfix/v0.5.58.zip
sha256sum /tmp/dl.zip
curl -s http://127.0.0.1:8787/hotfix/manifest.json -o /tmp/man.json -w "manifest %{http_code} %{size_download} 字节\n"
echo "--- 清单里的 zip_sha256 / zip_size"
grep -o '"zip_sha256":"[a-f0-9]*"' /tmp/man.json
grep -o '"zip_size":[0-9]*' /tmp/man.json
grep -o '"version":"[^"]*"' /tmp/man.json
echo
echo "=== health ==="
curl -s http://127.0.0.1:8787/health | head -c 200; echo
echo
echo "=== 目录占用 ==="
du -sh /opt/qms/hotfix; du -sh /opt/qms