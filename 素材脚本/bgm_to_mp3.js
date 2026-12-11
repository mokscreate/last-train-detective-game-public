// 把 assets/bgm 的 wav 压成 mp3（游戏和网页版都用 mp3：各浏览器都能放，网页发布也能通过审核）。
// 需要 lamejs：npm i lamejs@1.2.1，然后 node 素材脚本/bgm_to_mp3.js [calm tense]
// lamejs 的 CommonJS 入口有已知问题，直接载入它自带的整包脚本
const lamejs = (() => {const file = require.resolve('lamejs/lame.all.js'); const vm = require('vm'), box = {}; vm.runInNewContext(require('fs').readFileSync(file, 'utf8') + ';this.lamejs = lamejs;', box); return box.lamejs;})();
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', '游戏', 'assets', 'bgm');
for(const name of process.argv.slice(2).length ? process.argv.slice(2) : ['calm', 'tense']){
  const buf = fs.readFileSync(path.join(dir, name+'.wav'));
  // 找 fmt 和 data 块
  let pos = 12, fmt, data;
  while(pos < buf.length){
    const id = buf.toString('ascii', pos, pos+4), size = buf.readUInt32LE(pos+4);
    if(id==='fmt ') fmt = {channels: buf.readUInt16LE(pos+10), rate: buf.readUInt32LE(pos+12), bits: buf.readUInt16LE(pos+22)};
    if(id==='data') data = buf.subarray(pos+8, pos+8+size);
    pos += 8 + size + (size & 1);
  }
  if(fmt.bits !== 16) throw new Error(name+'.wav 不是 16 位');
  const samples = new Int16Array(data.buffer, data.byteOffset, data.length/2);
  const enc = new lamejs.Mp3Encoder(fmt.channels, fmt.rate, 112);
  const out = [];
  const block = 1152;
  if(fmt.channels === 2){
    const n = samples.length/2, l = new Int16Array(n), r = new Int16Array(n);
    for(let i = 0; i < n; i++){l[i] = samples[2*i]; r[i] = samples[2*i+1];}
    for(let i = 0; i < n; i += block) out.push(enc.encodeBuffer(l.subarray(i, i+block), r.subarray(i, i+block)));
  }else for(let i = 0; i < samples.length; i += block) out.push(enc.encodeBuffer(samples.subarray(i, i+block)));
  out.push(enc.flush());
  const mp3 = Buffer.concat(out.map(b => Buffer.from(b.buffer, b.byteOffset, b.length)));
  fs.writeFileSync(path.join(dir, name+'.mp3'), mp3);
  console.log(name+'.mp3', (mp3.length/1024).toFixed(0)+' KB', fmt);
}
