/* ============================================================
   Expressions et mouvements des personnages (atelier seulement pour l'instant : le jeu ne charge pas ce fichier).
   - P.expressions : les autres yeux et bouches, posés sur le visage commun de persos/poupee.js.
   - P.mouvements[id] : les mouvements propres à chaque personnage, {nom: {duree, boucle, impact (l'instant où le coup porte), pose(u, t)}}.
   - P.mouvement(id, nom, t) : la pose à l'instant t, avec les pièces souples (bonnet, mèches, jupe) qui suivent toutes seules.
   Un mouvement s'écrit en poses-clés ; pieds au sol, ombres et souplesse sont calculés.
   ============================================================ */
(function () {
'use strict';
const P = window.Poupee, Z = P.Z, rad = Math.PI / 180;

/* ---------- Expressions ---------- */
const OEIL = [-15.6, 5.2];   // le centre des deux yeux (voir poupee.js), hauteur -60.4
P.expressions = f => {
  const yeux = f.yeux || '#2a4a6b', trait = f.trait || P.fonce(yeux, .5), [rx, ry] = f.yeuxTaille || [3.15, 3.95];
  const capuche = f.cheveux && f.cheveux.modele === 'capuche', c = [];   // princesse des eaux : ses yeux passent par-dessus son masque
  const oeil = (nom, dessin) => c.push({os: 'tete', z: capuche ? Z.cheveux + .2 : Z.visage, si: {yeux: nom}, dessin});
  const bouche = (nom, dessin) => c.push({os: 'tete', z: Z.visage, si: {bouche: nom}, dessin});
  // concentré : les mêmes yeux, coupés en biais par la paupière (penchée vers le nez)
  oeil('concentres', p => OEIL.forEach((x, i) => {
    const s = i ? -1 : 1, g = -61.9 - s * 1.7, d = -61.9 + s * 1.7;   // hauteur de la paupière à gauche et à droite de l'œil
    p.dans(`M ${x - 6},${g - s * .8} L ${x + 6},${d + s * .8} L ${x + 6},-50 L ${x - 6},-50 Z`, () =>
      p.forme(P.ell(x, -60.4, rx, ry), p.degrade(0, -64.3, 0, -56.4, yeux, yeux, P.fonce(yeux, .8)), {taille: 0}));
    p.trait(`M ${x - 3.9},${g} L ${x + 3.9},${d}`, trait, 1.5);
  }));
  oeil('rieurs', p => OEIL.forEach(x => p.trait(`M ${x - 3.2},-58.7 Q ${x},-64.4 ${x + 3.2},-58.7`, trait, 1.35)));   // content : ^ ^
  oeil('serres', p => OEIL.forEach((x, i) => { const s = i ? -1 : 1;                                                   // touché : > <
    p.trait(`M ${x - 2.7 * s},-63.4 L ${x + 2.5 * s},-60.3 L ${x - 2.7 * s},-57.4`, trait, 1.35); }));
  if (f.bouche === 'levres') {   // colosse de roc : une bouche aussi large que ses lèvres, avec de bonnes grosses dents
    const grande = (p, d, dents) => { p.forme(d, '#5a2417', {taille: 0}); p.dans(d, () => dents.forEach(e => p.forme(e, '#f4ecd8', {taille: 'p', force: .5}))); p.trait(d, P.fonce(f.peau, .62), .9); };
    bouche('sourire', p => grande(p, 'M -18.6,-52.4 Q -3,-49.6 13,-52.9 C 11.6,-46.8 5,-44.4 -3,-44.4 C -11,-44.4 -17.2,-46.8 -18.6,-52.4 Z', ['M -22,-56 L 16,-56 L 16,-49.4 Q -3,-46.8 -22,-48.9 Z']));
    bouche('cri', p => grande(p, 'M -17.6,-52 Q -3,-54.6 12,-52.4 C 13,-47 6,-43.6 -3,-43.6 C -12,-43.6 -18.6,-47 -17.6,-52 Z', ['M -20,-56 L 15,-56 L 15,-50.6 Q -3,-51.6 -20,-50.2 Z']));
    bouche('grimace', p => grande(p, 'M -16.8,-45.6 C -16.6,-50.6 -10,-52.6 -3,-52.6 C 4.6,-52.6 11,-50.8 11.4,-46 Q -3,-48.4 -16.8,-45.6 Z', ['M -14.6,-52 L -8.2,-54 L -8.2,-45 L -14.6,-45 Z', 'M -7.6,-54 L -1,-54 L -1,-45 L -7.6,-45 Z', 'M -.4,-54 L 5.8,-54 L 5.8,-45 L -.4,-45 Z', 'M 6.4,-54 L 12,-52 L 12,-45 L 6.4,-45 Z']));
    bouche('serree', p => { p.forme('M -17.4,-48.6 Q -3,-52 11.8,-49.2 Q 8,-45.6 -3,-45.6 Q -13.6,-45.6 -17.4,-48.6 Z', f.levres, {taille: 'm', force: 1.1}); p.trait('M -18.4,-48 Q -3,-52.6 12.8,-48.6', '#3e2810', 1.1); });
    return c;
  }
  // bouches ouvertes : le fond sombre, la langue en bas
  const ouverte = (p, d, ly) => { p.forme(d, '#8d2340', {taille: 0}); p.dans(d, () => p.forme(P.ell(-3.6, ly, 4, 2.4), '#f0709a', {taille: 0})); };
  bouche('sourire', p => ouverte(p, 'M -9.2,-50.9 Q -3.8,-49.5 1.9,-50.7 C 1.7,-47 -.8,-45 -3.6,-45 C -6.6,-45 -8.9,-47.2 -9.2,-50.9 Z', -44.9));
  bouche('cri', p => ouverte(p, 'M -7.8,-50.4 C -6.6,-52 -1.2,-52.2 .6,-50.6 C 1.9,-48 .6,-44.4 -3.4,-44.4 C -7.6,-44.4 -9,-47.8 -7.8,-50.4 Z', -44.2));
  bouche('grimace', p => ouverte(p, 'M -8.6,-46 C -8.4,-49.6 -6,-50.9 -3.6,-50.9 C -1,-50.9 1.2,-49.7 1.6,-46.2 Q -3.4,-47.7 -8.6,-46 Z', -46));
  bouche('serree', p => p.trait('M -7.6,-47.9 Q -3.8,-49.7 .2,-48.1', '#c23c78', 1.15));
  return c;
};

/* ---------- Outils pour écrire un mouvement ---------- */
const TAU = Math.PI * 2, borne = v => Math.max(0, Math.min(1, v));
const DOUX = k => k * k * (3 - 2 * k), VIF = k => 1 - Math.pow(1 - k, 3), LANCE = k => k * k;   // doux, départ sec, élan
/* poses-clés : [[instant (s), pose, façon d'arriver], …]. Les nombres glissent d'une clé à l'autre ; le visage change d'un coup, dès qu'on part vers la clé suivante. */
function cles(liste, t) {
  let i = 0; while (i < liste.length - 2 && t >= liste[i + 1][0]) i++;
  const [ta, a] = liste[i], [tb, b, f] = liste[i + 1], k = (f || DOUX)(borne((t - ta) / (tb - ta))), o = {};
  for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const de = c === 'ex' || c === 'ey' || c.startsWith('gros_') ? 1 : 0, va = a[c], vb = b[c];
    if (typeof (va === undefined ? vb : va) === 'number') o[c] = (va === undefined ? de : va) * (1 - k) + (vb === undefined ? de : vb) * k;
    else { const v = k > 0 ? vb : va; if (v !== undefined) o[c] = v; }
  }
  return o;
}
/* le corps se décale de dx, les pieds restent où ils sont */
const planter = dx => { const a = Math.asin(dx / 21) / rad; return {x: dx, jambeD1: a, jambeG1: a}; };
/* pieds au sol : on remonte ou on descend le corps pour que la semelle la plus basse touche le sol ; `y` ne sert plus qu'à sauter (négatif = en l'air) */
function auSol(pose, os) {
  const m = P.matrices(Object.assign({}, pose, {y: 0}), os); let bas = -99;
  for (const j of ['jambeD2', 'jambeG2']) for (const dx of [-7.4, 3.4]) { const q = m[j], x = os[j].p[0] + dx; bas = Math.max(bas, q[1] * x + q[5]); }
  pose.y = (pose.y || 0) - bas; return pose;
}
const poser = (id, m, u, t) => { const p = P.pose(m.pose(u, t)); return p.libre ? p : auSol(p, P.osDe(P.fiches[id])); };   // `libre` : il ne tient pas sur ses pieds (il tombe)

/* ---------- Souplesse : ce qui pend suit le mouvement tout seul (un pendule accroché à la tête ou à la taille) ---------- */
const PENDULES = {   // point d'accroche, souplesse (g), frein, ampleur, angle maximum
  bonnet: {os: 'tete', p: [31, -74], g: 150, frein: 7, k: 1.5, max: 46},
  meches: {os: 'tete', p: [0, -66], g: 420, frein: 14, k: .5, max: 9},
  jupe:   {os: 'torse', p: [0, -24], g: 480, frein: 15, k: .8, max: 16},
};
// ce qui pend chez les autres : mêmes noms, autres poids (cheveux longs, robe, gros ventre, queue de poisson)
P.pendules = {
  princesse: {bonnet: {os: 'tete', p: [0, -66], g: 190, frein: 6, k: 1.15, max: 30}, meches: {os: 'tete', p: [0, -66], g: 330, frein: 11, k: .6, max: 11},
              jupe: {os: 'torse', p: [0, -26], g: 260, frein: 8, k: .9, max: 20}},
  colosse: {ventre: {os: 'torse', p: [0, -30], g: 700, frein: 9, k: 1.2, max: 12}},
  'princesse-eaux': {bonnet: {os: 'tete', p: [26, -72], g: 120, frein: 5, k: 1.2, max: 40}, meches: {os: 'tete', p: [0, -62], g: 300, frein: 9, k: .6, max: 12},
                     jupe: {os: 'torse', p: [0, -23], g: 380, frein: 10, k: 1.2, max: 24}},
  // le gobelin : le pagne et le collier pendent ; les oreilles sont à plat (`cote` : -1 à gauche, 1 à droite), elles battent quand la tête monte ou descend
  gobelin: {jupe: {os: 'torse', p: [0, -19], g: 300, frein: 9, k: 1, max: 24}, collier: {os: 'torse', p: [-4, -45], g: 260, frein: 6, k: .9, max: 26},
            oreilleD: {os: 'tete', p: [-24.6, -62], cote: -1, g: 520, frein: 9, k: 1, max: 34}, oreilleG: {os: 'tete', p: [20.4, -62], cote: 1, g: 470, frein: 8, k: 1, max: 34}},
};
const PAS = 1 / 240, IMAGES_S = 120;
function souplesse(id, m) {
  const os = P.osDe(P.fiches[id]), n = Math.round(m.duree / PAS), tours = m.boucle ? 4 : 1, table = {}, pendules = P.pendules[id] || PENDULES;
  const ou = (o, u) => {   // position du point d'accroche et angle de l'os
    const q = P.matrices(poser(id, m, u, u * m.duree), os)[o.os], [x, y] = o.p;
    return [q[0] * x + q[2] * y + q[4], q[1] * x + q[3] * y + q[5], Math.atan2(q[1], q[0])];
  };
  for (const nom in pendules) {
    const o = pendules[nom], pts = [], v = [];
    for (let i = 0; i <= n; i++) pts.push(ou(o, m.boucle ? (i % n) / n : i / n));
    const en = i => m.boucle ? pts[(i % n + n) % n] : pts[Math.max(0, Math.min(n, i))];
    let a = 0, w = 0;   // a = angle du pendule dans le monde
    for (let i = 0; i < n * tours; i++) {
      const D = 3, h = D * PAS, [x0, y0] = en(i - D), [x1, y1, r] = en(i), [x2, y2] = en(i + D);
      const ax = (x2 - 2 * x1 + x0) / (h * h), ay = (y2 - 2 * y1 + y0) / (h * h), L = 26;
      // l'accroche part à gauche (ax < 0) : ce qui pend reste en arrière, à droite (angle négatif)
      if (o.cote) {   // une oreille : un ressort qui la ramène à plat ; la tête monte (ay < 0), la pointe reste en bas
        w += (-o.g * (a - r) - o.cote * ay / L - o.frein * w) * PAS; a += w * PAS;
      } else {
      w += (-(o.g + Math.max(-o.g * .7, ay / L)) * Math.sin(a) + ax / L * Math.cos(a) - o.frein * w) * PAS; a += w * PAS; }
      if (i >= n * (tours - 1)) v.push(Math.max(-o.max, Math.min(o.max, (a - r) / rad * o.k)));
    }
    const N = Math.max(2, Math.round(m.duree * IMAGES_S)); table[nom] = [];
    for (let i = 0; i <= N; i++) table[nom].push(v[Math.min(v.length - 1, Math.round(i / N * n)) % v.length] * (m.boucle ? 1 : 1 - DOUX(borne((i / N - .7) / .3))));   // un mouvement seul finit au repos
  }
  return table;
}
P.mouvements = {};
P.mouvement = (id, nom, t) => {
  const m = P.mouvements[id][nom], u = m.boucle ? (t / m.duree % 1 + 1) % 1 : borne(t / m.duree);
  if (!m.table) m.table = souplesse(id, m);
  const pose = poser(id, m, u, t), i = u * (Object.values(m.table)[0].length - 1), a = Math.floor(i), k = i - a;
  for (const c in m.table) if (pose[c] === undefined) { const v = m.table[c]; pose[c] = v[a] * (1 - k) + v[Math.min(v.length - 1, a + 1)] * k; }
  return pose;
};
/* Les effets d'un mouvement, peints derrière le personnage : `effet` (éclat, impact, gouttes, propre au mouvement) et
   `trainee: [début, fin, durée, couleur, sens]`, la surface balayée par la lame pendant les derniers instants, qui s'efface
   (sens : -1 = la lame tourne vers la gauche, comme le héros ; 1 = dans l'autre sens). */
P.devant = (ctx, poupee, id, nom, t, x, y, taille) => {   // ce qui passe par-dessus le personnage (`devant` : la fumée d'un monstre vaincu)
  const m = P.mouvements[id][nom]; if (!m.devant) return;
  const k = taille / 100 * (P.fiches[id].taille || 1); ctx.save(); ctx.translate(x, y); ctx.scale(k, k); m.devant(ctx, t); ctx.restore();
};
P.trainee = (ctx, poupee, id, nom, t, x, y, taille) => {
  const m = P.mouvements[id][nom], f = P.fiches[id];
  if (m.effet) {
    const k = taille / 100 * (f.taille || 1);
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);   // en unités de la poupée ; ou(os, point, t) = où se trouve ce point du corps à l'instant t
    m.effet(ctx, t, (os, [px, py], quand = t) => { const q = P.matrices(P.mouvement(id, nom, quand), poupee.os)[os]; return [q[0] * px + q[2] * py + q[4], q[1] * px + q[3] * py + q[5]]; });
    ctx.restore();
  }
  if (!m.trainee || !f.lame) return;
  const [de, a, reste, teinte = '238,249,255', sens = -1] = m.trainee; if (t <= de || t >= a + reste) return;
  const k = taille / 100 * (f.taille || 1), N = 48, fin = Math.min(t, a), debut = Math.max(de, t - reste), dehors = [], dedans = [];
  if (fin <= debut) return;
  let cx = 0, cy = 0;   // le centre du geste : la main, en moyenne
  for (let i = 0; i <= N; i++) {
    const q = P.matrices(P.mouvement(id, nom, debut + (fin - debut) * i / N), poupee.os).arme, r = i / N * .8;
    const en = ([px, py]) => [x + (q[0] * px + q[2] * py + q[4]) * k, y + (q[1] * px + q[3] * py + q[5]) * k];
    const [ax, ay] = en(f.lame[0]), [bx, by] = en(f.lame[1]), [mx, my] = en(P.OS.arme.p);
    dehors.push([ax, ay]); dedans.unshift([ax + (bx - ax) * r, ay + (by - ay) * r]); cx += mx / (N + 1); cy += my / (N + 1);
  }
  // un croissant, très clair contre la lame et qui s'efface en remontant vers le début du geste
  const angle = ([X, Y]) => Math.atan2((Y - cy) * -sens, X - cx), a1 = angle(dehors[N]), tour = (((angle(dehors[0]) - a1) % TAU) + TAU) % TAU, marge = .6;
  const gr = ctx.createConicGradient(a1 - marge, cx, cy * -sens), force = .9 * borne((a + reste - t) / reste * 1.6), c = v => `rgba(${teinte},${(v * force).toFixed(3)})`;
  gr.addColorStop(0, c(1)); gr.addColorStop(marge / TAU, c(1)); gr.addColorStop((marge + tour * .5) / TAU, c(.42)); gr.addColorStop(Math.min(1, (marge + tour) / TAU), c(0)); gr.addColorStop(1, c(0));
  ctx.save(); ctx.scale(1, -sens); ctx.fillStyle = gr; ctx.beginPath();   // l'autre sens = la même chose vue dans un miroir
  [...dehors, ...dedans].forEach(([X, Y], i) => i ? ctx.lineTo(X, Y * -sens) : ctx.moveTo(X, Y * -sens));
  ctx.closePath(); ctx.fill();
  ctx.restore();
};

