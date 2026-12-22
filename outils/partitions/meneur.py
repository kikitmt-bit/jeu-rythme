"""Atelier de partitions : une partition écrite À PARTIR DES NOTES du morceau (voix.py), pas de ses « frappes ».

Trois idées, demandées par l'audit du 22/12 :
  1. on suit le CHANT ;
  2. même phrase musicale = mêmes gestes : la partition d'une phrase ne dépend QUE des notes de la phrase
     (aucun hasard, aucune place dans le morceau), donc une reprise se rejoue à l'identique ;
  3. chaque geste a un sens : note longue = tenue, grand saut du chant = glissé dans le sens du saut,
     début d'une nouvelle partie = double, piste = hauteur (la ligne monte, la note monte).

1er essai de Kiki (22/12) : « chant » 5/5, chant coupé de réponses de harpe 3/5, générateur du 20/12 2/5 ; les trois trop faciles.
On garde donc la mélodie de « chant » et on ajoute de la difficulté sans la quitter (STYLES) :
  fleches : les flèches suivent aussi les petits sauts, et les deux pouces ensemble aux débuts de phrase et aux sommets ;
  mains   : un pouce joue le chant (mêmes gestes exactement), l'autre chaque note de la harpe, sur les pistes du dessous ;
  tout    : les deux.
2e essai (22/12) : « fleches » 5/5, « mains » 4/5, « tout » 4/5, difficulté « bien » pour les trois. D'où MODES, joué par l'accueil.

Avec un MIDI (22/12, midi.py) : les notes ne sont plus devinées à l'oreille. La fiche du morceau (morceaux/<id>.json, « meneur »)
dit quel instrument mène à chaque moment ; le reste est automatique, y compris l'allègement pour chaque difficulté.
python outils/partitions/meneur.py <son> <niveau de référence> [--midi <fichier .mid>] [--ecrire niveaux/essai-<id>.json] [--jeu niveaux/melodie-<id>.json]
"""
import json
import os
import sys
from functools import lru_cache

import numpy as np

import confort
import voix

SAUT = 5          # demi-tons : à partir de là, le saut du chant devient un glissé
PETIT_SAUT = 3    # … en diagonale à partir de là, avec les flèches en plus
GRAND_SAUT = 7    # … et les deux pouces ensemble à partir de là, vers le haut
STYLES = {'chant': (False, False), 'fleches': (True, False), 'mains': (False, True), 'tout': (True, True)}   # (flèches, harpe)
# secondes avant la note d'après, à partir desquelles une note du chant se tient, ou peut se glisser ; temps de repos après une tenue
REGLE = dict(tenue=.86, glisse=.4, repos=.36, doubles=True)
DOUCE = dict(tenue=1.5, glisse=.8, repos=.45, doubles=False)       # Facile d'un morceau rapide
PARTIE = 2.1      # secondes : après une note plus longue, c'est une nouvelle partie du morceau

MODES = {'facile': 'chant', 'normal': 'fleches', 'expert': 'tout'}      # les difficultés du jeu, d'après ses avis


def caler(notes, reference):
    """Décale tout pour avoir le même calage que la partition de novembre (calage validé par Kiki sur GFF)."""
    ref = np.array(sorted({n['t'] for n in reference}))
    e = [n['t'] - ref[np.abs(ref - n['t']).argmin()] for n in notes]
    d = float(np.median([x for x in e if abs(x) < .06]))
    return d


def en_temps(chant, temps):
    """Ajoute à chaque note du chant sa durée en temps (jusqu'à la note suivante), arrondie au demi-temps."""
    for a, b in zip(chant, chant[1:] + [None]):
        d = (b['t'] if b else a['e']) - a['t']
        a['d'] = max(.5, round(2 * d / temps) / 2)
    return chant


