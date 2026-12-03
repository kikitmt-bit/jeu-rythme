"use strict";
const laboActif = TEST && new URLSearchParams(location.search).has("atelier");
const partitionsLabo=new WeakMap();
let fichierLabo=null;
function monoLabo(buffer) {
  const ratio=buffer.sampleRate/11025, mono=new Float32Array(Math.ceil(buffer.length/ratio));
  for(let ch=0;ch<buffer.numberOfChannels;ch++) {
    const channel=buffer.getChannelData(ch);
    for(let i=0;i<mono.length;i++) {
      const a=Math.floor(i*ratio), b=Math.min(channel.length,Math.max(a+1,Math.floor((i+1)*ratio)));
      let sum=0;
      for(let j=a;j<b;j++) sum+=channel[j];
      mono[i]+=sum/((b-a)*buffer.numberOfChannels);
    }
  }
  return mono;
}
async function partitionLabo(nv,dif) {
  if(!partitionsLabo.has(nv.buffer)) partitionsLabo.set(nv.buffer,new Map());
  const cache=partitionsLabo.get(nv.buffer);
  if(cache.has(dif)) return cache.get(dif);
  const samples=monoLabo(nv.buffer);
  const worker=new Worker("jeu/atelier-analyse.js?v=2");
  try {
    const notes=await new Promise((resolve,reject)=>{
      worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.notes);
      worker.onerror=()=>reject(Error("Analyse audio interrompue."));
      worker.postMessage({samples,beat:nv.data ? 60/nv.data.bpm : null,difficulty:dif},[samples.buffer]);
    });
    cache.set(dif,notes); return notes;
  } finally {worker.terminate();}
}
async function essaiLabo(nv) {
  const local=$("mp3Labo").files[0];
  if(local) {
    if(fichierLabo?.file!==local) {
      const buffer=await actx.decodeAudioData(await local.arrayBuffer());
      fichierLabo={file:local,buffer};
    }
    nv={id:"import",nom:local.name,buffer:fichierLabo.buffer,mp3:true,avance:1.5,temps:.5};
  }
  if(!nv.buffer) throw Error("Choisis un morceau du catalogue ou un fichier audio.");
  const dif=local ? (["facile","normal","expert"].includes(difficulte)?difficulte:"normal") : modeJoue(nv);
  const variant=$("versionLabo").value;
  if(local && variant==="a") throw Error("Pour un MP3 importé, choisis B.");
  if(variant==="b" && dif==="ancienne") throw Error("Choisis Facile, Normal ou Expert pour B.");
  const start=Number($("departLabo").value), longueur=Number($("longueurLabo").value);
  if(!Number.isFinite(start)||start<0||start>=nv.buffer.duration) throw Error("Le départ doit être compris dans la durée du morceau.");
  const end=Math.min(nv.buffer.duration,longueur?start+longueur:nv.buffer.duration);
  const raw=variant==="a" ? (nv.data.partitions?.[dif] || nv.data.notes) : await partitionLabo(nv,dif);
  const play=raw.filter(n=>n.t>=start && n.t<end && (n.e===undefined || n.e<end)).map(n=>{
    const note={type:{t:"tap",h:"hold",s:"swipe"}[n.y],t:n.t-start+nv.avance,lane:n.l};
    if(n.e!==undefined) note.end=n.e-start+nv.avance;
    if(n.d) note.dir=n.d;
    if(n.p!==undefined) note.paire=n.p;
    return note;
  });
  if(!play.length) throw Error("Aucune note dans ce passage. Essaie un autre départ.");
  return {...nv,labo:true,variant,dif,offset:start,extrait:end-start,notes:()=>play,
    debut:nv.avance,fin:nv.avance+end-start+.45};
}
if(laboActif) {
  $("optionsLabo").classList.remove("cache");
  $("mp3Labo").onchange=()=>{if($("mp3Labo").files.length) $("versionLabo").value="b";};
  $("catalogueLabo").onclick=()=>{$("mp3Labo").value=""; fichierLabo=null;};
}