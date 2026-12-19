// node outils/tests/partition-vive.cjs — sans MP3 ni dépendance.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const self={postMessage(r){this.result=r;}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../jeu/partition-vive.js'),'utf8'),{self});
const rate=11025,x=new Float32Array(rate*16);
self.onmessage({data:x});
assert(self.result.error);
for(let j=0;j<72;j++){
  const start=Math.round((.5+j*.2)*rate);
  for(let i=0;i<2000;i++) x[start+i]=Math.exp(-i/600)*Math.sin(2*Math.PI*(660-70*(j%4))*i/rate);
}
self.onmessage({data:x});
const sizes=[];
for(const notes of Object.values(self.result.charts)){
  sizes.push(notes.length);
  let prev=-1;
  for(const n of notes){
    assert(n.t-prev>=.14 || (n.paire!=null && n.t===prev));
    assert(Math.abs((n.t-.5)/.2-Math.round((n.t-.5)/.2))<.12);
    assert(n.lane>=0&&n.lane<4);
    if(n.type==='hold')assert(n.end>n.t && n.end<16);
    if(n.paire!=null)assert.equal(notes.filter(o=>o.paire===n.paire&&o.t===n.t).length,2);
    prev=n.end??n.t;
  }
}
assert(sizes[0]>0 && sizes[0]<sizes[1] && sizes[1]<sizes[2]);
console.log('OK',sizes);
