"""Atelier de partitions, essai du 22/12 : une partition écrite À PARTIR DES NOTES du morceau (voix.py), pas de ses « frappes ».

Trois idées, demandées par l'audit du 22/12 :
  1. on suit un MENEUR (le chant ; ou le chant, et la harpe qui lui répond quand il tient sa note) ;
  2. même phrase musicale = mêmes gestes : la partition d'une phrase ne dépend QUE des notes de la phrase
     (aucun hasard, aucune place dans le morceau), donc une reprise se rejoue à l'identique ;
  3. chaque geste a un sens : note longue = tenue, grand saut du chant = glissé dans le sens du saut,
     début d'une nouvelle partie = double, piste = hauteur (la ligne monte, la note monte).

Deux styles : « chant » (on joue la flûte) et « dialogue » (la flûte + la harpe).
python outils/partitions/meneur.py <son> <niveau de référence> [--ecrire niveaux/essai-<id>.json --actuelle <partitions vives>]
"""
import json
import sys
from functools import lru_cache

import numpy as np

import confort
import voix

SAUT = 5          # demi-tons : à partir de là, le saut du chant devient un glissé
MESURE = 3        # temps par mesure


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


def phrases(chant):
    """Coupe le chant en phrases : après une note d'au moins 2,5 temps, ou après une note de 2 temps qui finit
    juste sur un groupe de 2 mesures."""
    out, p, long = [], [], 0
    for n in chant:
        p.append(n)
        long += n['d']
        if n['d'] >= 2.5 or (n['d'] >= 2 and long % (2 * MESURE) == 0):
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


def composer(chant, accomp, temps, style):
    """La partition (format du jeu) dans le style « chant » ou « dialogue »."""
    notes, paire = [], 0
    ph = phrases(chant)
    connues = []                              # [(notes de la phrase, ses pistes)]
    for k, p in enumerate(ph):
        lo = 1 if style == 'dialogue' else 0
        cle, impose = [(n['m'], n['d']) for n in p], ()
        for c, pl in connues:
            j = next((j for j, (x, y) in enumerate(zip(c, cle)) if x != y), min(len(c), len(cle)))
            if j > max(1, len(impose)):
                impose = pl[:j]
        L = pistes(tuple(n['m'] for n in p), lo, 3, impose)
        connues.append((cle, L))
        for i, (n, l) in enumerate(zip(p, L)):
            avant = p[i - 1] if i else None
            suivant = p[i + 1] if i + 1 < len(p) else (ph[k + 1][0] if k + 1 < len(ph) else None)
            fin = (suivant['t'] if suivant else n['e'] + temps) - temps        # on lâche un temps avant la note d'après
            if suivant and suivant['t'] - n['e'] > temps:
                fin = n['e']
            saut = n['m'] - avant['m'] if avant else 0
            nouvelle_partie = i == 0 and (k == 0 or ph[k - 1][-1]['d'] >= 4)
            g = {'y': 't', 't': n['t'], 'l': l}
            if nouvelle_partie and n['d'] >= 1:
                notes.append({**g, 'l': 0 if l > 1 else 3, 'p': paire})
                g['p'] = paire
                paire += 1
            elif n['d'] >= 4 or (i == len(p) - 1 and n['d'] >= 2):          # fin de phrase : on tient
                g.update(y='h', e=fin)
            elif abs(saut) >= SAUT and n['d'] >= 1:
                g.update(y='s', d='u' if saut > 0 else 'd')
            elif style == 'chant' and n['d'] >= 2:
                g.update(y='h', e=fin)
            notes.append(g)
    notes.sort(key=lambda n: n['t'])
    if style == 'dialogue':
        notes = repondre(notes, accomp, temps)
    return finir(notes)


def repondre(notes, accomp, temps):
    """La harpe répond au chant : ses notes remplissent les moments où le chant tient, sur les pistes du bas,
    dans l'ordre de leur hauteur. Pendant une tenue (un seul pouce libre), seulement une note par temps."""
    out = list(notes)
    fins = [n['t'] for n in notes] + [notes[-1]['t'] + 4 * temps]
    for i, n in enumerate(notes):
        a, b = n['t'], fins[i + 1]
        if b - a < .8 * temps:
            continue
        ecart = .8 * temps if n['y'] == 'h' else .4 * temps
        debut = max(ecart, .29 if n['y'] == 's' or 'p' in n else 0)
        fin_libre = min(b - .4 * temps, n['e'] - .2) if n['y'] == 'h' else b - .4 * temps
        arpege = [x for x in accomp if a + .1 < x['t'] <= b - .3 * temps]
        if not arpege:
            continue
        # les pistes viennent de l'arpège entier (le même dessin partout), puis on ne garde que ce qui se joue bien
        P = pistes(tuple(x['m'] for x in arpege), 0, 1 if len(arpege) < 3 else max(1, min(2, n['l'] - 1)))
        dernier = a + debut - ecart
        for x, l in zip(arpege, P):
            if x['t'] - dernier >= ecart - .03 and x['t'] - a >= debut - .02 and x['t'] <= fin_libre + .02:
                out.append({'y': 't', 't': x['t'], 'l': l})
                dernier = x['t']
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


