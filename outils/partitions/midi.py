"""Atelier de partitions : caler un fichier MIDI (les notes exactes, instrument par instrument) sur le MP3 du jeu.

Le MP3 est souvent un montage du MIDI (passages coupés, répétés, dans un autre ordre). On retrouve d'abord quel passage
du MIDI correspond à chaque passage du MP3 (ressemblance des accords, temps par temps), puis le tempo et le départ exacts
(les attaques de tout le spectre contre les notes et les percussions du MIDI).
Suppose un MP3 au tempo régulier : le contrôle affiche le décalage tous les 24 temps, il doit rester à quelques ms.
Le MIDI vient de Kiki et ne va JAMAIS dans le dépôt (c'est la musique).

python outils/partitions/midi.py <son> <fichier .mid> <niveau de référence>      contrôle du calage et lignes de chaque instrument
"""
import json
import sys

import numpy as np

import voix

RETARD = .022            # même calage que audio.py : le pic d'attaque arrive 22 ms après le vrai début de la note
SAUT = 3.2               # prix d'un saut d'un passage du MIDI à un autre


def lire(chemin):
    """Les pistes du MIDI : [{'nom', 'canal', 'notes': [(début, fin, hauteur, force)]}], en temps (noires)."""
    d = open(chemin, 'rb').read()
    if d[:4] != b'MThd':
        raise ValueError('pas un fichier MIDI')
    noire, i, out = int.from_bytes(d[12:14], 'big'), 14, []
    while i + 8 <= len(d):
        n, tr, bon = int.from_bytes(d[i + 4:i + 8], 'big'), d[i + 8:i + 8 + int.from_bytes(d[i + 4:i + 8], 'big')], d[i:i + 4] == b'MTrk'
        i += 8 + n
        if not bon:
            continue
        k = t = etat = 0
        nom, ouvertes, notes = '', {}, {}

        def nombre():
            nonlocal k
            v = 0
            while True:
                o = tr[k]
                k += 1
                v = v << 7 | o & 127
                if o < 128:
                    return v
        while k < len(tr):
            t += nombre()
            if tr[k] & 128:
                etat = tr[k]
                k += 1
            if etat in (255, 240, 247):
                sorte = tr[k] if etat == 255 else None
                k += etat == 255
                n = nombre()
                if sorte == 3 and not nom:
                    nom = tr[k:k + n].decode('latin1').strip()
                k += n
                continue
            quoi, canal, a = etat & 240, etat & 15, tr[k]
            k += 1
            v = 0
            if quoi not in (192, 208):
                v = tr[k]
                k += 1
            if quoi == 144 and v:
                ouvertes.setdefault((canal, a), []).append((t, v))
            elif quoi in (128, 144) and ouvertes.get((canal, a)):
                t0, v0 = ouvertes[canal, a].pop(0)
                notes.setdefault(canal, []).append((t0 / noire, t / noire, a, v0))
        out += [{'nom': nom, 'canal': c, 'notes': sorted(x)} for c, x in notes.items()]
    return out


def sans_echos(pistes):
    """Enlève les pistes qui en répètent une autre avec un petit retard (écho ou doublure)."""
    out = []
    for p in pistes:
        double = False
        for q in out:
            la = {}
            for a, _, m, _ in q['notes']:
                la.setdefault(m, []).append(a)
            pareil = sum(any(-.01 <= a - b <= .51 for b in la.get(m, ())) for a, _, m, _ in p['notes'])
            double |= p['canal'] != 9 and q['nom'] == p['nom'] and pareil > .9 * len(p['notes'])
        if not double:
            out.append(p)
    return out


def _accords(poids):
    x = poids - poids.mean(1, keepdims=True)
    return x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-9)


def passages(P, pistes, bpm, depart):
    """[(temps du MP3 : début, fin, temps du MIDI au début, ressemblance)]"""
    T = 60 / bpm
    f = 10 ** (P / 40)
    f = np.maximum(0, np.diff(f, axis=1, prepend=0)) + .3 * f
    n = int((P.shape[1] * voix.DT - depart) / T)
    A = np.zeros((n, 12))
    for k in range(n):
        a, b = (int((depart + (k + x) * T - .03) / voix.DT) for x in (0, 1))
        v = f[:, max(0, a):b].sum(1)
        for m in range(45, 90):
            A[k, m % 12] += v[m - voix.BAS]
    notes = [x for p in pistes if p['canal'] != 9 for x in p['notes']]
    M = np.zeros((int(max(x[1] for x in notes)) + 1, 12))
    for a, b, m, v in notes:
        for k in range(int(a), min(len(M), int(np.ceil(b - 1e-6)))):
            M[k, m % 12] += .3 * v * max(0, min(b, k + 1) - max(a, k)) + (.5 * v if int(a + .05) == k else 0)
    S = _accords(A) @ _accords(M).T
    D, B = S[0].copy(), np.zeros(S.shape, int)
    for i in range(1, n):
        j, suite = int(D.argmax()), np.r_[-9, D[:-1]]
        B[i] = np.where(suite >= D[j] - SAUT, np.arange(len(M)) - 1, j)
        D = np.maximum(suite, D[j] - SAUT) + S[i]
    p = [int(D.argmax())]
    for i in range(n - 1, 0, -1):
        p.append(int(B[i, p[-1]]))
    p = p[::-1]
    bords = [0] + [i for i in range(1, n) if p[i] != p[i - 1] + 1] + [n]
    return [(a, b, p[a], float(S[range(a, b), p[a:b]].mean())) for a, b in zip(bords, bords[1:])]


