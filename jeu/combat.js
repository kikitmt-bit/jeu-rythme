"use strict";
/* ============================================================
   Le combat, sous les notes (22/12, d'après la vidéo du vrai Theatrhythm Final Bar Line).
   Un héros par ligne (décision de Kiki) : EQUIPE[0] = la ligne du bas. Une note réussie = son héros donne un coup, sur place ;
   une note ratée = un ennemi frappe ce héros. Le moteur ne connaît rien de tout ça : ce fichier écoute ses annonces.
   Déroulé d'un morceau : entrée des héros et « START », vagues de gobelins calées sur les silences de la partition,
   le boss vers 60 % du morceau, et la dernière note déclenche l'attaque d'équipe qui l'achève.
   Fluidité : chaque geste de chaque perso est un FILM pré-dessiné (une planche d'images) ; pendant la partie,
   un perso = une image recopiée, un effet = une petite image toute prête. Aucun tracé.
   ============================================================ */

/* ---------- Les films ---------- */
const T_HEROS = .225, T_GOBELIN = .225, T_BOSS = .45;   // taille d'un perso de 100 unités, en part de la hauteur de l'écran
const PETITS = ['gobelin', 'gobelin-noir', 'gobelin-corne'], BOSS = 'boss-gobelin';
// geste → [nombre d'images, finesse]. Finesse 1 = la taille exacte de l'écran : bien plus rapide à recopier (0,5 ms au lieu de 2,8 pour le boss),
// donc pour tout ce qu'on voit longtemps ; moins fin pour les gestes très brefs, sinon la mémoire du téléphone déborde.
// « marche » est l'animation commune (persos/poupee.js), sauf pour le boss qui a la sienne.
const FILMS_HEROS = {garde: [20, 1], coup: [10, 1], coup2: [10, 1], recul: [9, .9], saut: [6, .9], joie: [18, .8], marche: [12, .7]};
const FILMS_PETIT = {garde: [28, 1], coup: [13, .9], recul: [8, 1], mort: [13, .7], marche: [8, .7]};
const FILMS_BOSS = {garde: [20, 1], recul: [7, 1], coup: [12, .7], souffle: [14, .6], marche: [9, .6], mort: [12, .5]};
const films = {};
let filmsPour = 0, filmsEnCours = null;
const tailleDe = id => id === BOSS ? T_BOSS : PETITS.includes(id) ? T_GOBELIN : T_HEROS;
// la hauteur de l'écran pendant la partie (en plein écran, couché), même si on prépare depuis l'accueil
const hauteurJeu = () => matchMedia('(pointer: coarse)').matches ? Math.min(screen.width, screen.height) : Math.min(W, H);

/* où est l'encre sur une image (en unités de la poupée) : les coins de chaque pièce visible, plus la place des effets */
function cadreImage(p, id, m, pose, t) {
  const M = Poupee.matrices(pose, p.os), r = [99, 99, -99, -99];
  const point = (x, y) => { if (x < r[0]) r[0] = x; if (y < r[1]) r[1] = y; if (x > r[2]) r[2] = x; if (y > r[3]) r[3] = y; };
  for (const c of p.couches) {
    if (c.si) { let ok = true; for (const cle in c.si) if (cle !== 'arcade' && (pose[cle] || (cle === 'yeux' ? 'ouverts' : 'normale')) !== c.si[cle]) ok = false; if (!ok) continue; }
    const q = M[c.os]; let g = 0, d = 0;
    if (c.souple) {   // une pièce qui pend part à gauche ou à droite, d'autant plus qu'elle est longue et pliée
      const n = c.souple.cle, long = c.y + c.h - c.souple.y, pli = pose[n] || 0, onde = Math.abs(pose[n + '_onde'] || 0), part = v => 4 + long * Math.sin(Math.max(0, Math.min(80, v)) * Math.PI / 180) + c.l * .5 * (pose[n + '_large'] || 0);
      g = part(pli + onde); d = part(onde - pli);
    }
    for (const [x, y] of [[c.x - g, c.y], [c.x + c.l + d, c.y], [c.x - g, c.y + c.h + 3], [c.x + c.l + d, c.y + c.h + 3]]) point(q[0] * x + q[2] * y + q[4], q[1] * x + q[3] * y + q[5]);
  }
  if (!m || !m.duree) return r;
  const lame = Poupee.fiches[id].lame, bout = (os, [x, y], quand) => { const q = Poupee.matrices(m.pose ? Poupee.mouvement(id, m.nom, quand) : pose, p.os)[os]; return [q[0] * x + q[2] * y + q[4], q[1] * x + q[3] * y + q[5]]; };
  if (m.trainee && lame && t > m.trainee[0] && t < m.trainee[1] + m.trainee[2]) for (let i = 0; i <= 12; i++) { const [x, y] = bout('arme', lame[0], m.trainee[0] + (Math.min(t, m.trainee[1]) - m.trainee[0]) * i / 12); point(x - 3, y - 3); point(x + 3, y + 3); }
  if (m.effet && t > m.impact - .06) { const [x, y] = lame ? bout('arme', lame[0], m.impact) : bout('brasD2', p.os.arme.p, m.impact); point(x - 36, Math.min(y, 0) - 36); point(x + 30, Math.max(y + 30, 6)); }
  if (m.devant && t > .5) { point(-52, -118); point(104, 14); }
  return r;
}
/* un film : toutes ses images sur une seule planche ; r = pixels par unité */
function filmer(p, id, nom, n, r) {
  const taille = r * 100, k = r * (p.fiche.taille || 1), mv = Poupee.mouvements[id][nom], commune = !mv, m = mv || Poupee.animations[nom];
  if (mv) mv.nom = nom;
  // chaque image est découpée au plus juste, puis rangée sur la planche par rangées : [sx, sy, l, h, ox, oy] (ox, oy = où sont les pieds)
  const im = [], poses = []; let X = 0, Y = 0, rang = 0, large = 0;
  for (let i = 0; i < n; i++) {
    const t = m.duree * (m.boucle ? i / n : i / (n - 1)), pose = commune ? m.pose(i / n, 0) : Poupee.mouvement(id, nom, t), c = cadreImage(p, id, mv, pose, t);
    const w = Math.ceil((c[2] - c[0]) * k) + 4, h = Math.ceil((c[3] - c[1]) * k) + 4;
    if (X && X + w > 2048) { X = 0; Y += rang; rang = 0; }
    im.push([X, Y, w, h, 2 - c[0] * k, 2 - c[1] * k]); poses.push([t, pose]); X += w; rang = Math.max(rang, h); large = Math.max(large, X);
  }
  const [c, x] = toile(large, Y + rang);
  im.forEach(([sx, sy, w, h, ox, oy], i) => {
    const [t, pose] = poses[i];
    x.save(); x.beginPath(); x.rect(sx, sy, w, h); x.clip();
    if (!commune) Poupee.trainee(x, p, id, nom, t, sx + ox, sy + oy, taille);
    Poupee.dessine(x, p, sx + ox, sy + oy, pose, {taille});
    if (!commune) Poupee.devant(x, p, id, nom, t, sx + ox, sy + oy, taille);
    x.restore();
  });
  let planche = c;
  if (PETITS.includes(id) || id === BOSS) {   // les ennemis regardent vers la droite : tout est retourné ici, une fois pour toutes
    const [c2, x2] = toile(c.width, c.height); planche = c2;
    for (const e of im) { x2.setTransform(-1, 0, 0, 1, e[0] + e[2], e[1]); x2.drawImage(c, e[0], e[1], e[2], e[3], 0, 0, e[2], e[3]); e[4] = e[2] - e[4]; }
    c.width = c.height = 0;
  }
  return {c: planche, im, n, r, duree: m.duree, impact: mv && mv.impact || 0};
}
/* Tout préparer, par petits bouts (l'écran reste vivant). Refait seulement si la taille de l'écran ou les images de Kiki changent. */
function preparerCombat(dire) {
  if (!window.Poupee || !Poupee.mouvements) return Promise.resolve();
  const Hj = hauteurJeu(), dpr = Math.min(window.devicePixelRatio || 1, QUALITES[0]);
  if (filmsEnCours) return filmsEnCours.then(() => preparerCombat(dire));
  if (!equipeAPrepar && Math.abs(Hj * dpr - filmsPour) <= filmsPour * .04) return Promise.resolve();
  equipeAPrepar = false;
  return filmsEnCours = (async () => {
    const liste = [...EQUIPE.map(id => [id, FILMS_HEROS]), ...PETITS.map(id => [id, FILMS_PETIT]), [BOSS, FILMS_BOSS]];
    let pause = performance.now(), fait = 0;
    const souffler = async () => { if (performance.now() - pause > 24) { await new Promise(ok => setTimeout(ok)); pause = performance.now(); } };
    for (const [id, gestes] of liste) {
      const r = Hj * dpr * tailleDe(id) / 100, p = Poupee.fabrique(id, {echelle: r, expressif: true, miroir: id === BOSS || PETITS.includes(id)}), f = {};
      await souffler();
      for (const nom in gestes) { f[nom] = filmer(p, id, nom, gestes[nom][0], r * gestes[nom][1]); await souffler(); }
      films[id] = f; if (dire) dire(++fait / liste.length);
    }
    preparerDecoupes(Hj * dpr); filmsPour = Hj * dpr; filmsEnCours = null;
  })();
}

