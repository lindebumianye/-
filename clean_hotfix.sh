#!/bin/bash
set -u
echo '--- 清理前 ---'
ls /opt/qms/hotfix/*.zip | wc -l
du -sh /opt/qms/hotfix
echo '--- manifest 指向的包 ---'
grep -o 'v0\.5\.[0-9]*\.zip' /opt/qms/hotfix/manifest.json | head -3
echo '--- 删除除 v0.5.58.zip 外的历史包 ---'
find /opt/qms/hotfix -maxdepth 1 -name '*.zip' ! -name 'v0.5.58.zip' -print -delete | wc -l
echo '--- 清理后 ---'
ls -la /opt/qms/hotfix
du -sh /opt/qms/hotfix
echo '--- 下载仍然 200 吗 ---'
curl -s -o /dev/null -w '%{http_code} %{size_download}B\n' -m 15 http://127.0.0.1:8787/hotfix/v0.5.58.zip
curl -s -m 8 http://127.0.0.1:8787/hotfix/manifest.json | head -c 120; echo