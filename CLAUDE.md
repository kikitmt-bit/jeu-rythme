# Jeu de rythme — instructions pour Claude

Jeu de rythme façon Theatrhythm (3DS / Final Bar Line sur Switch), joué au doigt sur téléphone.
Projet familial de Kiki : seuls Kiki (Pixel 7 Pro, Android) et son frère (peut-être iPhone) y jouent. Jamais vendu.
Kiki ne code pas : il dicte à la voix. Réponds-lui toujours en français, simplement, sans jargon.
Mémoire commune : `kiki-cerveau/projets/jeu-rythme/` (`CONTEXTE.md`, `CHANTIERS.md`, et **`PERSOS-HISTORIQUE.md`** = tout l'historique détaillé des passes de chaque perso et du HUD, à lire avant de créer ou retoucher un perso).

## En ligne
- Site : https://kikitmt-bit.github.io/jeu-rythme/ (GitHub Pages, branche `main`, racine). Chaque envoi sur `main` met le site à jour en ~1 min.
- Dépôt **public** : n'y mettre aucun secret.

## Structure
| Fichier | Rôle |
|---|---|
| `index.html` | La page du jeu : écrans (menu, mot de passe, pause, fin) et styles ; charge les 3 fichiers de `persos/` puis ceux de `jeu/`, **dans cet ordre** |
| `jeu/*.js` | Le code du jeu (JS pur, aucune dépendance), en **scripts classiques** (pas de modules ni d'outil de construction, comme `persos/`) ; ce qui est déclaré au premier niveau d'un fichier est visible des suivants. **Monter le `?v=` du fichier changé** dans `index.html` (sinon le téléphone garde l'ancien) |
| `jeu/reglages.js` | Fenêtres de jugement, `AUTO`, `DIR_ANGLE`, réglages mémorisés (`rythme-reglages`), `$`, `cv` (la toile) |
| `jeu/son.js` | Synthé WebAudio, `programmer`, horloge du morceau calée sur le haut-parleur (`synchroniser`, `tempsA`), musique MP3 (`source`) |
| `jeu/foret.js` | Le niveau intégré « Forêt d'émeraude » : composition originale + `partition()` |
| `jeu/moteur.js` | `NIVEAUX`, état de la partie, `nouvellePartie`, `noter` (score, chaîne, PV, jauge), entrées (doigts, clavier), `mettreAJour`. **Ne connaît ni le dessin ni le HUD** : il annonce (`annoncer('partie' / 'note' / 'coffre' / 'fin')`) et les autres s'abonnent (`ecouter`). Garder ça pour le futur 2e mode et le combat |
| `jeu/dessin.js` | Sprites pré-dessinés (notes, cibles, effets, `stylise`), décor (`DECORS`), `miseEnPage`, qualité, effets (`eclat`), `dessiner()` = l'image de chaque instant |
| `jeu/hud.js` | HUD façon Final Bar Line (bandeau, chaîne, score, TIME, panneau du capitaine), `peindreFond`, compteur de performances (`FPS`) |
| `jeu/equipe.js` | `EQUIPE` (les 4 héros, le premier = la ligne du bas), arrivée des images de Kiki (`imagesPersos`) |
| `jeu/combat.js` | **Le combat sous les notes** (22/12). Films pré-dessinés de chaque geste (`preparerCombat`, `FILMS_…` : nombre d'images et finesse), scénario calé sur la partition (`planifier` : vagues dans les silences, boss vers 59 %, attaque d'équipe sur la dernière note), PV des ennemis = notes restantes de la vague, `toucher` / `riposte`, compétences (`competence`, jauge pleine), `dessinerCombat` (derrière les notes) et `dessinerMots` (START, BOSS, CLEAR, dégâts, noms). S'abonne aux annonces du moteur |
| `jeu/menu.js` | Écrans, `lancer`, plein écran, geste retour, pause et décompte 3-2-1, records, écran de fin (`terminer`), niveaux en ligne, mot de passe, cache des musiques, réglages du menu |
| `jeu/essai.js` | **Page de test des partitions** (`index.html?test`, ou `atelier-partitions.html`) : boutons « Trop dur ici » / « On ne sent pas la musique » pendant la partie (marques gardées sur le téléphone, clé `rythme-marques`), « Copier les marques », « Regarder » (le jeu joue tout seul avec la musique), difficulté « Ancienne ». Sans `?test`, ne fait rien |
| `jeu/reaction.js` | **Le chant réagit** : note ratée = la mélodie s'éteint (filtres qui suivent en direct la note la plus forte), réussite suivante = elle revient. Éteint par défaut (`reagir`), allumé par l'essai et, à l'accueil, pour les morceaux de `REAGIT` (là où il suit bien le chant) |
| `jeu/duel.js` + `essai.html` | **Essai à l'aveugle** (`index.html?test&duel`) : Zelda's Theme en 3 partitions (Soleil, Lune, Étoile, ordre tiré au sort par téléphone, clé `rythme-duel-2` : 2e essai). 1er essai (22/12) : jouer la mélodie seule 5/5, mélodie coupée par la harpe 3/5, générateur du 20/12 2/5, tout trop facile. 2e essai : mélodie avec plus de flèches et de doubles 5/5, avec la harpe à l'autre pouce 4/5, les deux 4/5, difficulté « bien » partout, note de 1 à 5, « Copier mon avis ». Lit `niveaux/essai-theme-zelda.json` (hors catalogue) |
| `jeu/boucle.js` | Boucle de jeu (`boucle`), surveillance de la fluidité (`surveiller`, `cale60`), démarrage (chargé en dernier) |
| `niveaux/index.json` | Catalogue + chiffrement (sel, témoin). Généré par `outils/chiffrer.py`, ne pas éditer à la main. `notes` = combo maximal du Normal (une tenue compte double) ; `modes` = `{facile: {notes, niveau}, …}` (combo et note de difficulté 1-10 de chaque mode) |
| `niveaux/<id>.json` | Un niveau : tempo, décalages, partition |
| `niveaux/melodie-<id>.json` | Partitions écrites à partir de la mélodie (`outils/partitions/meneur.py --jeu`), jouées par l'accueil (`MELODIE` dans `jeu/vif.js`) à la place de l'analyse sur place. Zelda's Theme et Hyrule Field (à partir d'un MIDI) ; monter le `?v=` dans `vif.js` si le fichier change |
| `musiques/<id>.bin` | Musique, MP3 128 kbit/s **chiffré** (AES-256-GCM) |
| `persos/poupee.js` | **Le moule des personnages** : squelette, mannequin (tête, visage, bras, jambes), pinceau (ombrage), animations. Commun à tous = le style unique |
| `persos/pieces.js` | Pièces : coiffures, coiffes, tenues, armes, boucliers |
| `persos/fiches.js` | Les personnages : une fiche = des pièces + des couleurs |
| `persos/mouvements.js` | **Expressions et mouvements** (22/12) : visages (`P.expressions` : content, concentré, touché…), mouvements propres à chacun des 4 persos (`P.mouvements[id]` : `danse` sur 4 temps, `attaque`, `touche`), pièces souples calculées toutes seules (pendules : `bonnet`, `meches`, `jupe`, `ventre` ; réglages par perso dans `P.pendules`), pieds posés au sol, traînée de l'arme (`trainee: [début, fin, durée, couleur, sens]`) et effet dessiné devant (`effet(ctx, t, ou)` : éclat, poussière, gouttes) |
| `persos/monstres.js` | **Les monstres** (22/12 : gobelin rouge, noir, à grande corne) : même pinceau et même squelette que les héros, corps à eux (`P.corps[nom]`, fiche avec `corps: 'gobelin'`, `monstre: true`), os en plus (`oreilleD`, `oreilleG`), leurs visages dans leurs couches (`si`). Couleurs dans `couleurs` de la fiche : une déclinaison = une fiche de plus. Dessinés tournés vers la gauche, affichés en miroir (`fabrique(…, {miroir: true})` garde la lumière du même côté). Mouvements (`danse`, `attaque`, `touche`, `mort`) dans `mouvements.js` |
| `persos/boss.js` | Le gros gobelin (`boss-gobelin`, d'après l'image du gros gobelin de Kiki) : corps, fiche, gestes (`garde`, `coup`, `recul`, `souffle`, `marche`, `mort`). Plus grand que les autres : option `cadre` de la fiche |
| `persos/gestes.js` | Les gestes **du combat** des 4 héros : `garde` (posture, 2 temps), `coup` / `coup2` (courts, sur place), `recul`, `saut` (en boule, le jeu fait la roulade), `joie` ; et les mêmes noms pour les gobelins. Chargé en dernier |
| `atelier.html` | Atelier des persos (voir un perso, ses animations, ses visages, au ralenti, ombrage, squelette) |
| `atelier-menu.html` + `atelier-menu.js` | **Maquette du menu** (chantier 2.1, rien de branché au jeu) : titre, menu principal, morceaux, équipe, résultats animés, options ; `?ecran=titre\|menu\|morceaux\|equipe\|resultats\|options`, `&fige` = animations arrêtées (captures). Lit records, réglages et clé du téléphone, n'écrit rien. Persos en films pré-dessinés (16 images par animation, une image recopiée par perso) |
| `images/persos.bin` | Images fournies par Kiki (épée et bouclier du héros, emblème de la princesse des eaux, triforce), **chiffrées** : JSON `{nom.png: PNG base64}`, paquet `?v=4`. Sans mot de passe : losange doré. Ajouter une image = **redonner toutes les images** à `chiffrer.py images` (paquet réécrit en entier : déchiffrer l'ancien d'abord) |
| `decors/<id>.webp` | Décor fixe de chaque niveau (1536×1024, fait avec ChatGPT par Kiki), déclaré dans `DECORS`, peint une seule fois dans le fond. Image immobile ; changer `?v=` si elle change. Prompt en 3 blocs : voir le CONTEXTE du cerveau |
| `polices/` | Polices (OFL) : Cinzel 700/900, Libre Baskerville 700 (HUD) ; M PLUS Rounded 1c 700/800 (menus, typo ronde, via fontsource) |
| `reserve/solarus-alttp-pack.zip.bin` | Réserve **chiffrée** du pack Solarus ALTTP envoyé par Kiki, pour piocher plus tard |
| `outils/chiffrer.py` | Verrouille musiques (`morceau`), images (`images`), fichiers (`fichier`) ; `changer` = nouveau mot de passe |
| `outils/partitions/` | **Atelier de partitions** (chantier 1.1) : d'un MP3 à un niveau en 3 difficultés vérifié. `atelier.py` (`analyser`, `proposer [--ecrire]`, `verifier`, `marques`, `frappes`), fiches des morceaux dans `morceaux/<id>.json` (réglages, retouches, marques de Kiki). Mode d'emploi complet : `outils/partitions/LISEZMOI.md` |
| `outils/analyse/` | Ancien outil (script jetable de la 1re partition de GFF, `partition_gff.py`) : historique seulement, remplacé par `outils/partitions/` |
| `outils/persos/` | `capture.js` (captures de l'atelier, `MDP=…` pour les images chiffrées), `comparer.py` (modèle de Kiki / poupée côte à côte) |
| `outils/perf/mesure.js` | Coût d'une image (rendu logiciel) |
| `outils/menu/` | Maquette du menu : `capture.js` (captures figées, finesse 2 pour Kiki), `verif.js` (rien hors écran, zones à toucher ≥ 44 px, textes coupés), `parcours.js` (parcours au doigt), `perf.js` (coût par image) ; comparaison avec les modèles de Kiki : `outils/persos/comparer.py` (modèles dans le cerveau, jamais ici) |
| `outils/tests/` | `records-pause.js` (pause, décompte 3-2-1, records), `partie-auto.js` (partie simulée complète, doit donner 9 999 999 ; `node outils/tests/partie-auto.js 8765 gff expert`), `pixels.js` + `comparer-pixels.py` (captures à horloge et hasard figés du menu et de 3 instants de `?auto&niveau=gff`, comparées pixel par pixel avec une ancienne version : pour vérifier qu'un rangement du code ne change rien à l'image) |
| `manifest.webmanifest`, `icones/` | Installation sur l'écran d'accueil (plein écran, paysage) |

## Règles absolues
1. **Jamais de musique ni d'image de jeu en clair dans le dépôt** (Nintendo, Square Enix…) : seulement des `.bin` chiffrés. `.gitignore` bloque les `.mp3`.
   Les ressources Nintendo, c'est **Kiki qui les fournit** (envoyées dans la conversation) ; Claude ne les télécharge pas et ne dessine pas de personnages existants.
2. **Jamais le mot de passe familial dans un fichier**, un commit, un message de commit ou le cerveau. Kiki le redonne dans la conversation ; le passer par `MDP_FAMILLE=... python3 outils/chiffrer.py ...`.
   Oublié : bouton « Clé de secours » du menu (visible téléphone déverrouillé) → il colle la clé → `CLE_FAMILLE=... python3 outils/chiffrer.py ...`. Jamais écrite en clair nulle part.
   **PC Windows de Kiki (accord du 22/12)** : Kiki a lancé `python outils/chiffrer.py ouvrir`. Tout est déverrouillé HORS du dépôt dans `Documents\ChatGPT\jeu-rythme-prive` (`images/`, `musiques/`, `reserve/`), avec la clé protégée par la session Windows : sur ce PC, `chiffrer.py` ne demande plus rien. Ne jamais copier ce dossier dans le dépôt ni l'envoyer ailleurs. Le mot de passe du site reste en place.
3. Changer le mot de passe : `MDP_FAMILLE=ancien MDP_NOUVEAU=nouveau python3 outils/chiffrer.py changer` (ou `CLE_FAMILLE=...` pour l'ancien) rechiffre tous les `.bin` ; chacun retape ensuite le nouveau mot de passe dans le jeu.

## Format d'un niveau (`niveaux/<id>.json`)
Écrit par l'atelier (`outils/partitions/atelier.py proposer <id> --ecrire`), pas à la main.
`bpm`, `grille` (s, premier temps de la grille dans le MP3), `avance` (s de silence avant le MP3, 1,5), `fin` (s dans le MP3 où la partie se termine), `musique`, `difficulte` (`{facile: 2, normal: 5, expert: 8}`, note de 1 à 10), puis `partitions` : `{facile: [...], normal: [...], expert: [...]}` (+ `ancienne` pour GFF, visible seulement avec `?test`). Ancien format encore lu par le jeu : `notes` seul = Normal. Une note par ligne :
`{"y": "t"|"h"|"s", "t": temps dans le MP3 (s), "l": piste 0-3 (0 = grave, en bas en paysage), "e": fin de tenue, "d": sens du glissé (u, d, l, r, ur, ul, dr, dl), "p": n° de note double}`.
y : t = taper, h = tenue (compte 2 dans le combo : tête + queue), s = glissé.

## Gameplay (décisions de Kiki)
- Paysage = style Switch (notes de gauche à droite, cibles à droite, pistes dans la moitié haute, le bas pour les pouces). **Pas de portrait** : un écran demande de tourner le téléphone et la partie se met en pause.
- On touche **n'importe où** (le moment compte, pas l'endroit), 1 ou 2 pouces. Surtout une note à la fois ; doubles (barre **bleue**) et tenue d'un pouce + tape de l'autre aux moments forts. Le geste « retour » d'Android est ignoré en partie.
- **Score** (16/11) : 9 999 999 pour une partie parfaite (tout en Critical), quel que soit le morceau (`SCORE_MAX`, `scoreBrut` / `poidsMax`).
- **Difficulté** (17/11, demande de Kiki) : 3 **vraies partitions différentes** par morceau (Facile, Normal, Expert : nombre de notes, gestes, doubles, flèches différents), la vitesse n'est **pas** une difficulté (c'est un réglage de confort à part). Chaque mode a une **note de 1 à 10** calculée sur la partition : elle dépend de la musique (un morceau calme peut valoir 2 / 4 / 5, un déchaîné 2 / 4 / 7). Choix au menu (mémorisé : `reglages.difficulte`, `?difficulte=expert` pour les tests), affiché dans le bandeau (couleur du logo + « EXPERT 8 »). `MODES`, `modeJoue()` dans `jeu/menu.js`. La Forêt d'émeraude n'a que Normal.
- **Records** (16/11) : sur le téléphone, `localStorage` clé `rythme-records` = `{morceau: {facile|normal|expert: {score, rang, combo, full}}}` (meilleur de chaque, séparément, par difficulté). Les anciens records de GFF (avant le 17/11) sont restés sous « normal ». Seules les parties **terminées** comptent, et pas `?auto`. L'écran de fin dit « Nouveau record ! » avec l'ancien ; le menu montre le record sous chaque morceau. Tests : `outils/tests/records-pause.js` (pause, décompte, records) et `outils/tests/partie-auto.js` (partie simulée complète).
- **Pause** : à la reprise, décompte 3-2-1 (`etat = 'decompte'`, `PAS_DECOMPTE` 0,8 s par chiffre) : son suspendu et notes figées (dt = 0), chiffres pré-dessinés (`CHIF.decompte`), horloge resynchronisée à la fin (`finDecompte`). Toucher le bandeau pendant le décompte redonne la pause.
- Notes façon Final Bar Line : rond rouge à point blanc (taper), vert + bande (maintenir), doré avec grande flèche blanche (glisser), cibles sombres cerclées de blanc, « CRITICAL » arc-en-ciel, « CHAIN » en haut au centre.
- **HUD façon Final Bar Line** : pistes = fins traits blancs, cibles = gros anneaux à droite (x = W − 0,298 H, pistes de 0,2 H à 0,554 H) ; bandeau du titre en haut à gauche (jaquette, difficulté selon notes/s : Facile < 1,5, Normal < 2,5, Difficile < 3,5, Expert ; **toucher le bandeau = pause**) ; chaîne en haut au centre, score en haut à droite, barre TIME en bas, panneau du capitaine (`EQUIPE[0]`) en bas à droite. Critical = cercle magique de la couleur de la note.
  Coffres sur les notes : codés puis **mis de côté par Kiki le 14/11** (`COFFRES_SUR_NOTES = false`, code gardé). Le coup spécial est revenu le 22/12 sous forme de compétences (`jeu/combat.js`).
- Équipe : 4 persos au complet, **un par ligne** (du bas vers le haut) : héros (`heros-vert`), princesse, colosse de roc (attaque aux **poings**), princesse des eaux. Taille 0,225 H, décalés en profondeur (`placeHeros`) ; la petite tête de chacun est au fond de sa cible.
- **Combat (Kiki, 22/12)** : les héros ne réagissent pas « aux notes » mais à **un ennemi en face** : un héros attribué à chaque ligne, chaque note de sa ligne = son coup d'épée, comme dans Theatrhythm. Premier ennemi : gobelin rouge ; plus tard ses autres couleurs, et le gros gobelin en boss. Règles proposées : `COMBAT.md` (cerveau), pas encore validées par Kiki. **Comment fait le vrai jeu : `REFERENCE-THEATRHYTHM.md` (cerveau), à lire avant de toucher au combat ou aux partitions.**
- **Carte blanche de Kiki (22/12)** : « coller au maximum au jeu d'origine », interface, graphisme, persos, gestes, ennemis compris. Limites : **les yeux des héros restent les ovales tout simples d'origine** (Kiki : « plus fidèle au jeu d'origine »), les looks validés ne bougent pas, et rien n'est mis en ligne sans son oui.
- **Déroulé d'un morceau** : carte du titre, les héros entrent par la droite, les gobelins par la gauche, START ; vagues de 2-3 gobelins ; à chaque jauge pleine (environ 4 fois) un héros fait sa compétence (triangle avec son visage, il bondit et frappe 4 fois) ; note ratée = un ennemi frappe le héros de la ligne ; boss à 59 % avec 2 petits, un souffle empoisonné ; dernière note = attaque d'équipe si moins d'un quart de notes ratées, CLEAR (et FULL CHAIN), sinon le boss s'enfuit.

## Fluidité (standard validé par Kiki le 14/11 : 120 i/s stables sur son Pixel 7 Pro, à garder TOUJOURS)
- Toute nouveauté (persos, monstres, effets, décors) : **mesurer avant/après** (`outils/perf/mesure.js`, ancienne version via `git worktree add`), objectif ≤ l'ancienne ; ne rien livrer de plus cher sans compenser. Minimum absolu : 60 i/s réguliers. Coût actuel : ~3,7 ms par image.
- Rien de lourd ne se prépare pendant la partie. **Aucun tracé en partie** (chemins, arcs, cercles, coins arrondis) : seulement des images pré-dessinées et des rectangles. Tout ce qui ne bouge pas du HUD est peint dans le fond (`peindreFond`) ; sprites à la taille exacte d'affichage (`preparerSprites`) ; peu de particules.
- Persos et monstres : chaque geste est un film pré-dessiné (`filmer`, `jeu/combat.js`), découpé au plus juste → 1 image par perso et par image du jeu. **À la taille exacte de l'écran pour ce qu'on voit longtemps** : un boss agrandi coûtait 2,8 ms, à sa taille 0,5. Poids total : environ 175 Mo (surveiller sur iPhone).
- 120 Hz : budget 8 ms par image ; si des images sont ratées, le jeu se cale sur 60 (`cale60`), puis seulement baisse la résolution (`changerQualite`, ne redessine rien).
- Compteur (i/s · pire écart · temps de dessin · résolution, rouge sous 58 i/s ou au-delà de 25 ms) sous le titre : réglage **« Afficher les performances »** du menu (`FPS`, activé par défaut, mémorisé dans `rythme-reglages`).

## Créer un personnage
Kiki envoie 2-3 croquis/images + une description. Claude :
1. Écrit une **fiche** dans `persos/fiches.js` : couleurs + pièces (`cheveux`, `coiffe`, `tenue`, `bras`, `jambes`, `arme`, `bouclier`).
2. S'il manque une pièce, l'ajoute dans `persos/pieces.js` : pose de repos, repère de la poupée (pieds en 0,0, ~100 de haut, regarde à gauche), toujours avec `p.forme(...)`. Modèles : `coiffures.raie`, `armes.epee`.
3. **Ne touche jamais** au visage, aux proportions ni au pinceau de `poupee.js` pour un seul perso (tout s'applique à tous). Une option du moule ajoutée doit être sans effet sur les autres (vérifié au pixel près).
4. Vérifie à l'œil : `atelier.html?perso=<id>&anim=repos&fond=sombre&t=0` (`&plat` sans ombrage, `&os` squelette), capture Playwright, comparaison côte à côte, retouche. Vérifier aussi la **marche** (`anim=marche&t=…`) et le **jeu** (`?auto`, chevauchements).
5. Animations : `Poupee.animations` (`attente`, `marche`), angles en degrés par os, positif = sens horaire. Les nouveaux mouvements s'écrivent en **poses-clés** dans `persos/mouvements.js`. Une pose peut aussi étirer le corps (`ex`, `ey`), changer le visage (`yeux`, `bouche`), passer l'arme derrière la tête (`plans`), grossir un os (`gros_brasD2` : le poing du colosse), élargir ou faire onduler une pièce souple (`jupe_large`, `bonnet_onde`). Une pièce qui pend devient souple avec `souple: {cle, y}` dans `pieces.js`. **L'arme ne cache jamais les yeux.** Vérifier que les autres persos restent identiques au pixel près.
- Personnages **originaux ou « inspirés de »** uniquement (dépôt public). Claude ne redessine pas les emblèmes d'un vrai jeu.
- **Images fournies par Kiki** : il envoie un PNG net, grand, déjà détouré ; Claude le range dans le paquet chiffré (`MDP_FAMILLE=... python3 outils/chiffrer.py images images/persos.bin <dossier> <image.png>...`), ajoute `'images/persos.bin?v=N'` à `Poupee.paquets` (**monter le `?v=` à chaque changement**). Pièce : `p.image(nom, x, y, hauteur, ancreX, ancreY)` avec un dessin de `secours`.
- Ne pas montrer ni intégrer un perso au jeu avant que Kiki ait validé le look dans l'atelier. Monstres : plus tard, même pinceau, squelettes plus simples.

### Leçons (à relire AVANT chaque perso ; le héros a coûté 10 passes, le colosse 6, la princesse des eaux 7)
1. **Le modèle de Kiki fait foi** : l'examiner en grand zone par zone, recopier **tous les codes** qui rendent le perso reconnaissable, avant de penser au style. Chaque pièce repart des images de Kiki, pas des pièces d'un autre perso.
2. **Comparer côte à côte à chaque passe** (`capture.js` puis `comparer.py`), puis agrandir chaque détail retouché : les défauts ne se voient qu'en gros plan.
3. **Plans** (qui passe devant quoi) : à vérifier un par un sur le modèle ; l'ordre est dans `Z` (poupee.js) ; une pièce qui passe entre deux autres = couche à part.
4. Ce qui s'emboîte est **plus fin** que ce qui le recouvre (bras dans la manche, maillot dans le gant) ; une sangle va jusqu'au bord du vêtement.
5. **Le volume vient des ombres, jamais de traits** ni de formes plus claires rapportées. Une pièce = une forme pleine (`p.forme`) ; deux formes de même couleur superposées font un trait : faire **une seule forme**. Exception : cheveux « vivants » en mèches (`meche(points, largeur)`), tatouages fondus par `encre()`.
6. Formes rondes et douces (tête ronde, main en boule, poignet fin, bouts arrondis), bords de tube = arcs légers, bord de manche = droit, pas de creux aux articulations.
7. Vue de trois quarts : le centre du corps (col, visage) est décalé à gauche ; le côté gauche est plus étroit.
8. Kiki dessine sur une capture : convertir ses traits en coordonnées de la poupée (deux points connus : pieds et sommet), pas à l'œil.
9. **Ne pas changer ce qui est validé** : une retouche = cette retouche seule ; annoncer ce qu'on a gardé ou choisi sans demande.
10. À chaque passe : partie simulée à 100 % Critical sans erreur, monter le `?v=` des fichiers `persos/` dans `index.html` et `atelier.html`, pousser sur `main`, envoyer l'image côte à côte (+ gros plan du détail).
- Pièces réutilisables : `coiffures.raie`, `coiffes.bonnet`, `tenues.tunique`, `armes.image`, `boucliers.image`, bras avec gant ; princesse : `coiffures.longs`, `coiffes.diademe`, `tenues.robe`, `armes.rapiere` ; options du moule : `oreilleLoin`, `bras.main`, `taille`, `os`, `corps`, `bras.manche`, `tete`, `yeuxTaille`, `joues`, `nez`, `pupilles`, `bouche`, `couleurBouche`, `taillePieds`.
- Colosse (`colosse`), princesse des eaux (`princesse-eaux`) : looks **validés par Kiki** (« parfait »), ne pas y toucher sans demande. Toutes leurs passes : PERSOS-HISTORIQUE.md.

## Ajouter un morceau avec un MIDI (22/12, méthode VALIDÉE par Kiki : à utiliser pour tous les morceaux)
Kiki aime jouer la **mélodie** (5/5 à l'aveugle sur Zelda's Theme ; Hyrule Field : « plutôt très bien, on a l'impression de jouer la musique, dur mais pas trop dur, pas trop répétitif, des passages plus faciles que d'autres »). Garder cette variété : passages calmes et passages chargés, comme la musique. Avec un MIDI de la même musique que le MP3, on a les notes exactes : voir « Avec un MIDI » dans `outils/partitions/LISEZMOI.md`. Le MIDI ne va **jamais** dans le dépôt (`.gitignore` le bloque), ni les hauteurs des notes. Sans MIDI : méthode du 17/11 ci-dessous.

## Ajouter un morceau (atelier de partitions, 17/11)
Kiki envoie le MP3 + le mot de passe. Tout est dans `outils/partitions/LISEZMOI.md` ; en bref (une session) :
1. `python3 outils/partitions/atelier.py analyser <id> morceau.mp3` (tempo, grille et stabilité, frappes basse / caisse / accompagnement / mélodie, sections), remplir `titre` et `jeu` dans `outils/partitions/morceaux/<id>.json`.
2. `python3 outils/partitions/atelier.py proposer <id>` : bilan des 3 partitions (aucun souci attendu), puis `--ecrire` → `niveaux/<id>.json`.
3. `MDP_FAMILLE=... python3 outils/chiffrer.py morceau <id> morceau.mp3` (musique chiffrée + `index.json`).
4. `node outils/tests/partie-auto.js 8765 <id> facile|normal|expert` : 100 % Critical, aucune erreur. Commit, push sur `main`.
5. Kiki teste sur `index.html?test`, renvoie ses marques ; `atelier.py marques <id> '<texte>'`, retouches dans la fiche (`sections`, `manuel`, `graine`), `proposer --ecrire`.
La méthode du 08/11 (suivre la pulsation et la texture de l'instrument, cascades aux moments forts, tenues lâchées sur une vraie frappe, doubles quand deux voix frappent ensemble, difficulté qui monte puis redescend) est **codée dans l'outil** (`composer.py`). Ne pas réécrire une partition à la main : retoucher la fiche.
Pour réécouter un morceau déjà en ligne : `MDP_FAMILLE=... python3 outils/chiffrer.py dechiffrer musiques/<id>.bin /tmp/rythme/<id>.mp3` (refuse d'écrire dans le dépôt).

## Tester sans écran
- `python3 -m http.server 8765` à la racine (avec une copie chiffrée d'essai si besoin : `cp -r` dans /tmp, `init` avec un mot de passe bidon).
- `?auto` : le jeu joue tout seul (pas de son) ; `?auto&niveau=gff&difficulte=expert` pour un niveau en ligne et une difficulté.
- Playwright + `/usr/bin/google-chrome` : vrais doigts avec des `PointerEvent` dont les `pointerId` sont des **entiers distincts**.
- Objectif : partie complète simulée = 100 % Critical, aucune erreur dans la console.
