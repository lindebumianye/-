const crypto=require('crypto'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const PUB=fs.readFileSync(path.join('runtime','tools','hotfix_keys','public.pem'),'utf8');
(async()=>{
  const base='http://8.138.91.66:8787/hotfix/';
  const m=await (await fetch(base+'manifest.json',{cache:'no-store'})).json();
  const payloadStr = typeof m.payload==='string'? m.payload : JSON.stringify(m.payload);
  const p = JSON.parse(payloadStr);
  console.log('manifest version =', p.version, '| zip =', p.zip, '| disabled =', p.disabled);
  const okSig=crypto.verify('RSA-SHA256',Buffer.from(payloadStr,'utf8'),{key:PUB},Buffer.from(m.sig,'base64'));
  console.log('RSA 验签 =', okSig?'OK':'FAIL');
  const zipbuf=Buffer.from(await (await fetch(base+p.zip,{cache:'no-store'})).arrayBuffer());
  const sha=crypto.createHash('sha256').update(zipbuf).digest('hex');
  console.log('zip sha256 一致 =', sha===p.zip_sha256, '|', zipbuf.length, '字节；清单 zip_size =', p.zip_size);
  let eocd=-1; for(let i=zipbuf.length-22;i>=0;i--){ if(zipbuf.readUInt32LE(i)===0x06054b50){eocd=i;break;} }
  const cnt=zipbuf.readUInt16LE(eocd+10), cdOff=zipbuf.readUInt32LE(eocd+16);
  let q=cdOff, files={};
  for(let k=0;k<cnt;k++){
    const nlen=zipbuf.readUInt16LE(q+28), elen=zipbuf.readUInt16LE(q+30), clen=zipbuf.readUInt16LE(q+32);
    const name=zipbuf.subarray(q+46,q+46+nlen).toString('utf8');
    files[name]={lho:zipbuf.readUInt32LE(q+42),csize:zipbuf.readUInt32LE(q+20)};
    q+=46+nlen+elen+clen;
  }
  const want=p.files||[];
  console.log('清单文件数',want.length,'| 包内条目',Object.keys(files).length,'（App 要求两者相等）');
  let bad=0;
  for(const f of want){
    const it=files[f.path];
    if(!it){ console.log('   缺文件',f.path); bad++; continue; }
    const lnlen=zipbuf.readUInt16LE(it.lho+26), lelen=zipbuf.readUInt16LE(it.lho+28);
    const ds=it.lho+30+lnlen+lelen;
    const raw=zipbuf.subarray(ds,ds+it.csize);
    const data=zipbuf.readUInt16LE(it.lho+8)===8? zlib.inflateRawSync(raw): raw;
    const ok=crypto.createHash('sha256').update(data).digest('hex')===f.sha256;
    if(!ok) bad++;
    console.log('   '+(ok?'OK ':'BAD'), f.path, data.length+'/'+f.size, '字节');
  }
  const sizeOk = zipbuf.length===p.zip_size;
  console.log('zip 体积一致 =', sizeOk);
  console.log((bad||!okSig||!sizeOk)? '复验未通过' : '复验通过：签名 / zip / 逐文件 sha 全部一致');
  process.exit(bad||!okSig||!sizeOk?1:0);
})().catch(e=>{console.error('验包异常',e);process.exit(1);});