/* ============================================================
   Le héros
   ============================================================ */
P.fiches['heros-vert'].lame = [[-43, -92], [-27.5, -49]];   // la pointe et le bas de la lame, en pose de repos
P.mouvements['heros-vert'] = {
  /* Danse : 4 temps. Il s'enfonce sur chaque temps, passe d'un pied sur l'autre, et saute de joie sur le quatrième. */
  danse: {duree: 2, boucle: true, pose(u) {
    const temps = u * 4, n = Math.floor(temps), b = temps - n;              // b = 0 sur le temps
    const air = Math.sin(Math.PI * b), appui = 1 - Math.pow(air, .8);       // appui = 1 sur le temps
    const cote = k => k % 2 ? -1 : 1, w = cote(n) + (cote(n + 1) - cote(n)) * DOUX(borne((b - .15) / .85));
    const saut = n === 2 ? 0 : n === 3 ? 1 : 0, haut = saut * Math.sin(Math.PI * borne((b - .06) / .88));
    const leve = (v) => Math.max(0, v) * air;
    return Object.assign(planter(w * 4.2 * (1 - saut * .6)), {
      y: -10 * haut, ey: 1 - .08 * appui + .035 * air + .03 * haut, ex: 1 + .055 * appui - .02 * air,
      torse: -w * 8, tete: w * 13 + 1.5 * air,
      brasD1: 10 + w * 18 + haut * 34, brasD2: 4 + appui * 9 + haut * 10, arme: -w * 10 - appui * 9 - haut * 62,
      brasG1: w * 17 - haut * 26 - 5, brasG2: -appui * 8, bouclier: -w * 7 + haut * 12,
      jambeD2: -leve(w) * 34 - haut * 26, jambeG2: -leve(-w) * 34 - haut * 34,
      yeux: saut && b > .1 ? 'rieurs' : 'ouverts', bouche: saut && b > .1 ? 'sourire' : 'normale',
    });
  }},
  /* Attaque : élan court (l'épée passe derrière la tête, le visage reste visible), grand pas en avant, coup, retour. */
  attaque: {duree: .62, impact: .2, trainee: [.13, .21, .13], pose(u) {
    const t = u * .62, o = cles([
      [0,    {}],
      [.09,  {x: 6, ey: .92, ex: 1.06, torse: 12, tete: -5, brasD1: 74, brasD2: 34, arme: -58, brasG1: -14, bouclier: 6, jambeD1: 14, jambeG1: 14, yeux: 'concentres', bouche: 'serree'}, VIF],
      [.13,  {x: -5, y: -4, ey: 1.07, ex: .95, torse: 5, tete: -2, brasD1: 84, brasD2: 34, arme: -66, brasG1: 6, jambeD1: 34, jambeD2: -20, jambeG1: -14, yeux: 'concentres', bouche: 'cri'}, LANCE],
      [.2,   {x: -29, ey: .93, ex: 1.06, torse: -16, tete: 9, brasD1: 10, brasD2: 4, arme: -78, brasG1: 32, brasG2: 10, bouclier: -8, jambeD1: 37, jambeD2: -36, jambeG1: -38, jambeG2: -18, yeux: 'concentres', bouche: 'cri'}, x => x],
      [.35,  {x: -31, ey: .96, ex: 1.03, torse: -13, tete: 8, brasD1: 5, brasD2: 0, arme: -78, brasG1: 25, brasG2: 8, bouclier: -6, jambeD1: 36, jambeD2: -35, jambeG1: -37, jambeG2: -18, yeux: 'concentres', bouche: 'cri'}, VIF],
      [.47,  {x: -12, y: -7, ey: 1.04, ex: .97, torse: 2, brasD1: 12, arme: -26, brasG1: 4, jambeD1: 8, jambeD2: -34, jambeG1: 6, jambeG2: -28, yeux: 'concentres', bouche: 'normale'}, DOUX],
      [.55,  {ey: .94, ex: 1.04, torse: 2, arme: 3}, LANCE],
      [.62,  {}],
    ], t);
    if (t > 0 && t < .155) o.plans = {arme: 3, mainD: 22};   // l'épée et la main derrière la tête, jusqu'à ce que la lame soit passée
    return o;
  }},
  /* Touché : projeté en arrière, yeux serrés, puis il se reprend. L'épée reste écartée du visage. */
  touche: {duree: .7, pose(u) {
    return cles([
      [0,   {}],
      [.05, {x: 5, ey: .9, ex: 1.07, torse: 12, tete: 12, brasD1: -8, brasG1: -34, bouclier: 14, arme: -30, jambeD1: 14, jambeG1: 14, yeux: 'serres', bouche: 'grimace'}, VIF],
      [.15, {x: 16, y: -7, ey: 1.05, ex: .96, torse: 17, tete: 9, brasD1: 24, brasD2: 10, brasG1: -44, bouclier: 12, arme: -76, jambeD1: 26, jambeD2: -8, jambeG1: 6, jambeG2: -22, yeux: 'serres', bouche: 'grimace'}, VIF],
      [.25, {x: 18, ey: .89, ex: 1.07, torse: 7, tete: -9, brasD1: 4, brasG1: -10, arme: -26, jambeD1: 16, jambeG1: -8, yeux: 'serres', bouche: 'grimace'}, LANCE],
      [.44, {x: 16, ey: .95, ex: 1.03, torse: 5, tete: -11, brasD1: 3, brasG1: -6, arme: -10, jambeD1: 13, jambeG1: -6, yeux: 'serres', bouche: 'grimace'}, DOUX],
      [.7,  {}, DOUX],
    ], u * .7);
  }},
};
/* ---------- Petites formes pour les effets (unités de la poupée) ---------- */
const poly = (ctx, pts, c) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); };
const rond = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.fill(); };
const etoile4 = (ctx, x, y, r, c) => poly(ctx, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + Math.cos(i * Math.PI / 4) * r * (i % 2 ? .24 : 1), y + Math.sin(i * Math.PI / 4) * r * (i % 2 ? .24 : 1)]), c);
const passage = (t, de, a) => borne((t - de) / (a - de));   // 0 au début, 1 à la fin

