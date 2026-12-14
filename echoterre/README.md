# Site Échoterre — Barbara Rivière

Site vitrine bilingue (FR/EN) pour l'auto-entreprise de poterie de Barbara Rivière.

## 📁 Structure

```
echoterre/
├── index.html              # Accueil
├── a-propos.html           # À propos / Démarche
├── galerie.html            # Galerie des pièces
├── contact.html            # Formulaire & coordonnées
├── tarif.html              # Tarifs (sur demande)
├── logo.svg                # Logotype
├── favicon.svg             # Favicon
├── style.css               # CSS partagé
├── robots.txt              # Configuration robots
├── sitemap.xml             # Sitemap
├── DEPLOYMENT.md           # Instructions de déploiement
├── README.md               # Ce fichier
└── img/                    # Images optimisées
    └── pot-1.js            # Références (inutiles)
```

## 🚀 Déploiement

Le site est prévu pour être déployé dans le dépôt GitHub **hauuru/Axxam**.

### To deploy

1. Copier le dossier `echoterre/` dans le dépôt `hauuru/Axxam`
2. Voir la configuration git des branches et settings GitHub Pages
3. Si碧eployment GitHub Pages n'expose pas /echoterre, ajuster:

### GitHub Pages route path

- Si axxam.net utilise GitHub Pages pour le site de base, la route `axxam.net/echoterre/` est possible si le backend ou le gestionnaire de contenu gère la mapping. Je peux mutualiser le dossier en `echoterre/` qui sera envoyé à GitHub Pages, et les clés DNS / CNAME se configureront automatiquement.

-🌵 commit + push, ou rafraîchir GitHub Pages peu être nécessaire.

## 🎨 Thème

- Couleurs : Terre et argile (blonds beige, beige gris foncé)
- Police : Cormorant Garamond (serif), Inter (sans-serif)
- Style : Artisanal, chaleureux
- Langue : Bilingue FR/EN

## 📊 Pages

| Page | Chemin | Contenu |
|------|--------|---------|
| Accueil | /echoterre/ | Présentation, navigation par ancres |
| À propos | /echoterre/a-propos.html | Biographie, démarche, matériaux |
| Galerie | /echoterre/galerie.html | Photos des poteries |
| Contact | /echoterre/contact.html | Formulaire + coordonnées |
| Tarifs | /echoterre/tarif.html | "Prix sur demande" |
| Locations | /echoterre/tarif.html (optionnel) | Points de vente |

## 📝 À faire

1. **Images** : Remplacer les références dans `style.css` avec vos vraies photos (15-20) du dossier Desktop
2. **Contact** : Mettre à jour l'email de Barbara dans `contact.html`
3. **Favicon** : Optionnel, remplacez favicon.svg par un fichier PNG/ICO
4. **Déploiement** : Vérifiez les paramètres GitHub Pages pour axxam.net/echoterre

## 🇫🇷 Dialogue et démarche

Le site présente :
- Formation à Saint-Amand
- Matériaux : Grés de Saint-Amand, Grés de Trigny
- Émaux artisanaux (fer, cuivre, naturels)
- Atelier Tours Nord & Nouveau-York
- Instagram : @echoterre3

---

© 2024 Échoterre — Barbara Rivière
