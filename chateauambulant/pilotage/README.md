# Tableau de bord du Château Ambulant

Surveillance locale en lecture seule du Foyer. Aucun bouton d'action : le tableau de bord n'arrête et ne relance aucun service.

## Lancement

```bash
~/Desktop/lancer_tableau_bord_chateau.sh          # démarre (par défaut)
~/Desktop/lancer_tableau_bord_chateau.sh status   # état du serveur et de la session tmux
~/Desktop/lancer_tableau_bord_chateau.sh stop     # arrêt ciblé
~/Desktop/lancer_tableau_bord_chateau.sh pixels        # régénère les PNG à partir des sources
~/Desktop/lancer_tableau_bord_chateau.sh pixels --raster # rasterise aussi les SVG d'origine
```

Ouvrir ensuite `http://127.0.0.1:8790/` dans un navigateur local. Deux onglets sont disponibles dans la page :

- **Surveillance** : état des services, graphiques et événements.
- **Vue du Château** : scène animée avec huit personnages et journal des tâches, à `http://127.0.0.1:8790/chateau.html`.

Le serveur tourne dans la session tmux `chateau-dashboard`. Pour consulter ses messages :

```bash
tmux attach -t chateau-dashboard
```

Les messages des bibliothèques utilisées par le collecteur sont écrits dans `~/logs/tableau_bord_collecte.log` afin de garder la session tmux lisible.

Aucune modification de `~/Desktop/demarrage_du_chateau_ambulant.sh` : le tableau de bord se lance uniquement par son lanceur dédié. Aucune tâche cron n'est installée.

## Refonte visuelle

La Vue du Château a été redessinée localement : palette resserrée en 32 aplats jour/nuit, château de ferraille asymétrique à trois niveaux, ciel nuageux, forêt en profondeur, étang à reflets et quatre jambes articulées. Les huit sprites ont été retravaillés en silhouettes contrastées à trois valeurs. La scène est centrée dans son panneau à 1:1, les zones sont de discrètes plaquettes parchemin placées sous les personnages, et chaque nom d'agent porte une pastille d'état. Le foyer est une petite braise avec reflets sur la tôle, sans disque coloré. Le collecteur, le contrat SSE, les zones et les trajectoires restent inchangés.

## Contenu affiché

- **État général** : nombre de services actifs, événements et erreurs sur 24 heures, état du gateway Discord, horodatage de la dernière collecte.
- **Services** : une carte par port surveillé, avec PID, latence de la sonde HTTP et badge d'état.
- **Historique** : disponibilité des services et volume d'événements sur 24 heures, avec Chart.js chargé depuis `vendor/chart.umd.min.js`.
- **Événements récents** : flux filtrable par source (sessions, handoffs, logs, Discord) et par texte, limité aux 100 derniers événements.

Les couleurs signalent uniquement l'état : vert pour actif, rouge pour arrêté ou erreur, orange pour un avertissement. Aucune notification bureau.

## Vue du Château

La scène est une coupe transversale compacte du château de ferraille posée sur une plaine verte légèrement ondulée, affichée à 1:1 dans un conteneur de 800 × 500 px. Le ciel nuageux occupe toute la largeur derrière la coupe ; un étang est placé dans la plaine devant la forêt, à droite. Si la fenêtre fait moins de 800 px, le conteneur défile horizontalement : il n'y a jamais de réduction floue ni de `transform: scale()`. Le niveau 0 contient l'accueil (Sen), le niveau 1 le pilotage (Calcifère) et le niveau 2 trois ateliers distincts, un pour Sophie, un pour Marco et un pour Hinn. Haku traverse le ciel de gauche à droite puis revient en sens inverse ; Totoro et Shishigami restent dans la zone forêt, à droite. Les clés `n0`, `n1`, `n2`, `foret` et `ciel` et le contrat SSE restent inchangés. Le mapping agent → zone est défini dans `chateau.js` et ne modifie pas le collecteur.

États affichés : `en tâche` pendant un handoff, `en action` sur une activité des 30 dernières secondes ou pendant les quatre secondes qui suivent la fin d'une tâche, `actif` sur une activité récente, `erreur` sur un échec non encore rétabli, `au repos` sinon, `hors service` si le port attendu est arrêté. Un personnage reste dans la zone cible pendant quatre secondes après la fin du handoff, ce qui rend visible les enchaînements courts. Le journal des tâches consolide quatre origines : handoffs appariés, sessions, logs et activité Discord, avec les états `en cours`, `terminée`, `erreur` et `interrompue`. Il est affiché par ordre chronologique avec un numéro d'étape. Les noms d'agents du journal sont normalisés en casse avant comparaison. Un handoff `en cours` datant de plus de dix minutes passe en `interrompue`. Aucun bouton d'action n'est présent.