/* ============================================================
   La princesse : légère, sur la pointe des pieds, tout en élégance
   ============================================================ */
P.fiches.princesse.lame = [[-39.2, -72], [-23.8, -37.3]];
P.mouvements.princesse = {
  /* Danse : elle se balance comme sur une valse, monte sur la pointe des pieds sur chaque temps, et fait la révérence au quatrième. */
  danse: {duree: 2, boucle: true, pose(u) {
    const temps = u * 4, b = temps % 1, onde = d => Math.sin(TAU * (u * 2 - d)), leve = (1 + Math.cos(TAU * b)) / 2;
    const c = temps > 3 ? Math.pow(Math.sin(Math.PI * b), 2) : 0, v = 1 - c;   // c = la révérence
    return Object.assign(planter(onde(0) * 4.8 * v), {
      ey: .985 + .05 * leve * v - .1 * c, ex: 1.008 - .022 * leve * v + .03 * c,
      torse: -onde(.06) * 8.5 * v - 7 * c, tete: onde(.14) * 13 * v - 9 * c,
      brasD1: 12 + onde(.1) * 12 * v + 26 * c, brasD2: 4 + 8 * leve * v, arme: -14 - onde(.1) * 10 * v - 44 * c,
      brasG1: -26 + onde(.12) * 16 * v - 20 * c, brasG2: -14 + onde(.22) * 14 * v - 16 * c,
      jupe_large: .26 * c + .03 * (1 - leve),
      yeux: c > .12 ? 'rieurs' : 'ouverts', bouche: c > .12 ? 'sourire' : 'normale',
    });
  }},
  /* Attaque : une estocade. Elle ramène sa rapière contre elle, bondit et pique droit devant ; un éclat de lumière part de la pointe. */
  attaque: {duree: .62, impact: .19, pose(u) {
    return cles([
      [0,    {}],
      [.09,  {x: 7, ey: .93, ex: 1.04, torse: 9, tete: -7, brasD1: -42, brasD2: 76, arme: -112, brasG1: -30, brasG2: -20, jambeD1: 10, jambeG1: 10, yeux: 'concentres', bouche: 'serree'}, VIF],
      [.17,  {x: -26, y: -5, ey: .96, ex: 1.07, torse: -13, tete: 9, brasD1: 62, brasD2: -22, arme: -94, brasG1: -62, brasG2: -26, jambeD1: 30, jambeD2: -26, jambeG1: -24, jambeG2: -14, jupe_large: .12, gros_arme: 1.08, yeux: 'concentres', bouche: 'cri'}, LANCE],
      [.24,  {x: -32, ey: .95, ex: 1.05, torse: -13, tete: 9, brasD1: 62, brasD2: -22, arme: -93, brasG1: -66, brasG2: -30, jambeD1: 34, jambeD2: -32, jambeG1: -28, jambeG2: -16, jupe_large: .16, yeux: 'concentres', bouche: 'cri'}, VIF],
      [.36,  {x: -33, ey: .97, ex: 1.03, torse: -11, tete: 8, brasD1: 58, brasD2: -20, arme: -93, brasG1: -58, brasG2: -24, jambeD1: 33, jambeD2: -31, jambeG1: -27, jambeG2: -16, jupe_large: .14, yeux: 'concentres', bouche: 'cri'}, DOUX],
      [.49,  {x: -12, y: -9, ey: 1.04, ex: .97, torse: 3, tete: -2, brasD1: 22, brasD2: 4, arme: -36, brasG1: -34, brasG2: -12, jambeD1: 6, jambeD2: -18, jambeG1: 6, jambeG2: -24}, DOUX],
      [.57,  {ey: .95, ex: 1.03, brasG1: -8, arme: 2, jupe_large: .08}, LANCE],
      [.62,  {}],
    ], u * .62);
  }, effet(ctx, t, ou) {
    const k = passage(t, .14, .38); if (k <= 0 || k >= 1) return;
    const [px, py] = ou('arme', P.fiches.princesse.lame[0], Math.min(t, .24)), [mx, my] = ou('arme', P.fiches.princesse.lame[1], Math.min(t, .24));
    const l = Math.hypot(px - mx, py - my), vx = (px - mx) / l, vy = (py - my) / l, a = Math.min(1, (1 - k) * 1.7), w = 4.6 * (1 - k), av = 10 + 22 * VIF(k);
    const p = (d, n) => [px + vx * d - vy * n, py + vy * d + vx * n];
    poly(ctx, [p(-l * 1.1, 0), p(-4, w), p(av, 0), p(-4, -w)], `rgba(255,226,140,${(.55 * a).toFixed(3)})`);
    poly(ctx, [p(-l * .8, 0), p(-3, w * .5), p(av * .8, 0), p(-3, -w * .5)], `rgba(255,255,255,${(.9 * a).toFixed(3)})`);
    etoile4(ctx, ...p(2, 0), 15 * Math.sin(Math.PI * Math.pow(k, .55)), `rgba(255,252,232,${a.toFixed(3)})`);
    [[8, -13, 4.2], [16, 10, 3.4], [-6, 14, 3], [20, -5, 2.6]].forEach(([d, n, r]) => etoile4(ctx, ...p(d * (.4 + k), n * (.5 + .7 * k)), r * Math.sin(Math.PI * k), `rgba(255,220,120,${a.toFixed(3)})`));
  }},
  /* Touchée : elle s'envole en arrière, cheveux et robe devant elle. */
  touche: {duree: .7, pose(u) {
    return cles([
      [0,   {}],
      [.05, {x: 6, ey: .92, ex: 1.05, torse: 13, tete: 11, brasD1: 6, arme: -34, brasG1: -46, brasG2: -20, jambeD1: 14, jambeG1: 14, yeux: 'serres', bouche: 'grimace'}, VIF],
      [.18, {x: 20, y: -10, ey: 1.05, ex: .96, torse: 17, tete: 8, brasD1: 34, brasD2: 10, arme: -82, brasG1: -76, brasG2: -34, jambeD1: 24, jambeG1: 12, jambeG2: -16, yeux: 'serres', bouche: 'grimace'}, VIF],
      [.31, {x: 23, ey: .91, ex: 1.05, torse: 6, tete: -10, brasD1: 6, arme: -30, brasG1: -26, jambeD1: 14, jambeG1: 4, jupe_large: .16, yeux: 'serres', bouche: 'grimace'}, LANCE],
      [.46, {x: 19, ey: .97, ex: 1.02, torse: 4, tete: -10, brasD1: 4, arme: -12, brasG1: -16, jambeD1: 10, jambeG1: 2, yeux: 'serres', bouche: 'grimace'}, DOUX],
      [.7,  {}, DOUX],
    ], u * .7);
  }},
};

