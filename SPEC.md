# Caca Land de Noël : spécification

Jeu web pour mobile, en français, drôle et bon enfant. On enchaîne 5 mini-jeux ; chacun débloque le suivant ; les 5 réussis débloquent un cadeau qui dépend du lien reçu. Le destinataire ouvre un lien sur son téléphone, sans rien installer ni créer de compte.

## Technique

- Site statique, modules ES natifs, aucun build, aucune dépendance à l'exécution, aucun appel externe (ni police ni CDN). Chemins relatifs partout : le site doit marcher dans un sous-dossier.
- Fichiers dans `public/` : `index.html` (le jeu), `atelier.html` (créer un lien cadeau), `cadeaux.json`, `cadeaux/` (images), `css/`, `js/`.
- `serve.mjs` : petit serveur statique Node sans dépendance, `npm start`, port 4173 par défaut (`PORT` le change), écoute sur 0.0.0.0, affiche l'adresse locale et celle du Wi-Fi. Il refuse les chemins hors de `public/` et envoie `Cache-Control: no-store`.
- Cible : iOS Safari et Chrome Android récents, portrait, de 320x568 à 430x932. Sur ordinateur, le jeu est centré dans une colonne de 430 px max.
- Utiliser `100dvh`, `env(safe-area-inset-*)`, Pointer Events, `touch-action: none` sur les jeux ; ni zoom, ni défilement, ni sélection pendant un jeu. Cibles tactiles de 44 px au minimum.
- Jeux en `<canvas>` net (devicePixelRatio plafonné à 2,5), boucle `requestAnimationFrame` avec delta de temps plafonné à 50 ms (même vitesse à 60 et 120 Hz). Pause automatique quand l'onglet est masqué. Tout nettoyer en quittant un jeu.
- `prefers-reduced-motion` : pas de secousse d'écran, moins de particules.
- `localStorage` dans un try/catch (navigation privée) ; le jeu marche sans.

## Direction artistique

Dessin animé plat, nuit de Noël enneigée. Les personnages, les cacas et les décors sont dessinés en vectoriel (canvas ou SVG), PAS avec des emojis : le rendu doit être le même sur tous les téléphones. Contour brun foncé épais et arrondi, formes généreuses, ombres simples. Un module `art.js` partagé dessine le caca (spirale à 3 étages, reflet, grands yeux, joues ; expressions : content, malicieux, choqué, endormi ; option bonnet de Noël), les passants, le chien, le Père Noël, les sapins, les cadeaux, la neige. Le caca est la mascotte, il doit être mignon et réussi.

Palette : nuit `#1b2447`, bleu neige `#dfeaf7`, blanc chaud `#fffaf0`, brun `#7a4a2b`, brun foncé `#3d2314`, rouge `#d8343f`, vert sapin `#1f7a55`, or `#ffc94d`. Titres en police système arrondie grasse (`ui-rounded`, avec repli correct). Texte lisible et contrasté. Boutons en relief qui s'enfoncent.

Son synthétisé en WebAudio (prouts variés, splotch, clochettes, petite victoire), débloqué au premier toucher, bouton muet toujours visible et mémorisé. `navigator.vibrate` si disponible.

## Parcours

1. **Accueil** : titre « Caca Land », sous-titre de Noël, mascotte animée, neige. Si le cadeau a un destinataire : « Un cadeau t'attend, Léa ! ». Bouton « Jouer » (ou « Continuer »).
2. **Carte** : 5 étapes sur un chemin enneigé menant au cadeau emballé. États : réussie, à jouer (mise en avant), verrouillée. Toucher une étape verrouillée la fait trembler et dit de finir la précédente. Une étape réussie est rejouable. Le cadeau est verrouillé tant que les 5 ne sont pas réussies.
3. **Consigne** : avant chaque jeu, titre, une phrase, geste illustré, objectif, bouton « C'est parti ».
4. **Jeu** : bandeau avec retour, objectif (ex. 3/6), temps ou vies, son. Rien d'important sous le pouce ni sous l'encoche.
5. **Fin** : réussite (blague, bouton « Étape suivante ») ou échec (blague, « Réessayer » immédiat). Après 2 échecs au même jeu, il devient nettement plus facile, sans le dire méchamment.
6. **Cadeau** : gros paquet à toucher 5 fois ; il gonfle, tremble, fait des bruits de plus en plus gros, explose en confettis et mini-cacas, puis révèle le cadeau.

Progression gardée par cadeau (deux liens différents = deux progressions).

## Les 5 mini-jeux (30 à 60 s chacun)

