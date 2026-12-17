#!/bin/bash
curl -s -m 10 http://127.0.0.1:8787/client.html > /tmp/c.html
echo "线上页大小 $(wc -c < /tmp/c.html)"
grep -o "QM_BUILD_ID *= *'[^']*'" /tmp/c.html | head -2
grep -o "QM_HOTFIX_VERSION *= *'[^']*'" /tmp/c.html | head -2
echo '--- 头部注入对比（本地 3 字节 vs 线上）---'
head -c 200 /tmp/c.html