"use strict";
// Analyse mono à 11 025 Hz. Une fenêtre toutes les 10 ms, temps au centre de la fenêtre.
const RATE = 11025, N = 512, HOP = 110;
const hann = Float64Array.from({length:N}, (_,i) => .5 - .5*Math.cos(2*Math.PI*i/N));
const reverse = Array.from({length:N}, (_,i) => parseInt(i.toString(2).padStart(9,"0").split("").reverse().join(""),2));
const cos = hann.map((_,i)=>Math.cos(-2*Math.PI*i/N));
const sin = hann.map((_,i)=>Math.sin(-2*Math.PI*i/N));
function spectrum(samples, start, re, im) {
  im.fill(0);
  for (let i=0;i<N;i++) re[reverse[i]]=(samples[start+i] || 0)*hann[i];
  for (let span=2;span<=N;span*=2) {
    const half=span/2;
    for (let i=0;i<N;i+=span) for(let j=0;j<half;j++) {
      const a=i+j,b=a+half,k=j*N/span;
      const x=re[b]*cos[k]-im[b]*sin[k], y=re[b]*sin[k]+im[b]*cos[k];
      re[b]=re[a]-x; im[b]=im[a]-y; re[a]+=x; im[a]+=y;
    }
  }
}
function listen(samples) {
  const re=new Float64Array(N), im=re.slice(), prev=re.slice(), floor=[1,1,1];
  const frames=[];
  for(let center=0;center<samples.length;center+=HOP) {
    spectrum(samples,center-N/2,re,im);
    const flux=[0,0,0], energy=[0,0,0];
    let pitch=0, best=0, attackPitch=0, strongestRise=0;
    for(let k=2;k<200;k++) {
      const v=Math.log1p(3*Math.hypot(re[k],im[k])), band=k<10?0:k<68?1:2;
      const rise=Math.max(0,v-prev[k]);
      if(k>=10 && k<120 && rise>strongestRise) { strongestRise=rise; attackPitch=k; }
      flux[band]+=rise; energy[band]+=v; prev[k]=v;
      if(k>=8 && k<68 && v>best) { best=v; pitch=k; }
    }
    const strength=flux.map((v,i)=>{
      floor[i]=.985*floor[i]+.015*v;
      return Math.min(12,v/(.65+floor[i]));
    });
    frames.push({strength,energy,pitch,attackPitch});
  }
  return frames;
}
function attacks(frames) {
  const out=[];
  for(let i=1;i<frames.length-2;i++) {
    const f=frames[i], v=Math.max(...f.strength);
    if(v<1 || v<Math.max(...frames[i-1].strength) || v<=Math.max(...frames[i+1].strength)) continue;
    const event={i,t:i*HOP/RATE, strength:f.strength,pitch:f.attackPitch || frames[i+2].pitch,peak:v};
    const last=out[out.length-1];
    if(last && event.t-last.t<.065) { if(v>last.peak) out[out.length-1]=event; }
    else out.push(event);
  }
  return out;
}
// Les silences et les changements d'attaque découpent la musique. Une voix reste prioritaire dans chaque phrase.
function phrases(events,beat) {
  const groups=[]; let group=[];
  for(const e of events) {
    const last=group[group.length-1];
    if(last && (e.t-last.t>Math.max(.52,beat*1.35) ||
      (e.t-group[0].t>=beat*7.5 && (e.peak>=last.peak*1.3 || e.t-group[0].t>=beat*10)))) {
      groups.push(group); group=[];
    }
    group.push(e);
  }
  if(group.length) groups.push(group);
  return groups;
}
// Repérer les arpèges récurrents : quatre attaques régulièrement espacées,
// un accent initial, puis une descente. Exiger des cellules voisines avant de les arranger.
function arrangerArpeges(events, beat, difficulty, base) {
  const cells=[];
  let cursor=0;
  for(let i=0;i<events.length;i++) {
    const first=events[i];
    if(first.t<cursor || first.peak<3) continue;
    const cell=[first];
    let pos=i+1;
    for(let k=1;k<4;k++) {
      const target=first.t+k*beat/2, tolerance=Math.min(.055,beat*.13);
      while(pos<events.length && events[pos].t<target-tolerance) pos++;
      let best;
      while(pos<events.length && events[pos].t<=target+tolerance) {
        if(!best || events[pos].peak>best.peak) best=events[pos];
        pos++;
      }
      if(!best) break;
      cell.push(best);
    }
    if(cell.length!==4 || cell.slice(1).some(e=>e.peak<1.5) ||
      first.peak<1.18*Math.max(...cell.slice(1).map(e=>e.peak)) ||
      first.pitch<cell[1].pitch*1.08 || cell[1].pitch<cell[3].pitch*1.12) continue;
    cells.push(cell);
    cursor=cell[3].t+.06;
  }
  const spans=[];
  let run=[];
  function finish() {
    if(run.length>=3) spans.push(run);
    run=[];
  }
  for(const cell of cells) {
    if(run.length && Math.abs(cell[0].t-run.at(-1)[0].t-2*beat)>.09) finish();
    run.push(cell);
  }
  finish();
  let notes=base;
  for(const span of spans) {
    const mapped=[];
    for(let i=0;i<span.length;i++) {
      const cell=span[i], prev=span[i-1];
      const deep=prev && cell[3].pitch<.80*prev[3].pitch;
      const cascade=difficulty==="expert" || (difficulty==="normal" && deep);
      const slots=cascade?[0,1,2,3]:difficulty==="facile"?[0]:[0,2];
      for(const k of slots) mapped.push({y:"t",t:cell[k].t,l:cascade?3-k:k===0?3:2});
    }
    const first=mapped[0].t,last=mapped.at(-1).t;
    const gap=difficulty==="facile"?.36:difficulty==="expert"?.12:.17;
    notes=notes.filter(n=>(n.e ?? n.t)<=first-gap ||
      (n.t>=span.at(-1)[3].t+.06 && n.t>=last+gap)).concat(mapped);
  }
  return notes.sort((a,b)=>a.t-b.t);
}