def memes_gestes(chant, notes):
    """Contrôle : pour chaque phrase qui revient, les gestes sont-ils les mêmes ? Rend (reprises, identiques)."""
    ph, vus, n_rep, n_ok = phrases(chant), {}, 0, 0
    for p in ph:
        cle = tuple((n['m'], n['d']) for n in p[:-1]) + (p[-1]['m'],)
        a, b = p[0]['t'] - .02, p[-1]['t'] + .02
        g = [(n['y'], n['l'], n.get('d')) for n in notes if a <= n['t'] <= b and 'p' not in n]
        if cle in vus:
            n_rep += 1
            n_ok += g[-len(vus[cle]):] == vus[cle] or g == vus[cle][-len(g):]
        else:
            vus[cle] = g
    return n_rep, n_ok


def ecrire(chemin, chemin_ref, ref, versions, actuelle):
    """Le fichier de l'essai à l'aveugle (jeu/duel.js). actuelle = partitions rendues par jeu/partition-vive.js.
    Ses notes sont recalées comme les autres : on compare les partitions, pas le calage."""
    noms = {'tap': 't', 'hold': 'h', 'swipe': 's'}
    vive = []
    for n in json.load(open(actuelle, encoding='utf8'))['charts']['normal']:
        o = {'y': noms[n['type']], 't': n['t'], 'l': n['lane']}
        if 'end' in n:
            o['e'] = n['end']
        if 'dir' in n:
            o['d'] = n['dir']
        if 'paire' in n:
            o['p'] = n['paire']
        vive.append(o)
    d = caler(vive, ref['partitions']['normal'])
    for n in vive:
        n['t'] -= d
        if 'e' in n:
            n['e'] -= d
    versions = {'actuelle': finir(vive), **versions}
    tout = {'id': ref['id'], 'bpm': ref['bpm'], 'avance': 2, 'grille': versions['chant'][0]['t'], 'fin': ref['fin'], 'versions': versions}
    with open(chemin, 'w', encoding='utf8', newline='\n') as f:
        corps = json.dumps(tout, ensure_ascii=False, separators=(',', ':'))
        f.write(corps.replace('{"y"', '\n{"y"') + '\n')
    print(f'\nécrit : {chemin} (version actuelle recalée de {-d * 1000:.0f} ms)', {k: len(v) for k, v in versions.items()})


if __name__ == '__main__':
    son, ref = sys.argv[1], json.load(open(sys.argv[2], encoding='utf8'))
    temps = 60 / ref['bpm']
    chant, harpe, d = preparer(son, ref['partitions']['normal'], temps)
    print(f'calage {d * 1000:+.0f} ms ; chant {len(chant)}, harpe {len(harpe)}')
    for p in phrases(chant):
        print(f"{p[0]['t']:6.2f}", ' '.join(f"{n['m']}({n['d']:g})" for n in p))
    versions = {}
    for style in ('chant', 'dialogue'):
        v = composer(chant, harpe, temps, style)
        r = confort.verifier(v, 'normal')
        print('\n==', style, {k: x for k, x in r['stats'].items()}, 'reprises/identiques', memes_gestes(chant, v))
        for s in r['soucis']:
            print('   souci', s)
        versions[style] = v
        ligne = lambda n: {'t': '●', 'h': '▬', 's': '➜'}[n['y']] + str(n['l']) + (n.get('d') or '') + ('²' if 'p' in n else '')
        for p in phrases(chant):
            a, b = p[0]['t'] - .1, p[-1]['t'] + p[-1]['d'] * temps - .1
            print(f'{a:6.2f}', ' '.join(ligne(n) for n in v if a <= n['t'] < b))
    if '--ecrire' in sys.argv:
        ecrire(sys.argv[sys.argv.index('--ecrire') + 1], sys.argv[2], ref, versions, sys.argv[sys.argv.index('--actuelle') + 1])
