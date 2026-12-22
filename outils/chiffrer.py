#!/usr/bin/env python3
"""Verrouille les musiques du jeu avec le mot de passe familial.

Le mot de passe n'est JAMAIS écrit dans le dépôt : on le donne par la variable
d'environnement MDP_FAMILLE (ou il est demandé au clavier). À la place, on peut donner
la « clé de secours » (bouton du menu du jeu) par la variable CLE_FAMILLE.

  python3 outils/chiffrer.py init
      Une seule fois : crée le sel et le témoin de vérification dans niveaux/index.json.

  python3 outils/chiffrer.py morceau <id> <fichier.mp3>
      Recompresse le MP3 en 128 kbit/s, le chiffre dans musiques/<id>.bin
      et met à jour niveaux/index.json (le niveau niveaux/<id>.json doit exister).

  python3 outils/chiffrer.py images <sortie.bin> <dossier> <image.png>...
      Regroupe des images (chemins relatifs au dossier) dans un seul fichier chiffré :
      un JSON {chemin: PNG en base64} — c'est ce que lit le jeu (images/<nom>.bin).

  python3 outils/chiffrer.py fichier <entrée> <sortie.bin>
      Chiffre un fichier tel quel (ex. la réserve de ressources, dans reserve/).

  python3 outils/chiffrer.py dechiffrer <entrée.bin> <sortie>
      Rouvre un fichier chiffré (ex. musiques/gff.bin -> /tmp/rythme/gff.mp3, pour réanalyser un morceau).
      La sortie doit être HORS du dépôt (refusé sinon) : jamais de musique ni d'image en clair dans le dépôt.

  python outils/chiffrer.py ouvrir          (PC Windows de Kiki seulement)
      Une seule fois : une fenêtre demande le mot de passe, puis tout est rangé en clair HORS du dépôt
      (dossier jeu-rythme-prive) et la clé est gardée là, protégée par la session Windows de Kiki.
      Ensuite les autres commandes ne demandent plus rien sur ce PC. Pour annuler : supprimer ce dossier.

  python3 outils/chiffrer.py index
      Recalcule niveaux/index.json à partir des fichiers niveaux/*.json et musiques/*.bin.

Format d'un fichier .bin : 12 octets d'IV puis le texte chiffré AES-256-GCM (avec son tag).
Clé : PBKDF2-SHA256(mot de passe, sel, itérations) — exactement ce que fait le jeu (jeu/menu.js).
"""
import base64, getpass, glob, hashlib, json, os, shutil, subprocess, sys, tempfile
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(RACINE, 'niveaux', 'index.json')
PRIVE = os.path.join(os.path.dirname(os.path.dirname(RACINE)), 'jeu-rythme-prive')   # hors de tout dépôt git
COFFRE = os.path.join(PRIVE, 'cle.protegee')
ITERATIONS = 250_000
TEMOIN = b'jeu-rythme : mot de passe correct'


def lire_index():
    if os.path.exists(INDEX):
        return json.load(open(INDEX, encoding='utf-8'))
    return {'chiffrement': None, 'niveaux': []}


def ecrire_index(idx):
    with open(INDEX, 'w', encoding='utf-8') as f:
        json.dump(idx, f, ensure_ascii=False, indent=2)
        f.write('\n')


def mot_de_passe():
    mdp = os.environ.get('MDP_FAMILLE') or getpass.getpass('Mot de passe familial : ')
    if not mdp:
        sys.exit('Mot de passe vide.')
    return mdp.encode()


def cle(mdp, sel):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=sel, iterations=ITERATIONS)
    return kdf.derive(mdp)


def chiffrer(k, donnees):
    iv = os.urandom(12)
    return iv + AESGCM(k).encrypt(iv, donnees, None)


def dechiffrer(k, blob):
    return AESGCM(k).decrypt(blob[:12], blob[12:], None)


def session_windows(donnees, ouvrir=False):
    """Protège (ou rouvre) des octets avec la session Windows : illisibles depuis un autre compte ou un autre PC."""
    import ctypes
    from ctypes import wintypes

    class Bloc(ctypes.Structure):
        _fields_ = [('n', wintypes.DWORD), ('p', ctypes.POINTER(ctypes.c_char))]
    entree, sortie = Bloc(len(donnees), ctypes.create_string_buffer(donnees, len(donnees))), Bloc()
    f = ctypes.windll.crypt32.CryptUnprotectData if ouvrir else ctypes.windll.crypt32.CryptProtectData
    if not f(ctypes.byref(entree), None, None, None, None, 1, ctypes.byref(sortie)):
        raise OSError('protection Windows refusée')
    try:
        return ctypes.string_at(sortie.p, sortie.n)
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.cast(sortie.p, ctypes.c_void_p))