/* ---------- Petites images des effets ---------- */
const FX = {};
const TEINTE_HEROS = ['#8dff9a', '#ff9ad8', '#ffc24a', '#7fe9ff'];   // la couleur du trait de lumière de chacun (de la ligne du bas à celle du haut)
function preparerEffets() {
  const d = DPR;
  FX.traits = TEINTE_HEROS.map(col => {   // un long éclat fin, blanc au cœur
    const l = H * .5, h = H * .05, [c, x] = toile(Math.ceil(l * d), Math.ceil(h * d)); x.scale(d, d);
    for (const [k, ep, co] of [[1, 1, col + '55'], [.9, .5, col], [.75, .2, '#ffffff']]) { x.fillStyle = co; x.beginPath(); x.moveTo(l * (.5 - k * .5), h / 2); x.quadraticCurveTo(l * .6, h / 2 - h * ep * .5, l * (.5 + k * .5), h / 2); x.quadraticCurveTo(l * .6, h / 2 + h * ep * .5, l * (.5 - k * .5), h / 2); x.fill(); }
    return Object.assign(c, {l, h});
  });
  const gerbe = (cols, n, graine) => {   // une gerbe dorée : des pointes, un cœur blanc, des étincelles
    const t = H * .3, [c, x] = toile(Math.ceil(t * d)); x.scale(d, d); x.translate(t / 2, t / 2); const rnd = hasard(graine);
    let gr = x.createRadialGradient(0, 0, 0, 0, 0, t * .42); gr.addColorStop(0, cols[1] + 'cc'); gr.addColorStop(.4, cols[2] + '66'); gr.addColorStop(1, cols[2] + '00'); x.fillStyle = gr; rond(x, t * .42);
    for (const [ech, co] of [[1, cols[2]], [.72, cols[1]], [.42, '#ffffff']]) { x.fillStyle = co; x.beginPath(); const r2 = hasard(graine); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = t * .46 * ech * (i % 2 ? .3 : .55 + r2() * .45); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
    for (let i = 0; i < 16; i++) { const a = rnd() * 7, r = t * (.26 + rnd() * .22); x.fillStyle = i % 3 ? cols[1] : '#ffffff'; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, t * (.006 + rnd() * .012), 0, 7); x.fill(); }
    return Object.assign(c, {l: t, h: t});
  };
  FX.gerbes = [gerbe(['#fff', '#ffe27a', '#ff8a1e'], 9, 5), gerbe(['#fff', '#fff0b0', '#ffab2e'], 11, 23), gerbe(['#fff', '#ffe89a', '#ff9626'], 8, 41)]; FX.gerbeRouge = gerbe(['#fff', '#ffb0a0', '#e8303a'], 9, 11);
  const nuage = (a, b) => { const t = H * .2, [c, x] = toile(Math.ceil(t * d)); x.scale(d, d); const r = hasard(9); for (let i = 0; i < 9; i++) { const X = t * (.32 + r() * .36), Y = t * (.32 + r() * .36), R = t * (.16 + r() * .14), gr = x.createRadialGradient(X - R * .3, Y - R * .3, 0, X, Y, R); gr.addColorStop(0, a + 'dd'); gr.addColorStop(.6, b + '99'); gr.addColorStop(1, b + '00'); x.fillStyle = gr; x.beginPath(); x.arc(X, Y, R, 0, 7); x.fill(); } return Object.assign(c, {l: t, h: t}); };
  FX.fumee = nuage('#b98ad6', '#5d2f7a'); FX.poison = nuage('#c48af0', '#6a2f8c'); FX.poussiere = nuage('#e8dcc0', '#9c8a66');
  { const t = H * .05, [c, x] = toile(Math.ceil(t * d)); x.scale(d, d); x.translate(t / 2, t / 2); for (const [k, co] of [[1, '#ffd23e'], [.6, '#fff6c8']]) { x.fillStyle = co; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = t * .48 * k * (i % 2 ? .45 : 1); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); } FX.etoile = Object.assign(c, {l: t, h: t}); }
  { const t = H * 1.1, e = .4, [c, x] = toile(Math.ceil(t * d * e)); x.scale(d * e, d * e); const gr = x.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.3, 'rgba(255,240,255,.95)'); gr.addColorStop(.6, 'rgba(200,120,255,.5)'); gr.addColorStop(1, 'rgba(140,60,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, t, t); FX.explosion = Object.assign(c, {l: t, h: t}); }
  CHIF.degats = chiffresStyle({taille: H * .085, poids: 900, remplissage: DEGRADE('#ffffff', '#ffe680', '#ff9a1e'), contours: [[.2, '#5a1c00'], [.07, '#ffffff']], penche: .12});
  const mot = (txt, taille, cols, bord, lueur) => stylise(txt, {taille, poids: 900, remplissage: DEGRADE(...cols), contours: [[.16, bord], [.06, '#ffffff']], lueur: [taille * .14, lueur], penche: .1});
  TXT.START = mot('START', H * .17, ['#f4ffd8', '#7fe85a', '#1f9a3a'], '#0a3a16', 'rgba(150,255,140,.8)');
  TXT.CLEAR = mot('CLEAR', H * .2, ['#fffbe0', '#ffd84a', '#e08a10'], '#5a2c00', 'rgba(255,220,120,.9)');
  TXT.PARFAIT = mot('FULL CHAIN', H * .085, ['#ffffff', '#a8ecff', '#5a8cff'], '#0d1d4a', 'rgba(140,220,255,.9)');
  TXT.BOSS = mot('BOSS', H * .13, ['#f6d8ff', '#c46ae8', '#6a1c9a'], '#25063c', 'rgba(200,110,255,.9)');
}
/* bandeau d'un nom de compétence : bleu pour l'équipe, rouge pour l'ennemi */
function bandeauNom(nom, rouge) {
  const l = H * .36, h = H * .052, m = 6, [c, x] = toile(Math.ceil((l + m * 2) * DPR), Math.ceil((h + m * 2) * DPR)); x.scale(DPR, DPR);
  x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 6 * DPR; x.fillStyle = '#ffffff'; rr(x, m, m, l, h, h * .16); x.fill(); x.shadowColor = 'transparent';
  const gr = x.createLinearGradient(0, m, 0, m + h), t = rouge ? ['#e8584a', '#c42a2a', '#8c1420'] : ['#3f77ec', '#2154d2', '#173ea8']; t.forEach((v, i) => gr.addColorStop(i / 2, v));
  x.fillStyle = gr; rr(x, m + 3, m + 3, l - 6, h - 6, h * .12); x.fill(); x.fillStyle = 'rgba(255,255,255,.14)'; rr(x, m + 3, m + 3, l - 6, (h - 6) * .45, h * .12); x.fill();
  x.font = `700 ${h * .5}px "M PLUS Rounded 1c",${POLICE_SANS}`; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nom, m + l / 2, m + h * .54);
  return Object.assign(c, {l: l + m * 2, h: h + m * 2});
}
/* le triangle des compétences : pointe vers le héros, il s'ouvre jusqu'au bord droit, avec son visage en gros plan qui crie.
   Dessiné une fois pour toutes par héros (avec les films) ; en partie, une image qui glisse. Et sa tête, pour les cibles. */