/* ============================================================
   Le colosse de roc : lourd, solide, il cogne avec son poing
   ============================================================ */
P.mouvements.colosse = {
  /* Danse : il piétine, un gros pied après l'autre, le ventre rebondit ; au quatrième temps il montre ses muscles. */
  danse: {duree: 2, boucle: true, pose(u) {
    const temps = u * 4, n = Math.floor(temps), b = temps - n, choc = Math.max(Math.pow(1 - borne(b / .55), 2), DOUX(borne((b - .9) / .1))), cote = n % 2 ? 1 : -1;
    const f = n === 3 ? DOUX(borne(b / .28)) * (1 - DOUX(borne((b - .66) / .34))) : 0, v = 1 - f;   // f = il montre ses muscles
    const pas = Math.sin(Math.PI * borne((b - .22) / .78)) * v, G = Math.max(0, cote) * pas, D = Math.max(0, -cote) * pas;   // le pied qui se lève avant de retomber sur le temps
    return Object.assign(planter((D - G) * 4.4), {
      ey: 1 - .07 * choc + .02 * pas + .03 * f, ex: 1 + .05 * choc - .01 * pas,
      torse: (D - G) * 7, tete: (G - D) * 6 + 3 * choc - 3 * f,
      jambeD1: (G - D) * -12 + D * 40, jambeD2: -D * 30, jambeG1: (G - D) * -12 + G * 16, jambeG2: -G * 44,
      brasD1: 6 + D * 24 + 4 * choc + 46 * f, brasD2: 10 + D * 16 + 118 * f, brasG1: -6 - G * 24 - 4 * choc - 46 * f, brasG2: -10 - G * 16 - 118 * f,
      ventre_large: .09 * choc, yeux: f > .3 ? 'rieurs' : 'ouverts', bouche: f > .3 ? 'sourire' : 'normale',
    });
  }},
  /* Attaque : il arme son poing derrière lui, fait un pas qui fait trembler le sol et cogne droit devant. */
  attaque: {duree: .68, impact: .21, pose(u) {
    return cles([
      [0,    {}],
      [.12,  {x: 9, ey: .92, ex: 1.05, torse: 13, tete: -8, brasD1: -34, brasD2: 88, brasG1: 34, brasG2: 24, jambeD1: 18, jambeD2: -6, jambeG1: 12, yeux: 'concentres', bouche: 'serree'}, VIF],
      [.2,   {x: -27, ey: .92, ex: 1.07, torse: -13, tete: 8, brasD1: 62, brasD2: 62, gros_brasD2: 1.32, brasG1: -40, brasG2: -34, jambeD1: 26, jambeD2: -26, jambeG1: -30, jambeG2: -8, ventre_large: .06, yeux: 'concentres', bouche: 'cri'}, LANCE],
      [.27,  {x: -28, ey: .96, ex: 1.03, torse: -13, tete: 9, brasD1: 62, brasD2: 62, gros_brasD2: 1.16, brasG1: -36, brasG2: -30, jambeD1: 25, jambeD2: -25, jambeG1: -30, jambeG2: -8, yeux: 'concentres', bouche: 'cri'}, VIF],
      [.4,   {x: -28, ey: .97, ex: 1.02, torse: -12, tete: 8, brasD1: 60, brasD2: 60, gros_brasD2: 1.14, brasG1: -30, brasG2: -24, jambeD1: 25, jambeD2: -25, jambeG1: -29, jambeG2: -8, yeux: 'concentres', bouche: 'cri'}, DOUX],
      [.56,  {x: -8, ey: 1.02, ex: .99, torse: 3, tete: 0, brasD1: 14, brasD2: 22, brasG1: -8, brasG2: -6, jambeD1: 10, jambeD2: -22, jambeG1: -4}, DOUX],
      [.62,  {ey: .95, ex: 1.04, torse: 1, ventre_large: .06}, LANCE],
      [.68,  {}],
    ], u * .68);
  }, effet(ctx, t, ou) {
    const k = passage(t, .185, .42);
    if (k > 0 && k < 1) {   // l'impact : des éclats qui partent du poing, un anneau qui s'ouvre
      const [x, y] = ou('brasD2', P.fiches.colosse.os.arme.p, Math.max(.2, Math.min(t, .27))), cx = x - 5, a = Math.min(1, (1 - k) * 1.8), r = 11 + 14 * VIF(k);
      const eclat = (R, creux, n, tourne) => Array.from({length: n * 2}, (_, i) => { const g = tourne + i * Math.PI / n, q = R * (i % 2 ? creux : i % 4 ? .78 : 1); return [cx + Math.cos(g) * q, y + Math.sin(g) * q]; });
      poly(ctx, eclat(r * 1.35, .46, 10, .2), `rgba(255,178,74,${(a * .9).toFixed(3)})`);
      poly(ctx, eclat(r * 1.02, .5, 10, .2), `rgba(255,236,170,${a.toFixed(3)})`);
      poly(ctx, eclat(r * .66, .6, 10, .2), `rgba(255,255,255,${a.toFixed(3)})`);
    }
    const s = passage(t, .19, .56);   // la poussière sous ses pieds
    if (s > 0 && s < 1) for (const [x, d, r] of [[-48, -15, 6], [-42, -9, 4.6], [-46, -4, 4], [-6, 5, 4.4], [6, 13, 6], [10, 20, 4.4]]) {
      const X = x + d * VIF(s), Y = -2.5 - 6 * VIF(s) * (r / 5), R = r * (.6 + 1.1 * VIF(s)), gr = ctx.createRadialGradient(X, Y, 0, X, Y, R);
      gr.addColorStop(0, `rgba(238,220,184,${(.8 * (1 - s)).toFixed(3)})`); gr.addColorStop(.6, `rgba(226,204,164,${(.6 * (1 - s)).toFixed(3)})`); gr.addColorStop(1, 'rgba(226,204,164,0)');
      rond(ctx, X, Y, R, gr);
    }
  }},
  /* Touché : il recule à peine, vexé, et secoue la tête. */
  touche: {duree: .7, pose(u) {
    return cles([
      [0,   {}],
      [.06, {x: 6, ey: .93, ex: 1.05, torse: 8, tete: 12, brasD1: 14, brasD2: 10, brasG1: -22, brasG2: -12, jambeD1: 16, jambeG1: 6, ventre_large: .08, yeux: 'serres', bouche: 'grimace'}, VIF],
      [.18, {x: 9, ey: .98, ex: 1.02, torse: 7, tete: 8, brasD1: 18, brasD2: 14, brasG1: -26, brasG2: -14, jambeD1: 9, jambeG1: -7, yeux: 'serres', bouche: 'grimace'}, DOUX],
      [.29, {x: 9, ey: .95, ex: 1.03, torse: 4, tete: -10, brasD1: 8, brasG1: -12, jambeD1: 8, jambeG1: -7, ventre_large: .04, yeux: 'serres', bouche: 'grimace'}, DOUX],
      [.39, {x: 8, ey: .97, ex: 1.02, torse: 3, tete: 6, brasD1: 6, brasG1: -8, jambeD1: 7, jambeG1: -6, yeux: 'serres', bouche: 'grimace'}, DOUX],
      [.49, {x: 5, torse: 1, tete: -4, brasD1: 4, brasG1: -4, jambeD1: 5, jambeG1: -4, yeux: 'concentres', bouche: 'serree'}, DOUX],
      [.7,  {yeux: 'concentres', bouche: 'serree'}, DOUX],
    ], u * .7);
  }},
};