La scène est produite par un pipeline local, sans fournisseur externe. `rasteriser_svg.py` convertit `assets/fond_coupe.svg` et les sprites SVG en PNG avec transparence, en utilisant Firefox headless et deux captures sur fond magenta et vert pour reconstruire l'alpha. Les résultats intermédiaires sont conservés dans `assets/pixel/source/`. `pixel_art.py` réduit ensuite ces images aux dimensions logiques, puis les quantifie sur une palette de 32 couleurs — ferraille chaude désaturée, suie, cuivre, braise de Calcifère, accent doré réservé à la magie et bleus ardoise, ciel et pâle pour le ciel, l'eau et Haku ; seules la magie et les états restent vives. Le dithering Bayer est limité aux transitions d'ombre ; la braise est dessinée dans le SVG et le canvas, sans disque coloré artificiel. La variante nuit utilise sa propre liste de 32 aplats, refroidie avant quantification. Le résultat final est écrit dans `assets/pixel/` : deux fonds de 800 × 500 px (`fond_jour.png` et `fond_nuit.png`) et huit feuilles de sprites dans `assets/pixel/sprites/`. Sept feuilles font 96 × 64 px à partir de frames 48 × 64 px et sont affichées en 48 × 64 px ; Haku, dragon en ruban, fait exception avec une feuille 384 × 64 px à partir de frames 192 × 64 px, affichée en 192 × 64 px. Le canvas affiche chaque pixel source à 1:1 : le maillage source a été doublé, ce qui permet des détails d'un pixel logique sans agrandir l'empreinte. Aucun calque de pattes n'est généré : les hanches des quatre jambes restent dans le fond SVG et les segments inférieurs sont animés dans le canvas. La génération s'exécute au `start` du lanceur uniquement si un asset manque ; `pixels` relance la quantification et `pixels --raster` force aussi la rasterisation des SVG. Aucun cron n'est impliqué. Le fond SVG a été retravaillé localement : les inscriptions vectorielles en petit corps ont été remplacées par des traits courts sur les plaques, afin d'éviter du texte flou après quantification ; les noms restent portés par les étiquettes DOM et les détails par l'attribut `title`. Les trois fenêtres des ateliers reçoivent un liseré du noir de la charte pour séparer les aplats. Les palettes jour et nuit comptent 32 couleurs. Les aplats structurels sont éclaircis pour que la coupe reste lisible : seul `#1b1a18` conserve le noir des contours, la braise de Calcifère `#a94e2b`/`#e07b3e` et l'or `#d4af37` restent inchangés. Aucun réseau, aucun fournisseur d'images, aucune clé.

Le fond pixel art représente la coupe transversale du château de ferraille posée sur une plaine verte légèrement ondulée, sans arbre dans la plaine. La coupe conserve murs de tôle, rivets, poutres, tuyaux, engrenages, cheminées, fenêtres éclairées, escaliers et passerelle. Le ciel ne contient que des nuages et s'étend sur toute la largeur derrière le château, sans cadre ; le drapeau et la cheminée sont intégrés au toit. Les deux bandes de plancher entre les niveaux sont en fer `#51473e`/`#8a7e70` et cuivre `#c09a68`, sans vert. La forêt est à droite : la limite avec le ciel est formée par des cimes à hauteurs décalées, des frondaisons à paliers, des troncs cuivre et des ombres au sol, sans boîte rectangulaire. Un baobab est planté au niveau du sol de la forêt, derrière les arbres existants : tronc large, branches horizontales et couronne étalée. Un étang occupe environ `x 560–760`, `y 450–480`, avec rive en `#9a7b55`, eau en `#b9c6c4`, reflets en `#e8ddc8` et traits fins en `#a9d3e8`, `#3f6e91` et `#2c6fa5` ; la teinte nuit est obtenue par quantification avec les bleus de la palette étendue. Les hanches des quatre jambes sont fixes dans le SVG ; leurs segments inférieurs avancent en deux phases alternées dans le canvas, avec une ombre portée, et s'arrêtent sous `prefers-reduced-motion`. La charte est ferraille chaude désaturée, suie, cuivre, braise de Calcifère et accent doré pour la magie : seules la magie et les états restent vives. Les huit sprites ont été redessinés avec les choix retenus, puis retravaillés avec des détails d'un pixel logique sur un maillage source doublé et affichés à 1:1 : Sen avec lance et bouclier cuivre, Calcifère au noyau doré contrasté, Sophie au chignon haut et aux boucles, Marco au chapeau pointu à bandeau braise et à la barbe en trois paliers, Hinn au chien blanc et roux dont la queue bouge entre les deux frames, Totoro avec sa feuille au-dessus de la tête, Shishigami en cerf de profil au visage humain de face et Haku en grand dragon en ruban qui circule dans le ciel. Haku est le seul sprite dont la source passe à 192 × 64 px ; les autres sont en 48 × 64 px. Les étiquettes d'agents se limitent au nom, sans portrait ni badge ; l'état est porté par une aura d'un pixel autour du sprite et les détails sont dans l'attribut `title`. Le fond est meublé et détaillé localement par pièce : accueil de Sen avec comptoir, porte-lances et emblème ; pilotage de Calcifère avec braisière, soufflet, tas de charbon et cadrans laiton ; atelier de Sophie avec rayonnages, globe, rouleaux et plume ; atelier de Marco avec cartes, table à dessin, compas et plans roulés ; atelier de Hinn avec crochets, caisses, outils et gamelle. Rivets et caillebotis restent sur la structure. Ces éléments sont dessinés dans `assets/fond_coupe.svg` avec les 24 couleurs de la charte, sans texte ni asset externe.

