"use strict";
/* ============================================================
   L'équipe : quatre héros, un par ligne (le premier = la ligne du bas, et c'est lui le capitaine du panneau).
   Fiches dans persos/fiches.js, gestes dans persos/gestes.js ; c'est jeu/combat.js qui les filme et les anime.
   ============================================================ */
const EQUIPE = ['heros-vert', 'princesse', 'colosse', 'princesse-eaux'];
let equipeAPrepar = false;   // des images de Kiki viennent d'arriver : les films sont à refaire
let imagesPersos = Promise.resolve();
function chargerImagesPersos() {
  if (cle && window.Poupee) imagesPersos = Poupee.chargerImages(cle).then(neuf => { if (neuf) { equipeAPrepar = true; preparerCapitaine(true); peindreFond(); } });
}