def garder(k):
    os.makedirs(PRIVE, exist_ok=True)
    open(COFFRE, 'wb').write(session_windows(k))


def bonne(k, ch):
    try:
        return dechiffrer(k, base64.b64decode(ch['verif'])) == TEMOIN
    except Exception:
        return False


def fenetre(ch):
    """Demande le mot de passe dans une petite fenêtre ; rend la clé, ou None si on ferme."""
    import tkinter as tk
    trouve = []
    w = tk.Tk(); w.title('Jeu de rythme'); w.attributes('-topmost', True)
    tk.Label(w, text='Mot de passe familial du jeu', font=('Segoe UI', 14)).pack(padx=30, pady=(20, 8))
    champ = tk.Entry(w, show='•', font=('Segoe UI', 16), width=22); champ.pack(padx=30); champ.focus_force()
    info = tk.Label(w, text='', font=('Segoe UI', 11), fg='#b00020'); info.pack(pady=4)

    def valider(_=None):
        k = cle(champ.get().encode(), base64.b64decode(ch['sel']))
        if bonne(k, ch):
            trouve.append(k); w.destroy()
        else:
            info.config(text="Ce n'est pas le bon, réessaie."); champ.delete(0, 'end')
    champ.bind('<Return>', valider)
    tk.Button(w, text='Ouvrir', font=('Segoe UI', 13), command=valider).pack(pady=(4, 20))
    w.mainloop()
    return trouve[0] if trouve else None


def cle_verifiee(idx):
    ch = idx.get('chiffrement')
    if not ch:
        sys.exit("Pas encore initialisé : lance d'abord « python3 outils/chiffrer.py init ».")
    if os.path.exists(COFFRE) and not os.environ.get('CLE_FAMILLE') and not os.environ.get('MDP_FAMILLE'):
        k = session_windows(open(COFFRE, 'rb').read(), ouvrir=True)     # gardée par « ouvrir » sur le PC de Kiki
        if bonne(k, ch):
            return k
    # CLE_FAMILLE : la « clé de secours » copiée depuis le menu du jeu, à la place du mot de passe
    k = base64.b64decode(os.environ['CLE_FAMILLE']) if os.environ.get('CLE_FAMILLE') else cle(mot_de_passe(), base64.b64decode(ch['sel']))
    try:
        dechiffrer(k, base64.b64decode(ch['verif']))
    except Exception:
        sys.exit('Mot de passe incorrect : ce n\'est pas celui qui a servi à verrouiller les autres musiques.')
    return k


