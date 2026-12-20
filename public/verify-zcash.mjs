// Node 22+. No packages, wallet or Mockmee service needed.
// node verify-zcash.mjs signed-receipt.json
// node verify-zcash.mjs 30 <receipt-sha256> [expected-public-txid]
// Set LIGHTWALLETD to another trusted HTTPS testnet lightwalletd to cross-check.
// This trusts the selected server's chain view, not an independently validated chain.
import { connect } from "node:http2";
import { readFileSync } from "node:fs";
import { verify, createPublicKey } from "node:crypto";
import { createHash } from "node:crypto";
const sha = data => createHash("sha256").update(data).digest();
function destination(seq, digest) {
  if (!Number.isSafeInteger(seq) || seq < 1 || !/^[a-f0-9]{64}$/.test(digest)) throw Error("Invalid receipt reference");
  const id = sha("mockmee:testnet:v1:" + seq + ":" + digest).subarray(0,20);
  const payload = Buffer.concat([Buffer.from("1d25","hex"), id]);
  const sum = sha(sha(payload)).subarray(0,4);
  let n = BigInt("0x" + Buffer.concat([payload,sum]).toString("hex"));
  let address = "";
  while (n > 0n) {
    address = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"[Number(n % 58n)] + address;
    n /= 58n;
  }
  return {address, script: "76a914" + id.toString("hex") + "88ac"};
}

const key = Buffer.from("71f53c7fdd7e31ebc1e1712fb98ed9d70b963f133ef7d68dda9ed86971b7b0ee","hex");
function canonical(x) {
  if (Array.isArray(x)) return "[" + x.map(canonical).join(",") + "]";
  if (x && typeof x === "object") return "{" + Object.keys(x).sort().map(k => JSON.stringify(k)+":"+canonical(x[k])).join(",") + "}";
  return JSON.stringify(x);
}
function signed(path) {
  const record = JSON.parse(readFileSync(path==="-" ? 0 : path,"utf8"));
  const hash = sha(canonical(record.body));
  const pub = createPublicKey({format:"der",type:"spki",key:Buffer.concat([Buffer.from("302a300506032b6570032100","hex"),key])});
  if (Object.keys(record).sort().join() !== "body,key_id,sha256,signature" ||
      record.key_id !== sha(key).toString("hex") || record.sha256 !== hash.toString("hex") ||
      !/^[a-f0-9]{128}$/.test(record.signature) || !verify(null,hash,pub,Buffer.from(record.signature,"hex")))
    throw Error("Invalid receipt signature");
  console.log("Ed25519 signature valid");
  if (record.body.kind === "mockmee.post.v1") throw Error("Unscored posts have no ledger anchor");
  return [record.body.seq, record.sha256];
}

// Minimal protobuf reader for the unary LightdInfo and GetAddressUtxos replies.
// https://github.com/zcash/lightwallet-protocol/blob/main/walletrpc/service.proto
function fields(buf) {
  let i=0;
  const map=new Map();
  function integer() {
    let v=0;
    for(let k=0;k<8 && i<buf.length;k++) {
      const b=buf[i++];
      v+=(b&127)*2**(7*k);
      if(!(b&128) && Number.isSafeInteger(v)) return v;
    }
    throw Error("Invalid protobuf integer");
  }
  function take(n) {
    if(n>buf.length-i) throw Error("Truncated protobuf field");
    i+=n;
    return buf.subarray(i-n,i);
  }
  while(i<buf.length){
    const tag=integer(), type=tag%8, id=Math.floor(tag/8);
    if(!id || ![0,1,2,5].includes(type)) throw Error("Invalid protobuf field");
    const v=type===0?integer():take(type===2?integer():type===1?8:4);
    if(!map.has(id)) map.set(id,[]);
    map.get(id).push(v);
  }
  return (id,all=false)=>all?(map.get(id)??[]):map.get(id)?.[0];
}

function rpc(client,method,body=Buffer.alloc(0)) {
  return new Promise((resolve,reject)=>{
    const req=client.request({":method":"POST",":path":"/cash.z.wallet.sdk.rpc.CompactTxStreamer/"+method,
      "content-type":"application/grpc","te":"trailers","grpc-timeout":"15S"});
    const chunks=[];
    let status, size=0;
    req.on("response",h=>{status=h["grpc-status"];});
    req.on("trailers",h=>{status=h["grpc-status"];});
    req.on("error",reject);
    req.on("data",chunk=>{
      size+=chunk.length;
      if(size>4*1024*1024) req.destroy(Error("Oversized response"));
      else chunks.push(chunk);
    });
    req.on("end",()=>{
      const data=Buffer.concat(chunks);
      if(status!=="0" || data.length<5 || data[0]!==0 || data.readUInt32BE(1)!==data.length-5)
        return reject(Error(method+" unavailable (gRPC "+status+")"));
      try{resolve(fields(data.subarray(5)));}catch(e){reject(e);}
    });
    const prefix=Buffer.alloc(5);
    prefix.writeUInt32BE(body.length,1);
    req.end(Buffer.concat([prefix,body]));
  });
}

async function run(){
  const args=process.argv.slice(2);
  if(args.length<1 || args.length>3) throw Error("Pass a signed JSON file or a sequence and digest");
  const [seq,hash]=args.length===1?signed(args[0]):[Number(args[0]),args[1]];
  const {address,script}=destination(seq,hash);
  const server=new URL(process.env.LIGHTWALLETD || "https://testnet.zec.rocks");
  if(server.protocol!=="https:" || server.username || server.password) throw Error("Use an HTTPS server");
  console.log("Checking testnet output",address,"via",server.origin);
  const client=connect(server.origin);
  const timeout=setTimeout(()=>client.destroy(Error("Network timeout")),20000);
  client.on("error",e=>{console.error(e.message);process.exitCode=1;});
  try {
    const info=await rpc(client,"GetLightdInfo");
    if(info(4)?.toString()!=="test" || !(info(7)>0)) throw Error("Expected Zcash testnet");
    const res=await rpc(client,"GetAddressUtxos",Buffer.concat([Buffer.from([10,address.length]),Buffer.from(address)]));
    for(const out of res(1,true)){
      const f=fields(out);
      if(f(3)?.toString("hex")!==script || f(4)!==1000 || !(f(5)>0 && f(5)<=info(7)) || f(1)?.length!==32) continue;
      const tx=Buffer.from(f(1)).reverse().toString("hex");
      if(args[2] && tx!==args[2]) continue;
      console.log(JSON.stringify({seq,hash,address,txid:tx,index:f(2)??0,block:f(5),confirmations:info(7)-f(5)+1}));
      console.log(args.length===1?"Signed receipt matches public output":"Public output matches supplied digest. Signature not checked.");
      return;
    }
    throw Error("No matching mined output on this server");
  } finally {clearTimeout(timeout);client.destroy();}
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
