"use strict";
const vif = !TEST && !AUTO && !new URLSearchParams(location.search).has('classique') &&
  !new URLSearchParams(location.search).has('niveau');
if(vif){
  FPS=false;
  const titres=[
    ['gff',"Great Fairy’s Fountain","Arpèges","01"],
    ['boss-oot',"Boss Battle","Percussions","02"],
    ['theme-zelda',"Zelda’s Theme","Mélodie","03"],
    ['plaine-hyrule',"Hyrule Field","Galop","04"]
  ];
  const accueil=$('accueil'), panel=document.createElement('main');
  panel.id='vif';
  accueil.classList.add('studio');
  accueil.append(panel);
  const dessins=[
    '<path d="M75 110Q100 43 148 108Q170 52 224 106M148 110Q145 55 175 32M148 106Q140 67 114 60" fill="none" stroke="#adfaff" stroke-width="3"/><path d="M88 98Q150 112 211 98Q196 126 158 123L172 151H127L141 123Q100 124 88 98" fill="#15375d"/><ellipse cx="149" cy="99" rx="61" ry="5" fill="#c6ffff"/>',
    '<path d="M0 157L62 116L86 118L134 64L165 63L216 121L244 112L300 150V180H0" fill="#4a1836"/><path d="M136 63L162 63L185 108L156 79L151 102L141 82L105 126Z" fill="#ffb053"/><path d="M141 58L131 15L149 43L167 8L161 52Z" fill="#ffdf91"/>',
    '<path d="M0 155Q105 101 189 121L300 148V177H0" fill="#35295a"/><path d="M99 130V81H94L106 54L119 81H114V98H134V51H129L145 20L161 51H156V83H174V71H169L182 42L195 71H190V128Z" fill="#282047"/><path d="M145 23V7L168 14L145 17M142 62H148V74H142M179 83H185V94H179M103 88H109V98H103" fill="#fff2bc"/>',
    '<path d="M0 128Q70 84 150 112T300 96V180H0" fill="#2f6b43"/><path d="M0 146Q90 112 176 130T300 124V180H0" fill="#1f4c38"/><path d="M128 160Q150 136 190 127T214 105" fill="none" stroke="#ffe7a8" stroke-width="5" stroke-linecap="round"/><path d="M70 126V92M70 104L58 94M70 100L82 90" stroke="#3a2a2a" stroke-width="5" stroke-linecap="round"/><ellipse cx="70" cy="76" rx="30" ry="22" fill="#4e9a55"/><ellipse cx="62" cy="69" rx="17" ry="11" fill="#7cc46a"/>'
  ];
  function paysage(i){
    const etoiles=Array.from({length:32},(_,k)=>'<circle cx="'+((k*89+12)%300)+'" cy="'+(k*k*7%101)+'" r="'+(k%4?.85:1.55)+'"/>').join('');
    return `<svg aria-hidden="true" viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="c${i}" x2="0" y2="1"><stop stop-color="var(--ciel)"/><stop offset="1" stop-color="var(--aube)"/></linearGradient></defs>
    <path d="M0 0H300V160H0Z" fill="url(#c${i})"/><g fill="#fffbee">${etoiles}<circle opacity=".18" cx="215" cy="56" r="44"/><circle cx="215" cy="56" r="32"/></g>
    <path d="M0 96L55 52L106 98L162 68L197 101L254 61L300 92V160H0Z" fill="var(--ciel)" opacity=".55"/>
    <path d="M0 80L55 115L79 95L157 133L230 101L259 113L300 72V160H0Z" fill="var(--ciel)" opacity=".7"/>
    ${dessins[i]}<path d="M0 112L60 140L124 147L189 144L245 134L300 104V160H0Z" fill="#10142d"/></svg>`;
  }
  panel.innerHTML=`
    <header><h2>Choisis ton morceau</h2><button id="optionsV">Options</button></header>
    <nav aria-label="Difficulté">${['facile','normal','expert'].map(d=>'<button data-mode="'+d+'">'+MODES[d]+'</button>').join('')}</nav>
    <section>${titres.map(([id,title,sub,num],i)=>`<button data-song="${id}" disabled>${paysage(i)}<span class="num">${num}</span><b>${title}</b><small>${sub} <span>▶</span></small></button>`).join('')}</section>
    <footer><button id="importV">＋ Mon audio</button><input id="audioV" hidden type="file" accept="audio/*,.mp3">
    <output id="etatV" aria-live="polite">Chargement…</output>
    <label><input id="voirV" type="checkbox"> Regarder</label></footer>
    <dialog id="regV"><h2>Options</h2><div id="regSuite"></div>
    <p>Touche où tu veux. Rouge · tape. Vert · maintiens puis relâche. Jaune · glisse. Barre bleue · deux pouces.</p>
    <a href="?classique">Ancien jeu et records</a> <button id="okV">Fermer</button></dialog>`;
  $('regSuite').append($('vitesse').closest('.reglages'),$('bplein'),$('msgPlein'));
  $('perfs').checked=false;
  $('optionsV').onclick=()=>$('regV').showModal();
  $('okV').onclick=()=>$('regV').close();
  const status=$('etatV'), buttons=panel.querySelectorAll('[data-song]');
  let busy=false, dernier=null, attente=null;
  const cacheV=new WeakMap();
  function modeV(d){
    difficulte=d;
    for(const b of panel.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(d===b.dataset.mode));
  }
  modeV('normal');
  for(const b of panel.querySelectorAll('[data-mode]')) b.onclick=()=>modeV(b.dataset.mode);
  function verrouiller(v){
    busy=v;
    for(const b of panel.querySelectorAll('button,input')) b.disabled=v;
    for(const b of buttons) b.disabled=v||!NIVEAUX[b.dataset.song];
    $('rejouer').disabled=v;
  }
  async function generer(buffer){
    if(cacheV.has(buffer)) return cacheV.get(buffer);
    const ctx=new OfflineAudioContext(1,Math.ceil(buffer.duration*11025),11025);
    const s=ctx.createBufferSource();s.buffer=buffer;s.connect(ctx.destination);s.start();
    const mono=(await ctx.startRendering()).getChannelData(0);
    const worker=new Worker('jeu/partition-vive.js?v=1');
    try{
      const data=await new Promise((ok,ko)=>{
        worker.onmessage=e=>e.data.error?ko(Error(e.data.error)):ok(e.data);
        worker.onerror=()=>ko(Error('Analyse indisponible. Recharge la page.'));
        worker.postMessage(mono,[mono.buffer]);
      });
      cacheV.set(buffer,data);return data;
    }finally{worker.terminate();}
  }
  // Partitions écrites à partir de la mélodie (outils/partitions/meneur.py), choisies par Kiki à l'aveugle le 22/12.
  // Les autres morceaux sont analysés sur place (generer).
  const MELODIE={'theme-zelda':'niveaux/melodie-theme-zelda.json?v=1','plaine-hyrule':'niveaux/melodie-plaine-hyrule.json?v=1'};
  const REAGIT=['theme-zelda'];   // une note ratée éteint la mélodie : seulement là où reaction.js suit bien le chant (Hyrule Field : 7 fois sur 10)
  async function melodie(nv){
    const r=await fetch(MELODIE[nv.id]);
    if(!r.ok)throw Error('Partition introuvable. Vérifie ta connexion.');
    const d=await r.json(),charts={};
    for(const m in d.partitions)charts[m]=versMoteur(d.partitions[m],0);
    return {charts,beat:60/d.bpm};
  }
  async function jouerV(nv,file){
    if(busy)return;
    initAudio();actx.resume();
    if(!file && nv.id!=='import' && !cle){attente=nv;demanderMdp();return;}
    verrouiller(true);
    try{
      if(file){
        status.textContent='Lecture du fichier…';
        nv={id:'import',mp3:true,nom:file.name.replace(/\.[^.]+$/,''),buffer:await actx.decodeAudioData(await file.arrayBuffer())};
      }else if(!nv.buffer){
        status.textContent='Chargement de la musique…';
        await preparer(nv);
      }
      const ecrite=!!MELODIE[nv.id];
      status.textContent=ecrite?'Chargement de la partition…':'Création des trois partitions…';
      const {charts,beat}=await(ecrite?melodie(nv):generer(nv.buffer));
      const chart=charts[difficulte];
      if(!chart.length)throw Error('Aucun geste détecté.');
      await imagesPersos;await preparerCombat(q=>{status.textContent="L'équipe se prépare… "+Math.round(q*100)+' %';});
      const avance=Math.max(2,4.2-chart[0].t),derniere=chart.reduce((m,n)=>Math.max(m,n.end||n.t),0);   // le temps que tout le monde entre en scène
      const notesV=chart.map(n=>({...n,t:n.t+avance,...(n.end?{end:n.end+avance}:{})}));
      dernier=nv;
      niveau={...nv,info:{jeu:'Partitions libres',modes:{facile:{},normal:{},expert:{}}},
        avance,debut:notesV[0].t,temps:beat,fin:avance+Math.max(nv.buffer.duration+.4,derniere+5.2),   // …et de fêter la victoire
        decor:nv.id==='plaine-hyrule'?'plaine':'',labo:true,offset:0,extrait:nv.buffer.duration,notes:()=>notesV};
      robot=$('voirV').checked;
      reagir=REAGIT.includes(nv.id)&&!robot;
      status.textContent=nv.nom+' · '+MODES[difficulte];
      lancer();
    }catch(e){afficher('accueil');status.textContent=file?'Audio illisible ou trop court. Essaie un autre fichier.':e.message;}
    finally{verrouiller(false);}
  }
  for(const b of buttons)b.onclick=()=>jouerV(NIVEAUX[b.dataset.song]);
  $('rejouer').onclick=()=>jouerV(dernier);
  $('importV').onclick=()=>$('audioV').click();
  $('audioV').onchange=()=>{
    const file=$('audioV').files[0];$('audioV').value='';
    if(file)jouerV(null,file);
  };
  const submit=$('formMdp').onsubmit;
  $('formMdp').onsubmit=async e=>{
    initAudio();actx.resume();
    await submit(e);
    if(cle&&attente){const nv=attente;attente=null;await jouerV(nv);}
  };
  $('sansMdp').onclick=()=>{attente=null;afficher('accueil');};
  // Le catalogue ne fournit que les fichiers musicaux et leur version.
  const charger=demarrer;
  demarrer=async()=>{
    verrouiller(true);
    await charger();
    for(const [id] of titres){
      const nv=NIVEAUX[id];
      if(nv)nv.data={musique:'musiques/'+id+'.bin'};
    }
    afficher('accueil');
    status.textContent=catalogue?'Touche une carte pour jouer':'Catalogue hors ligne · importe un fichier';
    verrouiller(false);
    imagesPersos.then(()=>preparerCombat());   // pendant qu'on choisit son morceau
  };
}
