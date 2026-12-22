/* ============================================================
   Les gestes de combat, joués SUR PLACE (22/12, d'après la vidéo du vrai Theatrhythm Final Bar Line).
   Là-bas, une note = un tout petit geste d'arme ; les grands sauts sont gardés pour les compétences.
     garde      la posture de combat : jambes écartées, genoux pliés, l'arme basse vers l'ennemi (en boucle, 2 temps)
     coup, coup2   deux coups brefs qui partent de la garde et y reviennent (une note réussie = un coup)
     recul      touché par l'ennemi
     saut       il s'accroupit, bondit, se met en boule (compétences ; c'est le jeu qui le déplace)
     joie       la victoire
   Chaque perso a sa garde (GARDE[id]) ; un geste s'écrit en écarts par rapport à elle.
   ============================================================ */
(function () {
'use strict';
const P = window.Poupee, {cles, borne, DOUX, VIF, LANCE, TAU} = P.outils;

const GARDE = {
  // le héros : bien campé, l'épée basse pointée vers l'ennemi, le bouclier ramené devant l'épaule
  'heros-vert': {x: -1, torse: -7, tete: 6, jambeD1: 30, jambeD2: -25, jambeG1: -27, jambeG2: -9, brasD1: 24, brasD2: 2, arme: -72, brasG1: -14, brasG2: -6, bouclier: 12},
  // la princesse : droite et légère, la rapière tendue, l'autre main en arrière comme à l'escrime
  princesse: {x: 0, torse: -4, tete: 4, jambeD1: 16, jambeD2: -14, jambeG1: -14, jambeG2: -6, brasD1: 34, brasD2: -4, arme: -78, brasG1: -44, brasG2: -28, jupe_large: .1},
  // le colosse : les poings levés, prêt à cogner
  colosse: {x: 0, torse: -5, tete: 4, jambeD1: 20, jambeD2: -18, jambeG1: -17, jambeG2: -6, brasD1: 14, brasD2: 118, brasG1: -10, brasG2: -122},
  // la princesse des eaux : le trident couché vers l'ennemi, le bassin qui ondule
  'princesse-eaux': {x: 0, torse: -6, tete: 6, jambeD1: 24, jambeD2: -20, jambeG1: -22, jambeG2: -10, brasD1: 30, brasD2: 6, arme: -78, brasG1: -36, brasG2: -20},
};
P.garde = GARDE;
const plus = (base, o) => { const r = Object.assign({}, base); for (const c in o) r[c] = typeof o[c] === 'number' && !['ex', 'ey'].includes(c) && !c.startsWith('gros_') ? (base[c] || 0) + o[c] : o[c]; return r; };
const melange = (a, b, k) => { const r = {}; for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) { const de = c === 'ex' || c === 'ey' || c.startsWith('gros_') ? 1 : 0, va = a[c] === undefined ? de : a[c], vb = b[c] === undefined ? de : b[c]; r[c] = typeof (b[c] === undefined ? a[c] : b[c]) === 'number' ? va * (1 - k) + vb * k : k > .3 && b[c] !== undefined ? b[c] : a[c] !== undefined ? a[c] : b[c]; } return r; };

/* la garde respire sur chaque temps : le corps s'enfonce, l'arme monte et descend doucement */
const garde = (id, vif = {}) => ({duree: 1, boucle: true, pose(u) {
  const b = u * 2 % 1, bas = Math.pow((1 + Math.cos(TAU * b)) / 2, 1.4), onde = d => Math.sin(TAU * (u - d)), k = vif.k || 1;
  return plus(GARDE[id], {
    ey: 1 - .035 * bas * k, ex: 1 + .02 * bas * k, torse: -1.6 * bas * k + onde(.1) * 1.2, tete: 1.4 * bas * k - onde(.2) * 1.6,
    brasD1: onde(.12) * 3 * k, arme: onde(.16) * 6 * k + 2 * bas, brasG1: -onde(.1) * 3 * k, brasG2: -onde(.2) * 3 * k, bouclier: onde(.1) * 2,
    jambeD1: 1.6 * bas, jambeD2: -2.4 * bas, jambeG1: -1.6 * bas, ...(vif.plus ? vif.plus(u, onde) : {}),
  });
}});
/* un coup : armer (très court), frapper, tenir un instant, revenir en garde. `arme` et `frappe` = écarts par rapport à la garde */
const COUP = .32, TOUCHE = .085;   // durée du geste ; l'instant où il porte
const coup = (id, arme, frappe, o = {}) => Object.assign({duree: COUP, impact: TOUCHE, pose(u) {
  const t = u * COUP, G = GARDE[id], visage = {bouche: 'cri'};
  const p = cles([
    [0, plus(G, {})],
    [.04, plus(G, Object.assign({}, visage, arme)), VIF],
    [TOUCHE, plus(G, Object.assign({}, visage, frappe)), LANCE],
    [.17, plus(G, Object.assign({}, visage, frappe, o.tenu)), DOUX],
    [COUP, plus(G, {}), DOUX],
  ], t);
  if (o.plans && t > 0 && t < o.plans) p.plans = {arme: 3, mainD: 22};
  return p;
}}, o.trainee && {trainee: o.trainee}, o.effet && {effet: o.effet});

const M = P.mouvements;
Object.assign(M['heros-vert'], {
  garde: garde('heros-vert'),
  // de haut en bas, l'épée passe devant lui
  coup: coup('heros-vert', {x: 3, torse: 10, tete: -3, brasD1: 62, brasD2: 22, arme: 24, brasG1: 6}, {x: -7, ey: .95, ex: 1.03, torse: -9, tete: 5, brasD1: -4, brasD2: -4, arme: -18, brasG1: -16, jambeD1: 6, jambeG1: -8}, {trainee: [.035, .09, .09], plans: .05}),
  // de bas en haut
  coup2: coup('heros-vert', {x: 2, torse: 3, brasD1: -14, brasD2: -6, arme: -34}, {x: -6, ey: 1.03, ex: .98, torse: -4, tete: 1, brasD1: 34, brasD2: 4, arme: -8, brasG1: -20, jambeD1: 5, jambeG1: -8}, {trainee: [.035, .09, .09, '238,249,255', 1]}),
});
/* la princesse : des piqués de rapière, une étincelle dorée à la pointe */
const etincelle = (os, pt, teinte, r = 9) => (ctx, t, ou) => {
  const k = (t - .06) / .16; if (k <= 0 || k >= 1) return;
  const {etoile4, poly} = P.outils, [x, y] = ou(os, pt, Math.min(t, .1)), a = Math.min(1, (1 - k) * 1.8);
  etoile4(ctx, x - 3, y, r * 1.5 * Math.sin(Math.PI * Math.pow(k, .5)), `rgba(${teinte},${a.toFixed(3)})`);
  etoile4(ctx, x - 3, y, r * .8 * Math.sin(Math.PI * Math.pow(k, .5)), `rgba(255,255,255,${a.toFixed(3)})`);
};
Object.assign(M.princesse, {
  garde: garde('princesse', {k: .8}),
  coup: coup('princesse', {x: 5, torse: 7, tete: -4, brasD1: -38, brasD2: 34, arme: -14, brasG1: -10}, {x: -8, ey: .97, ex: 1.02, torse: -7, tete: 5, brasD1: 24, brasD2: -14, arme: -14, brasG1: -16, jambeD1: 8, jambeG1: -8, gros_arme: 1.1}, {effet: etincelle('arme', P.fiches.princesse.lame[0], '255,226,130')}),
  coup2: coup('princesse', {x: 3, torse: 6, brasD1: 20, brasD2: 22, arme: 22, brasG1: 8}, {x: -6, torse: -8, tete: 5, brasD1: -8, brasD2: -8, arme: -16, brasG1: -14, jambeD1: 6, jambeG1: -6, jupe_large: .06}, {trainee: [.035, .09, .09, '255,240,196']}),
});
/* le colosse : un direct, puis l'autre poing */
const choc = (os, pt) => (ctx, t, ou) => {
  const k = (t - .065) / .17; if (k <= 0 || k >= 1) return;
  const {poly} = P.outils, [x0, y] = ou(os, pt, Math.min(t, .1)), x = x0 - 6, a = Math.min(1, (1 - k) * 1.8), r = 9 + 12 * VIF(k);
  const eclat = R => Array.from({length: 16}, (_, i) => { const g = .2 + i * Math.PI / 8, q = R * (i % 2 ? .48 : i % 4 ? .8 : 1); return [x + Math.cos(g) * q, y + Math.sin(g) * q]; });
  poly(ctx, eclat(r * 1.3), `rgba(255,178,74,${(a * .9).toFixed(3)})`); poly(ctx, eclat(r * .8), `rgba(255,250,225,${a.toFixed(3)})`);
};
const OSC = P.fiches.colosse.os;
Object.assign(M.colosse, {
  garde: garde('colosse', {k: 1.3}),
  coup: coup('colosse', {x: 5, torse: 9, tete: -4, brasD1: -30, brasD2: 16, brasG1: 8}, {x: -10, ey: .95, ex: 1.04, torse: -10, tete: 6, brasD1: 46, brasD2: -54, gros_brasD2: 1.22, brasG1: 8, jambeD1: 8, jambeG1: -10, ventre_large: .05}, {effet: choc('brasD2', OSC.arme.p)}),
  coup2: coup('colosse', {x: 2, torse: -6, brasG1: -26, brasD1: 6}, {x: -8, ey: .96, ex: 1.03, torse: 12, tete: -8, brasD1: 50, brasD2: -30, gros_brasD2: 1.16, brasG1: -14, jambeD1: 6, jambeG1: -8, ventre_large: .05}, {effet: choc('brasD2', OSC.arme.p)}),
});
/* la princesse des eaux : le trident pique, puis balaie */
const gouttes = (ctx, t, ou) => {
  const k = (t - .07) / .24; if (k <= 0 || k >= 1) return;
  const {rond} = P.outils, [x, y] = ou('arme', P.fiches['princesse-eaux'].lame[0], Math.min(t, .1));
  ctx.globalAlpha = Math.min(1, (1 - k) * 2);
  [[-26, -14, 2.6], [-20, 6, 2], [-30, -2, 2.2], [-12, -22, 1.9], [-14, 16, 1.7]].forEach(([vx, vy, r], i) => { const X = x + vx * VIF(k), Y = y + vy * VIF(k) + 16 * k * k; rond(ctx, X, Y, r * (1 - k * .4) * 1.4, i % 2 ? '#8fe6f4' : '#4cc4e4'); rond(ctx, X - .4, Y - .5, r * .5, '#eefcff'); });
  ctx.globalAlpha = 1;
};
const vague = {plus: (u, onde) => ({bonnet_onde: onde(.3) * 10})};
Object.assign(M['princesse-eaux'], {
  garde: garde('princesse-eaux', vague),
  coup: coup('princesse-eaux', {x: 5, torse: 7, tete: -4, brasD1: -34, brasD2: 26, arme: -2, brasG1: -8}, {x: -8, torse: -7, tete: 5, brasD1: 26, brasD2: -12, arme: -12, brasG1: -16, jambeD1: 7, jambeG1: -8, bonnet_onde: 10}, {effet: gouttes}),
  coup2: coup('princesse-eaux', {x: 3, torse: 6, brasD1: 24, brasD2: 10, arme: 12, brasG1: 6}, {x: -6, torse: -8, tete: 6, brasD1: 0, brasD2: -6, arme: -26, brasG1: -16, jambeD1: 6, jambeG1: -7, bonnet_onde: -10}, {trainee: [.035, .095, .1, '150,234,247'], effet: gouttes}),
});

/* ---------- Les gestes communs, calculés pour chacun ---------- */
for (const id of Object.keys(GARDE)) {
  const m = M[id], G = GARDE[id], TOU = m.touche;
  // touché : on part de la garde, on prend la pose du choc, on revient en garde
  m.recul = {duree: .46, pose(u) { const t = u * .46, k = t < .04 ? t / .04 : 1 - DOUX(borne((t - .24) / .22)); return melange(plus(G, {}), TOU.pose(Math.min(1, t * 1.25 / TOU.duree)), k); }};
  // le bond des compétences : accroupi, détente, en boule (le jeu s'occupe du déplacement et de la roulade)
  m.saut = {duree: .5, pose(u) {
    const v = {bouche: 'cri'};
    return cles([
      [0, plus(G, {})],
      [.1, plus(G, {ey: .84, ex: 1.09, torse: -4, jambeD1: 6, jambeD2: -10, jambeG1: -6, brasG1: 10, bouche: 'serree'}), VIF],
      [.18, plus(G, Object.assign({ey: 1.09, ex: .94, torse: 6, tete: -6, brasD1: 22, brasG1: -26, jambeD1: -22, jambeD2: 8, jambeG1: 20, jambeG2: -14}, v)), LANCE],
      [.32, plus(G, Object.assign({ey: .97, ex: 1.02, torse: 4, brasD1: 12, brasG1: -10, jambeD1: 26, jambeD2: -54, jambeG1: 40, jambeG2: -70}, v)), DOUX],
      [.5, plus(G, Object.assign({ey: .97, ex: 1.02, torse: 4, brasD1: 12, brasG1: -10, jambeD1: 26, jambeD2: -54, jambeG1: 40, jambeG2: -70}, v)), DOUX],
    ], u * .5);
  }};
  // la victoire : sa danse, tout content
  m.joie = {duree: m.danse.duree, boucle: true, pose(u) { return Object.assign(m.danse.pose(u), {yeux: 'rieurs', bouche: 'sourire'}); }};
}

/* ============================================================
   Les ennemis : mêmes noms de gestes que les héros. Les gobelins gardent leurs mouvements (persos/mouvements.js), le boss a les siens.
   ============================================================ */
for (const id of ['gobelin', 'gobelin-noir', 'gobelin-corne']) if (M[id]) Object.assign(M[id], {garde: M[id].danse, coup: M[id].attaque, recul: M[id].touche});
if (P.fiches['boss-gobelin']) M['boss-gobelin'] = {
  /* il respire fort : le ventre monte et descend, les bras balancent, un pied après l'autre */
  garde: {duree: 1.2, boucle: true, pose(u) {
    const onde = d => Math.sin(TAU * (u - d)), b = u * 2 % 1, bas = Math.pow((1 + Math.cos(TAU * b)) / 2, 1.3);
    return {x: onde(0) * 2, ey: 1 - .035 * bas, ex: 1 + .025 * bas, torse: -3 + onde(.05) * 3, tete: onde(.18) * 5, brasD1: 6 + onde(.1) * 7, brasD2: 6 + 5 * bas, brasG1: -6 + onde(.12) * 7, brasG2: -6 - 5 * bas,
      jambeD1: 6 - onde(0) * 3, jambeD2: -5, jambeG1: -6 - onde(0) * 3, jambeG2: 4, ventre_large: .05 * bas};
  }},
  /* touché : il se cabre, bras en l'air */
  recul: {duree: .5, pose(u) { const G = {torse: -3, brasD1: 6, brasD2: 8, brasG1: -6, brasG2: -8, jambeD1: 6, jambeD2: -5, jambeG1: -6, jambeG2: 4}; return cles([
    [0, G],
    [.06, {x: 6, ey: 1.03, ex: .98, torse: 10, tete: 9, brasD1: 42, brasD2: 26, brasG1: -40, brasG2: -24, jambeD1: 12, jambeD2: -6, jambeG1: 4, ventre_large: .1, yeux: 'serres', bouche: 'grimace'}, VIF],
    [.2, {x: 8, ey: 1.02, ex: .99, torse: 9, tete: 5, brasD1: 34, brasD2: 20, brasG1: -34, brasG2: -20, jambeD1: 13, jambeD2: -6, jambeG1: 5, yeux: 'serres', bouche: 'grimace'}, DOUX],
    [.5, G, DOUX]], u * .5); }},
  /* il lève les deux poings et les écrase par terre */
  coup: {duree: 1.1, impact: .5, pose(u) { const G = {torse: -3, brasD1: 6, brasD2: 8, brasG1: -6, brasG2: -8, jambeD1: 6, jambeD2: -5, jambeG1: -6, jambeG2: 4}; return cles([
    [0, G],
    [.3, {x: 8, ey: 1.05, ex: .97, torse: 11, tete: 8, brasD1: 118, brasD2: 34, brasG1: -112, brasG2: -30, jambeD1: 14, jambeD2: -8, jambeG1: 6, yeux: 'concentres', bouche: 'cri'}, DOUX],
    [.4, {x: 9, ey: 1.06, ex: .97, torse: 13, tete: 10, brasD1: 124, brasD2: 38, brasG1: -118, brasG2: -34, jambeD1: 15, jambeD2: -8, jambeG1: 7, yeux: 'concentres', bouche: 'cri'}, DOUX],
    [.5, {x: -13, ey: .88, ex: 1.08, torse: -17, tete: -4, brasD1: 30, brasD2: 6, brasG1: 26, brasG2: 20, jambeD1: 18, jambeD2: -20, jambeG1: -26, jambeG2: -4, ventre_large: .16, yeux: 'concentres', bouche: 'cri'}, LANCE],
    [.75, {x: -13, ey: .94, ex: 1.04, torse: -15, tete: -2, brasD1: 27, brasD2: 6, brasG1: 23, brasG2: 18, jambeD1: 17, jambeD2: -19, jambeG1: -25, jambeG2: -4, bouche: 'serree'}, VIF],
    [1.1, G, DOUX]], u * 1.1); }},
  /* il se gonfle, puis souffle un nuage empoisonné (le nuage est peint par le jeu) */
  souffle: {duree: 2, impact: .9, pose(u) { const G = {torse: -3, brasD1: 6, brasD2: 8, brasG1: -6, brasG2: -8, jambeD1: 6, jambeD2: -5, jambeG1: -6, jambeG2: 4}, t = u * 2, tr = t > .95 && t < 1.6 ? Math.sin(t * 60) * .8 : 0; return cles([
    [0, G],
    [.75, {x: 9, ey: 1.09, ex: 1.05, torse: 12, tete: 13, brasD1: 40, brasD2: 40, brasG1: -36, brasG2: -38, jambeD1: 14, jambeD2: -7, jambeG1: 5, ventre_large: .2, yeux: 'fermes', bouche: 'serree'}, DOUX],
    [.95, {x: -9, ey: .95, ex: 1.03, torse: -13 + tr, tete: -9, brasD1: 34, brasD2: -8, brasG1: -40, brasG2: -6, jambeD1: 14, jambeD2: -16, jambeG1: -20, jambeG2: -2, ventre_large: -.06, yeux: 'concentres', bouche: 'cri'}, LANCE],
    [1.6, {x: -9, ey: .96, ex: 1.02, torse: -13 + tr, tete: -9 + tr, brasD1: 32, brasD2: -8, brasG1: -38, brasG2: -6, jambeD1: 14, jambeD2: -16, jambeG1: -20, jambeG2: -2, ventre_large: -.08, yeux: 'concentres', bouche: 'cri'}, DOUX],
    [2, G, DOUX]], t); }},
  /* il arrive (et repart) d'un pas lourd */
  marche: {duree: .9, boucle: true, pose(u) {
    const a = Math.sin(TAU * u), pas = v => Math.max(0, v);
    return {ey: 1 - .05 * Math.pow(Math.abs(Math.cos(TAU * u)), 4), torse: -4 + a * 5, tete: -a * 5, jambeD1: a * 24, jambeD2: -pas(Math.sin(TAU * (u - .2))) * 30, jambeG1: -a * 24, jambeG2: -pas(Math.sin(TAU * (u + .3))) * 30,
      brasD1: 8 - a * 14, brasD2: 10, brasG1: -8 - a * 14, brasG2: -10, ventre_large: .04 * Math.abs(Math.cos(TAU * u))};
  }},
  /* vaincu : il chancelle, moulinet des bras, puis s'écroule en arrière (la fumée est peinte par le jeu) */
  mort: {duree: 1.7, pose(u) { const l = {libre: true}; return cles([
    [0, Object.assign({x: 0}, l)],
    [.08, Object.assign({x: 8, ey: 1.04, torse: 13, tete: 13, brasD1: 60, brasD2: 30, brasG1: -58, brasG2: -30, jambeD1: 14, jambeG1: 8, ventre_large: .14, yeux: 'serres', bouche: 'cri'}, l), VIF],
    [.42, Object.assign({x: 0, ey: .97, torse: -12, tete: -10, brasD1: 96, brasD2: 20, brasG1: -20, brasG2: -40, jambeD1: 16, jambeD2: -14, jambeG1: -18, yeux: 'croix', bouche: 'cri'}, l), DOUX],
    [.76, Object.assign({x: 7, ey: .98, torse: 11, tete: 12, brasD1: 20, brasD2: 40, brasG1: -98, brasG2: -20, jambeD1: 14, jambeG1: 4, yeux: 'croix', bouche: 'cri'}, l), DOUX],
    [1, Object.assign({x: 10, ey: 1.02, torse: 6, tete: 10, brasD1: 110, brasD2: 20, brasG1: -110, brasG2: -20, jambeD1: 10, jambeG1: 4, yeux: 'croix', bouche: 'cri'}, l), DOUX],
    [1.3, Object.assign({x: 20, y: 17, ey: .86, ex: 1.1, torse: 8, tete: -8, brasD1: 34, brasD2: -6, brasG1: -34, brasG2: 6, jambeD1: 74, jambeD2: 6, jambeG1: 62, jambeG2: 10, ventre_large: .22, yeux: 'croix', bouche: 'grimace'}, l), LANCE],
    [1.45, Object.assign({x: 20, y: 14, ey: 1, ex: 1, torse: 6, tete: 5, brasD1: 40, brasD2: -4, brasG1: -40, brasG2: 4, jambeD1: 74, jambeD2: 6, jambeG1: 62, jambeG2: 10, yeux: 'croix', bouche: 'grimace'}, l), DOUX],
    [1.7, Object.assign({x: 20, y: 17, ey: .96, ex: 1.03, torse: 7, tete: -4, brasD1: 34, brasD2: -6, brasG1: -34, brasG2: 6, jambeD1: 74, jambeD2: 6, jambeG1: 62, jambeG2: 10, yeux: 'croix', bouche: 'grimace'}, l), DOUX]], u * 1.7); }},
};
})();
