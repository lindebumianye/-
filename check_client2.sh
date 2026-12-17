#!/bin/bash
echo '--- 两份 client.html ---'
ls -la /opt/qms/client.html /opt/qms/server/client.html 2>&1
for f in /opt/qms/client.html /opt/qms/server/client.html; do
  echo "== $f"
  grep -o "QM_BUILD_ID *= *'[^']*'" "$f" 2>/dev/null | head -1
  grep -o "QM_HOTFIX_VERSION *= *'[^']*'" "$f" 2>/dev/null | head -1
done
echo '--- server/index.js 里 client.html 的读法 ---'
grep -n "client.html" /opt/qms/server/index.js | head -12