def phrases(chant, mesure=3):
    """Coupe le chant en phrases : après une note d'au moins 2,5 temps, ou après une note de 2 temps qui finit
    juste sur un groupe de 2 mesures. mesure : temps par mesure."""
    out, p, long = [], [], 0
    for n in chant:
        if n.get('partie') and p:
            out.append(p)
            p, long = [], 0
        p.append(n)
        long += n['d']
        if n['d'] >= 2.5 or (n['d'] >= 2 and long % (2 * mesure) == 0):
            out.append(p)
            p, long = [], 0
    return out + ([p] if p else [])


def pistes(hauteurs, lo, hi, impose=()):
    """Piste de chaque note d'une phrase : la ligne dessinée doit monter quand la musique monte, descendre quand
    elle descend, rester quand elle se répète ; et une note aiguë de la phrase est plutôt en haut.
    impose : pistes déjà fixées pour les premières notes (une phrase qui commence comme une autre se joue pareil)."""
    a, b = min(hauteurs), max(hauteurs)
    haut = lambda m: lo + (hi - lo) * (m - a) / max(1, b - a)

    @lru_cache(None)
    def suite(i, l):
        ici = .6 * abs(l - haut(hauteurs[i])) + (99 if i < len(impose) and impose[i] != l else 0)
        if i + 1 == len(hauteurs):
            return ici, (l,)
        s = hauteurs[i + 1] - hauteurs[i]
        voulu = int(np.sign(s)) * (1 if abs(s) < 5 else 2)
        best = None
        for k in range(lo, hi + 1):
            pas = k - l
            c = .5 * abs(pas - voulu)
            if np.sign(pas) != np.sign(s):
                c += 2 if pas == 0 or s == 0 else 6
            v, reste = suite(i + 1, k)
            if best is None or c + v < best[0] - 1e-9:
                best = (c + v, reste)
        return ici + best[0], (l,) + best[1]
    return min((suite(0, l) for l in range(lo, hi + 1)), key=lambda x: x[0])[1]


def composer(chant, accomp, temps, style, mesure=3, regle=REGLE):
    """La partition (format du jeu) dans un des STYLES."""
    fleches, harpe = STYLES[style]
    notes, paire = [], 0
    ph = phrases(chant, mesure)
    connues = []                              # [(notes de la phrase, ses pistes)]
    for k, p in enumerate(ph):
        cle, impose = [(n['m'], n['d']) for n in p], ()
        for c, pl in connues:
            j = next((j for j, (x, y) in enumerate(zip(c, cle)) if x != y), min(len(c), len(cle)))
            if j > max(1, len(impose)):
                impose = pl[:j]
        L = pistes(tuple(n['m'] for n in p), 1 if harpe or any(n.get('duo') for n in p) else 0, 3, impose)      # la piste du bas est à l'autre pouce
        connues.append((cle, L))
        for i, (n, l) in enumerate(zip(p, L)):
            avant = p[i - 1] if i else None
            suivant = p[i + 1] if i + 1 < len(p) else (ph[k + 1][0] if k + 1 < len(ph) else None)
            pause = temps * int(np.ceil(regle['repos'] / temps))               # on lâche un temps (ou plus) avant la note d'après
            fin = (suivant['t'] if suivant else n['e'] + pause) - pause
            if suivant and suivant['t'] - n['e'] > temps:
                fin = n['e']
            saut = n['m'] - avant['m'] if avant and avant.get('voix') == n.get('voix') else 0     # (entre deux instruments, pas de saut)
            nouvelle_partie = i == 0 and (k == 0 or ph[k - 1][-1]['d'] * temps >= PARTIE or n.get('partie', False))
            long, glissable = n['d'] * temps >= regle['tenue'], n['d'] * temps >= regle['glisse']
            g, deux = {'y': 't', 't': n['t'], 'l': l}, False
            if n.get('glisse'):                                             # une montée rapide = un grand glissé
                g.update(y='s', d=n['glisse'])
            elif nouvelle_partie and glissable and regle['doubles'] and not n.get('duo') and n['d'] * temps < 1.3:
                deux = True
            elif (n['d'] >= 4 and long) or n.get('duo') or (i == len(p) - 1 and long):          # fin de phrase : on tient
                g.update(y='h', e=fin)
                deux = fleches and not harpe and saut >= GRAND_SAUT and not n.get('duo')
            elif abs(saut) >= SAUT and glissable:
                g.update(y='s', d='u' if saut > 0 else 'd')
                deux = fleches and saut >= GRAND_SAUT
            elif fleches and abs(saut) >= PETIT_SAUT and glissable:
                g.update(y='s', d='ur' if saut > 0 else 'dr')
            elif long:
                g.update(y='h', e=fin)
                deux = fleches and not harpe and i == 0
            if deux:
                g['p'] = paire
                paire += 1
                notes.append({**g, 'l': 0 if l > 1 else 3})
            notes.append(g)
    notes.sort(key=lambda n: (n['t'], n['l']))
    if harpe or any(n.get('duo') for n in chant):
        notes = deuxieme_main(notes, chant, [x for x in accomp if harpe or x.get('duo')], temps, mesure, .22 if harpe else .34)
    return finir(notes)