1. **Cache-caca**. Salon de Noël chargé : sapin, chaussettes, paquets, bûche, fauteuil, cheminée, chat, bonhomme... 6 cacas sont cachés, position tirée au sort parmi une douzaine de cachettes. Toucher un objet le soulève, l'ouvre ou le secoue : caca ou surprise idiote (chaussette qui pue, lutin vexé, chat outré). Indices : fumet vert et yeux qui dépassent brièvement. 45 s ; une erreur coûte 1 s.
2. **Trottoir miné**. Vue de côté, rue commerçante. Des passants défilent dans les deux sens (mamie, homme d'affaires au téléphone, livreur, enfant en luge, touriste). Toucher le trottoir y pose un caca ; la neige le recouvre en environ 0,8 s. Pas encore recouvert : le passant le voit et saute par-dessus. Recouvert : SPLOTCH, glissade exagérée, bulle drôle. 3 cacas au sol au maximum. Objectif : 6 victimes en 45 s.
3. **Médor a une envie**. Parc enneigé. Un chien et son maître au téléphone. MAINTENIR le doigt : le chien s'accroupit et pousse, une jauge monte. Le maître se retourne parfois, toujours annoncé par un « ? » pendant environ 0,7 s : il faut lâcher, sinon la jauge baisse et on perd un des 3 cœurs. Jauge pleine : le caca tombe, puis suspense, un passant arrive et marche dedans (parfois il l'évite de justesse et c'est le suivant, ou le maître, qui marche dedans). 3 cacas à réussir, chacun plus rapide.
4. **Livraison express**. Le Père Noël traverse le ciel en traîneau, tiré par un renne ballonné. Les toits défilent. Toucher : lâcher un caca emballé, qui tombe avec l'élan du traîneau. Le faire entrer dans la cheminée. Une ombre ou un repère discret aide à viser. 7 livraisons réussies, 5 ratés autorisés. Raté : il s'écrase sur le toit, la fenêtre, un voisin.
5. **Le sapin de caca**. Empilement : un étage de caca se balance de gauche à droite, toucher pour le lâcher. Ce qui dépasse est coupé et tombe. Chaque étage est naturellement un peu plus étroit que le précédent, pour donner une forme de sapin. Alignement parfait : bonus et guirlande qui s'allume. 9 étages, puis une étoile se pose et le sapin s'illumine. Rater complètement un étage : recommencer.

La première partie d'un adulte qui n'a jamais joué doit réussir le plus souvent au premier ou deuxième essai, sans être automatique.

## Cadeaux

Un cadeau : `{ "pour": "Léa", "message": "Joyeux Noël !", "type": "image" | "lien" | "message", "url": "...", "bouton": "Voir mon cadeau" }`.

Deux façons de le donner :

- **Lien court** `?pour=lea` : la clé est cherchée dans `cadeaux.json`. On peut envoyer le lien puis changer le cadeau plus tard. Clé insensible à la casse et aux accents.
- **Lien complet** `#c=<JSON en base64url UTF-8>` : tout le cadeau est dans le lien, rien à redéployer.

Règles : le lien complet prime. `url` accepte seulement `http:`, `https:` ou un chemin relatif du site ; tout le reste (`javascript:`, `data:`) est refusé. Tout texte s'affiche avec `textContent`. Lien absent, clé inconnue, donnée illisible ou image en erreur : jamais d'écran cassé, un message gentil et drôle dit que le cadeau n'est pas encore emballé et de prévenir la personne qui a envoyé le lien. Une image s'affiche en grand avec un bouton pour l'ouvrir ; un lien donne un gros bouton (`rel="noopener noreferrer"`).

`atelier.html` : formulaire simple (pour qui, type, adresse, message, texte du bouton), aperçu du cadeau, bouton « Copier le lien » et « Partager » (`navigator.share` si présent), lien « Tester le cadeau directement ». Expliquer en une phrase l'autre méthode (`cadeaux.json`). Le jeu ne renvoie jamais vers l'atelier.

`?test=1` déverrouille toutes les étapes et le cadeau, pour tester ; il se combine avec les liens cadeau et ne modifie pas la progression enregistrée.

`cadeaux.json` contient `demo-image` (avec une image d'exemple dessinée en SVG dans `cadeaux/`), `demo-lien` et `demo-message`.

## Contrat de code

Chaque jeu est un fichier `js/games/<id>.js` qui exporte par défaut `{ id, titre, consigne, objectif, geste, create(ctx) }`. `ctx` fournit le canvas, les dimensions, le son, les particules, `setHud`, `win(blague)`, `lose(blague)` et `facile` (après 2 échecs). `create` renvoie `{ update(dt), draw(g), pointer(type, x, y), resize(w, h), destroy(), etat() }`. `etat()` renvoie l'état lisible (positions utiles, score, temps), exposé dans `window.__caca` seulement avec `?test=1`, pour les tests.

## Vérification

`test/jouer.mjs` avec Playwright (seule dépendance, de développement) : émule un téléphone tactile et JOUE réellement les 5 jeux par des touchers réels guidés par `etat()`, sans appeler `win`. Il vérifie : le parcours complet depuis zéro jusqu'au cadeau, verrouillage, échec puis réessai, reprise après rechargement, les 3 types de cadeau, lien complet avec accents, `javascript:` refusé, clé inconnue, atelier, aucune erreur console. Captures de chaque écran et de chaque jeu en action dans `test/captures/`, en 390x844 et 320x568.
