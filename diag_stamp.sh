#!/bin/bash
set -e
echo "=== A. 服务端三处 BUILD_ID.json ==="
for p in /opt/qms/BUILD_ID.json /opt/qms/server/BUILD_ID.json /opt/qms/client/BUILD_ID.json; do
  if [ -f "$p" ]; then echo "--- $p"; cat "$p"; echo; else echo "--- $p 不存在"; fi
done
echo
echo "=== B. manifest.json ==="
cat /opt/qms/hotfix/manifest.json
echo
echo "=== C. zip 内 BUILD_ID.json ==="
cd /tmp && rm -rf zchk && mkdir zchk && cd zchk
unzip -o -q /opt/qms/hotfix/v0.5.58.zip BUILD_ID.json client.html 2>/dev/null || unzip -o -q /opt/qms/hotfix/v0.5.58.zip
echo "--- zip:BUILD_ID.json"; cat BUILD_ID.json; echo
echo "--- zip:client.html 前 3 处版本戳"
grep -o "QM_BUILD_ID='[^']*'" client.html | head -3
grep -o "QM_HOTFIX_VERSION='[^']*'" client.html | head -3
echo
echo "=== D. 实服 client.html 版本戳 ==="
grep -o "QM_BUILD_ID='[^']*'" /opt/qms/server/client.html | head -3
grep -o "QM_HOTFIX_VERSION='[^']*'" /opt/qms/server/client.html | head -3
echo
echo "=== E. HTTP 实测 ==="
curl -s -o /dev/null -w "BUILD_ID.json %{http_code} %{size_download}\n" http://127.0.0.1:8787/BUILD_ID.json
curl -s http://127.0.0.1:8787/BUILD_ID.json; echo
curl -s -o /dev/null -w "client.html %{http_code} %{size_download}\n" http://127.0.0.1:8787/client.html
curl -s -o /dev/null -w "hotfix/zip %{http_code} %{size_download}\n" http://127.0.0.1:8787/hotfix/v0.5.58.zip
curl -s -o /dev/null -w "health %{http_code} %{size_download}\n" http://127.0.0.1:8787/health
curl -s http://127.0.0.1:8787/health; echo