def deuxieme_main(notes, chant, accomp, temps, mesure=3, pouce=.22):
    """L'autre pouce joue la harpe : chaque note de harpe sous une note longue du chant, sur les pistes du dessous,
    dans l'ordre des hauteurs. Celle qui tombe quand on lâche une tenue est jouée par le lâcher.
    pouce : temps minimum entre deux notes de ce pouce.
    Le même passage du chant garde la même harpe, même si l'écoute en a manqué une note à la reprise."""
    out, connus, passe = list(notes), {}, ()
    gestes = {round(n['t'], 4): n for n in sorted(notes, key=lambda n: n['l'])}       # (d'une double, la note du haut)
    for p in phrases(chant, mesure):
        passe = ()
        for n in p:
            passe += ((n['m'], n['d']),)
            if n['d'] < 1:
                continue
            g, long = gestes[round(n['t'], 4)], n['d'] * temps
            ici = [(x['t'] - n['t'], x['m']) for x in accomp if .3 * temps < x['t'] - n['t'] < long - .35 * temps]
            for s, m in connus.setdefault(passe, ici):
                if all(abs(s - r) > .25 * temps for r, _ in ici):
                    ici.append((s, m))
            ici.sort()
            if not ici:
                continue
            haut = min(1 if len(ici) < 4 else 2, g['l'] - 1)
            dernier = 0
            for (s, _), l in zip(ici, pistes(tuple(m for _, m in ici), 0, haut)):
                if s - dernier < (max(.4 * temps, pouce - .002) if dernier else .4 * temps) or (g['y'] == 'h' and abs(n['t'] + s - g['e']) < .35 * temps):
                    continue
                if pouce > .3 and g['y'] == 'h' and n['t'] + s > g['e']:
                    continue                                                # (hors Expert : repos après la tenue)
                out.append({'y': 't', 't': n['t'] + s, 'l': l, 'b': 1})     # b : 2e voix (la rater n'éteint pas le chant)
                dernier = s
    return sorted(out, key=lambda n: n['t'])


def finir(notes):
    for n in notes:
        n['t'] = round(n['t'], 4)
        if 'e' in n:
            n['e'] = round(n['e'], 4)
    return sorted(notes, key=lambda n: (n['t'], n['l']))


def preparer(son, reference, temps):
    """Chant et accompagnement calés, et les notes de la harpe débarrassées de celles que le chant couvre."""
    P = voix.piano(voix.lire(son))
    chant = voix.notes_chant(P)
    acc = voix.notes_accomp(P, chant)
    d = caler(chant, reference)
    for n in chant + acc:
        n['t'] -= d
        n['e'] -= d
    vrai = en_temps(chant, temps)
    harpe = []
    for x in acc:
        dessus = [c['m'] for c in vrai if c['t'] - .05 <= x['t'] <= c['e']]
        if 45 <= x['m'] <= 72 and not any(x['m'] >= m for m in dessus) and not any(abs(x['t'] - c['t']) < .1 for c in vrai):
            if not harpe or x['t'] - harpe[-1]['t'] > .1:
                harpe.append(x)
    return vrai, harpe, d


