"""Atelier de partitions, écoute par voix (essai du 22/12) : retrouver le CHANT et l'ACCOMPAGNEMENT note par note.

audio.py entend des « frappes » par bandes de fréquences ; ici on suit les notes elles-mêmes (hauteur, début, fin) :
  chant : la ligne la plus forte du médium-aigu, suivie d'une note à l'autre (Viterbi) ;
  accomp : les autres notes qui démarrent nettement (harpe, basse), hors harmoniques du chant.
C'est ce qui permet de donner un sens aux gestes (meneur.py) et de faire taire la note ratée (jeu/reaction.js).

Marche sur un mélange où le chant ressort (Zelda's Theme). À vérifier morceau par morceau : voir verifier().
Son accepté : .npy (mono 22 050 Hz) ou tout fichier lu par audio.decoder.
"""
import numpy as np
from scipy.ndimage import uniform_filter1d

SR, DT = 22050, 256 / 22050
BAS, HAUT = 40, 100                      # notes MIDI écoutées


def lire(chemin):
    if str(chemin).endswith('.npy'):
        return np.load(chemin)
    import audio
    return audio.decoder(chemin)


def piano(y):
    """Force (dB) de chaque demi-ton au fil du temps : un filtre gaussien par note, appliqué dans le spectre
    du morceau entier (une seule grande transformée : ~1 s pour une minute de musique)."""
    n = len(y)
    M = int(np.ceil(n / 256)) * 256
    Y = np.fft.rfft(y, M)
    df, pas = SR / M, 16                 # une mesure tous les 16 échantillons, puis une sur 16 (hop 256)
    K = M // pas
    out = np.empty((HAUT - BAS + 1, K // 16), np.float32)
    for k, m in enumerate(range(BAS, HAUT + 1)):
        f = 440 * 2 ** ((m - 69) / 12)
        s = max(4.5, f * .018)           # largeur du filtre : moins d'un demi-ton, mais au moins 4,5 Hz (attaque nette)
        a, b = max(0, int((f - 4 * s) / df)), min(len(Y), int((f + 4 * s) / df))
        z = np.zeros(K, complex)
        i = np.arange(a, b)
        z[(i - a) % K] = Y[a:b] * np.exp(-.5 * ((i * df - f) / s) ** 2)
        out[k] = np.abs(np.fft.ifft(z))[::16][:K // 16] * K / M
    return 20 * np.log10(out + 1e-7)


def suivre_chant(P, lo=64, hi=93, seuil=-26):
    """La hauteur du chant à chaque instant (0 = pas de chant). Viterbi : on suit la ligne la plus forte,
    changer de note coûte un peu, pour ne pas sauter sur un éclat isolé."""
    S = P[lo - BAS:hi - BAS + 1]
    S = uniform_filter1d(S, 5, axis=1)
    haut = np.percentile(S.max(0), 90)
    E = np.vstack([np.full(S.shape[1], haut + seuil, np.float32), S])      # ligne 0 = silence
    n, T = E.shape
    saut = 35.0
    D, B = E[:, 0].copy(), np.zeros((n, T), np.int16)
    for t in range(1, T):
        j = int(D.argmax())
        reste = D >= D[j] - saut
        B[:, t] = np.where(reste, np.arange(n), j)
        D = np.where(reste, D, D[j] - saut) + E[:, t]
        D -= D.max()
    ligne = np.zeros(T, int)
    ligne[-1] = int(D.argmax())
    for t in range(T - 1, 0, -1):
        ligne[t - 1] = B[ligne[t], t]
    return np.where(ligne > 0, ligne + lo - 1, 0)


def debut_exact(P, m, i, avant=10, apres=10):
    """Instant où la note m démarre vraiment, près de l'image i : la plus forte montée de sa force."""
    e = np.maximum(P[m - BAS], P[m - BAS].max() - 45)
    a, b = max(3, i - avant), min(len(e) - 1, i + apres)
    d = e[a:b] - e[a - 3:b - 3]
    k = int(d.argmax())
    if 0 < k < len(d) - 1:
        u, v, w = d[k - 1:k + 2]
        k += .5 * (u - w) / (u - 2 * v + w) if u - 2 * v + w else 0
    return (a + k - 1.5) * DT, float(d.max())


def notes_chant(P, mini=.12):
    """Le chant en notes : [{t, e, m}]. Une même hauteur rejouée est coupée en deux si sa force repart nettement."""
    ligne = suivre_chant(P)
    bords = np.flatnonzero(np.diff(ligne)) + 1
    out = []
    for a, b in zip(np.r_[0, bords], np.r_[bords, len(ligne)]):
        m = int(ligne[a])
        if not m or (b - a) * DT < mini:
            continue
        t, montee = debut_exact(P, m, int(a))
        if montee < 5:
            continue                     # rien n'a démarré : c'est la fin d'une note de harpe, pas le chant
        out.append({'t': float(t), 'e': float(b * DT), 'm': m, 'f': float(np.median(P[m - BAS, a:b]))})
    # bien plus faible que les notes voisines : c'est un trait de harpe, pas le chant (voisines, à cause du fondu final)
    f = [n['f'] for n in out]
    return [n for i, n in enumerate(out) if n['f'] > np.median(f[max(0, i - 4):i + 5]) - 11]


def notes_accomp(P, chant, seuil=9.0, bruit=-34):
    """Les notes de l'accompagnement : une hauteur qui monte d'un coup (≥ seuil dB en ~50 ms), qui n'est ni le chant
    ni une de ses harmoniques, ni l'harmonique d'une autre note partie au même moment."""
    H = P[:84 - BAS + 1]
    haut = np.percentile(P.max(0), 90)
    d = np.zeros_like(H)
    d[:, 4:] = np.maximum(H, haut + bruit)[:, 4:] - np.maximum(H, haut + bruit)[:, :-4]
    cand = []
    for k in range(H.shape[0]):
        i = 4
        while i < H.shape[1] - 12:
            if d[k, i] >= seuil and d[k, i] == d[k, max(0, i - 6):i + 7].max():
                cand.append((i, k + BAS, float(H[k, i + 2:i + 12].mean())))
                i += 6
            i += 1
    cand.sort()
    out = []
    # paquets simultanés (à 60 ms près) : on garde la plus forte, et les autres si elles ne sont pas ses harmoniques
    k = 0
    while k < len(cand):
        g = [cand[k]]
        while k + 1 < len(cand) and (cand[k + 1][0] - g[0][0]) * DT < .06:
            k += 1
            g.append(cand[k])
        k += 1
        t0 = g[0][0] * DT
        ici = [c['m'] for c in chant if c['t'] - .08 <= t0 <= c['e'] + .05]
        garde = []
        for i, m, f in sorted(g, key=lambda x: -x[2]):
            v = P[max(0, m - BAS - 2):m - BAS + 3, i + 8:i + 20].mean(1)
            if v.argmax() != min(2, m - BAS):
                continue                                                    # simple claquement : la hauteur ne tient pas
            if any(m - c in (0, 12, 19, 24, 28, 31, 1, -1) for c in ici):
                continue
            if any(m - o in (1, -1, 2, -2, 12, 19, 24, 28, 31) for _, o, _ in garde):
                continue                                                    # voisine ou harmonique d'une note plus forte
            if garde and f < garde[0][2] - 14:
                continue
            garde.append((i, m, f))
        for i, m, f in garde:
            e = P[m - BAS]
            j = i + 8
            while j < len(e) and e[j] > f - 15 and (j - i) * DT < 2.5:
                j += 1
            out.append({'t': float(debut_exact(P, m, i, 6, 6)[0]), 'e': float(j * DT), 'm': m, 'f': float(f - haut)})
    return sorted(out, key=lambda n: (n['t'], n['m']))


if __name__ == '__main__':
    import sys, time
    NOMS = ['do', 'do#', 'ré', 'ré#', 'mi', 'fa', 'fa#', 'sol', 'sol#', 'la', 'la#', 'si']
    z = time.time()
    P = piano(lire(sys.argv[1]))
    c = notes_chant(P)
    a = notes_accomp(P, c)
    nom = lambda m: f'{NOMS[m % 12]}{m // 12 - 1}'
    print(f'{time.time() - z:.1f} s ; chant {len(c)} notes, accompagnement {len(a)}')
    for n in c:
        print(f"{n['t']:6.2f} {n['e'] - n['t']:.2f} {nom(n['m']):5}", ' '.join(f"{nom(x['m'])}@{x['t'] - n['t']:.2f}" for x in a if n['t'] - .06 <= x['t'] < n['e'] - .06))