const COULEUR_TRIANGLE = [['#1d7a3a', '#2fb45a'], ['#a8286e', '#e85aa4'], ['#a85a12', '#e89a34'], ['#0f6a94', '#28b0d8']];
const TRI_L = .66, TRI_H = .4;   // en part de la hauteur de l'écran
const decoupes = [];
function preparerDecoupes(px) {
  EQUIPE.forEach((id, i) => {
    const L = px * TRI_L, h = px * TRI_H, b = px * .009, [c, x] = toile(Math.ceil(L), Math.ceil(h)), [fonce, vif] = COULEUR_TRIANGLE[i];
    const forme = () => { x.beginPath(); x.moveTo(b * 2.4, h * .74); x.lineTo(L + b * 3, b * .6); x.lineTo(L + b * 3, h - b * 1.4); x.closePath(); };
    x.save(); forme(); const gr = x.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, fonce); gr.addColorStop(1, vif); x.fillStyle = gr; x.fill(); x.clip();
    x.fillStyle = 'rgba(255,255,255,.13)'; for (let k = 0; k < 9; k++) x.fillRect(0, h * (k / 9 + .02), L, h * .05);
    x.fillStyle = 'rgba(255,255,255,.3)'; for (let k = 0; k < 26; k++) { const X = (k * 97 % 100) / 100 * L, Y = (k * 53 % 100) / 100 * h, s = px * .009 * (1 + k % 3 * .5); x.beginPath(); x.moveTo(X - s, Y); x.lineTo(X + s * .7, Y - s); x.lineTo(X + s * .7, Y + s); x.fill(); }
    const k = px * .0046 * (id === 'colosse' ? .86 : 1), p = Poupee.fabrique(id, {echelle: k, expressif: true});
    Poupee.dessine(x, p, L * .66, h * .56 + 66 * k * (Poupee.fiches[id].taille || 1), Poupee.pose({bouche: 'cri', tete: 4, torse: -2}), {taille: k * 100});
    x.restore(); x.lineJoin = 'miter'; forme(); x.strokeStyle = '#ffffff'; x.lineWidth = b * 2; x.stroke();
    const r = px * .032, [v, y] = toile(Math.ceil(r * 2)); y.beginPath(); y.arc(r, r, r, 0, 7); y.clip();   // la petite tête
    const kt = r * 2 / 58 / (Poupee.fiches[id].taille || 1); Poupee.dessine(y, p, r, r + 68 * kt * (Poupee.fiches[id].taille || 1), Poupee.pose({}), {taille: kt * 100});
    decoupes[i] = {tri: c, tete: v, nom: null};
  });
}

