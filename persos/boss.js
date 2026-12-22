/* ============================================================
   Le gros gobelin, boss (22/12, d'après l'image de Kiki). Même pinceau et mêmes règles que persos/monstres.js.
   Ses codes : masse framboise sans cou, ventre énorme à bourrelets, taches de mousse, groin rose, petits yeux jaunes,
   dents serrées, couronne de pierres et de cornes avec une épée plantée dans le crâne, chaîne au cou, avant-bras bandés,
   grosses mains à griffes claires, pagne noir, boulet à pointes à la hanche.
   Dessiné tourné vers la gauche ; le jeu l'affiche en miroir, ~0,55 fois la hauteur de l'écran.
   ============================================================ */
(function () {
'use strict';
const P = window.Poupee, Z = P.Z, {cles, passage, etoile4, nuage, poly, DOUX, VIF, LANCE, TAU, borne} = P.outils;
const TETE = 'M -4,-101 C 10,-101 20,-96 22.6,-86 C 24.6,-78 24,-69 20,-64.4 C 14,-59.4 -22,-59.4 -28,-64.4 C -32,-69 -32.6,-78 -30.6,-86 C -28,-96 -18,-101 -4,-101 Z';
const CORPS = 'M -19,-81 C -30,-78 -35.6,-70 -35,-60 C -34.4,-54 -36.6,-48 -37.4,-41 C -38.6,-27 -27,-16.6 -2,-16.6 C 24,-16.6 37,-27 36.4,-41 C 36,-48 33.8,-54 34.4,-60 C 35,-71 29,-79 18,-81.6 C 6,-83.4 -8,-83.4 -19,-81 Z';

P.corps.gros = f => {
  const peau = f.peau, C = Object.assign({mousse: '#a3a63a', groin: '#f2b3b0', griffe: '#d9dcc0', bandage: '#dcd0ae', acier: '#8e959b', pierre: '#8d8f86', or: '#e3b431'}, f.couleurs);
  const OS = P.osDe(f), c = [], D = {force: .7};
  const mousse = (p, l) => { for (const d of l) p.forme(d, C.mousse, {taille: 'p', force: .5}); };
  /* jambes : deux poteaux courts, trois ongles */
  for (const [a, b, z] of [['jambeD1', 'jambeD2', Z.jambeD], ['jambeG1', 'jambeG2', Z.jambeG]]) {
    const [hx, hy] = OS[a].p, [x, gy] = OS[b].p;
    c.push({os: a, z, dessin(p) { p.forme(P.capsule(hx, hy, x, gy, 10.4, 7.6), peau, D); }});
    c.push({os: b, z: z + 1, dessin(p) {
      p.forme(P.capsule(x, gy, x + .4, -6.4, 7.4, 6), peau, D);
      p.forme(`M ${x + 6.4},-9 C ${x + 8.6},-5.6 ${x + 8.6},-2 ${x + 6.8},0 L ${x - 10},0 C ${x - 13.6},0 ${x - 14.4},-3 ${x - 12.6},-5.4 C ${x - 9.8},-8 ${x - 6.6},-8.6 ${x - 4},-10 C ${x - 1},-11.6 ${x + 4.4},-11.6 ${x + 6.4},-9 Z`, peau, D);
      for (const [dx, k] of [[.4, .9], [-5.4, 1], [-11.4, 1.06]]) p.forme(`M ${x + dx - 3 * k},0 C ${x + dx - 3.8 * k},-2.8 ${x + dx - 1.6 * k},-5.2 ${x + dx + .8 * k},-4.8 C ${x + dx + 3 * k},-4.2 ${x + dx + 3.2 * k},-1.4 ${x + dx + 2.6 * k},0 Z`, C.griffe, {taille: 'p', force: 1.3});
    }});
  }
  /* pagne noir en pointe, puis le boulet à la hanche */
  c.push({os: 'torse', z: Z.jambeG + 5, souple: {cle: 'jupe', y: -22}, dessin(p) {
    const d = 'M -26,-25 Q -2,-19 25,-25 C 24,-19 20,-15 15,-13.6 C 11,-12.4 9,-9 7.4,-3.4 C 4,-7.4 1.6,-10.4 -3,-11.4 C -7.4,-12 -10,-10.4 -13,-8 C -15,-11.4 -24,-15 -26,-25 Z';
    p.forme(d, '#2f3138', {taille: 'm', force: 1.3}); p.trait('M -14,-19 Q -13,-14 -13,-10 M 1,-18.4 Q 4,-12 6.6,-6.4 M 13,-19 Q 13.4,-16 12.6,-14', '#191a20', .8, .8);
  }});
  c.push({os: 'torse', z: Z.torse + 2, souple: {cle: 'boule', y: -40}, dessin(p) {
    p.trait('M 27,-45 L 31.4,-36', C.acier, 2.2); p.trait('M 27,-45 L 31.4,-36', P.fonce(C.acier, .6), .6);
    let d = ''; for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? 9 : 12.6; d += (i ? 'L ' : 'M ') + (34 + Math.cos(a) * r).toFixed(2) + ',' + (-26 + Math.sin(a) * r).toFixed(2) + ' '; }
    p.forme(d + 'Z', '#b7babb', {taille: 'g', force: 1.1}); p.forme(P.ell(34, -26, 8.6, 8.6), '#c9cccd', {taille: 'g', force: 1});
    for (const [x, y] of [[31, -29], [36, -30.4], [38.6, -25.4], [33.4, -23.6], [29, -23], [35.6, -20.4]]) p.forme(`M ${x - 1.5},${y + 1} L ${x - .3},${y - 2} L ${x + 1.5},${y + 1} Z`, '#878b8e', {taille: 0});
  }});
  /* corps : une énorme poire, poitrine tombante et gros ventre */
  c.push({os: 'torse', z: Z.torse, souple: {cle: 'ventre', y: -66, ventre: true}, dessin(p) {
    p.forme(CORPS, peau, {taille: 'g', force: 1.1});
    p.dans(CORPS, () => {
      mousse(p, ['M -40,-66 C -34,-71 -28,-66 -31,-59 C -33,-53 -29,-51 -34,-48 L -42,-50 Z', 'M 38,-68 C 31,-72 26,-66 29,-60 C 33,-57 30,-52 35,-50 L 42,-54 Z', 'M -34,-36 C -28,-41 -23,-35 -25,-29 C -20,-28 -18,-21 -24,-18 L -40,-22 Z', 'M 14,-20 C 16,-28 22,-27 22,-33 C 25,-39 32,-37 33,-31 L 38,-20 L 16,-14 Z']);
      p.portee(P.ell(-3, -72, 34, 14), CORPS, peau, {dy: 5, flou: 8, force: 1.1});                      // l'ombre de la tête
      const seins = 'M -34,-60 C -33,-50 -18,-47 -4,-49.4 C 12,-47 31,-50 33,-60 L 33,-74 L -34,-74 Z', bedon = 'M -40,-46 C -24,-41 20,-41 38,-46 C 40,-28 26,-17.6 -1.6,-17.6 C -28,-17.6 -42,-28 -40,-46 Z';
      p.portee(seins, CORPS, peau, {dy: 2.6, flou: 3.4, force: 1}); p.ctx.save(); p.ctx.clip(new Path2D(seins)); p.forme(CORPS, peau, {taille: 'g', force: 1}); mousse(p, ['M -40,-66 C -34,-71 -28,-66 -31,-59 C -33,-53 -29,-51 -34,-48 L -42,-50 Z', 'M 38,-68 C 31,-72 26,-66 29,-60 C 33,-57 30,-52 35,-50 L 42,-54 Z']); p.portee(P.ell(-3, -72, 34, 12), CORPS, peau, {dy: 4, flou: 7, force: 1.1}); p.ctx.restore();
      p.halo(-10, -33, 17, '#e8707c', .45);
      p.forme(P.ell(-5, -30.6, 1.5, 2.1), P.fonce(peau, .4), {taille: 0});
    });
  }});
  /* la chaîne : de gros maillons de fer, qui pendent sur la poitrine */
  c.push({os: 'torse', z: Z.torse + 3, souple: {cle: 'collier', y: -66}, dessin(p) {
    const N = 11; for (let i = 0; i < N; i++) {
      const u = i / (N - 1), x = -29 + u * 54, y = -63 + Math.sin(Math.PI * u) * 13, a = Math.atan2(Math.cos(Math.PI * u) * 13 * Math.PI, 54) * 180 / Math.PI;
      p.repere(x, y, a + (i % 2 ? 26 : -20), () => { p.portee(P.ell(0, 0, 4, 2.9), P.ell(0, 0, 7, 7), peau, {dy: 1.6, flou: 2, force: .8}); p.forme('M -4.2,0 C -4.2,-3.8 4.2,-3.8 4.2,0 C 4.2,3.8 -4.2,3.8 -4.2,0 Z', i % 2 ? '#7c838a' : C.acier, {taille: 'p', force: 1.5}); p.forme(P.ell(0, 0, 1.7, .95), '#2a2a30', {taille: 0}); });
    }
  }});
  /* bras : très gros, avant-bras bandés, mains énormes */
  for (const [a, b, m, z] of [['brasD1', 'brasD2', 'arme', Z.torse + 6], ['brasG1', 'brasG2', 'bouclier', Z.torse + 8]]) {
    const [ex, ey] = OS[a].p, [cx, cy] = OS[b].p, [mx, my] = OS[m].p, n = Math.hypot(mx - cx, my - cy), ux = (mx - cx) / n, uy = (my - cy) / n, s = a === 'brasD1' ? -1 : 1;
    c.push({os: a, z, dessin(p) {
      const d = P.capsule(ex, ey, cx, cy, 11.6, 8.2); p.forme(d, peau, {taille: 'g', force: 1});
      p.dans(d, () => mousse(p, [`M ${ex + s * 2},${ey - 8} C ${ex + s * 8},${ey - 9} ${ex + s * 9},${ey - 2} ${ex + s * 4},${ey} C ${ex + s * 7},${ey + 5} ${ex + s * 1},${ey + 7} ${ex - s * 1},${ey + 2} Z`, `M ${cx - s * 3},${cy - 5} C ${cx + s * 4},${cy - 8} ${cx + s * 7},${cy - 2} ${cx + s * 4},${cy + 3} L ${cx - s * 4},${cy + 5} C ${cx - s * 7},${cy + 1} ${cx - s * 2},${cy - 1} ${cx - s * 3},${cy - 5} Z`]));
    }});
    c.push({os: b, z: z + 1, dessin(p) {
      p.forme(P.capsule(cx, cy, mx, my, 7.8, 6.6), peau, {force: .6});
      const pt = (d, t) => (cx + ux * d - uy * t).toFixed(2) + ',' + (cy + uy * d + ux * t).toFixed(2);
      for (let i = 0, k = 4, pas = n * .74 / k; i < k; i++) {
        const d = 1.4 + pas * i, r = 8.6 - i * .35, l = pas + 1.2, q = i % 2 ? .8 : -.6;
        p.forme(`M ${pt(d - q, -r)} Q ${pt(d - 1.6, 0)} ${pt(d + q, r)} L ${pt(d + l + q, r - .3)} Q ${pt(d + l - 1.4, 0)} ${pt(d + l - q, -r + .3)} Z`, i % 2 ? P.fonce(C.bandage, .93) : C.bandage, {taille: 'p', force: 1.5});
      }
    }});
    c.push({os: b, z: z + 1.5, dessin(p) { p.repere(mx, my, Math.atan2(uy, ux) * 180 / Math.PI - 90, () => {
      const g = (x, y, r) => p.repere(x, y, r, () => p.forme(P.ell(0, 0, 2.9, 3.6), C.griffe, {taille: 'p', force: 1.3}));
      g(-7.6, 13.4, 16); g(-1.4, 16.4, 4); g(5, 14.8, -12); g(9.6, 6.6, -42);
      p.forme('M -6.4,-3.4 C -9.6,-.6 -11,3.4 -11,7.4 C -11,11.6 -10,13.8 -7.8,13.9 C -5.6,13.9 -4.8,11.6 -4.6,9.4 C -4.4,13.4 -3.6,16.6 -1.2,16.6 C 1,16.6 1.8,13.4 1.8,10 C 2.4,13 3.6,15.2 5.6,14.6 C 7.8,13.8 7.4,10.4 6.6,7 C 8.4,8.6 10.4,8.4 11.2,6.6 C 12,4 10,-.4 6.4,-3.4 C 3,-5.4 -3,-5.4 -6.4,-3.4 Z', peau, {taille: 'g', force: .8});
    }); }});
  }
  /* tête : posée dans les épaules */
  const T = Z.tete;
  c.push({os: 'tete', z: T - 2, dessin(p) {   // l'épée plantée dans le crâne (on n'en voit que la poignée), derrière la couronne
    p.repere(-4, -104, 5, () => {
      p.forme('M -2.2,2 L -2.2,-12 L 2.2,-12 L 2.2,2 Z', '#c9ccd2', {taille: 'p'});
      p.forme('M -13,-14.6 C -9,-11.6 -5,-11.4 0,-11.8 C 5,-11.4 9,-11.6 13,-14.6 C 12,-9.6 7,-6.8 0,-7 C -7,-6.8 -12,-9.6 -13,-14.6 Z', '#6b5a48', {taille: 'p', force: 1.4});
      p.forme(P.ell(0, -10, 3.4, 3.2), C.or, {taille: 'p', force: 1.3});
      p.forme('M -2.4,-13 L 2.4,-13 L 2.8,-21 L -2.8,-21 Z', '#584a3e', {taille: 'p', force: 1.2});
      p.forme('M -3,-21 L 3,-21 C 6.4,-25 5.4,-29.4 0,-33.4 C -5.4,-29.4 -6.4,-25 -3,-21 Z', '#8a7a62', {taille: 'm', force: 1.2});
    });
  }});
  c.push({os: 'tete', z: T, dessin(p) {
    p.forme(TETE, peau, {taille: 'g', force: 1.1});
    p.dans(TETE, () => mousse(p, ['M -30,-90 C -23,-93 -19,-86 -23,-81 C -20,-77 -26,-74 -33,-76 Z', 'M 14,-92 C 20,-94 27,-88 25,-81 C 20,-79 19,-84 14,-85 Z']));
  }});
  const front = 'M -40,-112 L 32,-112 L 28,-82.6 C 21,-80 14,-78.6 8,-79.2 C 2.4,-79.6 .4,-86.6 -5.6,-87.4 C -11.6,-86.6 -13.4,-79.6 -19,-79 C -25,-78.6 -31,-80 -36,-82.6 Z';
  c.push({os: 'tete', z: Z.visage + .5, si: {arcade: 'froncee'}, dessin(p) { p.dans(TETE, () => {
    p.portee(front, TETE, peau, {dy: 2, flou: 2.4, force: 1.1}); p.ctx.save(); p.ctx.clip(new Path2D(front)); p.forme(TETE, peau, {taille: 'g', force: 1.1});
    mousse(p, ['M -30,-90 C -23,-93 -19,-86 -23,-81 C -20,-77 -26,-74 -33,-76 Z', 'M 14,-92 C 20,-94 27,-88 25,-81 C 20,-79 19,-84 14,-85 Z']);
    p.trait('M -22,-88 Q -14,-91.6 -9,-88.6 M -2,-88.8 Q 4,-91.6 13,-88', P.fonce(peau, .58), 1.1, .7); p.ctx.restore();
  }); }});
  c.push({os: 'tete', z: Z.coiffe, dessin(p) {   // la couronne : des pierres, et des cornes
    const corne = (x, y, r, h) => p.repere(x, y, r, () => p.forme(`M -3.8,1 C -3.6,-${h * .5} -1,-${h * .85} 3.4,-${h} C 2.4,-${h * .6} 4,-${h * .3} 3.8,1 Z`, '#e6dcc0', {taille: 'm', force: 1.3}));
    corne(-27, -93, -26, 14); p.ctx.save(); p.ctx.translate(-8, 0); p.ctx.scale(-1, 1); corne(-27, -93, -26, 14); p.ctx.restore();
    corne(-14, -98.6, -10, 10); corne(7, -98.8, 6, 11);
    // pierres taillées à la diable : chacune sa forme, une facette claire en haut
    [[-27, -90.6, 4.6, 0], [-21.4, -94, 5.2, 1], [-14.6, -97, 4.8, 2], [-8.6, -98.4, 5.4, 0], [-1.6, -99, 5, 1], [5, -97.8, 5.6, 2], [11.6, -95.4, 4.8, 0], [17.4, -91.6, 5, 1]].forEach(([x, y, r, g], i) => {
      const pt = Array.from({length: 7}, (_, k) => { const a = k * TAU / 7 + i * 1.7, q = r * (.82 + .3 * Math.abs(Math.sin(i * 5.3 + k * 2.9))); return [x + Math.cos(a) * q * 1.12, y + Math.sin(a) * q * .92]; });
      p.forme('M ' + pt.map(v => v.map(n => n.toFixed(2)).join(',')).join(' L ') + ' Z', ['#7f8279', '#676b66', '#8d9083'][g], {taille: 'm', force: 1.7});
      p.dans('M ' + pt.map(v => v.join(',')).join(' L ') + ' Z', () => p.forme(P.ell(x - r * .3, y - r * .45, r * .6, r * .34, -18), 'rgba(235,238,220,.34)', {taille: 0}));
    });
  }});
  const groin = 'M -5.6,-87.6 C -1.4,-87.6 1,-84.4 3.2,-81 C 5.6,-77.8 8.6,-76.4 8.8,-73.2 C 9,-69.6 5,-67.8 1,-68.2 C -1.6,-68.6 -3.4,-70.2 -5.6,-70.2 C -7.8,-70.2 -9.6,-68.6 -12.2,-68.2 C -16.2,-67.8 -20.2,-69.6 -20,-73.2 C -19.8,-76.4 -16.8,-77.8 -14.4,-81 C -12.2,-84.4 -9.8,-87.6 -5.6,-87.6 Z';
  c.push({os: 'tete', z: Z.cheveux, dessin(p) {
    p.portee(groin, TETE, peau, {dy: 2, flou: 2.6, force: .9}); p.forme(groin, C.groin, {taille: 'g', force: .8});
    p.forme('M -15.6,-71.2 C -16.2,-75.4 -13.6,-78.8 -10.6,-79 C -9.4,-76.2 -9.6,-72.6 -11.2,-71 C -12.6,-70 -14.8,-70 -15.6,-71.2 Z', '#4a1620', {taille: 'p'}); p.forme('M 4.4,-71.2 C 5,-75.4 2.4,-78.8 -.6,-79 C -1.8,-76.2 -1.6,-72.6 0,-71 C 1.4,-70 3.6,-70 4.4,-71.2 Z', '#4a1620', {taille: 'p'});
  }});
  const O = [-24, 14], yeux = (nom, dessin) => c.push({os: 'tete', z: Z.visage, si: {yeux: nom}, dessin}), sombre = P.fonce(peau, .3);
  const brille = (p, k) => O.forEach(x => { const y = -76; p.forme(P.ell(x, y, 4.9, 4.1), sombre, {taille: 0}); p.halo(x, y, 8.4 * k, '#ffd84a', .5); p.forme(P.ell(x, y + .2, 3.4 * k, 2.9 * k), '#f3b21c', {taille: 0}); p.forme(P.ell(x - .2, y + .1, 2.2 * k, 1.9 * k), '#fff0a0', {taille: 0}); p.forme(P.ell(x - .4, y + .2, .9 * k, 1.3 * k), '#4a1405', {taille: 0}); });
  yeux('ouverts', p => brille(p, 1)); yeux('concentres', p => brille(p, 1.2));
  yeux('fermes', p => O.forEach(x => p.trait(`M ${x - 3.6},-76 Q ${x},-73.4 ${x + 3.6},-76`, sombre, 1.4)));
  yeux('serres', p => O.forEach((x, i) => { const s = i ? -1 : 1; p.trait(`M ${x - 3 * s},-79 L ${x + 3 * s},-76 L ${x - 3 * s},-73`, sombre, 1.9); }));
  yeux('croix', p => O.forEach(x => p.trait(`M ${x - 3},-79 L ${x + 3},-73 M ${x + 3},-79 L ${x - 3},-73`, sombre, 2)));
  const gueule = (nom, h, dents) => c.push({os: 'tete', z: Z.visage + .2, si: {bouche: nom}, dessin(p) {
    const b = -61.6 + h, trou = `M -24.6,-68.4 C -16,-66.4 6,-66.4 15.4,-68.4 C 16.6,-65 15,${b - 1} 10.6,${b} C 4,${b + 1.6} -13,${b + 1.6} -19.8,${b} C -24.4,${b - 1} -26,-65 -24.6,-68.4 Z`;
    const l = `M -28,-70.8 C -18,-68.2 8,-68.2 18.8,-70.8 C 21,-65 18,${b + 2} 12,${b + 3.4} C 4,${b + 5} -14,${b + 5} -21.4,${b + 3.4} C -27.4,${b + 2} -30.2,-65 -28,-70.8 Z`;
    p.portee(l, TETE, peau, {dy: 1.4, flou: 2, force: .7}); p.forme(l, P.clair(peau, .12), {taille: 'm', force: 1.1}); p.forme(trou, '#23090f', {taille: 0});
    p.dans(trou, () => {
      if (h > 2) p.forme(P.ell(-4.6, b + 1, 12, 5), '#8b2b52', {taille: 'p', force: 1.2});
      for (let i = 0; i < 9; i++) { const x = -23 + i * 4.5; p.forme(`M ${x},-70 L ${x + 4},-70 L ${x + 2.1 + (i % 2 ? .4 : -.4)},${-64.4 + (i % 2) * .8} Z`, '#efe8d2', {taille: 'p'}); }
      if (dents) for (let i = 0; i < 8; i++) { const x = -21 + i * 4.6; p.forme(`M ${x},${b + 2} L ${x + 4.2},${b + 2} L ${x + 2.1},${b - 4 - (i % 2)} Z`, '#e4dcc4', {taille: 'p'}); }
    });
  }});
  gueule('normale', 0, true); gueule('serree', -1, true); gueule('grimace', .6, true); gueule('cri', 7.6, true);
  return c;
};

P.fiche({
  id: 'boss-gobelin', nom: 'Gros gobelin', monstre: true, boss: true, corps: 'gros', tete: TETE, peau: '#b43c50', cadre: [-100, -148, 100, 14],
  os: {
    racine: {p: [0, -24]}, torse: {p: [0, -26]}, tete: {p: [-4, -66], e: 1.06, d: [-1, 1]},
    jambeD1: {p: [-15.6, -26]}, jambeD2: {p: [-18.6, -14.6]}, jambeG1: {p: [14.6, -26]}, jambeG2: {p: [18, -14.6]},
    brasD1: {p: [-32, -68]}, brasD2: {p: [-48, -50]}, arme: {p: [-54, -29]}, brasG1: {p: [31.6, -68]}, brasG2: {p: [48, -50]}, bouclier: {p: [54, -29]},
  },
});
P.fiches['boss-gobelin'].lame = [[-54, -14], [-52, -34]];
P.pendules['boss-gobelin'] = {jupe: {os: 'torse', p: [0, -24], g: 280, frein: 8, k: .9, max: 18}, boule: {os: 'torse', p: [27, -45], g: 200, frein: 5, k: 1, max: 30}, collier: {os: 'torse', p: [-2, -66], g: 260, frein: 6, k: .7, max: 14}, ventre: {os: 'torse', p: [0, -40], g: 420, frein: 7, k: 1.2, max: 10}};
})();