def recalculer(idx):
    niveaux = []
    for chemin in sorted(glob.glob(os.path.join(RACINE, 'niveaux', '*.json'))):
        if chemin == INDEX:
            continue
        d = json.load(open(chemin, encoding='utf-8'))
        musique = os.path.join(RACINE, d['musique'])
        if not os.path.exists(musique):
            print(f"  {d['id']} : musique absente, niveau non publié")
            continue
        h = hashlib.sha256(open(chemin, 'rb').read() + open(musique, 'rb').read()).hexdigest()[:10]
        # notes = combo maximal (une tenue compte double). Nouveau format : 3 partitions (« partitions »), chacune avec
        # son nombre de notes et sa note de difficulté de 1 à 10 (« modes ») ; ancien format : « notes » seul = normal.
        combo = lambda notes: sum(2 if n.get('y') == 'h' else 1 for n in notes)
        parts = d.get('partitions') or {'normal': d['notes']}
        niv = {'id': d['id'], 'titre': d['titre'], 'jeu': d['jeu'], 'notes': combo(parts.get('normal') or next(iter(parts.values()))), 'version': h}
        if 'partitions' in d:
            niv['modes'] = {m: {'notes': combo(p), **({'niveau': d['difficulte'][m]} if m in d.get('difficulte', {}) else {})} for m, p in parts.items()}
        niveaux.append(niv)
    idx['niveaux'] = niveaux
    ecrire_index(idx)
    print(f'index.json : {len(niveaux)} niveau(x)')


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    cmd = sys.argv[1]
    idx = lire_index()
    if cmd == 'init':
        if idx.get('chiffrement'):
            sys.exit('Déjà initialisé (changer de mot de passe obligerait à rechiffrer toutes les musiques).')
        sel = os.urandom(16)
        k = cle(mot_de_passe(), sel)
        idx['chiffrement'] = {'sel': base64.b64encode(sel).decode(), 'iterations': ITERATIONS,
                              'verif': base64.b64encode(chiffrer(k, TEMOIN)).decode()}
        recalculer(idx)
    elif cmd == 'morceau':
        ident, mp3 = sys.argv[2], sys.argv[3]
        k = cle_verifiee(idx)
        if shutil.which('ffmpeg'):
            with tempfile.TemporaryDirectory() as tmp:
                sortie = os.path.join(tmp, 'm.mp3')
                subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', mp3, '-map', '0:a', '-map_metadata', '-1',
                                '-codec:a', 'libmp3lame', '-b:a', '128k', sortie], check=True)
                donnees = open(sortie, 'rb').read()
        else:
            donnees = open(mp3, 'rb').read()                            # sans ffmpeg (PC de Kiki) : le MP3 tel quel, un peu plus lourd
        os.makedirs(os.path.join(RACINE, 'musiques'), exist_ok=True)
        open(os.path.join(RACINE, 'musiques', f'{ident}.bin'), 'wb').write(chiffrer(k, donnees))
        print(f'musiques/{ident}.bin : {len(donnees) / 1e6:.1f} Mo')
        recalculer(idx)
    elif cmd == 'images':
        sortie, dossier, images = sys.argv[2], sys.argv[3], sys.argv[4:]
        k = cle_verifiee(idx)
        paquet = {im: base64.b64encode(open(os.path.join(dossier, im), 'rb').read()).decode() for im in images}
        donnees = json.dumps(paquet).encode()
        os.makedirs(os.path.dirname(os.path.abspath(sortie)), exist_ok=True)
        open(sortie, 'wb').write(chiffrer(k, donnees))
        print(f'{sortie} : {len(images)} image(s), {len(donnees) / 1e3:.0f} ko')
    elif cmd == 'fichier':
        entree, sortie = sys.argv[2], sys.argv[3]
        k = cle_verifiee(idx)
        os.makedirs(os.path.dirname(os.path.abspath(sortie)), exist_ok=True)
        donnees = open(entree, 'rb').read()
        open(sortie, 'wb').write(chiffrer(k, donnees))
        print(f'{sortie} : {len(donnees) / 1e6:.1f} Mo')
    elif cmd == 'dechiffrer':
        entree, sortie = sys.argv[2], os.path.abspath(sys.argv[3])
        if os.path.commonpath([sortie, RACINE]) == RACINE:
            sys.exit('Refusé : la sortie doit être en dehors du dépôt (ex. /tmp/rythme/).')
        k = cle_verifiee(idx)
        os.makedirs(os.path.dirname(sortie), exist_ok=True)
        donnees = dechiffrer(k, open(entree, 'rb').read())
        open(sortie, 'wb').write(donnees)
        print(f'{sortie} : {len(donnees) / 1e6:.1f} Mo')
    elif cmd == 'changer':
        # Changer le mot de passe : ancien par MDP_FAMILLE (ou CLE_FAMILLE), nouveau par MDP_NOUVEAU
        k = cle_verifiee(idx)
        nouveau = os.environ.get('MDP_NOUVEAU') or getpass.getpass('Nouveau mot de passe : ')
        if not nouveau:
            sys.exit('Nouveau mot de passe vide.')
        sel = os.urandom(16)
        k2 = cle(nouveau.encode(), sel)
        fichiers = sorted(glob.glob(os.path.join(RACINE, '**', '*.bin'), recursive=True))
        clairs = {f: dechiffrer(k, open(f, 'rb').read()) for f in fichiers}
        for f, d in clairs.items():
            open(f, 'wb').write(chiffrer(k2, d))
            print(f'  {os.path.relpath(f, RACINE)} rechiffré')
        idx['chiffrement'] = {'sel': base64.b64encode(sel).decode(), 'iterations': ITERATIONS,
                              'verif': base64.b64encode(chiffrer(k2, TEMOIN)).decode()}
        recalculer(idx)
        if os.path.exists(COFFRE):
            garder(k2)
    elif cmd == 'ouvrir':
        k = fenetre(idx['chiffrement'])
        if not k:
            sys.exit("Fenêtre fermée : rien n'a changé.")
        garder(k)
        for f in sorted(glob.glob(os.path.join(RACINE, '**', '*.bin'), recursive=True)):
            nom, dossier = os.path.basename(f)[:-4], os.path.join(PRIVE, os.path.basename(os.path.dirname(f)))
            os.makedirs(dossier, exist_ok=True)
            d = dechiffrer(k, open(f, 'rb').read())
            if d[:1] == b'{':                                           # paquet d'images : une image par fichier
                sorties = {os.path.basename(n): base64.b64decode(v) for n, v in json.loads(d).items()}
            else:
                sorties = {nom + ('' if nom.endswith('.zip') else '.mp3'): d}
            for n, v in sorties.items():
                open(os.path.join(dossier, n), 'wb').write(v)
                print('  ouvert :', n)
        print('C\'est bon : Claude a maintenant accès à tout sur ce PC.')
    elif cmd == 'index':
        recalculer(idx)
    else:
        sys.exit(__doc__)


if __name__ == '__main__':
    main()