/* ---------- La partie ---------- */
let C = null;   // le combat en cours
const alea = (() => { const r = hasard(77); return (a = 1) => r() * a; })();
/* Où se tient chacun (pixels). Les héros à droite, décalés en profondeur, sans passer sous le panneau du capitaine. */
const placeHeros = i => [W - H * (.45 + .185 * (3 - i)), H * [.905, .82, .895, .81][i]];
function placeEnnemi(j, n) { const devant = placeHeros(0)[0] - H * .4, pas = Math.min(H * .25, (devant - H * .13) / 2); return [devant - pas * j, H * [.9, .82, .9, .83][j]]; }
const PLACE_BOSS = () => { const x = placeHeros(0)[0]; return [Math.max(H * .14, Math.min(x - H * .56, (x - H * .3) * .5)), H * .915]; };   // écran étroit : il déborde un peu à gauche plutôt que sur les héros

/* Le scénario : on cherche les silences de la partition pour faire arriver les vagues et le boss avec la musique. */
function planifier() {
  const J = []; for (const n of notes) { J.push(n.t); if (n.type === 'hold') J.push(n.end); } J.sort((a, b) => a - b);
  const t0 = J[0] || 0, t1 = J[J.length - 1] || 1, D = t1 - t0;
  const silence = (de, vers, vise) => { let m = null, best = -9; for (let i = 1; i < J.length; i++) { if (J[i] < de || J[i] > vers) continue; const v = Math.min(1.6, J[i] - J[i - 1]) - Math.abs(J[i] - vise) / (vers - de) * .8; if (v > best) { best = v; m = J[i - 1] + .12; } } return m === null ? vise : m; };
  const avecBoss = D > 28, tb = avecBoss ? silence(t0 + D * .5, t0 + D * .68, t0 + D * .59) : t1 + 1;
  const nb = Math.max(1, Math.min(6, Math.round((Math.min(tb, t1) - t0) / 11))), bornes = [], pas = (Math.min(tb, t1) - t0) / nb;
  for (let k = 1; k < nb; k++) bornes.push(silence(t0 + pas * (k - .28), t0 + pas * (k + .28), t0 + pas * k));
  const groupes = [['gobelin', 'gobelin'], ['gobelin-noir', 'gobelin'], ['gobelin', 'gobelin-corne', 'gobelin'], ['gobelin-noir', 'gobelin-corne'], ['gobelin', 'gobelin-noir', 'gobelin-corne'], ['gobelin-corne', 'gobelin-noir']];
  return {J, tb, t1, avecBoss, souffle: silence(tb + (t1 - tb) * .35, tb + (t1 - tb) * .65, tb + (t1 - tb) * .5), vagues: [...bornes, avecBoss ? tb : t1 + 9].map((fin, k) => ({fin, qui: groupes[k % groupes.length]}))};
}
/* les images du combat à la taille de l'écran : au départ d'une partie, et si l'écran change de taille en cours de route (miseEnPage) */
function preparerScene() {
  preparerEffets();
  EQUIPE.forEach((id, i) => {
    if (!decoupes[i]) return;
    decoupes[i].nom = bandeauNom(Poupee.fiches[id].coup, false);
    const n = SPR.cible.width, r = n * 80 / 256, [c, x] = toile(n); x.drawImage(SPR.cible, 0, 0);   // la petite tête du héros au fond de sa cible
    x.globalAlpha = .5; x.imageSmoothingQuality = 'high'; x.drawImage(decoupes[i].tete, n / 2 - r, n / 2 - r, r * 2, r * 2); SPR.cibles[i] = c;
  });
  FX.nomSouffle = bandeauNom('Souffle empoisonné', true);
  FX.titre = carteTitre();
}
ecouter('partie', () => {
  preparerScene();
  const plan = planifier();
  C = {plan, t: 0, vague: 0, coups: 0, vaincus: 0, prochain: 0, boss: null, bossVenu: false, souffle: null, fini: 0, victoire: false, special: null, tour: 0,
    heros: EQUIPE.map((id, i) => ({id, i, geste: 'garde', t: 0, x: 0, y: 0, rot: 0, pair: 0, coupe: 1})), ennemis: [], eclats: [], mots: []};
});
const restants = quand => { let n = 0; for (const t of C.plan.J) if (t > tempsCourant - .05 && t <= quand) n++; return n; };
/* une vague : ses points de vie = les notes qu'il reste jusqu'à la fin de la vague (un peu moins : on a droit à quelques ratés) */
function entrer(qui, fin) {
  const n = Math.max(qui.length, Math.floor(restants(fin) * .92)), base = C.ennemis.filter(e => e.etat === 'la' || e.etat === 'entre').length;
  qui.forEach((id, j) => { const pv = Math.max(1, Math.floor(n * (j + 1) / qui.length) - Math.floor(n * j / qui.length)); C.ennemis.push(ennemi(id, base + j, pv, .1 * j)); });
}
const ennemi = (id, place, pv, attente) => ({id, place, pv, etat: 'entre', t: -attente, geste: 'marche', phase: alea(1), recule: 0, blanc: 0, prochaine: 3 + alea(4)});
function entrerBoss() {
  C.bossVenu = true;
  for (const e of C.ennemis) if (e.etat !== 'mort' && e.etat !== 'fuit') fuir(e);
  C.boss = Object.assign(ennemi(BOSS, 0, 1e9, 0), {boss: true}); C.ennemis.push(C.boss); C.mots.push({img: TXT.BOSS, t: 0, vie: 2.2, sorte: 'boss'});
}
const fuir = e => { e.etat = 'fuit'; e.t = 0; e.geste = 'marche'; };
function vaincre(e) { e.etat = 'mort'; e.t = 0; e.geste = 'mort'; C.vaincus++; }
const vivants = () => C.ennemis.filter(e => (e.etat === 'la' || e.etat === 'entre') && e.t > -.05);
function cibleDe(coups) { const v = vivants(); if (!v.length) return null; const petits = v.filter(e => !e.boss); return C.boss && v.includes(C.boss) ? (petits.length && coups % 4 === 3 ? petits[0] : C.boss) : v[coups % 3 === 2 && v[1] ? 1 : 0]; }
function posEnnemi(e) { const [x, y] = e.boss ? PLACE_BOSS() : C.boss ? [H * (.13 + .1 * e.place) + PLACE_BOSS()[0] * .9, H * (e.place % 2 ? .97 : .935)] : placeEnnemi(e.place); return [x, y]; }
function eclater(sorte, x, y, o = {}) { if (C.eclats.length < 60) C.eclats.push(Object.assign({sorte, x, y, t: 0, vie: .28, rot: 0, taille: 1, vx: 0, vy: 0, a: 1}, o)); }
/* le coup porte : trait de lumière en biais, gerbe orange, l'ennemi recule un peu */
function toucher(e, i, fort = 1) {
  const [x, y] = posEnnemi(e), cx = e.x + (e.boss ? H * .06 : 0) + alea(H * .05) - H * .025, cy = y - H * (e.boss ? .16 + alea(.18) : .09 + alea(.05)), rot = -.5 - alea(.5) + (i % 2 ? 0 : 1.3);
  eclater('trait', cx, cy, {img: FX.traits[i], rot, vie: .2, taille: .8 * fort}); eclater('gerbe', cx, cy, {img: FX.gerbes[Math.floor(alea(3))], vie: .26, taille: (.6 + alea(.25)) * fort});
  e.blanc = .09; e.recule = Math.min(H * .05, e.recule + H * (e.boss ? .008 : .022) * fort);
  if (e.etat === 'la' && e.geste !== 'coup' && e.geste !== 'souffle' && (!e.boss || fort > 1 || C.coups % 5 === 0)) { e.geste = 'recul'; e.t = 0; }
  e.pv -= fort > 1 ? 2 : 1; if (e.pv <= 0) vaincre(e);
}
function frapper(h, fort) {
  if (h.special) return;
  h.pair ^= 1; h.geste = h.pair ? 'coup' : 'coup2'; h.t = .02; h.porte = {fort}; 
}
/* note ratée : un ennemi attaque, son coup porte sur le héros de la ligne */
function riposte(h) {
  const v = vivants().filter(e => e.etat === 'la' && e.geste !== 'coup' && e.geste !== 'souffle'), e = v[Math.floor(alea(v.length))];
  if (e) { e.geste = 'coup'; e.t = 0; e.vers = h; } else prendre(h);
}
function prendre(h) { if (h.special) return; h.geste = 'recul'; h.t = 0; const [x, y] = placeHeros(h.i); eclater('gerbe', x - H * .03, y - H * .1, {img: FX.gerbeRouge, vie: .3, taille: .8}); }
ecouter('note', (j, n) => {
  if (!C || C.fini) return;
  const h = C.heros[n.lane]; C.coups++;
  if (j === 'MISS') riposte(h);
  else { frapper(h, n.type === 'swipe' ? 1.25 : 1); if (jauge >= JAUGE_MAX && !C.special && decoupes[h.i] && C.plan.t1 - tempsCourant > 4) competence(); }
  if (tempsCourant >= C.plan.t1 - .12) C.finale = C.finale || {t: 0};
});
/* Compétence : la jauge est pleine. Chacun son tour : triangle avec son visage, bandeau, il bondit au milieu des ennemis,
   frappe quatre fois et revient d'une roulade. */