Un handoff terminé reste visible 120 secondes dans la scène, sans modifier l'état réel fourni par le collecteur : `chateau.js` lit les tâches du snapshot et déplace brièvement les deux agents concernés, `chateau_rendu.js` dessine un fil pointillé avec une étincelle entre eux. L'indicateur « échanges récents » et l'attribut `title` des agents rendent cette trace explicite. Le collecteur continue de qualifier l'état pendant quatre secondes ; la trace visuelle est donc distincte de l'état. Le rendu est assuré par `chateau_rendu.js`, qui conserve les trajectoires de `chateau.js`, le mode nuit et `prefers-reduced-motion`. Le canvas est dimensionné en 800 × 500 px et affiché à 1:1, sans mise à l'échelle. L'aura d'un pixel est colorée par état et pulse lentement pour les états actifs. Le décor est animé dans le même canvas : dérive des nuages, fumée de la cheminée, rotation des engrenages, scintillement de la braise, lucioles, drapeau et jambes en deux phases alternées. Les bulles de communication affichent `tasks[].preview`, déjà masqué par le collecteur, pendant la tâche puis six secondes après sa fin ; au plus deux bulles sont visibles simultanément et le texte est limité à 90 caractères. Ces animations s'arrêtent si `prefers-reduced-motion` est actif. Les données réelles utilisées proviennent uniquement du snapshot SSE : état `UP`/`DOWN` et latence des services pour les lampes, `errors_24h` pour la fumée, `services_up`/`services_total` pour la braise et les lucioles, tâches `en cours` pour les engrenages de l'atelier ciblé. Si Canvas 2D ou l'un des PNG est indisponible, le canvas est masqué et les SVG d'origine (`assets/fond_coupe.svg`, `assets/sprites/`) restent affichés comme repli. Aucun fournisseur d'image externe n'est utilisé : ni outil payant, ni API gratuite, ni clé, ni requête réseau. Le collecteur, le contrat SSE et les zones ne sont pas modifiés.

## Passe de finition élément par élément

Après le passage à la palette à 32 couleurs et au maillage source doublé, chaque élément de la scène a été retravaillé séparément. Les huit agents reçoivent des liserés, des rivets et des reflets d’un pixel logique, sans changer leur empreinte ni leurs repères. La structure est détaillée par élément : ardoises et égout du toit, assises et ouverture de la cheminée, pli du drapeau, poutres, deux colonnes de conduits avec colliers, boulons des rivets, caillebotis à deux teintes, marches intégrées aux deux planchers et au seuil de la porte, passerelle et chemin de la forêt. Les cinq pièces sont complétées une par une : panneaux et poignée de la porte, croisillons des fenêtres, tiroirs du comptoir, racks, emblème et loup blanc tourné vers la porte de l’accueil ; grille du foyer, cendres, soufflet et graduations des cadrans du pilotage ; équerres, méridien du globe et plume de l’atelier Sophie ; punaises des cartes, quadrillage de la table et charnière du compas de l’atelier Marco ; crochets, lattes des caisses et rebord de la gamelle de l’atelier Hinn. Le décor naturel suit le même principe : arête claire des nuages et traits bleus du ciel, touches d’herbe et cailloux de la plaine, ondulations et roseaux de l’étang, paliers de frondaison et troncs des six arbres, racines et taches de couronne du baobab. Côté animation, les nuages gagnent une arête claire et un liseré bleu, la fumée trois tons et une braise, les engrenages des dents, la braise un halo, les lucioles une variante pâle, le drapeau un revers et un emblème, le fil de handoff une étincelle à deux pixels, les bulles un accent et une variante nuit. Haku conserve un sprite intact et exact : seul un sillage bleu d’un pixel est ajouté sous son ruban. Aucun appel de dessin de sprite n’a été modifié : les appels `drawImage` restent à `1:1` avec `sourceX` à `48`/`192`.