/* ============================================================
   La princesse des eaux : tout ondule, comme si elle nageait
   ============================================================ */
Object.assign(P.fiches['princesse-eaux'], {lame: [[-30.4, -92.6], [-27, -71]], trait: '#4a0a1e'});
P.mouvements['princesse-eaux'] = {
  /* Danse : une vague part des hanches, passe par le dos et finit dans la queue ; au quatrième temps, un petit bond de dauphin. */
  danse: {duree: 2, boucle: true, pose(u) {
    const temps = u * 4, b = temps % 1, onde = d => Math.sin(TAU * (u * 2 - d)), s = temps > 3 ? Math.sin(Math.PI * borne((b - .05) / .9)) : 0, v = 1 - s * .7;
    const torse = -onde(.1) * 8 * v - 4 * s, brasD1 = 10 + onde(.18) * 9 * v + 20 * s, brasD2 = 4 + onde(.28) * 8 * v;
    return Object.assign(planter(onde(0) * 4.4 * (1 - s)), {
      y: -13 * s, ey: 1 + .022 * Math.cos(TAU * b) * -1 * v + .03 * s, ex: 1 + .014 * Math.cos(TAU * b) * v - .02 * s,
      torse, tete: onde(.24) * 12 * v + 5 * s,
      brasD1, brasD2, arme: -(torse + brasD1 + brasD2) * .85 + onde(.3) * 3,
      brasG1: -30 + onde(.2) * 18 * v - 26 * s, brasG2: -16 + onde(.34) * 22 * v - 10 * s,
      ...(s > 0 ? {jambeD1: -16 * s, jambeD2: -30 * s, jambeG1: -20 * s, jambeG2: -38 * s} : {}),
      bonnet_onde: onde(.42) * 16,
      yeux: s > .1 ? 'rieurs' : 'ouverts', bouche: s > .1 ? 'sourire' : 'normale',
    });
  }},
  /* Attaque : elle bondit et fait tourner son trident d'un tour complet ; il remonte devant elle en soulevant une vague. */
  attaque: {duree: .68, impact: .24, trainee: [.16, .245, .11, '150,234,247', 1], pose(u) {
    const t = u * .68, o = cles([
      [0,    {}],
      [.08,  {x: 6, ey: .9, ex: 1.06, torse: 9, tete: -5, brasD1: 16, brasD2: 10, arme: 40, brasG1: -34, brasG2: -16, jambeD1: 14, jambeG1: 14, yeux: 'concentres', bouche: 'serree'}, VIF],
      [.16,  {x: -4, y: -20, ey: 1.06, ex: .95, torse: 4, tete: -2, brasD1: 52, brasD2: 16, arme: 104, brasG1: -58, brasG2: -26, jambeD1: 4, jambeD2: -40, jambeG1: -8, jambeG2: -50, bonnet_onde: -10, yeux: 'concentres', bouche: 'cri'}, x => x],
      [.25,  {x: -20, y: -13, ey: .98, ex: 1.03, torse: -12, tete: 9, brasD1: 62, brasD2: -14, arme: 250, brasG1: -46, brasG2: -20, jambeD1: 24, jambeD2: -30, jambeG1: -26, jambeG2: -30, bonnet_onde: 12, yeux: 'concentres', bouche: 'cri'}, x => x],
      [.33,  {x: -26, ey: .93, ex: 1.05, torse: -11, tete: 8, brasD1: 58, brasD2: -14, arme: 256, brasG1: -40, brasG2: -16, jambeD1: 30, jambeD2: -28, jambeG1: -30, jambeG2: -14, bonnet_onde: 8, yeux: 'concentres', bouche: 'cri'}, LANCE],
      [.43,  {x: -26, ey: .97, ex: 1.02, torse: -9, tete: 7, brasD1: 54, brasD2: -12, arme: 260, brasG1: -34, brasG2: -14, jambeD1: 29, jambeD2: -27, jambeG1: -29, jambeG2: -14, yeux: 'concentres', bouche: 'cri'}, DOUX],
      [.57,  {x: -8, y: -6, ey: 1.03, ex: .98, torse: 2, brasD1: 16, arme: 334, brasG1: -16, jambeD1: 6, jambeD2: -22, jambeG1: 4, jambeG2: -24}, DOUX],
      [.63,  {ey: .96, ex: 1.03, arme: 362}, DOUX],
      [.68,  {arme: 360}],
    ], t);
    if (t > 0 && t < .24) o.plans = {arme: 3, mainD: 22};   // le trident passe dans son dos
    return o;
  }, effet(ctx, t, ou) {   // les gouttes soulevées par le trident
    const k = passage(t, .235, .62); if (k <= 0 || k >= 1) return;
    const [x, y] = ou('arme', P.fiches['princesse-eaux'].lame[0], .235);
    [[-34, -46, 2.6], [-22, -58, 3.2], [-8, -64, 2.4], [6, -54, 2.8], [-44, -30, 2], [16, -40, 1.9], [-14, -40, 1.7]].forEach(([vx, vy, r], i) => {
      const s = k * 1.15, px = x + 4 + vx * s, py = y + vy * s + 74 * s * s, a = Math.atan2(vy + 148 * s, vx), q = r * (1 - k * .45);
      ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.globalAlpha = Math.min(1, (1 - k) * 2.2);
      rond(ctx, 0, 0, q, i % 2 ? '#8fe6f4' : '#4cc4e4'); poly(ctx, [[-q * 2.3, 0], [0, -q * .96], [0, q * .96]], i % 2 ? '#8fe6f4' : '#4cc4e4'); rond(ctx, q * .2, -q * .3, q * .34, '#eefcff');
      ctx.restore();
    });
  }},
  /* Touchée : elle plie comme une algue dans le courant, la queue fouette. */
  touche: {duree: .72, pose(u) {
    return cles([
      [0,   {}],
      [.06, {x: 7, ey: .92, ex: 1.05, torse: 14, tete: 4, brasD1: 6, arme: -26, brasG1: -42, brasG2: -24, jambeD1: 16, jambeG1: 16, bonnet_onde: -14, yeux: 'serres', bouche: 'grimace'}, VIF],
      [.18, {x: 18, y: -6, ey: 1.05, ex: .96, torse: 13, tete: 17, brasD1: 26, brasD2: 8, arme: -52, brasG1: -62, brasG2: -36, jambeD1: 20, jambeD2: -10, jambeG1: 6, jambeG2: -24, bonnet_onde: 16, yeux: 'serres', bouche: 'grimace'}, VIF],
      [.31, {x: 20, ey: .93, ex: 1.05, torse: -4, tete: 6, brasD1: 4, arme: -8, brasG1: -24, brasG2: -10, jambeD1: 14, jambeG1: -4, bonnet_onde: -12, yeux: 'serres', bouche: 'grimace'}, LANCE],
      [.47, {x: 15, ey: .98, ex: 1.01, torse: 5, tete: -10, brasD1: 6, arme: -10, brasG1: -14, jambeD1: 12, jambeG1: -2, bonnet_onde: 6, yeux: 'serres', bouche: 'grimace'}, DOUX],
      [.72, {}, DOUX],
    ], u * .72);
  }},
};
/* ============================================================
   Le gobelin rouge : sournois, nerveux, il sautille en balançant son gourdin (le corps est dans persos/monstres.js)
   ============================================================ */
