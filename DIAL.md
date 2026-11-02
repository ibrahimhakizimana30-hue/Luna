# Dial – application Android et iPhone

Dial (analyse de paris : corners, tirs cadrés, cartons) est une application
installable depuis le navigateur (PWA). Elle ne passe pas par les stores :
c'est gratuit et ça marche tout de suite sur Android et iPhone.

## Où se trouve Dial

Dial a **son propre site Netlify** (projet `dial-paris`) :

**https://dial-paris.netlify.app/**

Utilisez cette adresse pour installer Dial. L'ancienne adresse
`https://luna-paiement.netlify.app/dial/` fonctionne encore, mais elle est à
l'intérieur de Luna : si Luna est installée sur le téléphone, le lien ouvre Luna
au lieu de Dial.

Les fichiers sont dans `public/dial/`. Le site `dial-paris` n'est pas relié à
GitHub : après une modification de Dial, il faut le republier (envoi manuel des
fichiers de `public/dial/`).

## Installer sur Android

1. Ouvrez **https://dial-paris.netlify.app/** dans **Chrome**.
2. Touchez **« Installer Dial »** dans l'encadré en haut de la page.
   Sinon : menu ⋮ → **« Installer l'application »** ou **« Ajouter à l'écran d'accueil »**.

## Installer sur iPhone

1. Ouvrez **https://dial-paris.netlify.app/** dans **Safari** (obligatoire sur iPhone).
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
  (`luna-paiement.netlify.app/dial/`) ne passe pas tout seul sur la nouvelle. Exportez-le
  depuis l'ancienne, puis importez-le dans la nouvelle.