function competence() { jauge = 0; const h = C.heros[C.tour++ % 4]; h.special = {t: 0, coup: 0}; C.special = h; C.nom = {img: decoupes[h.i].nom, t: 0, vie: 2.3}; }
const FRAPPES = [.86, 1.04, 1.22, 1.46], DOUX2 = k => k * k * (3 - 2 * k), B01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function animerSpecial(h, dt) {
  const s = h.special, [x0, y0] = placeHeros(h.i); s.t += dt; const t = s.t;
  const e = s.cible && s.cible.etat !== 'mort' ? s.cible : (s.cible = cibleDe(0)), [xe, ye] = e ? posEnnemi(e) : placeEnnemi(0), X = xe + H * (e && e.boss ? .27 : .17), Y = ye - H * (e && e.boss ? .07 : 0);
  h.rot = 0;
  if (t < .42) { h.x = x0; h.y = y0; h.geste = t < .24 ? 'garde' : 'saut'; h.t = t < .24 ? 0 : (t - .24) * .7; }
  else if (t < .84) { const k = (t - .42) / .42; h.x = x0 + (X - x0) * k; h.y = y0 + (Y - y0) * k - Math.sin(Math.PI * k) * H * .24; h.geste = 'saut'; h.t = .18 + k * .3; h.rot = -k * Math.PI * 2; }
  else if (t < 1.72) {
    h.x = X; h.y = Y - (t > 1.36 && t < 1.5 ? H * .05 : 0);
    if (s.coup < 4 && t >= FRAPPES[s.coup]) { h.geste = s.coup % 2 ? 'coup2' : 'coup'; h.t = .02; s.coup++; if (e) { toucher(e, h.i, s.coup === 4 ? 2.1 : 1.3); if (s.coup === 4) C.mots.push({n: String(1200 + Math.floor(alea(8000))), t: 0, vie: 1, x: xe, y: ye - H * (e.boss ? .42 : .3)}); } }
    else h.t += dt;
  }
  else if (t < 2.18) { const k = (t - 1.72) / .46; h.x = X + (x0 - X) * k; h.y = Y + (y0 - Y) * k - Math.sin(Math.PI * k) * H * .2; h.geste = 'saut'; h.t = .3; h.rot = k * Math.PI * 2; }
  else { h.special = null; C.special = null; h.geste = 'garde'; h.t = 0; }
}
/* La fin : après la dernière note, si on s'est bien battu, les quatre bondissent ensemble sur le dernier ennemi : éclat, il s'écroule, victoire. */
function animerFinale(dt) {
  const f = C.finale, b = f.cible || (f.cible = (C.boss && C.boss.etat !== 'mort' ? C.boss : vivants()[0]) || {}); f.t += dt; const t = f.t;
  if (f.bon === undefined) { f.bon = comptes.MISS <= total * .25 && hp > 0; C.special = null; for (const h of C.heros) h.special = null; }
  const [xe, ye] = b.id ? posEnnemi(b) : placeEnnemi(0);
  if (!f.bon) { if (t > .3 && !f.parti) { f.parti = true; for (const e of vivants()) fuir(e); } if (t > 1 && !C.fini) C.fini = 1e-3; return; }
  C.heros.forEach((h, i) => {
    const [x0, y0] = placeHeros(i), d = t - .12 * i, X = xe + H * (.02 + .07 * (i - 1.5)), Y = ye - H * .22; h.rot = 0;
    if (d < .16) { h.geste = 'saut'; h.t = Math.max(0, d) * .7; h.x = x0; h.y = y0; }
    else if (d < .72) { const k = (d - .16) / .56; h.x = x0 + (X - x0) * k * k; h.y = y0 + (Y - y0) * k - Math.sin(Math.PI * k) * H * .42; h.geste = 'saut'; h.t = .3; h.rot = -k * Math.PI * 4; if (alea() < dt * 26) eclater('etoile', h.x, h.y - H * .1, {img: FX.etoile, vie: .5, vx: H * .1, vy: H * .12, rot: alea(6), taille: .6 + alea(.7)}); }
    else if (d < 1.36) { const k = (d - .72) / .64; h.x = X + (x0 - X) * k; h.y = Y + (y0 - Y) * k - Math.sin(Math.PI * k) * H * .3; h.geste = 'saut'; h.t = .3; h.rot = k * Math.PI * 4; }
    else { h.x = x0; h.y = y0; h.geste = t > 2.1 ? 'joie' : 'garde'; }
  });
  if (t > .74 && !f.boum) { f.boum = true; eclater('explosion', xe, ye - H * .2, {img: FX.explosion, vie: .6, taille: 1}); for (let k = 0; k < 16; k++) { const a = k * .39; eclater('etoile', xe, ye - H * .22, {img: FX.etoile, vie: .8, vx: Math.cos(a) * H * (.5 + alea(.4)), vy: Math.sin(a) * H * (.4 + alea(.4)), rot: a, taille: .7 + alea(.8)}); } C.mots.push({n: '9999', t: 0, vie: 1.2, x: xe, y: ye - H * .42, k: 1.25}); for (const e of vivants()) vaincre(e); }
  if (t > 2.1 && !C.fini) { C.fini = 1e-3; C.victoire = true; C.mots.push({img: TXT.CLEAR, t: 0, vie: 99, sorte: 'fin', y: .4}); if (!comptes.MISS) C.mots.push({img: TXT.PARFAIT, t: -.35, vie: 99, sorte: 'fin', y: .56}); }
}