const GOURDIN = -58;   // l'angle du gourdin au repos : arme = angle voulu dans le monde - tout ce qui le porte
const gourdin = (monde, o) => Object.assign(o, {arme: monde - GOURDIN - (o.racine || 0) - (o.torse || 0) - (o.brasD1 || 0) - (o.brasD2 || 0)});
const nuage = (ctx, x, y, r, a, c = '238,220,184') => {   // une bouffée de poussière ou de fumée
  if (r <= 0 || a <= 0) return; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${c},${a.toFixed(3)})`); g.addColorStop(.62, `rgba(${c},${(a * .8).toFixed(3)})`); g.addColorStop(1, `rgba(${c},0)`); rond(ctx, x, y, r, g);
};
if (P.fiches.gobelin) P.mouvements.gobelin = {
  /* Attente en rythme : il s'accroupit sur chaque temps, passe d'un pied sur l'autre, et au quatrième il lève son gourdin en criant. */
  danse: {duree: 2, boucle: true, pose(u) {
    const temps = u * 4, b = temps % 1, onde = d => Math.sin(TAU * (u * 2 - d)), bas = (1 + Math.cos(TAU * b)) / 2;
    const c = temps > 3 ? Math.pow(Math.sin(Math.PI * b), 1.4) : 0, v = 1 - c;   // c = il menace
    const o = Object.assign(planter(onde(0) * 4 * v + 2 * c), {
      ey: 1.01 - .07 * bas * v + .03 * c, ex: .995 + .045 * bas * v - .015 * c, torse: -onde(.05) * 5 * v + 5 * c, tete: onde(.12) * 9 * v - 5 * c,
      brasD1: 4 + onde(.1) * 8 * v + 62 * c, brasD2: 4 + 6 * (1 - bas) * v + 26 * c, brasG1: -8 + onde(.15) * 12 * v - 30 * c, brasG2: -6 + onde(.25) * 14 * v - 26 * c,
      yeux: temps > 1.5 && temps < 1.62 ? 'fermes' : c > .3 ? 'concentres' : 'ouverts', bouche: c > .2 ? 'cri' : 'normale',
    });
    return gourdin(GOURDIN + onde(.2) * 7 * v + 16 * c, o);
  }},
  /* Attaque : il arme son gourdin derrière sa tête, bondit et l'écrase par terre devant lui. */
  attaque: {duree: .8, impact: .29, trainee: [.19, .3, .12, '255,236,200', -1], pose(u) {
    const t = u * .8, o = cles([
      [0,   gourdin(GOURDIN, {})],
      [.12, gourdin(38, {x: 9, ey: .9, ex: 1.06, torse: 13, tete: -9, brasD1: 84, brasD2: 30, brasG1: -34, brasG2: -20, jambeD1: 14, jambeG1: 12, yeux: 'concentres', bouche: 'serree'}), VIF],
      [.19, gourdin(30, {x: 0, y: -17, ey: 1.06, ex: .96, torse: 9, tete: -6, brasD1: 92, brasD2: 26, brasG1: -56, brasG2: -26, jambeD1: 14, jambeD2: -46, jambeG1: -4, jambeG2: -52, yeux: 'concentres', bouche: 'cri'}), DOUX],
      [.29, gourdin(-128, {x: -22, ey: .87, ex: 1.09, torse: -15, tete: 9, brasD1: 34, brasD2: 10, brasG1: -48, brasG2: -30, jambeD1: 30, jambeD2: -28, jambeG1: -26, jambeG2: -14, yeux: 'concentres', bouche: 'cri'}), LANCE],
      [.37, gourdin(-122, {x: -23, ey: .95, ex: 1.03, torse: -13, tete: 9, brasD1: 34, brasD2: 10, brasG1: -38, brasG2: -22, jambeD1: 29, jambeD2: -28, jambeG1: -25, jambeG2: -14, yeux: 'concentres', bouche: 'cri'}), VIF],
      [.5,  gourdin(-124, {x: -23, ey: .96, ex: 1.03, torse: -13, tete: 7, brasD1: 32, brasD2: 10, brasG1: -34, brasG2: -20, jambeD1: 29, jambeD2: -28, jambeG1: -25, jambeG2: -14, bouche: 'normale'}), DOUX],
      [.66, gourdin(-40, {x: -7, y: -7, ey: 1.04, ex: .97, torse: 3, tete: -2, brasD1: 18, brasD2: 8, brasG1: -14, jambeD1: 4, jambeD2: -20, jambeG1: 4, jambeG2: -24}), DOUX],
      [.73, gourdin(-62, {ey: .94, ex: 1.04}), LANCE],
      [.8,  gourdin(GOURDIN, {})],
    ], t);
    if (t > .03 && t < .235) o.plans = {arme: 3, mainD: 22};   // le gourdin passe derrière sa tête et ses oreilles
    return o;
  }, effet(ctx, t, ou) {   // le gourdin s'écrase : un éclat au sol et de la poussière
    const k = passage(t, .285, .5), s = passage(t, .285, .72); if (s <= 0) return;
    const [x] = ou('arme', P.fiches.gobelin.lame[0], .29);
    if (s < 1) for (const [dx, h, r] of [[-22, 5, 6], [-13, 9, 7], [-3, 11, 6], [8, 9, 7], [18, 5, 6]]) nuage(ctx, x + dx * (.35 + .75 * VIF(s)), -3 - h * VIF(s), r * (.6 + VIF(s)), .8 * (1 - s));
    if (k > 0 && k < 1) for (let i = 0; i < 7; i++) {
      const g = -Math.PI * (i + .5) / 7, l = (i % 2 ? 20 : 27) * (.45 + .7 * VIF(k)), d = l * .45, w = .15 * (1 - k);
      poly(ctx, [[x + Math.cos(g - w) * d, -2 + Math.sin(g - w) * d], [x + Math.cos(g) * l, -2 + Math.sin(g) * l], [x + Math.cos(g + w) * d, -2 + Math.sin(g + w) * d]], `rgba(255,238,180,${Math.min(1, (1 - k) * 1.6).toFixed(3)})`);
    }
  }},
  /* Touché : court, pour pouvoir encaisser une note après l'autre. */
  touche: {duree: .5, pose(u) {
    return cles([
      [0,   gourdin(GOURDIN, {})],
      [.045, gourdin(-70, {x: 9, ey: .88, ex: 1.08, torse: 15, tete: 13, brasD1: 22, brasD2: 8, brasG1: -44, brasG2: -26, jambeD1: 18, jambeG1: 16, yeux: 'serres', bouche: 'grimace'}), VIF],
      [.15, gourdin(-80, {x: 15, y: -7, ey: 1.05, ex: .96, torse: 13, tete: 6, brasD1: 34, brasD2: 14, brasG1: -58, brasG2: -32, jambeD1: 20, jambeD2: -8, jambeG1: 8, jambeG2: -22, yeux: 'serres', bouche: 'grimace'}), DOUX],
      [.26, gourdin(-60, {x: 13, ey: .92, ex: 1.05, torse: 5, tete: -9, brasD1: 8, brasG1: -20, jambeD1: 12, jambeG1: 2, yeux: 'serres', bouche: 'grimace'}), LANCE],
      [.5,  gourdin(GOURDIN, {yeux: 'ouverts', bouche: 'normale'}), DOUX],
    ], u * .5);
  }},
  /* Mort : le dernier coup l'envoie sur les fesses, sonné, puis il disparaît dans une bouffée de fumée violette. */
  mort: {duree: 1.5, fin: 'disparait', pose(u) {
    const t = u * 1.5, S = {jambeD1: 66, jambeD2: 12, jambeG1: 58, jambeG2: 16, jupe: 62, yeux: 'croix', bouche: 'cri', libre: true};
    const o = cles([
      [0,   gourdin(GOURDIN, {y: 0, libre: true})],
      [.05, gourdin(-74, {x: 8, y: 0, ey: .84, ex: 1.1, torse: 14, tete: 14, brasD1: 26, brasG1: -46, brasG2: -26, yeux: 'serres', bouche: 'grimace', libre: true}), VIF],
      [.22, gourdin(-96, {x: 20, y: -22, racine: 14, ey: 1.06, ex: .95, torse: 12, tete: 6, brasD1: 48, brasD2: 10, brasG1: -96, brasG2: -30, jambeD1: 34, jambeD2: -18, jambeG1: 20, jambeG2: -30, yeux: 'croix', bouche: 'cri', libre: true}), VIF],
      [.4,  gourdin(-104, Object.assign({x: 28, y: 9.6, ey: .86, ex: 1.12, torse: 4, tete: 8, brasD1: 8, brasD2: -6, brasG1: -10, brasG2: 0}, S)), LANCE],
      [.52, gourdin(-98, Object.assign({x: 28, y: 5.6, ey: 1.03, ex: .98, torse: 2, tete: -8, brasD1: 18, brasD2: 4, brasG1: -22, brasG2: -8}, S)), DOUX],
      [.64, gourdin(-104, Object.assign({x: 28, y: 9.6, ey: .96, ex: 1.03, torse: 4, tete: 7, brasD1: 8, brasD2: -6, brasG1: -10, brasG2: 0}, S)), DOUX],
      [.82, gourdin(-104, Object.assign({x: 28, y: 9.6, torse: 3, tete: -7, brasD1: 7, brasD2: -6, brasG1: -9, brasG2: 0}, S)), DOUX],
      [.98, gourdin(-104, Object.assign({x: 28, y: 9.6, torse: 3, tete: 5, brasD1: 7, brasD2: -6, brasG1: -9, brasG2: 0}, S)), DOUX],
      [1.06, gourdin(-104, Object.assign({x: 28, y: 9.6, ey: 1.08, ex: 1.06, torse: 3, brasD1: 12, brasG1: -14}, S)), VIF],
      [1.2, gourdin(-104, Object.assign({x: 28, y: 0, ey: .02, ex: .02, torse: 3, brasD1: 12, brasG1: -14}, S)), LANCE],
      [1.5, gourdin(-104, Object.assign({x: 28, y: 0, ey: .001, ex: .001, torse: 3, brasD1: 12, brasG1: -14}, S)), DOUX],
    ], t);
    return o;
  }, devant(ctx, t) {   // la fumée, par-dessus lui
    const e = passage(t, .52, 1.06);   // trois petites étoiles lui tournent autour de la tête
    if (e > 0 && e < 1) for (let i = 0; i < 3; i++) { const a = t * 7 + i * TAU / 3, d = Math.sin(a); etoile4(ctx, 25 + Math.cos(a) * 21, -84 + d * 5, 4.6 + d, `rgba(255,226,120,${Math.min(1, e * 6, (1 - e) * 6).toFixed(3)})`); }
    const k = passage(t, .98, 1.5); if (k <= 0 || k >= 1) return;
    const a = Math.min(1, k * 7, (1 - k) * 1.7);
    [[-26, -16, 15], [-12, -44, 17], [6, -62, 15], [22, -40, 17], [32, -14, 15], [2, -22, 20], [-16, -30, 14], [18, -20, 15]].forEach(([x, y, r], i) => {
      const s = VIF(k), g = r * (.55 + .75 * s) * (1 - .35 * k);
      nuage(ctx, 27 + x * (.35 + .85 * s), y * (.6 + .5 * s) - 12 * k, g * 1.25, a, i % 3 === 1 ? '196,122,214' : i % 3 ? '92,46,118' : '134,70,164');
    });
    [[-34, -50], [-8, -82], [30, -70], [46, -34], [-42, -20]].forEach(([x, y], i) => etoile4(ctx, 27 + x * (.4 + .75 * VIF(k)), y * (.5 + .6 * VIF(k)) - 6 * k, 4.4 * Math.sin(Math.PI * k), `rgba(255,214,250,${a.toFixed(3)})`));
  }},
};
for (const id of ['gobelin', 'gobelin-noir', 'gobelin-corne']) if (P.fiches[id]) {   // même corps : mêmes mouvements
  P.fiches[id].lame = [[-57, -37.6], [-36, -24.6]]; P.mouvements[id] = Object.assign({}, P.mouvements.gobelin); P.pendules[id] = P.pendules.gobelin;
}
/* les outils, pour persos/gestes.js */
P.outils = {cles, planter, gourdin, poly, rond, etoile4, nuage, passage, borne, DOUX, VIF, LANCE, TAU};
})();