def melodie_midi(lignes, fiche, temps, dif):
    """Le chant et la 2e voix d'après les lignes du MIDI (midi.caler) et la fiche : {'sections': [[début, fin, [instruments]
    (, [instruments de l'autre pouce])]], 'seconde': instrument de l'Expert}, en temps du MP3.
    Plusieurs instruments = ils se passent la mélodie ; s'ils jouent ensemble, le premier de la liste l'emporte.
    Une section avec l'autre pouce est un moment fort : une main tient, l'autre joue, même en Normal."""
    ecart, repos = {'facile': (.36, .45), 'normal': (.17, .28), 'expert': (.125, .18)}[dif]
    chant, accomp, avant = [], [], None
    dessus = lambda noms, a, b: [{**n, 'voix': nom} for i, nom in enumerate(noms) for n in _une_voix(lignes[nom], a, b)
                                 if not any(abs(n['k'] - x['k']) < .1 for autre in noms[:i] for x in _une_voix(lignes[autre], a, b))]
    for a, b, noms, *autre in fiche['sections']:
        s = sorted(dessus(noms, a, b), key=lambda n: n['k'])
        if not s:
            continue
        s[0]['partie'] = noms != avant
        avant = noms
        if autre and dif != 'facile':
            for n in s:
                n['duo'] = True
            accomp += [{**n, 'duo': True} for n in dessus(autre[0], a, b)]
        chant += s
    chant = _durees(chant, temps)
    chant = _durees(_montees(chant, repos), temps)
    chant = _durees(_alleger(chant, ecart), temps)
    if fiche.get('seconde'):
        accomp += [n for n in _une_voix(lignes[fiche['seconde']], 0, 1e9) if not any(abs(n['k'] - x['k']) < .1 for x in accomp)]
    return chant, sorted(accomp, key=lambda n: n['t'])


def _une_voix(ligne, a, b):
    """La note du dessus à chaque attaque."""
    out = []
    for n in ligne:
        if a <= n['k'] < b and (not out or n['k'] - out[-1]['k'] > .05):
            out.append(n)
    return out


def _durees(chant, temps):
    for a, b in zip(chant, chant[1:] + [None]):
        a['d'] = round(4 * ((b['k'] - a['k']) if b else (a['e'] - a['t']) / temps)) / 4
    return chant


def _montees(chant, repos):
    """Une montée (ou descente) d'au moins 4 notes trop rapides pour être tapées devient un ou plusieurs glissés."""
    out, i = [], 0
    while i < len(chant):
        j, sens = i, 0
        while j + 1 < len(chant) and chant[j + 1]['t'] - chant[j]['t'] < .15 and (np.sign(chant[j + 1]['m'] - chant[j]['m']) or 9) == (sens or np.sign(chant[j + 1]['m'] - chant[j]['m'])):
            sens = np.sign(chant[j + 1]['m'] - chant[j]['m'])
            j += 1
        if j - i < 4:
            out.append(chant[i])
            i += 1
            continue
        but, dernier = chant[j], -9
        for n in chant[i:j]:
            if n['t'] - dernier >= max(repos, .3) and but['t'] - n['t'] >= repos:
                out.append({**n, 'glisse': 'u' if sens > 0 else 'd'})
                dernier = n['t']
        i = j
    return out


def _alleger(chant, ecart):
    """Enlève les notes trop rapprochées, en gardant les plus importantes : sur le temps, puis les longues."""
    poids = lambda n: 9 * ('glisse' in n) + (2 if n['k'] % 1 < .05 else 1 if abs(n['k'] % 1 - .5) < .05 else 0) + min(n['d'], 2)
    garde = []
    for n in sorted(chant, key=lambda n: (-poids(n), n['t'])):
        if all(abs(n['t'] - x['t']) >= ecart - .002 for x in garde):
            garde.append(n)
    return sorted(garde, key=lambda n: n['t'])


