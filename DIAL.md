# Dial – application Android et iPhone

Dial (analyse de paris : corners, tirs cadrés, cartons) est une application
installable depuis le navigateur (PWA). Elle ne passe pas par les stores :
c'est gratuit et ça marche tout de suite sur Android et iPhone.

## Où se trouve Dial

Dial est publié gratuitement sur **GitHub Pages** :

**https://ibrahimhakizimana30-hue.github.io/Luna/**

Utilisez cette adresse pour installer Dial. Elle est séparée de Luna : le téléphone
ne confond pas les deux applications.

Les fichiers sont dans `public/dial/`. Chaque modification de ce dossier fusionnée
dans `main` est publiée automatiquement par le workflow
`.github/workflows/dial-pages.yml` (onglet **Actions** du dépôt).

### Activer GitHub Pages (à faire une fois)

1. Sur GitHub, ouvrez le dépôt **Luna** → **Settings** (paramètres) → **Pages**.
2. Dans **Build and deployment** → **Source**, choisissez **GitHub Actions**.
3. Onglet **Actions** → **Dial sur GitHub Pages** → **Run workflow** (lancer).

### Anciennes adresses

- `https://luna-paiement.netlify.app/dial/` marche encore, mais si Luna est installée
  sur le téléphone, le lien ouvre Luna.
- `https://dial-paris.netlify.app/` (site Netlify) n'est plus utilisé : les crédits
  Netlify gratuits étaient épuisés.

## Installer sur Android

1. Ouvrez **https://ibrahimhakizimana30-hue.github.io/Luna/** dans **Chrome**.
2. Touchez **« Installer Dial »** dans l'encadré en haut de la page.
   Sinon : menu ⋮ → **« Installer l'application »** ou **« Ajouter à l'écran d'accueil »**.

## Installer sur iPhone

1. Ouvrez **https://ibrahimhakizimana30-hue.github.io/Luna/** dans **Safari** (obligatoire sur iPhone).
2. Touchez **Partager** (carré avec une flèche vers le haut).
3. Choisissez **« Sur l'écran d'accueil »**, puis **« Ajouter »**.

## Ce qu'il faut savoir

- **Hors connexion** : après la première ouverture, Dial fonctionne sans internet.
- **Journal** : les paris restent **sur le téléphone**, rien n'est envoyé sur internet.
- **Sauvegarde** : si vous supprimez Dial ou changez de téléphone, le journal est perdu.
  Utilisez **Journal → Exporter le journal** régulièrement, puis **Importer une
  sauvegarde** sur le nouveau téléphone.
- **iPhone** : le journal enregistré dans Safari et celui de l'icône installée sont
  séparés. Utilisez toujours l'icône installée.
- **Mises à jour** : automatiques. Une nouvelle version publiée sur Netlify est
  prise au prochain lancement avec internet.
- **Journal et changement d'adresse** : un journal enregistré avec l'ancienne adresse
  (`luna-paiement.netlify.app/dial/`) ne passe pas tout seul sur la nouvelle adresse. Exportez-le
  depuis l'ancienne, puis importez-le dans la nouvelle.