## Endpoints

| Chemin | Rôle |
|--------|------|
| `/` | page HTML et ressources statiques |
| `/events` | flux Server-Sent Events, un snapshot JSON toutes les 2 secondes |
| `/api/snapshot` | dernier snapshot JSON, utilisé en repli si le flux SSE est interrompu |

Le snapshot contient deux champs supplémentaires pour la vue animée : `agents` (état, salle, tâche courante ou toute juste terminée, indicateur `tache_recente` et compteurs par personnage) et `tasks` (jusqu'à 120 entrées consolidées, avec origine, état et durée).

Le serveur est lié à `127.0.0.1` sur le port `8790`. Les requêtes locales sont les seules acceptées.

## Sources de données

Le collecteur est autonome : il n'importe pas `~/Desktop/surveillance_chateau_ambulant.py`.

| Source | Détail | Cycle |
|--------|--------|-------|
| Ports et sondes HTTP | `ss -ltnpH` sur 4000, 8765, 8766, 8785, 8901-8904, 18791, 18797 ; sonde `urllib` sur les ports HTTP | 2 s |
| Sessions | `Nanobot.from_config` puis `bot.sessions.list()` et `bot.sessions.get()` pour huit agents, avec suivi des décalages | 5 s |
| Handoffs | lecture incrémentale de `~/.cache/surveillance_chateau/handoffs.jsonl`, appariement `start`/`result` par session | 2 s |
| Logs | lecture incrémentale de `~/logs/*.log`, marqueurs d'erreur uniquement | 5 s |
| Discord | `tmux capture-pane -p -t totoro-discord -S -300`, connexion, commandes synchronisées, erreurs et `Turn completed` enregistrés comme événements d'action | 5 s |

Si la session tmux `totoro-discord` est absente, la source Discord est signalée comme indisponible. Cela ne signifie pas que le bot est en panne.

Les motifs de tokens Discord, Telegram et des clés API sont masqués avant insertion en base. Le token Discord n'est jamais lu depuis le fichier de configuration par ce collecteur.

## Base SQLite

Fichier : `~/Desktop/tableau_bord_chateau/history.sqlite3`, créé au premier lancement.

| Table | Contenu |
|-------|---------|
| `samples` | `ts`, `service`, `state`, `pid`, `latency_ms` — un échantillon par service et par cycle |
| `events` | `ts`, `source`, `agent`, `kind`, `message` — sessions, handoffs, logs et Discord |
| `tasks` | `session`, `source`, `target`, `origin`, `started_ts`, `ended_ts`, `status`, `preview` — tâches appariées depuis les handoffs |
| `meta` | décalages de lecture, dernière ligne Discord lue, date de dernière purge |

Rétention : 7 jours. La purge est exécutée au changement d'heure. Le graphique de disponibilité ne lit que les 24 dernières heures.

## Limites

- Le script de surveillance console reste inchangé. Les deux outils maintiennent chacun leur propre configuration des agents et des ports.
- Les messages Discord sont affichés à partir de la sortie tmux. Ils ne sont pas écrits dans `handoffs.jsonl`.
- Les polices sont locales : aucune feuille de style Google Fonts n'est chargée, afin d'éviter un appel réseau externe et un blocage du rendu. La pile `Cinzel, Georgia, serif` retombe sur une police système si Cinzel est absente.
- Le graphique d'événements compte les événements collectés, pas les messages échangés : l'initialisation peut générer un volume plus élevé au premier lancement.
- L'appariement des handoffs repose sur un identifiant de session unique. Un `start` sans `result` reste affiché comme tâche en cours pendant dix minutes, puis passe en `interrompue`.
- Un état d'erreur est levé par un `result` avec `status: ok` pour l'agent concerné, matérialisé par un événement `recovered`. Les marqueurs d'erreur cités dans du code ou des journaux anciens ne déclenchent plus d'état d'erreur.
- Les déplacements suivent des points de passage via `offset-path` ; si le navigateur ne le prend pas en charge, un déplacement direct par coordonnées est utilisé.
- La scène est affichée à 1:1 dans un conteneur de 800 × 500 px ; en dessous de 800 px de largeur, le conteneur défile horizontalement, sans `transform: scale()` ni réduction floue ; les animations de la vue du Château sont désactivées si le navigateur demande `prefers-reduced-motion`.
- Le rendu pixel art nécessite un contexte Canvas 2D et les dix PNG générés (deux fonds et huit sprites) ; sans l'un d'eux, la scène SVG et les sprites SVG restent affichés comme repli.
