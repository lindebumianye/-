#!/bin/bash
echo "=== HTTP 实测 ==="
curl -s -o /tmp/dl.zip -w "zip      %{http_code}  %{size_download} 字节  %{time_total}s\n" http://127.0.0.1:8787/hotfix/v0.5.58.zip
sha256sum /tmp/dl.zip
curl -s -o /tmp/man.json -w "manifest %{http_code}  %{size_download} 字节\n" http://127.0.0.1:8787/hotfix/manifest.json
echo "清单声明："
grep -o '"zip_sha256":"[a-f0-9]*"' /tmp/man.json
grep -o '"zip_size":[0-9]*' /tmp/man.json
grep -o '"version":"[^"]*"' /tmp/man.json
grep -o '"min_native":[0-9]*' /tmp/man.json
echo "解包核对："
python3 - <<'PY'
import zipfile,hashlib,json
z=zipfile.ZipFile('/tmp/dl.zip')
for i in z.infolist():
    b=z.read(i.filename)
    print(' %-16s method=%d %8d -> %8d  sha %s'%(i.filename,i.compress_type,i.file_size,i.compress_size,hashlib.sha256(b).hexdigest()[:12]))
PY
echo
echo "=== health ==="
curl -s http://127.0.0.1:8787/health | head -c 160; echo
echo "=== 占用 ==="
du -sh /opt/qms/hotfix; du -sh /opt/qms