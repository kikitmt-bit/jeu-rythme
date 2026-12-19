"use strict";
// Entrée mono 11025 Hz. Tous les instants restent ceux de l'enregistrement.
const RATE=11025, N=512, H=88, step=H/RATE;
const cos=Float64Array.from({length:N},(_,i)=>Math.cos(2*Math.PI*i/N));
const sin=cos.map((_,i)=>Math.sin(2*Math.PI*i/N));
const reverse=cos.map((_,i)=>parseInt(i.toString(2).padStart(9,'0').split('').reverse().join(''),2));

function analyser(x) {
  const re=new Float64Array(N), im=re.slice(), prev=re.slice(), older=re.slice();
  const frames=[];
  let max=0;
  for(const sample of x) max=Math.max(max,Math.abs(sample));
  if(max<1e-5) throw Error("Aucun son détecté.");
  for(let pos=0;pos<x.length;pos+=H) {
    for(let i=0;i<N;i++) re[reverse[i]]=(x[pos+i-N/2]||0)*(1-cos[i])/max;
    im.fill(0);
    for(let size=2;size<=N;size*=2) {
      for(let j=0;j<N;j+=size) for(let k=0;k<size/2;k++) {
        const a=j+k,b=a+size/2,u=k*N/size;
        const r=re[b]*cos[u]+im[b]*sin[u],v=im[b]*cos[u]-re[b]*sin[u];
        re[b]=re[a]-r; im[b]=im[a]-v; re[a]+=r; im[a]+=v;
      }
    }
    // Flux spectral positif dans trois registres. Le logarithme laisse passer les voix douces.
    let low=0,mid=0,high=0,pitch=0,peak=0,power=0;
    for(let k=2;k<205;k++) {
      const a=Math.sqrt(re[k]**2+im[k]**2);
      const delta=Math.max(0,Math.log1p(a)-Math.log1p(Math.max(prev[k],older[k])));
      if(k<10) low+=delta;
      else if(k<74) mid+=delta;
      else high+=delta;
      if(k>=7 && k<74 && delta*Math.sqrt(a)>peak) {peak=delta*Math.sqrt(a);pitch=k;}
      power+=a*a;
      older[k]=prev[k]; prev[k]=a;
    }
    frames.push({low,mid,high,pitch,power,flux:low*2+mid+high*.32});
  }
  return frames;
}
function attaques(f) {
  const peaks=[];
  for(let i=1;i<f.length-2;i++){
    const a=f[i];
    // Une coupure nette crée aussi du flux spectral. Ignorer la fin d'un son qui tombe au silence.
    if((f[i+4]?.power??0)<a.power*.05) continue;
    if(a.flux<.2 || a.flux<=f[i-1].flux || a.flux<f[i+1].flux) continue;
    const local=f.slice(Math.max(0,i-35),i+36).map(o=>o.flux).sort((a,b)=>a-b);
    const base=local[Math.floor(local.length*.5)];
    if(a.flux<1.38*base+.18) continue;
    const event={...a,i,t:i*step, accent:Math.sqrt(a.flux)*(1+Math.min(3,a.flux/(base+.5))*.22)};
    const last=peaks.at(-1);
    if(last && i-last.i<10) {
      if(last.accent<event.accent) peaks[peaks.length-1]=event;
    } else peaks.push(event);
  }
  if(peaks.length<3) throw Error("Pas assez d’attaques distinctes pour créer une partition.");
  // Pulsation par autocorrélation. Elle guide le choix sans quantifier les frappes.
  const env=f.map(()=>0);
  for(const p of peaks) for(let j=-1;j<=1;j++) env[p.i+j]=p.accent*(j?.65:1);
  let best=0, period=63;
  for(let k=41;k<=99;k++){
    let sum=0;
    for(const p of peaks) sum+=p.accent*((env[p.i+k]||0)+.35*(env[p.i+2*k]||0));
    if(sum>best){best=sum;period=k;}
  }
  const beat=period*step;
  for(let j=0;j<peaks.length;j++) {
    const p=peaks[j], group=peaks.slice(Math.max(0,j-20),j+21);
    const top=Math.max(...group.map(q=>q.accent));
    const pulse=group.filter(q=>Math.abs(Math.abs(q.t-p.t)-beat)<.038).length;
    p.weight=p.accent/top+.085*pulse+.06*(p.mid>p.high && p.mid>p.low);
    // Reconnaître les petites séries régulières, même si une attaque est plus douce.
    const left=p.t-peaks[j-1]?.t,right=peaks[j+1]?.t-p.t;
    if(Math.abs(left-right)<.032 && left>.14) p.weight+=.15;
  }
  return {peaks,beat};
}
// Les appuis du niveau précédent sont réservés. Optimiser ensuite chaque espace libre
// pour éviter qu'un petit bruit juste avant une vraie attaque ne prenne sa place.
function choisir(peaks,anchors,d,beat){
  const gap=[Math.max(.49,beat*.95),Math.max(.18,Math.min(.24,beat*.463)),.151][d];
  const floor=[.59,.48,.34][d];
  const result=[];
  let cursor=0,last=-Infinity;
  for(const stop of [...anchors,{t:Infinity}]) {
    const pool=[];
    while(cursor<peaks.length && peaks[cursor].t<stop.t) {
      const p=peaks[cursor++];
      if(p.t-last>=gap && stop.t-p.t>=gap && p.weight>floor) pool.push(p);
    }
    const dp=[0], before=[];
    for(let i=0,k=0;i<pool.length;i++) {
      while(k<i && pool[i].t-pool[k].t>=gap) k++;
      before[i]=k;
      dp.push(Math.max(dp[i],dp[k]+pool[i].weight-floor));
    }
    const picks=[];
    for(let i=pool.length;i>0;) {
      if(dp[i]===dp[i-1]) i--;
      else {picks.push(pool[i-1]);i=before[i-1];}
    }
    result.push(...picks.reverse());
    if(isFinite(stop.t)) result.push(stop);
    last=stop.t;
  }
  return result;
}
// Une suite régulière de croches rapides devient une question puis une réponse.
// On garde les horodatages du musicien, y compris les petites variations de tempo.
function phraser(seq,d){
  if(d===0) return seq;
  const phrase=[];
  for(let i=0;i<seq.length;){
    let end=i+1;
    const interval=seq[end]?.t-seq[i].t;
    if(interval<.235) while(end<seq.length &&
      Math.abs(seq[end].t-seq[end-1].t-interval)<.031) end++;
    const run=end-i>=7;
    for(let k=i;k<end;k++){
      const pos=(k-i)%8;
      if(run && d===1 && [1,3,7].includes(pos) && k!==end-1) continue;
      phrase.push({...seq[k],run,phraseEnd:run && pos===6});
    }
    i=end;
  }
  return phrase;
}
function gestesVifs(seq,f,d,duration) {
  const pitches=seq.map(p=>p.pitch).sort((a,b)=>a-b);
  const cuts=[.25,.5,.75].map(x=>pitches[Math.floor(x*pitches.length)]);
  const notes=[];
  let special=-2;
  for(let j=0;j<seq.length;j++) {
    const p=seq[j], prev=seq[j-1], next=seq[j+1];
    const room=(next?.t??duration)-p.t, lead=p.t-(prev?.t??-1);
    let lane=cuts.filter(x=>p.pitch>x).length;
    if(p.run && prev?.run && prev.pitch!==p.pitch && lane===notes.at(-1)?.lane)
      lane=Math.max(0,Math.min(3,lane+Math.sign(p.pitch-prev.pitch)));
    const n={type:'tap',t:p.t,lane};
    const available=p.t-special>[4.8,p.run?3.9:2.1,1.35][d];
    if(available && !p.run && p.mid>p.high*.6 && p.weight>.73) {
      // Donner à un accent qui résonne sa durée. Les attaques légères absorbées
      // dans la tenue ne doivent ni la couper ni exiger un troisième doigt.
      let k=j+1;
      while(k<seq.length && !seq[k].run && seq[k].t-p.t<.85 && seq[k].weight<p.weight*.83) k++;
      const limit=Math.min(p.t+1.9,(seq[k]?.t??duration)-[.32,.235,.19][d]);
      const power=f[p.i+3]?.power||0;
      let end=p.i+4;
      while(end<f.length && end*step<limit && f[end].power>power*.095) end++;
      if(end*step-p.t>.43) {
        n.type='hold';n.end=(end-1)*step;special=n.end;
        while(seq[j+1] && seq[j+1].t<n.end+.18) j++;
      }
    }
    if(n.type==='tap' && available && lead>(d===2?.18:.26) && room>(d===2?.185:.29) && d && p.weight>.87 && p.low>.17*p.mid && p.mid>1) {
      n.paire=j;notes.push({...n,lane:lane<2?3:0});special=p.t;
    } else if(n.type==='tap' && available && prev && p.phraseEnd && room>.32 && d===1) {
      n.type='swipe';n.dir=p.pitch>prev.pitch?'u':'d';special=p.t;
    } else if(n.type==='tap' && available && prev && lead>[.46,.27,.18][d] && room>[.57,.33,.23][d]
      && Math.abs(p.pitch-prev.pitch)>Math.max(4,prev.pitch*.32) && p.pitch && prev.pitch) {
      n.type='swipe';n.dir=p.pitch>prev.pitch?'u':'d';special=p.t;
    }
    notes.push(n);
  }
  return notes;
}
function composerVif(samples){
  const f=analyser(samples),{peaks,beat}=attaques(f);
  const charts={};
  let seq=[];
  ['facile','normal','expert'].forEach((mode,d)=>{
    seq=choisir(peaks,seq,d,beat);
    charts[mode]=gestesVifs(phraser(seq,d),f,d,samples.length/RATE);
  });
  return {beat,charts};
}
self.onmessage=({data})=>{
  try {self.postMessage(composerVif(data));}
  catch(e){self.postMessage({error:e.message});}
};
