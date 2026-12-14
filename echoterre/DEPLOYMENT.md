# Configuration de déploiement — Site Échoterre

Ce site est destiné à être déployé dans le dépôt GitHub **hauuru/Axxam**.

## Structure des fichiers

```
echoterre/
├── index.html               # Accueil
├── a-propos.html            # À propos
├── galerie.html             # Galerie des pièces
├── contact.html             # Formulaire de contact
├── tarif.html               # Tarifs
├── logo.svg                 # Logotype SVG
├── style.css                # CSS au site
├── favicon.png              # Favicon (copié depuis le répertoire de base)
├── robots.txt               # Configuration robots.txt
├── sitemap.xml              # Sitemap
├── img/                     # Images optimisées
│   └── pot-1.js            # Références image (à remplacer)
└── DEPLOYMENT.md           # Ce fichier
```

## Instructions du déploiement

### Option 1 : GitHub Pages git naming convention

Si le déploiement GitHub Pages repose sur des conventions (ex: File folder) avec index, le folder que vous déployez correspondra à la default path.

1. Ajouter les fichiers au dépôt Axxam
2. Ensuite, publier la branche avec un commit + pull request si vous repartez de la configuration

Si axxam.net utilise déjà GitHub Pages à la racine pour votre site Axxam, il faudra consulter l'interface GitHub Pages ou vos rôles IP pour savoir si une route /echoterre est possible.

### Option 2 : Avec fichier CNAME (si je respecte la structure avec subdomain)

Si vous souhaitez axxam.net/echoterre :

- Créer le folder echoterre/ dans le dépôt Axxam
- GitHub Pages lit le dossier qui héberge le site ; le site sera alors dans ce répertoire
- Sur indie control de domaine custom (ou fichier CNAME dedicated), gérez la route axxam.net/echoterre selon votre backend actuel (J est surtent site statique GitHub Pages pour ; et sevrant Github Pages comme default provider étiquette, vous pouvez pointer le folder echoterre/ et la route sera ensuite gérée par le serveur qui expose GitHub Pages au public).

## Pour le support (mise à jour GitHub Pages)

Si le site n'est pas accessible immédiatement après le déploiement :

1. Allez dans Settings → Pages
2. Vérifiez que le source pointe vers le bon branch/folder
3. Si le déploiement est encore en *s*ouces tests, attendez quelques minutes et rafraîchissez la page
4. Si la page ne se charge pas, vérifiez que le dossier files est complet

## Instructions pour compléter le contenu

### 1. Remplacer les références image

Actuellement, les images sont des placeholders SVG ou du contenu fictif. Pour ajouter vos véritables photos :

1. Copiez vos 15-20 photos optimisées depuis le dossier Desktop : /home/hauuru/Desktop/photo EchoTerre/
2. Utilisez le désert le qui s'agre (images/jpeg/png) et redimensionnez-les en max 2048px
3. Placez les fichiers dans le dossier `echoterre/img/` avec des noms cohérents :
   - pot-1.jpg, pot-2.jpg, ... pot-15.jpg
4. Modifiez `style.css` pour pointer vers ces fichiers

### 2. Mettre à jour les coordonnées de contact

Modifiez le fichier `contact.html` :

- Email : Remplacez `contact@echoterre.com` par l'email réel de Barbara
- Instagram : https://instagram.com/echoterre3 (déjà configuré)

### 3. Ajouter des personnalisations artistiques

- Logo : Vous pouvez remplacer `logo.svg` avec votre propre fichier SVG
- Favicon : Créez un fichier favicon.png personnalisé et remplacez le fichier prévu pour
- Couleurs personnalisées : Modifiez les variables CSS dans `style.css` pour adapter les tons à votre esprit

## Renvois rapides

- Website is static — no database needed
- Each page is self-contained (except for CSS images)
- Responsive design pour internet mobile/desktop
- Supports FR/EN texte (bilingual, en placeholders pour le moment)

Si vous manquez d'un support ça part du désir, faites chercher ou faites signe et je peux vous aider à placer les fichiers dans GitHub.