/* ---------- L'image ---------- */
const pileX = v => Math.round(v * DPR) / DPR, acteurs = [];
function poserFilm(id, geste, u, x, y, rot = 0, blanc = 0, a = 1) {
  const f = films[id] && films[id][geste]; if (!f) return;
  const i = Math.max(0, Math.min(f.n - 1, Math.floor(u * f.n))), k = H * tailleDe(id) / 100 / f.r, [sx, sy, fw, fh, fx, fy] = f.im[i], l = fw * k, h = fh * k, ox = fx * k, oy = fy * k;
  if (a < 1) g.globalAlpha = a;
  if (rot) {   // une roulade tourne autour du ventre
    const c = Math.cos(rot) * DPR, m = Math.sin(rot) * DPR, py = H * .1;
    g.setTransform(c, m, -m, c, x * DPR, (y - py) * DPR); g.drawImage(f.c, sx, sy, fw, fh, -ox, py - oy, l, h); g.setTransform(DPR, 0, 0, DPR, 0, 0);
  } else {
    g.drawImage(f.c, sx, sy, fw, fh, pileX(x - ox), pileX(y - oy), l, h);
    if (blanc) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = blanc * a; g.drawImage(f.c, sx, sy, fw, fh, pileX(x - ox), pileX(y - oy), l, h); g.globalCompositeOperation = 'source-over'; }
  }
  g.globalAlpha = 1;
}
const dureeFilm = (id, geste) => films[id] && films[id][geste] ? films[id][geste].duree : 1;
function dessinerCombat(st, dt) {
  if (!C || !films[EQUIPE[0]]) return;
  if (etat !== 'jeu' && etat !== 'fin') dt = 0;
  C.t += dt; if (C.fini) C.fini += dt;
  let pas = niveau.temps || .5; while (pas < .36) pas *= 2; while (pas > .85) pas /= 2;
  const temps = (st + (C.fini || 0) - (niveau.debut || 0)) / pas, rond2 = n => ((temps / n) % 1 + 1) % 1, T = tempsCourant;
  /* le scénario avance */
  if (dt && !C.finale) {
    const debut = Math.max(.9, Math.min(1.5, C.plan.J[0] - 1.7));
    if (T > debut && C.vague < C.plan.vagues.length && !C.bossVenu && (!C.lancee || T >= C.plan.vagues[C.vague].fin)) {
      if (C.lancee) { for (const e of C.ennemis) if (e.etat === 'la' || e.etat === 'entre') fuir(e); C.vague++; }
      C.lancee = true; if (C.vague < C.plan.vagues.length) { const v = C.plan.vagues[C.vague]; entrer(v.qui, v.fin); }
    }
    else if (C.lancee && !C.bossVenu && C.vague < C.plan.vagues.length && !vivants().length && !C.ennemis.some(e => e.etat === 'entre')) {   // battus en avance : du renfort
      const v = C.plan.vagues[C.vague]; if (v.fin - T > 1.6) entrer(v.fin - T > 5 ? ['gobelin', 'gobelin-noir'] : ['gobelin'], v.fin);
    }
    if (C.plan.avecBoss && !C.bossVenu && T >= C.plan.tb) entrerBoss();
    if (C.boss && !C.escorte && C.boss.etat === 'la') { C.escorte = true; const n = restants(C.plan.t1); ['gobelin-noir', 'gobelin'].forEach((id, j) => C.ennemis.push(ennemi(id, j, Math.max(2, Math.floor(n * .1)), .5 + .3 * j))); }
    if (C.boss && !C.souffle && C.boss.etat === 'la' && T >= C.plan.souffle && T < C.plan.t1 - 5) { C.souffle = {t: 0}; C.boss.geste = 'souffle'; C.boss.t = 0; C.nomRouge = {img: FX.nomSouffle, t: 0, vie: 2.2}; }
  }
  if (C.finale && dt) animerFinale(dt);
  acteurs.length = 0;
  /* les héros */
  for (const h of C.heros) {
    const [x, y] = placeHeros(h.i), dur = dureeFilm(h.id, h.geste);
    if (C.finale && C.finale.bon) { /* animerFinale s'en charge */ }
    else if (h.special) { if (dt) animerSpecial(h, dt); }
    else {
      h.rot = 0; h.x = x; h.y = y; h.t += dt;
      const entree = T - .25 - .12 * (3 - h.i);   // l'entrée : ils arrivent par la droite en marchant
      if (entree < 1.15) { h.geste = 'marche'; h.x = x + (1 - B01(entree / 1.15)) * H * 1.15; }
      else if (h.geste === 'marche' || (h.geste !== 'garde' && h.t >= dur)) { h.geste = 'garde'; h.t = 0; }
      if (h.porte && h.t >= .075) { const p = h.porte; h.porte = null; const e = cibleDe(C.coups); if (e) toucher(e, h.i, p.fort); }
    }
    acteurs.push(h);
  }
  /* les ennemis */
  let k = 0;
  for (const e of C.ennemis) {
    const [x, y] = posEnnemi(e), dur = dureeFilm(e.id, e.geste) / (e.geste === 'mort' && !e.boss ? 1.45 : 1); e.t += dt; e.y = y;
    e.recule *= Math.pow(.004, dt); if (e.blanc > 0) e.blanc -= dt;
    if (e.etat === 'entre') { const d = e.boss ? 1.5 : .62, q = B01(e.t / d); e.x = x - (1 - (e.boss ? q : 1 - (1 - q) * (1 - q))) * (x + H * .4); if (e.t >= d) { e.etat = 'la'; e.geste = 'garde'; e.t = 0; if (e.boss) secousse(); } }
    else if (e.etat === 'fuit') { e.x = x - B01(e.t / .7) * (x + H * .5); if (e.t > .7) continue; }
    else {
      e.x = x - e.recule;
      if (e.etat === 'mort') { if (e.boss && e.t < 2.6 && dt && alea() < dt * (e.t > 1 ? 26 : 8)) eclater('fumee', e.x + H * (alea(.4) - .2), y - H * alea(.45), {img: FX.fumee, vie: .7, vy: -H * .12, taille: .7 + alea(.8)}); if (e.t >= (e.boss ? 2.5 : dur)) { e.parti = true; continue; } }
      else {
        if (e.geste !== 'garde' && e.t >= dur) { e.geste = 'garde'; e.t = 0; }
        if (e.vers && e.t >= films[e.id].coup.impact) { if (e.geste === 'coup') { prendre(e.vers); if (e.boss) secousse(); } e.vers = null; }
        if (e.geste === 'garde' && dt && !C.finale && (e.prochaine -= dt) < 0) { e.prochaine = (e.boss ? 5 : 4) + alea(4); e.geste = 'coup'; e.t = 0; }   // il menace de temps en temps
      }
    }
    C.ennemis[k++] = e; acteurs.push(e);
  }
  C.ennemis.length = k;
  acteurs.sort((a, b) => a.y - b.y);
  if (C.tremble > 0) { C.tremble -= dt; g.translate(0, Math.sin(C.tremble * 95) * Math.max(0, C.tremble) * H * .035); }
  /* d'abord les ombres, puis tout le monde, du fond vers le devant */
  for (const a of acteurs) { if (a.etat === 'mort' && a.t > (a.boss ? 1.8 : .6)) continue; const sol = a.etat ? a.y : a.rot || a.special ? placeHeros(a.i)[1] : a.y, l = H * (a.boss ? .5 : .2); g.drawImage(SPR.ombre, a.x - l / 2, sol - l * .11, l, l * .22); }
  for (const a of acteurs) {
    const f = films[a.id][a.geste]; let u, al = 1;
    if (a.geste === 'garde') u = a.etat ? (rond2(a.boss ? 4 : 4) + a.phase) % 1 : (rond2(2) + a.i * .07) % 1;
    else if (a.geste === 'joie') u = rond2(4);
    else if (a.geste === 'marche') u = a.etat ? (C.t / f.duree * (a.etat === 'fuit' ? 1.6 : 1.15) + a.phase) % 1 : rond2(2);
    else u = Math.min(.999, a.t / f.duree * (a.geste === 'mort' && !a.boss ? 1.45 : 1));
    if (a.boss && a.etat === 'mort') al = 1 - B01((a.t - 1.7) / .6);
    if (a.t < 0 && a.etat) continue;
    poserFilm(a.id, a.geste, u, a.x, a.y, a.rot || 0, a.blanc > 0 && !a.boss ? .7 : a.etat === 'mort' && a.boss && a.t > 1.5 ? .5 : 0, al);
  }
  /* le souffle du boss : un nuage violet qui roule vers l'équipe */
  if (C.souffle && C.boss) {
    const s = C.souffle, avant = s.t; s.t += dt; const b = C.boss;
    if (s.t > .92 && s.t < 1.7 && dt && alea() < dt * 46) { const v = .75 + alea(.5); eclater('poison', b.x + H * .16, b.y - H * .3, {img: FX.poison, vie: 1.15, vx: (placeHeros(2)[0] - b.x) / 1.1 * v, vy: H * (.06 + alea(.2)), taille: .5 + alea(.6), croit: 1.3}); }
    if (avant < 1.75 && s.t >= 1.75) for (const h of C.heros) if (!h.special) { h.geste = 'recul'; h.t = 0; }
  }
  /* éclats */
  k = 0;
  for (const e of C.eclats) {
    if ((e.t += dt) >= e.vie) continue; C.eclats[k++] = e;
    const u = e.t / e.vie; e.x += e.vx * dt; e.y += e.vy * dt;
    const doux3 = 1 - (1 - u) * (1 - u), s = e.taille * (e.sorte === 'explosion' ? .3 + 1.1 * doux3 : e.sorte === 'trait' ? .7 + .5 * doux3 : e.croit ? 1 + e.croit * u : e.sorte === 'gerbe' ? .55 + .6 * doux3 : 1);
    const clair = e.sorte !== 'fumee' && e.sorte !== 'poison' && e.sorte !== 'poussiere';
    g.globalCompositeOperation = clair && e.sorte !== 'etoile' ? 'lighter' : 'source-over'; g.globalAlpha = (clair ? Math.min(1, (1 - u) * 1.9) : Math.min(1, u * 6) * (1 - u) * .85);
    const l = e.img.l * s, h = e.img.h * (e.sorte === 'trait' ? s * (1.4 - u) : s);
    if (e.rot) dessinTourne(e.img, e.x, e.y, l, h, e.rot); else g.drawImage(e.img, e.x - l / 2, e.y - h / 2, l, h);
  }
  C.eclats.length = k; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  /* le triangle de la compétence, sous les cibles et les notes */
  if (C.special) {
    const h = C.special, t = h.special.t, d = decoupes[h.i], l = H * TRI_L, ht = H * TRI_H;
    if (t < 1.3 && d) { const dx = (1 - doux(t / .2)) * l + doux((t - 1.08) / .22) * l; g.drawImage(d.tri, W - l + dx, H * .45, l, ht); }
  }
}
const secousse = () => { C.tremble = .32; };   // le boss fait trembler le sol
const resteDeFete = () => C && C.finale && C.finale.bon ? Math.max(0, 4.4 - C.finale.t) : 0;
/* Par-dessus tout : bandeaux de noms, mots (START, BOSS, CLEAR), dégâts, carte du titre au début */
function dessinerMots(st, dt) {
  if (!C) return;
  if (etat !== 'jeu' && etat !== 'fin') dt = 0;
  for (const [cle, x] of [['nom', 1], ['nomRouge', 0]]) { const n = C[cle]; if (!n || !n.img) continue; if ((n.t += dt) > n.vie) { C[cle] = null; continue; } const q = doux(n.t / .16) * (1 - doux((n.t - n.vie + .2) / .2)), i = n.img; g.globalAlpha = q; g.drawImage(i, x ? W - H * .02 - i.l + (1 - q) * H * .1 : H * .03 - (1 - q) * H * .1, x ? H * .742 : H * .62, i.l, i.h); g.globalAlpha = 1; }
  let k = 0;
  for (const m of C.mots) {
    if ((m.t += dt) >= m.vie) continue; C.mots[k++] = m; if (m.t < 0) continue;
    if (m.n) { const z = (m.k || 1) * (m.t < .1 ? 1.7 - m.t * 7 : 1), l = CHIF.degats['0'].avance * m.n.length * z; g.globalAlpha = Math.min(1, (m.vie - m.t) * 4); ecrireNombre(CHIF.degats, m.n, m.x + l / 2, m.y - H * .05 * doux(m.t / .5), z); g.globalAlpha = 1; continue; }
    const i = m.img; let x = W / 2, y = H * (m.y || .8), z = m.t < .16 ? 1.6 - m.t / .16 * .6 : 1, a = Math.min(1, m.t / .08) * Math.min(1, (m.vie - m.t) * 4);
    if (m.sorte === 'boss') { x = PLACE_BOSS()[0] + H * .1; y = H * .73; a *= m.t > .3 ? .75 + .25 * Math.cos(m.t * 14) : 1; }
    g.globalAlpha = a; g.drawImage(i, x - (i.avance / 2 + i.marge) * z, y - (i.base - i.t * .36) * z, i.l * z, i.h * z); g.globalAlpha = 1;
  }
  C.mots.length = k;
  const p = C.plan.J[0] || 3;   // au début : la carte du titre, puis START
  if (st < p + .2 && etat !== 'menu') {
    if (FX.titre && st < 1.9) { const q = doux(st / .25) * (1 - doux((st - 1.6) / .3)), i = FX.titre; g.globalAlpha = q; g.drawImage(i, W / 2 - i.l / 2 - (1 - q) * H * .2 * (st < 1 ? 1 : -1), H * .2, i.l, i.h); g.globalAlpha = 1; }
    if (!C.parti && st > Math.max(1.75, Math.min(2.5, p - 1.45))) { C.parti = true; C.mots.push({img: TXT.START, t: 0, vie: .95, y: .62}); }
  }
}
/* la carte du titre : un bandeau crème, la pochette posée de travers, le nom du morceau */
function carteTitre() {
  const l = Math.min(W * .74, H * 1.3), h = H * .3, inf = infosNiveau(), [c, x] = toile(Math.ceil(l * DPR), Math.ceil(h * DPR)); x.scale(DPR, DPR);
  let gr = x.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, 'rgba(255,248,226,0)'); gr.addColorStop(.12, 'rgba(255,248,226,.96)'); gr.addColorStop(.88, 'rgba(255,240,206,.96)'); gr.addColorStop(1, 'rgba(255,240,206,0)');
  x.fillStyle = gr; x.fillRect(0, h * .16, l, h * .68); x.fillStyle = '#d9a441'; x.fillRect(l * .08, h * .19, l * .84, 1.6); x.fillRect(l * .08, h * .8, l * .84, 1.6);
  if (BANDEAU) { const s = H * .07, m = H * .016, t = h * .74; x.save(); x.translate(l * .2, h * .5); x.rotate(-.12); x.shadowColor = 'rgba(60,30,0,.5)'; x.shadowBlur = 10 * DPR; x.fillStyle = '#fff'; x.fillRect(-t / 2 - 4, -t / 2 - 4, t + 8, t + 8); x.shadowColor = 'transparent'; x.imageSmoothingQuality = 'high'; x.drawImage(BANDEAU, m * DPR, m * DPR, s * DPR, s * DPR, -t / 2, -t / 2, t, t); x.restore(); }
  x.fillStyle = '#4a2a10'; x.textBaseline = 'alphabetic'; let t = h * .2; x.font = `700 ${t}px ${POLICE_TITRE}`; while (x.measureText(inf.titre).width > l * .55 && t > 10) { t *= .94; x.font = `700 ${t}px ${POLICE_TITRE}`; }
  x.fillText(inf.titre, l * .33, h * .5); x.font = `700 ${h * .1}px ${POLICE_SANS}`; x.fillStyle = DIFFICULTES[inf.dif][1]; x.fillText((inf.mode || '').toUpperCase(), l * .33, h * .68);
  x.fillStyle = '#8a6a44'; x.font = `600 ${h * .085}px ${POLICE_SANS}`; x.fillText(`${inf.nb} notes`, l * .33 + h * .1 * (inf.mode || '').length * .8 + h * .1, h * .68);
  return Object.assign(c, {l, h});
}
