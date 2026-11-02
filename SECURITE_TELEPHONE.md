# Sécuriser le verrouillage de votre téléphone (Android 14 — ex. moto g14)

Luna protège ses propres écrans (code PIN, empreinte, verrouillage automatique).
Mais si le téléphone lui-même s'ouvre sans code, un voleur accède à vos SMS,
à votre email et à Mobile Money. Ce guide sécurise le téléphone.

> Les noms des menus peuvent changer légèrement selon la mise à jour.
> Astuce fiable : ouvrez **Paramètres**, touchez la **loupe** en haut à droite
> et tapez le nom indiqué entre guillemets.

## 1. Code de verrouillage de l'écran (le plus important)

Paramètres → loupe → « **Verrouillage de l'écran** »

- Choisissez **Code PIN à 6 chiffres** ou **Mot de passe**.
- Évitez : le **Schéma** (on le devine aux traces de doigts), `0000`, `123456`,
  votre date de naissance, votre numéro de téléphone.
- N'utilisez **pas** le même code que Luna ni que Mobile Money.

## 2. Empreinte digitale

Paramètres → loupe → « **Empreinte digitale** »

- Sur le moto g14, le capteur est dans le **bouton marche/arrêt** (sur le côté).
- Enregistrez deux doigts (ex. pouce droit et index gauche).
- L'empreinte ne remplace pas le code : le téléphone le redemande après un redémarrage.

## 3. Verrouillage rapide

- Paramètres → loupe → « **Délai de mise en veille de l'écran** » → **30 secondes**.
- Dans les réglages du verrouillage de l'écran (icône ⚙️ à côté de « Verrouillage de l'écran ») :
  - « **Verrouiller automatiquement** » → **Immédiatement** ;
  - « **Verrouiller instantanément avec le bouton Marche/Arrêt** » → **activé**.

## 4. Rien de privé sur l'écran verrouillé

Paramètres → loupe → « **Notifications sur l'écran de verrouillage** »

- Choisissez de **masquer le contenu sensible** : les codes reçus par SMS
  (Mobile Money, banque, Luna) ne doivent pas être lisibles sans déverrouiller.

## 5. Désactiver le déverrouillage automatique

Paramètres → loupe → « **Extend Unlock** » ou « **Smart Lock** »

- Désactivez « Appareils vérifiés », « Lieux vérifiés » et « Détection on-body » :
  sinon le téléphone reste ouvert à la maison ou près de votre montre/écouteurs.

## 6. Protection contre le vol (Google)

Paramètres → **Google** → **Tous les services** → « **Protection antivol** »

- **Verrouillage en cas de détection de vol** : l'écran se verrouille si quelqu'un
  arrache le téléphone et s'enfuit.
- **Verrouillage de l'appareil hors connexion** : l'écran se verrouille si le voleur
  coupe Internet.
- **Verrouillage à distance** : en cas de vol, depuis un autre téléphone,
  allez sur **android.com/lock** et entrez votre numéro.

Si ce menu n'apparaît pas, mettez à jour « Services Google Play » dans le Play Store.

## 7. Localiser mon appareil

Paramètres → **Google** → **Tous les services** → « **Localiser mon appareil** » → **activé**
(laissez la **Localisation** activée).

Testez-le maintenant depuis un autre appareil : **google.com/android/find**.
Vous pourrez faire sonner, verrouiller ou effacer le téléphone à distance.

## 8. Code PIN de la carte SIM

Paramètres → loupe → « **Verrouillage de la carte SIM** » → **activé**, puis changez le code.

- Sans ce code, un voleur met votre SIM dans un autre téléphone et reçoit vos codes
  Mobile Money par SMS.
- Le code de départ est fourni par MTN (sur le support de la carte SIM).
- **Attention :** 3 erreurs bloquent la SIM. Il faut alors le **code PUK**
  (sur le même support, ou en agence MTN). Ne faites pas d'essais au hasard.

## 9. Mises à jour

- Paramètres → loupe → « **Mises à jour du système** » → installez tout.
- Paramètres → loupe → « **Mise à jour du système Google Play** ».

## 10. Compte Google

Sur **myaccount.google.com** → **Sécurité** :

- activez la **validation en deux étapes** ;
- ajoutez un **numéro** et un **email de récupération** ;
- notez vos **codes de secours** sur papier, rangés chez vous.

## 11. À garder hors du téléphone

- Composez `*#06#` pour afficher votre **IMEI**. Notez-le sur papier : la police
  et MTN le demandent en cas de vol. Ne le publiez pas en ligne.
- Ne communiquez jamais vos codes (téléphone, SIM, Luna, Mobile Money),
  même à quelqu'un qui dit appeler de MTN ou de Luna.

## Dans Luna

Touchez le **cadenas** en haut de l'écran :

- **Verrouiller maintenant** : Luna redemande tout de suite le code PIN ;
- **Verrouiller Luna automatiquement** : choisissez le délai (par défaut 1 minute).
  « Dès que je quitte Luna » est le choix le plus sûr.

Quand Luna passe en arrière-plan, son contenu est masqué pour ne pas apparaître
dans la liste des applications récentes (selon le navigateur, l'aperçu peut parfois
être pris avant ce masquage).

## En cas de vol — dans l'ordre

1. **android.com/lock** (verrouillage à distance), puis **google.com/android/find**.
2. Appelez **MTN** pour **bloquer la SIM** (et Mobile Money).
3. Changez le mot de passe de votre compte Google.
4. Portez plainte avec votre **IMEI**.

Luna reste protégée par son code PIN, et le compteur d'essais bloque l'accès
après 5 codes faux.