def memes_gestes(chant, notes, mesure=3):
    """Contrôle : pour chaque phrase qui revient, les gestes sont-ils les mêmes ? Rend (reprises, identiques).
    (À partir de la 2e note : la 1re est une double au début d'une nouvelle partie.)"""
    ph, vus, n_rep, n_ok = [p for p in phrases(chant, mesure) if len(p) > 1], {}, 0, 0
    for p in ph:
        cle = tuple((n['m'], n['d']) for n in p[:-1]) + (p[-1]['m'],)
        a, b = p[1]['t'] - .02, p[-1]['t'] + .02
        g = [(n['y'], n['l'], n.get('d')) for n in notes if a <= n['t'] <= b]
        if cle in vus:
            n_rep += 1
            n_ok += g == vus[cle]
        else:
            vus[cle] = g
    return n_rep, n_ok


def ecrire(chemin, ref, versions):
    """Le fichier de l'essai à l'aveugle (jeu/duel.js)."""
    tout = {'id': ref['id'], 'bpm': ref['bpm'], 'avance': 2, 'grille': versions['chant'][0]['t'], 'fin': ref['fin'], 'versions': versions}
    enregistrer(chemin, tout)
    print(f'\nécrit : {chemin}', {k: len(v) for k, v in versions.items()})


def enregistrer(chemin, tout):
    """Une note par ligne."""
    with open(chemin, 'w', encoding='utf8', newline='\n') as f:
        corps = json.dumps(tout, ensure_ascii=False, separators=(',', ':'))
        f.write(corps.replace('{"y"', '\n{"y"') + '\n')


def montrer(chant, notes, r, mesure):
    print({k: x for k, x in r['stats'].items()}, 'reprises/identiques', memes_gestes(chant, notes, mesure))
    for s in r['soucis']:
        print('   souci', s)
    ligne = lambda n: {'t': '●', 'h': '▬', 's': '➜'}[n['y']] + str(n['l']) + (n.get('d') or '') + ('²' if 'p' in n else '') + ('♪' if 'b' in n else '')
    ph = phrases(chant, mesure)
    for p, q in zip(ph, ph[1:] + [None]):
        a, b = p[0]['t'] - .1, q[0]['t'] - .1 if q else 1e9
        print(f'{a:6.2f}', ' '.join(ligne(n) for n in notes if a <= n['t'] < b))


if __name__ == '__main__':
    son, ref = sys.argv[1], json.load(open(sys.argv[2], encoding='utf8'))
    option = lambda nom: sys.argv[sys.argv.index(nom) + 1] if nom in sys.argv else None
    versions = {}
    if option('--midi'):
        import midi
        fiche = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'morceaux', ref['id'] + '.json'), encoding='utf8'))['meneur']
        lignes, bpm, c = midi.caler(son, option('--midi'), ref)
        temps, mesure = 60 / bpm, fiche['mesure']
        print(f'tempo {bpm:.3f} ; décalage restant tous les 24 temps (ms) :', [x for _, x in c['reste']])
        for dif, style in MODES.items():
            chant, accomp = melodie_midi(lignes, fiche, temps, dif)
            versions[dif] = composer(chant, accomp, temps, style, mesure, DOUCE if dif == 'facile' else REGLE)
            print('\n==', dif, end=' ')
            montrer(chant, versions[dif], confort.verifier(versions[dif], dif), mesure)
    else:
        bpm = ref['bpm']
        temps = 60 / bpm
        chant, harpe, d = preparer(son, ref['partitions']['normal'], temps)
        print(f'calage {d * 1000:+.0f} ms ; chant {len(chant)}, harpe {len(harpe)}')
        for style in STYLES:
            versions[style] = composer(chant, harpe, temps, style)
            print('\n==', style, end=' ')
            montrer(chant, versions[style], confort.verifier(versions[style], 'expert' if STYLES[style][1] else 'normal'), 3)
        if option('--ecrire'):
            ecrire(option('--ecrire'), ref, versions)
        versions = {m: versions[s] for m, s in MODES.items()}
    if option('--jeu'):
        enregistrer(option('--jeu'), {'id': ref['id'], 'bpm': round(bpm, 3), 'partitions': versions})
        print('écrit :', option('--jeu'))
