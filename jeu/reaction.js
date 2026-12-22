/* ============================================================
   Le chant réagit au joueur : une note ratée éteint la mélodie, la prochaine réussite la rallume.
   (Le reste de la musique continue : c'est ce qui donne l'impression de la jouer.)
   On n'a pas les instruments séparés. On écoute donc la musique en direct (analyse), on y cherche la note la plus
   forte du médium-aigu (le chant), et on creuse cette note et ses harmoniques avec des filtres, qui la suivent.
   Rien à préparer ni à télécharger. Coûte une petite analyse toutes les 14 ms, seulement pendant que le chant est éteint.
   Mesuré sur Zelda's Theme (22/12) : chant -25 dB, harpe -1 à -5 dB, basse intacte. Filtres plus larges = harpe abîmée.
   Une note de la harpe (n.harpe, 2e pouce) ne touche pas au chant.
   Éteint par défaut (reagir = false) : allumé par l'essai à l'aveugle (duel.js) et par l'accueil pour les partitions de mélodie (vif.js).
   ============================================================ */
"use strict";
let reagir = false, reaction = null;
const CREUX_DB = -26, CHANT_MIN = 330, CHANT_MAX = 1700;   // du mi4 au sol#6

function creerReaction(ctx, sortie) {
  const analyse = ctx.createAnalyser();
  analyse.fftSize = 4096; analyse.smoothingTimeConstant = 0;
  let n = analyse;
  const filtres = [];
  for (let k = 1; k <= 5; k++) {
    const f = ctx.createBiquadFilter();
    f.type = 'peaking'; f.Q.value = 10; f.gain.value = 0; f.frequency.value = 600 * k;   // gain 0 : ne change rien au son
    n.connect(f); n = f; filtres.push(f);
  }
  n.connect(sortie);
  return {ctx, entree: analyse, analyse, filtres, spectre: new Float32Array(analyse.frequencyBinCount), tu: false, vu: 0};
}
// où brancher la musique : directement sur la sortie, ou à travers les filtres
function sortieMusique() {
  reaction = reagir ? creerReaction(actx, bus) : null;
  return reaction ? reaction.entree : bus;
}
// cherche la note du chant et place les filtres dessus
function suivreChant(r) {
  const s = r.spectre, pas = r.ctx.sampleRate / r.analyse.fftSize;
  r.analyse.getFloatFrequencyData(s);
  let j = Math.ceil(CHANT_MIN / pas);
  for (let i = j + 1; i * pas < CHANT_MAX; i++) if (s[i] > s[j]) j = i;
  if (!(s[j] > -75)) return;
  const a = s[j - 1], b = s[j], c = s[j + 1], d = a - 2 * b + c, f = (j + (d ? .5 * (a - c) / d : 0)) * pas;
  r.filtres.forEach((x, k) => x.frequency.setTargetAtTime(Math.min(f * (k + 1), r.ctx.sampleRate * .45), r.ctx.currentTime, .003));
}
function eteindreChant(r, oui) {
  if (r.tu === oui) return;
  r.tu = oui;
  if (oui) suivreChant(r);
  for (const f of r.filtres) f.gain.setTargetAtTime(oui ? CREUX_DB : 0, r.ctx.currentTime, oui ? .03 : .012);
}
function boucleChant() {
  const r = reaction;
  if (!r || !r.tu || etat === 'fin' || etat === 'menu') return;
  const t = performance.now();
  if (t - r.vu > 13) { r.vu = t; suivreChant(r); }
  requestAnimationFrame(boucleChant);
}
ecouter('note', (j, n) => {
  if (!reaction || n.harpe || (j === 'MISS') === reaction.tu) return;
  eteindreChant(reaction, j === 'MISS');
  boucleChant();
});
