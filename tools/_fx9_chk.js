const fs=require('fs');
const H=fs.readFileSync('_fx预览.html','utf8');
['fx-dot','fx-badge','fx-summon','fx-chain2','fx-grip','fx-clean','fx-scan','fxHit16','st-flame'].forEach(k=>console.log(k, H.includes(k)));