def grille_exacte(y, instants, bpm, depart):
    """Tempo et départ qui posent le mieux les instants du MIDI (en temps du MP3) sur les attaques du son.
    Rend (bpm, départ, [(temps, décalage restant en ms)])."""
    pas, large = 64, 512
    n = (len(y) - large) // pas
    F = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(y, large)[::pas][:n] * np.hanning(large), axis=1))
    F = np.log1p(200 * F / F.max())
    e = np.maximum(0, F[2:] - F[:-2]).sum(1)
    dt, t0 = pas / voix.SR, (large / 2 + pas) / voix.SR

    def note(b, g, k):
        x = np.clip((g + k * 60 / b - t0) / dt, 0, len(e) - 2)
        i = x.astype(int)
        return float((e[i] * (1 - x + i) + e[i + 1] * (x - i)).mean())
    b, g = bpm, depart
    for lb, pb, lg, pg in ((1, .03, .08, .006), (.04, .005, .008, .001)):      # d'abord large, puis fin
        _, b, g = max((note(x, z, instants), x, z) for x in np.arange(b - lb, b + lb, pb) for z in np.arange(g - lg, g + lg, pg))
    reste = []
    for a in range(0, int(instants[-1]) + 1, 24):
        k = instants[(instants >= a) & (instants < a + 24)]
        if len(k) > 8:
            reste.append((a, round(1000 * max((note(b, g + d, k), d) for d in np.arange(-.08, .081, .004))[1])))
    return float(b), float(g), reste


def caler(son, chemin, ref):
    """{nom d'instrument: [{'k': temps du MP3, 't': secondes, 'e': fin, 'm': hauteur}]}, tempo, contrôle.
    Deux pistes du même nom sont réunies. 't' suit le calage de l'atelier (RETARD)."""
    y = voix.lire(son)
    pistes = sans_echos(lire(chemin))
    P = voix.piano(y)
    morceaux = passages(P, pistes, ref['bpm'], ref['grille'])
    instants = sorted({round((x[0] - o + a) * 24) / 24 for p in pistes for x in p['notes'] for a, b, o, _ in morceaux if a - .02 <= x[0] - o + a < b - .02})
    bpm, depart, reste = grille_exacte(y, np.array(instants), ref['bpm'], ref['grille'])
    T, out = 60 / bpm, {}
    for p in pistes:
        for x in p['notes']:
            for a, b, o, _ in morceaux:
                k = x[0] - o + a
                if a - .02 <= k < b - .02 and p['canal'] != 9:
                    k = round(k * 48) / 48
                    out.setdefault(p['nom'], []).append({'k': k, 't': depart + k * T - RETARD, 'e': depart + (k + x[1] - x[0]) * T - RETARD, 'm': x[2]})
    for x in out.values():
        x.sort(key=lambda n: (n['k'], -n['m']))
    return out, bpm, {'passages': morceaux, 'reste': reste, 'depart': depart}


if __name__ == '__main__':
    ref = json.load(open(sys.argv[3], encoding='utf8'))
    lignes, bpm, c = caler(sys.argv[1], sys.argv[2], ref)
    print(f"tempo {bpm:.2f}, départ {c['depart']:.3f} s ; décalage restant tous les 24 temps (ms) :", [r for _, r in c['reste']])
    for a, b, o, s in c['passages']:
        print(f'temps {a:3}-{b:3} du MP3 = temps {o:3} du MIDI, ressemblance {s:.2f}')
    for k in range(0, c['passages'][-1][1], 8):
        print(f"--- temps {k} ({c['depart'] + k * 60 / bpm:.1f} s)")
        for nom, x in lignes.items():
            x = [n for n in x if k <= n['k'] < k + 8]
            if x:
                print(f'  {nom[:12]:12}', ' '.join(f"{n['k'] - k:.2f}:{n['m']}".replace('.00:', ':') for n in x))
