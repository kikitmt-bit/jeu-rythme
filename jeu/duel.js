/* ============================================================
   Essai à l'aveugle (index.html?test&duel, ou essai.html) : le même morceau, trois partitions, sans dire laquelle est laquelle.
   Kiki joue les trois, note chacune, puis « Copier mon avis » → il colle le texte dans la conversation avec Claude.
   Les partitions viennent de niveaux/essai-theme-zelda.json (outils/partitions/meneur.py). L'ordre est tiré au sort
   une fois par téléphone et gardé (clé « rythme-duel-2 » : 2e essai ; le 1er, le 22/12, a gardé « chant » 5/5) ; les vrais noms s'affichent quand les trois sont notées.
   Sans ?test&duel, ce fichier ne fait rien.
   ============================================================ */
"use strict";
const duel = TEST && new URLSearchParams(location.search).has('duel');
if (duel) {
  const ID = 'theme-zelda', EXTRAIT = 27.2, CLE_DUEL = 'rythme-duel-2';
  const CARTES = [['Soleil', '#ffc94a', '#7a3a12'], ['Lune', '#a9c4ff', '#28357a'], ['Étoile', '#f3a6e6', '#5b2468']];
  const NOMS = {fleches: 'la flûte, avec plus de flèches et de doubles', mains: 'la flûte, et la harpe avec ton autre pouce', tout: 'la harpe avec ton autre pouce, et plus de flèches'};
  const DURETE = ['Trop facile', 'Bien', 'Trop dur'];
  let memo = {};
  try { memo = JSON.parse(localStorage.getItem(CLE_DUEL) || '{}') || {}; } catch (e) {}
  const garder = () => { try { localStorage.setItem(CLE_DUEL, JSON.stringify(memo)); } catch (e) {} };
  if (!Array.isArray(memo.ordre) || memo.ordre.length !== 3) {
    const v = Object.keys(NOMS);
    for (let i = 2; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; }
    memo = {ordre: v, avis: {}};
    garder();
  }
  let essai = null, dernier = 0, occupe = false;

  const page = document.createElement('main');
  page.id = 'duel';
  page.innerHTML = `<style>
    #accueil.essai{padding:0;justify-content:safe center;touch-action:pan-y;background:radial-gradient(ellipse at 50% 0,#282652,transparent 70%),#0a0d20}
    .essai>:not(#duel){display:none!important}
    #duel{width:min(94vw,1000px);padding:2vh 0;display:grid;gap:clamp(6px,2.2vh,18px);color:#faf8ff;font:clamp(12px,3.5vh,17px) 'M PLUS Rounded 1c',Rond,system-ui,sans-serif;text-align:left}
    #duel h2{font-size:1.4em;margin:0}
    #duel output{display:block;margin:.15em 0 0;color:#ffde81;font-size:.92em;overflow-wrap:anywhere;user-select:text}
    #duel section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8em}
    #duel article{background:#10142d;border:1px solid #ffffff26;border-radius:1em;padding:.7em .8em;display:grid;gap:.5em;align-content:start}
    #duel button{font:inherit;color:inherit;min-height:44px;margin:0;padding:.2em .5em;border-radius:12px;border:1px solid #ffffff30;background:#ffffff0d;box-shadow:none;cursor:pointer}
    #duel button:disabled{opacity:.45}
    #duel .jouer{background:var(--c);color:#17132a;font-weight:800;font-size:1.12em;border:0}
    #duel .rang{display:flex;gap:4px} #duel .rang button{flex:1;min-width:0;padding:0 .1em}
    #duel .durete button{font-size:.8em}
    #duel [aria-pressed=true]{background:var(--c,#ffde81);color:#17132a;border-color:transparent}
    #duel small{color:#c4cbe9;font-size:.84em} #duel .vrai{color:var(--c)}
    #duel footer{display:flex;flex-wrap:wrap;align-items:center;gap:.6em 1em} #duel label{display:inline-flex;align-items:center;gap:.4em;min-height:44px}
    #duel input{width:1.3em;height:1.3em;accent-color:#ffde81}
  </style>
  <header><h2>Laquelle te donne l'impression de jouer la musique ?</h2><output aria-live="polite">2e essai : ta partition préférée, rendue plus difficile de trois façons. Joue les trois, puis donne ton avis.</output></header>
  <section>${CARTES.map(([nom, c], i) => `<article style="--c:${c}">
    <button class="jouer" data-i="${i}">▶ ${nom}</button>
    <small>Je joue la musique (5 = à fond)</small>
    <div class="rang note">${[1, 2, 3, 4, 5].map(n => `<button data-i="${i}" data-n="${n}" aria-label="${nom}, ${n} sur 5">${n}</button>`).join('')}</div>
    <div class="rang durete">${DURETE.map((d, k) => `<button data-i="${i}" data-d="${k}">${d}</button>`).join('')}</div>
    <small class="vrai"></small></article>`).join('')}</section>
  <footer><label><input type="checkbox" id="duelEntier"> Morceau entier</label>
    <label><input type="checkbox" id="duelSon" checked> Le chant s'éteint quand je rate</label>
    <label><input type="checkbox" id="duelVoir"> Regarder</label>
    <button id="duelCopier">Copier mon avis</button></footer>`;
  $('accueil').classList.add('essai');
  $('accueil').append(page);
  const consigne = page.querySelector('output').textContent;
  const dire = t => { page.querySelector('output').textContent = t || consigne; };

  function montrer() {
    const fini = memo.ordre.every(v => (memo.avis[v] || {}).note);
    page.querySelectorAll('article').forEach((a, i) => {
      const v = memo.ordre[i], avis = memo.avis[v] || {};
      for (const b of a.querySelectorAll('.note button')) b.setAttribute('aria-pressed', String(avis.note === +b.dataset.n));
      for (const b of a.querySelectorAll('.durete button')) b.setAttribute('aria-pressed', String(avis.durete === DURETE[b.dataset.d]));
      for (const b of a.querySelectorAll('.rang button')) b.disabled = !avis.joue;       // on note ce qu'on a joué
      a.querySelector('.vrai').textContent = fini ? `C'était ${NOMS[v]}.` : '';
    });
    $('duelCopier').disabled = !fini;
  }
  function noterAvis(i, quoi) {
    const v = memo.ordre[i];
    memo.avis[v] = {...memo.avis[v], ...quoi};
    garder(); montrer();
  }

  // les notes au format du moteur, jusqu'à la fin du passage joué
  function notesDe(version, fin) {
    return essai.versions[version].filter(n => n.t < fin && !(n.e > fin)).map(n => {
      const o = {type: {t: 'tap', h: 'hold', s: 'swipe'}[n.y], t: n.t + essai.avance, lane: n.l};
      if (n.e !== undefined) o.end = n.e + essai.avance;
      if (n.d) o.dir = n.d;
      if (n.p !== undefined) o.paire = n.p;
      if (n.b) o.harpe = true;
      return o;
    });
  }
  async function jouerDuel(i) {
    if (occupe) return;
    occupe = true;
    if (!AUTO) { initAudio(); actx.resume(); }        // le son se réveille pendant le toucher
    try {
      dire('Chargement…');
      if (!essai) {
        const r = await fetch('niveaux/essai-theme-zelda.json?v=2');
        if (!r.ok) throw Error('Partitions introuvables. Vérifie ta connexion.');
        essai = await r.json();
      }
      const nv = NIVEAUX[ID];
      if (!nv) throw Error('Morceau introuvable. Vérifie ta connexion et recharge la page.');
      if (!(await preparer(nv))) { dire(''); return; }  // il manque le mot de passe : l'écran du jeu le demande
      const entier = $('duelEntier').checked, fin = entier ? essai.fin : EXTRAIT, version = memo.ordre[i];
      const jeu = notesDe(version, fin);
      dernier = i;
      robot = AUTO || $('duelVoir').checked;
      reagir = $('duelSon').checked && !robot;
      niveau = {id: ID, nom: `Zelda's Theme · ${CARTES[i][0]}`, mp3: true, info: {jeu: 'Essai', modes: {normal: {}}}, labo: true,
        variant: version, dif: 'normal', buffer: nv.buffer, avance: essai.avance, offset: 0, extrait: fin + (entier ? 2 : 0),
        debut: essai.avance + essai.grille, temps: 60 / essai.bpm, fin: essai.avance + fin + .45, notes: () => jeu};
      dire('');
      lancer();
      if (!robot) noterAvis(i, {joue: true});        // on peut noter même une partie quittée en route
    } catch (e) { afficher('accueil'); dire(e.message); }
    finally { occupe = false; }
  }
  // précision du joueur, en ms, par geste : [avance (-) ou retard (+) habituel, écart moyen]
  function precision() {
    const r = {}, ajoute = (quoi, e) => { if (e !== undefined) (r[quoi] = r[quoi] || []).push(e * 1000); };
    for (const n of notes) {
      ajoute(n.harpe ? 'harpe' : {tap: 'taper', hold: 'tenir', swipe: 'glisser'}[n.type], n.ecart);
      ajoute('lacher', n.ecartFin);
    }
    for (const k in r) {
      const l = r[k].sort((a, b) => a - b);
      r[k] = [Math.round(l[l.length >> 1]), Math.round(l.reduce((s, x) => s + Math.abs(x), 0) / l.length)];
    }
    return r;
  }
  ecouter('fin', gagne => { if (niveau.variant && !robot) noterAvis(dernier, {score, rates: comptes.MISS, comptes: {...comptes}, precision: precision(), fini: gagne}); });

  page.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('jouer')) jouerDuel(+b.dataset.i);
    else if (b.dataset.n) noterAvis(+b.dataset.i, {note: +b.dataset.n});
    else if (b.dataset.d) noterAvis(+b.dataset.i, {durete: DURETE[b.dataset.d]});
  });
  $('duelCopier').onclick = async () => {
    const texte = JSON.stringify({duel: ID, essai: 2, avis: memo.avis, ordre: memo.ordre, decalage: reglages.decalage, marques: marques.filter(m => m.version)});
    try { await navigator.clipboard.writeText(texte); dire('Copié ! Colle-le dans la conversation avec Claude.'); }
    catch (e) { dire(texte); }
  };
  $('rejouer').onclick = () => jouerDuel(dernier);
  montrer();
}