function compose(samples,beat,difficulty) {
  const frames=listen(samples), events=attacks(frames);
  if (!beat) {
    const bins=new Float64Array(76);
    for(let i=1;i<events.length;i++) for(let j=i-1;j>=0 && events[i].t-events[j].t<1.5;j--) {
      let d=events[i].t-events[j].t;
      while(d<.34) d*=2;
      while(d>.75) d/=2;
      bins[Math.round(d*100)]+=Math.min(events[i].peak,events[j].peak)/(i-j);
    }
    beat=bins.some(v=>v>0)?bins.indexOf(Math.max(...bins))/100:.5;
  }
  const spacing={facile:.37,normal:.20,expert:.135}[difficulty] || .2;
  const notes=[];
  let previousLane=-1, repeats=0;
  for(const group of phrases(events,beat)) {
    const votes=[0,0,0];
    for(const e of group) for(let b=0;b<3;b++) votes[b]+=Math.pow(e.strength[b],1.4);
    const voice=votes.indexOf(Math.max(...votes));
    const weight=e=>e.strength[voice]+.30*e.peak;
    const ranked=group.slice().sort((a,b)=>weight(b)-weight(a));
    const cutoff=Math.max(1,weight(ranked[Math.floor((difficulty==="facile"?.42:difficulty==="expert"?.85:.66)*(ranked.length-1))])*.82);
    const selected=[];
    for(const e of ranked) {
      if(weight(e)<cutoff || (notes.length && e.t-notes[notes.length-1].t<spacing)) continue;
      if(selected.every(other=>Math.abs(other.t-e.t)>=spacing)) selected.push(e);
    }
    selected.sort((a,b)=>a.t-b.t);
    // Le registre dominant choisit les attaques, pas la ligne de toute la phrase.
    // Une fenêtre voisine maintient la perspective quand une phrase contient peu de notes.
    const pitches=[...new Set(group.map(e=>e.pitch).filter(Boolean))].sort((a,b)=>a-b);
    const lanes=selected.map(e=>{
      let lane;
      if(pitches.length>=2 && e.pitch) {
        lane=Math.round(3*pitches.indexOf(e.pitch)/(pitches.length-1));
      } else {
        const [bass,mid,high]=e.strength;
        lane=bass>=mid && bass>=high ? 0 : high>mid ? 3 : 1;
      }
      if(lane===previousLane && repeats>=3) {
        // Sur un ostinato de hauteur fixe, marquer une réponse selon la couleur de l'attaque.
        const brighter=e.strength[2]>e.strength[0];
        lane=lane===0?1:lane===3?2:lane+(brighter?1:-1);
      }
      repeats=lane===previousLane?repeats+1:1;
      previousLane=lane;
      return lane;
    });
    for(let j=0;j<selected.length;j++) {
      const e=selected[j], n={t:e.t,l:lanes[j],y:"t"};
      const next=selected[j+1]?.t ?? group[group.length-1].t;
      // Une tenue exige un son qui reste présent et une marge avant la prochaine attaque.
      let end=e.i+3;
      const initial=frames[end]?.energy[voice] || 0;
      while(end<frames.length && end*HOP/RATE<Math.min(next-.14,e.t+2.4) &&
        frames[end].energy[voice]>.65*initial && frames[end].strength[voice]<2.4 &&
        (voice!==1 || Math.abs(frames[end].pitch-e.pitch)<=2)) end++;
      if(voice!==2 && initial>2 && (end-e.i)*HOP/RATE>.48) { n.y="h"; n.e=(end-1)*HOP/RATE; }
      else if(voice===1 && j>0 && e.t-selected[j-1].t>.26 && next-e.t>.32 &&
        Math.abs(Math.log2(e.pitch/selected[j-1].pitch))>.58 && notes.at(-1)?.y==="t") {
        n.y="s"; n.d=e.pitch>selected[j-1].pitch?"u":"d";
      }
      const previous=notes.at(-1);
      // Deux attaques distinctes dans le grave et le médium, avec de la place pour préparer les deux pouces.
      if(difficulty!=="facile" && n.y==="t" && e.strength[0]>4.8 && e.strength[1]>4.8 &&
        Math.min(e.strength[0],e.strength[1])>.6*e.peak && next-e.t>.34 &&
        (!previous || e.t-(previous.e ?? previous.t)>.38) && j===0) {
        n.p=e.i;
        notes.push({...n,l:n.l<2?3:0});
      }
      notes.push(n);
    }
  }
  return arrangerArpeges(events,beat,difficulty,notes);
}
self.onmessage=({data})=>{
  try { self.postMessage({notes:compose(data.samples,data.beat,data.difficulty)}); }
  catch(e) { self.postMessage({error:String(e)}); }
};