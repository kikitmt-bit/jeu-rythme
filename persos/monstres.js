/* ============================================================
   Les monstres : même pinceau et même squelette que les héros (persos/poupee.js), mais un corps à eux.
   P.corps[nom](fiche) rend toutes les couches du corps (tête, membres, visages) ; la fiche choisit les couleurs :
   un gobelin noir ou argenté = la même chose avec d'autres couleurs.
   Comme les héros, ils sont dessinés tournés vers la gauche ; en face d'eux, on les retourne (miroir).
   Atelier seulement pour l'instant : le jeu ne charge pas ce fichier.
   ============================================================ */
(function () {
'use strict';
const P = window.Poupee, Z = P.Z;
const {armes} = P.pieces;

/* ---------- Le gobelin (22/12, d'après les images de Kiki) ----------
   Ses codes : grand crâne lisse à petite corne annelée, arcade froncée, gros groin rose, yeux bleus qui brillent de chaque côté,
   grande bouche à langue violette et deux crocs, oreilles immenses à fond crème, ventre rond, bras longs et bandés,
   griffes vert pâle, collier à crâne, pagne rayé, gourdin. */
const TETE = 'M -3,-85 C 9.4,-85.2 18.6,-79.6 21.8,-70.4 C 24.2,-64 24.6,-56.6 22.6,-51.4 C 19.8,-44.8 10,-41.4 -3.4,-41.4 '
  + 'C -16.4,-41.4 -26,-44.8 -28.4,-51.4 C -30.2,-56.6 -29.6,-64 -27.4,-70.4 C -24,-79.6 -15.4,-84.8 -3,-85 Z';
P.TETE_GOBELIN = TETE;
const OREILLE = 'M 17,-70.4 C 26,-70.4 36,-70.6 43.4,-72.4 C 47.2,-73.4 50.6,-75.8 53.6,-77.4 C 54.5,-77.8 55.1,-77.1 54.8,-76.2 C 53.4,-72 52.6,-68.6 50.8,-64.4 '
  + 'C 47.6,-56.6 42.6,-48.6 35.8,-46.6 C 28.6,-45 21.6,-50.4 17,-55.4 Z';
const CREUX = 'M 21.4,-66 C 30,-66.2 39,-66.2 48.6,-68.6 C 46,-59.6 41.2,-51.6 35.2,-49.6 C 29.8,-48.2 24.6,-52.8 21,-57.8 Z';
const POINTE = 'M 47.4,-73.6 C 49.8,-74.8 51.8,-76.4 53.6,-77.4 C 54.6,-78 55.2,-77 54.8,-76.2 C 54,-73.8 53.4,-71.8 52.6,-69.4 C 51.2,-71.2 49.6,-72.8 47.4,-73.6 Z';
const autre = (d, k = .92) => { const q = new Path2D(); q.addPath(new Path2D(d), new DOMMatrix([-k, 0, 0, k, -5.4, -62 * (1 - k)])); return q; };   // le même dessin du côté éloigné, un peu plus petit
const OEIL = [-21.8, 9.4];

P.corps.gobelin = f => {
  const peau = f.peau, C = Object.assign({groin: '#f4bdb6', creux: '#ffdd9c', griffe: '#bcd8ae', bandage: '#e6dcc2', machoire: '#ef9f98', langue: '#8d2bb0', oeil: ['#1b3fd6', '#35d6f2', '#ffffff'], lueur: '#c9f3ff', pagne: '#ead4a6', rayure: '#6a4a2c'}, f.couleurs);
  const OS = P.osDe(f), c = [], ombre = P.fonce(peau, .42), DOUX = {force: .6};   // DOUX : pas de boule marquée aux articulations
  const taches = (p, l) => { if (C.tache) for (const d of l) p.forme(d, C.tache, {taille: 0}); };   // peau tachée (gobelin noir)

  /* --- jambes : cuisses fortes, chevilles fines, deux gros ongles --- */
  for (const [a, b, z] of [['jambeD1', 'jambeD2', Z.jambeD], ['jambeG1', 'jambeG2', Z.jambeG]]) {
    const [hx, hy] = OS[a].p, [x, gy] = OS[b].p;
    c.push({os: a, z, dessin(p) { p.forme(P.capsule(hx, hy, x, gy, 5.6, 4.3), peau, DOUX); }});
    c.push({os: b, z: z + 1, dessin(p) {
      p.forme(P.capsule(x, gy, x + .4, -5, 4.2, 2.9), peau, {force: .45});
      p.forme(`M ${x + 3.4},-6.4 C ${x + 4.6},-4 ${x + 4.6},-1.4 ${x + 3.4},0 L ${x - 6.4},0 C ${x - 9},0 ${x - 9.6},-2 ${x - 8.4},-3.6 C ${x - 6.6},-5.4 ${x - 4.4},-5.8 ${x - 2.6},-6.8 C ${x - .6},-7.8 ${x + 2.2},-7.8 ${x + 3.4},-6.4 Z`, peau, DOUX);
      for (const [dx, k] of [[-3.6, .92], [-8.6, 1]])   // deux ongles ronds, bien visibles
        p.forme(`M ${x + dx - 2.6 * k},0 C ${x + dx - 3.4 * k},-2.2 ${x + dx - 1.8 * k},-4.4 ${x + dx + .8 * k},-4.2 C ${x + dx + 2.9 * k},-3.8 ${x + dx + 3 * k},-1.4 ${x + dx + 2.4 * k},0 Z`, C.griffe, {taille: 'p', force: 1.3});
    }});
  }

  /* --- corps : épaules étroites, dos rond, gros ventre --- */
  const corps = 'M -9,-49 C -14.4,-47.4 -16.8,-43 -16.8,-38.6 C -16.8,-34.6 -18.6,-31 -18.4,-26 C -18,-19 -11,-14.6 -1.4,-14.6 C 8.6,-14.6 16.2,-19 16.8,-26 '
    + 'C 17.2,-31 16,-34.6 16.4,-39 C 16.8,-45 13.4,-50 7,-51 C 1.6,-51.6 -4.6,-50.6 -9,-49 Z';
  const ventre = P.ell(-3.4, -26.6, 13.2, 10.6);
  c.push({os: 'torse', z: Z.jambeG + 5, souple: {cle: 'jupe', y: -18}, dessin(p) {   // le pagne, sous le ventre, devant les jambes
    const pagne = 'M -10.6,-20 L 6.8,-20 C 6.8,-14.6 5.6,-10.4 3.4,-7.4 C 2,-5.2 .4,-3.2 -1.6,-2.8 C -4,-3 -5.8,-5 -7,-7.4 C -9,-11 -10.4,-15 -10.6,-20 Z';
    p.forme(pagne, C.pagne, {taille: 'm', force: 1.1});
    if (C.leopard) p.dans(pagne, () => [[-7.4, -16.4], [-1.6, -17.6], [4, -16], [-4.4, -11.6], [1.4, -11.4], [-2, -6.4], [5.4, -10.6]].forEach(([x, y]) => { p.forme(P.ell(x, y, 2, 1.7, 20), C.rayure, {taille: 0}); p.forme(P.ell(x + .2, y - .1, 1.05, .85, 20), P.fonce(C.pagne, .82), {taille: 0}); }));
    else p.dans(pagne, () => ['M -10,-13.2 Q -5.6,-10.6 -1.2,-12.8 Q -5.6,-8.6 -10,-13.2 Z', 'M 7,-12.4 Q 3.4,-9.4 -.4,-10.4 Q 3.6,-7.4 7,-12.4 Z', 'M -8.4,-9 Q -4.8,-6.6 -.8,-8 Q -4.6,-4.4 -8.4,-9 Z', 'M 5,-7.8 Q 2,-5.6 -.8,-6 Q 1.8,-3.4 5,-7.8 Z']
      .forEach(d => p.forme(d, C.rayure, {taille: 0})));
  }});
  c.push({os: 'torse', z: Z.torse, dessin(p) {
    p.forme(corps, peau, {taille: 'g', force: 1});
    p.dans(corps, () => {
      p.portee(P.ell(-2, -45, 21, 9), corps, peau, {dy: 4, flou: 7, force: 1.1});                 // l'ombre de la tête sur la poitrine
      p.forme(ventre, peau, {taille: 'g', force: .85});
      p.halo(-6.6, -29, 11, '#ff9c62', .5);                                                         // le ventre prend la lumière
      p.forme(P.ell(-4.6, -23.4, 1, .75), ombre, {taille: 0});                                     // nombril
      taches(p, ['M -16,-44 C -10,-46 -8,-41 -12,-38 C -9,-34 -14,-31 -18,-34 Z', 'M 6,-43 C 11,-46 16,-42 14,-37 C 10,-38 9,-34 5,-36 C 2,-38 4,-41 6,-43 Z', 'M -14,-22 C -9,-25 -4,-21 -7,-17 C -10,-14 -15,-17 -14,-22 Z', 'M 8,-30 C 13,-33 18,-28 15,-23 C 11,-20 6,-24 8,-30 Z']);
    });
  }});
  c.push({os: 'torse', z: Z.torse + 1, souple: {cle: 'collier', y: -46}, dessin(p) {   // collier : une ficelle verte et un petit crâne
    p.trait('M -12.4,-46 Q -9.6,-40 -5.4,-36.6 M 7.6,-46.6 Q 3,-40 -2.6,-36.6', '#3d6a47', 1.05);
    p.repere(-4 * .14, -36 * .14, 0, () => {
    const cr = 'M -4,-38.4 C -.4,-38.4 1.4,-36.4 1.2,-33.8 C 1.1,-32.4 .2,-31.6 -.8,-31.2 L -1,-29.4 L -7,-29.4 L -7.2,-31.2 C -8.2,-31.6 -9.1,-32.4 -9.2,-33.8 C -9.4,-36.4 -7.6,-38.4 -4,-38.4 Z';
    p.portee(cr, corps, peau, {dy: 1.2, flou: 1.6, force: .7});
    p.forme(cr, C.crane || '#cfc8b2', {taille: 'p', force: 1.5});
    p.forme(P.ell(-6.2, -33.8, 1.35, 1.5), '#4a4238', {taille: 0}); p.forme(P.ell(-1.8, -33.8, 1.35, 1.5), '#4a4238', {taille: 0});
    p.forme('M -4,-32.4 L -3.3,-31.2 L -4.7,-31.2 Z', '#4a4238', {taille: 0});
    p.trait('M -5.4,-30.4 L -5.4,-29.5 M -4,-30.4 L -4,-29.5 M -2.6,-30.4 L -2.6,-29.5', '#4a4238', .4); }, .86);
  }});

  /* --- bras longs, avant-bras bandés, grosses mains à griffes --- */
  for (const [a, b, m, z, loin] of [['brasD1', 'brasD2', 'arme', Z.brasD, true], ['brasG1', 'brasG2', 'bouclier', Z.brasG, false]]) {
    const [ex, ey] = OS[a].p, [cx, cy] = OS[b].p, [mx, my] = OS[m].p, n = Math.hypot(mx - cx, my - cy), ux = (mx - cx) / n, uy = (my - cy) / n;
    c.push({os: a, z, dessin(p) { p.forme(P.capsule(ex, ey, cx, cy, 4.4, 3.4), peau, DOUX); }});
    c.push({os: b, z: z + 1, dessin(p) {
      p.forme(P.capsule(cx, cy, mx, my, 3.3, 3), peau, {force: .3});
      const pt = (d, t) => (cx + ux * d - uy * t).toFixed(2) + ',' + (cy + uy * d + ux * t).toFixed(2);
      for (let i = 0, k = 4, pas = n * .74 / k; i < k; i++) {   // les tours de bandage, chacun posé sur le précédent, un peu de travers
        const d = -1.6 + pas * i, r = 3.95 - i * .1, l = pas + .9, s = i % 2 ? .5 : -.4;
        p.forme(`M ${pt(d - s, -r)} Q ${pt(d - 1, 0)} ${pt(d + s, r)} L ${pt(d + l + s, r - .1)} Q ${pt(d + l - .9, 0)} ${pt(d + l - s, -r + .1)} Z`, i % 2 ? P.fonce(C.bandage, .94) : C.bandage, {taille: 'p', force: 1.35});
      }
    }});
    const sens = Math.atan2(uy, ux) * 180 / Math.PI - 90;
    // la main (22/12, 2e version) : une seule grosse forme ronde, trois doigts courts, une griffe au bout de chacun
    const griffe = (p, x, y, r, k = 1) => p.repere(x, y, r, () => p.forme(P.ell(0, 0, 1.95 * k, 2.3 * k), C.griffe, {taille: 'p', force: 1.3}));
    c.push({os: b, z: loin ? Z.mainD : z + 1.5, dessin(p) {
      if (loin) p.repere(mx, my, (f.arme && f.arme.angle) || 0, () => {   // fermée sur le manche
        for (const [y, r] of [[-3.5, 100], [.1, 92], [3.7, 80]]) griffe(p, -5, y, r, .95);
        p.forme('M 4.2,-5.4 C 6.4,-3 6.4,3 4.2,5.6 C 2,7.2 -2.4,7.2 -4,6 C -5.6,4.8 -5.4,2.6 -4,2 C -5.7,1.4 -5.7,-1.2 -4,-1.7 C -5.5,-2.4 -5.4,-4.9 -3.8,-5.7 C -1.4,-6.8 2.4,-6.8 4.2,-5.4 Z', peau, {taille: 'm', force: .9});
        p.trait('M -4,2 Q -2.2,1.5 -.6,1.9 M -4,-1.7 Q -2.2,-2.1 -.6,-1.8', P.fonce(peau, .68), .75, .8);
      }); else p.repere(mx, my, sens, () => {   // ouverte, prête à attraper
        griffe(p, -5.6, 7.5, 24); griffe(p, -.3, 9.6, 2); griffe(p, 5.2, 7, -26);
        p.forme('M -3.2,-3.4 C -5.8,-2 -7.4,.8 -7.8,3.4 C -8.2,6 -7.4,7.6 -5.9,7.8 C -4.3,7.9 -3.4,6.4 -3,4.6 C -3.2,7.4 -2.2,9.8 -.4,9.9 C 1.5,9.9 2.3,7.6 2.2,4.6 C 2.8,6.4 4,7.6 5.5,7.2 C 7.2,6.7 7.2,4.4 6.6,2.2 C 6,-.4 4.8,-2.6 3.2,-3.4 C 1.4,-4.2 -1.6,-4.2 -3.2,-3.4 Z', peau, {taille: 'm', force: .85});
      });
    }});
  }

  /* --- oreilles : immenses, à plat, la pointe relevée ; elles battent toutes seules (os à part) --- */
  const oreille = (p, g, w) => {
    p.forme(g(OREILLE), peau, {taille: 'm', force: 1.1});
    p.dans(g(OREILLE), () => p.forme(g(POINTE), P.fonce(peau, .4), {taille: 0}));
    p.forme(g(CREUX), p.degrade(0, -70, 0, -50, '#8a5a2c', C.creux, C.creux, '#ffeec2'), {taille: 0});
    p.portee(g('M 14,-80 L 54,-88 L 50,-68.6 C 40,-65 30,-65 14,-64 Z'), g(CREUX), '#e0a050', {dy: 1.6, flou: 3, force: .9});   // le haut de l'oreille fait de l'ombre dans le creux
  };
  c.push({os: 'oreilleG', z: Z.oreilleLoin, dessin(p) { oreille(p, d => new Path2D(d)); }});
  c.push({os: 'oreilleD', z: Z.oreilleLoin, dessin(p) { oreille(p, d => autre(d)); }});

  /* --- tête --- */
  if (f.corne === 'grande') c.push({os: 'tete', z: Z.oreilleLoin + .5, dessin(p) {   // la corne géante, en fer de lance à barbes (image de Kiki)
    const g = 'M -3,-80 L -9.6,-81 C -10.4,-84 -12.6,-85.6 -15,-86.4 C -11.6,-87.2 -9.8,-88.8 -9,-91 C -10.4,-93.6 -13,-95 -15.4,-95.4 C -11.8,-96.6 -9.6,-98.4 -8.8,-100.6 C -11.8,-103 -14.6,-105 -16.4,-108 C -13,-118 -8,-129 -3,-136 Z';
    const d = new Path2D(); d.addPath(new Path2D(g), new DOMMatrix([-1, 0, 0, 1, -6, 0]));
    p.forme(g, '#efe0c2', {taille: 'm', force: 1.1}); p.forme(d, '#5d6b52', {taille: 'm', force: 1.1});
    p.dans(g, () => ['M -10,-112 Q -7,-104 -3,-100 L -3,-103 Q -7,-107 -9,-114 Z', 'M -9,-94 Q -6,-90 -3,-88 L -3,-90 Q -6,-92 -8.4,-96 Z'].forEach(e => p.forme(e, '#b8946a', {taille: 0})));
  }}); else c.push({os: 'tete', z: Z.oreilleLoin + .5, dessin(p) {   // la corne, plantée dans le crâne
    const co = 'M -9,-82 C -8.8,-85.4 -7,-89.4 -4.6,-91.4 C -3.6,-92.1 -2.2,-92.1 -1.2,-91.4 C 1.2,-89.4 3,-85.4 3.2,-82 Z';
    p.forme(co, C.corne || '#e4dcc4', {taille: 'm', force: 1.2});
    p.dans(co, () => ['M -10,-86.4 Q -3,-84.6 4,-86.4 L 4,-85.6 Q -3,-83.6 -10,-85.6 Z', 'M -9,-89 Q -2.9,-87.4 3,-89 L 3,-88.3 Q -2.9,-86.5 -9,-88.3 Z'].forEach(d => p.forme(d, '#a99c7c', {taille: 0})));
  }});
  const surTete = p => taches(p, ['M -22,-78 C -14,-84 -6,-81 -9,-76 C -12,-72 -18,-75 -24,-71 Z', 'M 4,-85 C 12,-85 16,-78 11,-75 C 6,-73 5,-78 0,-79 C -2,-82 0,-85 4,-85 Z', 'M 17,-72 C 22,-72 24,-64 21,-59 C 17,-60 18,-65 14,-67 Z', 'M -28,-60 C -23,-62 -22,-57 -25,-53 C -28,-53 -30,-56 -28,-60 Z', 'M 12,-52 C 17,-55 22,-52 19,-48 C 15,-45 9,-47 12,-52 Z']);
  c.push({os: 'tete', z: Z.tete, dessin(p) { p.forme(TETE, peau, {taille: 'g', force: 1}); p.dans(TETE, () => surTete(p)); }});
  // arcade : le front fait une grosse visière froncée au-dessus des yeux ; c'est son ombre qui donne l'air méchant
  const front = 'M -34,-90 L 28,-90 L 25,-70.6 C 18.6,-68.8 12.6,-65.8 6.4,-64.9 C 1.2,-65 -.8,-70.6 -6.8,-71.4 C -12.6,-70.6 -14.4,-65 -18.6,-64.7 C -23.4,-65.4 -27.4,-68.4 -32,-70.4 Z';
  c.push({os: 'tete', z: Z.visage + .5, si: {arcade: 'froncee'}, dessin(p) {
    p.dans(TETE, () => {
      p.portee(front, TETE, peau, {dy: 1.7, flou: 1.8, force: 1});
      p.ctx.save(); p.ctx.clip(new Path2D(front)); p.forme(TETE, peau, {taille: 'g', force: 1}); surTete(p); p.ctx.restore();
    });
  }});
  const groin = 'M -6.8,-71.6 C -3.4,-71.6 -1.2,-69.2 .8,-66.4 C 3,-63.6 6.4,-61.8 6.9,-58.6 C 7.2,-55.4 4.2,-53.2 .2,-52.6 C -4.4,-52 -9.6,-52 -13.8,-52.6 C -18,-53.2 -20.6,-55.4 -20.2,-58.6 C -19.8,-61.8 -16.8,-63.6 -14.6,-66.4 C -12.6,-69.2 -10.2,-71.6 -6.8,-71.6 Z';
  c.push({os: 'tete', z: Z.cheveux, dessin(p) { p.repere(-6.7 * .07, -60 * .07, 0, () => {   // 7 % plus petit, autour de son centre
    p.portee(groin, TETE, peau, {dy: 1.5, flou: 2.2, force: .8});
    p.forme(groin, C.groin, {taille: 'g', force: .75});
    p.forme('M -14.9,-56.2 C -15.8,-59.4 -13.6,-62.6 -10.6,-63 C -9.4,-60.6 -9.8,-57.4 -11,-55.8 C -12.2,-54.8 -14.2,-54.9 -14.9,-56.2 Z', '#5a1f24', {taille: 'p', force: .8});
    p.forme('M 1.7,-56.2 C 2.6,-59.4 .4,-62.6 -2.6,-63 C -3.8,-60.6 -3.4,-57.4 -2.2,-55.8 C -1,-54.8 1,-54.9 1.7,-56.2 Z', '#5a1f24', {taille: 'p', force: .8});
  }, .93); }});

  /* --- yeux : ils brillent --- */
  const yeux = (nom, dessin) => c.push({os: 'tete', z: Z.visage, si: {yeux: nom}, dessin});
  const brille = (p, k) => OEIL.forEach((x, i) => {
    const y = -61.4, r = i ? 3.7 : 3.4;
    p.halo(x, y, 8.2 * k, C.lueur, .62);   // une lueur claire (bleue sur du rouge, elle deviendrait grise)
    p.forme(P.ell(x, y, r * 1.08 * k, r * k), C.oeil[0], {taille: 0});
    p.forme(P.ell(x - .2, y - .4, r * .84 * k, r * .78 * k), C.oeil[1], {taille: 0});
    p.forme(P.ell(x - .4, y - .7, r * .46 * k, r * .44 * k), C.oeil[2], {taille: 0});
  });
  yeux('ouverts', p => brille(p, 1));
  yeux('concentres', p => brille(p, 1.18));
  yeux('fermes', p => OEIL.forEach(x => p.trait(`M ${x - 3.2},-61.4 Q ${x},-59 ${x + 3.2},-61.4`, ombre, 1.2)));
  yeux('serres', p => OEIL.forEach((x, i) => { const s = i ? -1 : 1; p.trait(`M ${x - 2.6 * s},-64 L ${x + 2.6 * s},-61.2 L ${x - 2.6 * s},-58.4`, ombre, 1.6); }));
  yeux('croix', p => OEIL.forEach(x => p.trait(`M ${x - 2.6},-64 L ${x + 2.6},-58.8 M ${x + 2.6},-64 L ${x - 2.6},-58.8`, ombre, 1.7)));

  /* --- bouche : très large, mâchoire rose, langue violette, deux crocs en bas --- */
  const gueule = (nom, h, langue, serre) => c.push({os: 'tete', z: Z.visage + .2, si: {bouche: nom}, dessin(p) {   // h = ouverture
    const bas = -47.6 + h, m = `M -28.6,-57.4 C -24,-53.4 -14,-52.2 -3.4,-52.2 C 7.4,-52.2 17.4,-53.4 22.8,-57.6 C 23.4,-52 21,-47 15,${bas + 3.4} C 9,${bas + 5.6} -15,${bas + 5.6} -21,${bas + 3.4} C -27,-47 -29.4,-52 -28.6,-57.4 Z`;
    const trou = `M -26.2,-54.8 C -20,-52.6 -12,-51.8 -3.4,-51.8 C 5.6,-51.8 13.8,-52.6 20.2,-55 C 19.4,-50.6 16.6,${bas - .6} 11,${bas + .6} C 5,${bas + 1.8} -11.6,${bas + 1.8} -17.2,${bas + .6} C -22.8,${bas - .6} -25.6,-50.6 -26.2,-54.8 Z`;
    p.portee(m, TETE, peau, {dy: 1, flou: 1.6, force: .5});
    p.forme(m, C.machoire, {taille: 'm', force: 1.1});
    p.forme(trou, '#2b0f18', {taille: 0});
    p.dans(trou, () => {
      if (langue) p.forme(P.ell(-2.4, bas + 1.4, 10.6, 3.6 + h * .5), C.langue, {taille: 'p', force: 1.1});
      if (serre) for (let x = -24; x < 20; x += 4.4) p.forme(`M ${x},-56 L ${x + 4},-56 L ${x + 4},${bas + 3} L ${x},${bas + 3} Z`, '#ddd8c4', {taille: 'p'});
      else for (const [x, l] of [[-22, 1.4], [-17.2, 1.9], [9.8, 1.9], [15, 1.4]]) p.forme(`M ${x - 1.7},-56 L ${x + 1.7},-56 L ${x + .5},${-52.4 + l} Q ${x},${-52 + l} ${x - .5},${-52.4 + l} Z`, '#e6dfca', {taille: 0});
    });
    if (!serre) for (const [x, s] of [[-19.4, -1], [12.4, 1]])   // les deux crocs du bas, bien ronds
      p.forme(`M ${x - 2.3},${bas + 1.6} C ${x - 2.5},${bas - .6} ${x - 1.5 + s * .5},${bas - 2.4} ${x + s * .4},${bas - 2.6} C ${x + 1.6 + s * .4},${bas - 2.2} ${x + 2.5},${bas - .4} ${x + 2.3},${bas + 1.6} C ${x + 1},${bas + 2.6} ${x - 1},${bas + 2.6} ${x - 2.3},${bas + 1.6} Z`, '#d3dbcb', {taille: 'p', force: 1.4});
  }});
  gueule('normale', 0, true); gueule('serree', -1.2, false, true); gueule('cri', 3.4, true); gueule('grimace', -.6, false, true);
  return c;
};

/* ---------- Gourdin : une grosse branche mal taillée, coupée net au bout ---------- */
armes.gourdin = o => {
  const bois = o.couleur || '#8a6a45', coupe = o.coupe || '#d9b87c';
  return [{os: 'arme', z: Z.arme, dessin(p) {
    p.repere(...o.ancre, o.angle || 0, () => {   // dessiné debout, la main en (0, 0), le gros bout en haut
      const b = 'M -2,7.6 C -2.6,2 -2.6,-4 -3.6,-9 C -4.8,-14.6 -6.6,-20 -6.8,-25.4 L -7,-32 L 7,-32 L 6.8,-25 C 6.4,-19.4 4.4,-14 3.4,-9 C 2.6,-4 2.4,2 2.2,7.6 Q 0,9.2 -2,7.6 Z';
      p.forme('M 4,-21 C 7,-21.6 8.6,-23.6 9.4,-25.8 L 13,-23.8 C 12,-19 9,-15.4 4,-14 Z', P.fonce(bois, .8), {taille: 0}); p.forme(P.ell(11.2, -24.8, 2.1, 1.1, 29), coupe, {taille: 'p'});   // un moignon de branche
      p.forme(b, bois, {taille: 'm', force: 1.25});
      p.dans(b, () => ['M -4.6,-29 C -4,-22 -2.6,-15 -1.8,-8 L -1.2,-8 C -1.8,-15 -3,-22 -3.4,-29 Z', 'M 1.6,-29 C 1.6,-21 .8,-14 .6,-6 L 1.2,-6 C 1.6,-14 2.6,-21 2.8,-29 Z', 'M 5,-26 C 4.4,-20 3,-14 2.2,-9 L 2.8,-9 C 3.8,-14 5.2,-20 5.8,-26 Z']
        .forEach(d => p.forme(d, P.fonce(bois, .62), {taille: 0})));
      p.forme(P.ell(0, -32, 7, 3), coupe, {taille: 'p'});                                             // le bout coupé, avec ses cernes
      p.trait(P.ell(0, -32, 4.5, 1.85), P.fonce(coupe, .72), .45); p.trait(P.ell(0, -32, 2, .85), P.fonce(coupe, .72), .45);
    });
  }}];
};

P.fiche({
  id: 'gobelin', nom: 'Gobelin rouge', monstre: true, corps: 'gobelin', tete: TETE,
  peau: '#db4a22',
  os: {
    racine: {p: [0, -19]}, torse: {p: [0, -20]}, tete: {p: [0, -45], e: .96, d: [-3.4, 1.4]},   // la tête en avant, le dos rond
    jambeD1: {p: [-8.4, -18.6]}, jambeD2: {p: [-12, -10.8]}, jambeG1: {p: [8, -18.6]}, jambeG2: {p: [11.8, -10.8]},
    brasD1: {p: [-13.6, -40.6]}, brasD2: {p: [-22.4, -32.4]}, arme: {p: [-29.6, -20.6]},
    brasG1: {p: [13.6, -41]}, brasG2: {p: [22.8, -32.6]}, bouclier: {p: [28.4, -19.6]},
    oreilleD: {p: [-24.6, -62], parent: 'tete'}, oreilleG: {p: [20.4, -62], parent: 'tete'},
  },
  arme: {modele: 'gourdin', ancre: [-29.6, -20.6], angle: -58},
});
const ROUGE = P.fiches.gobelin;
// les autres gobelins : le même corps, d'autres couleurs (images de Kiki)
P.fiche(Object.assign({}, ROUGE, {
  id: 'gobelin-noir', nom: 'Gobelin noir', peau: '#4d4838', taille: 1.06,
  couleurs: {tache: '#8f8b60', groin: '#ea7350', creux: '#d59a45', griffe: '#a9c891', bandage: '#93452f', machoire: '#d8663f', langue: '#e23b9c', oeil: ['#8a0d00', '#ff4a1c', '#ffe08a'], lueur: '#ff8a5a', pagne: '#d3921f', rayure: '#4a2c10', leopard: true, crane: '#e3b431'},
  arme: Object.assign({}, ROUGE.arme, {couleur: '#5b4a3c', coupe: '#a98d62'}),
}));
P.fiche(Object.assign({}, ROUGE, {
  id: 'gobelin-corne', nom: 'Gobelin à grande corne', peau: '#e8662a', corne: 'grande', cadre: [-75, -142, 75, 12],
  couleurs: {groin: '#f3c3bd', creux: '#ffe3ae', oeil: ['#1446c8', '#38c4ff', '#ffffff'], langue: '#7a2ac0', pagne: '#dcbd8c', rayure: '#4a3826'},
}));
})();
