# Déployer EmotionCompass Live sur Render

Cette version sert le site Vite et le serveur Express + Socket.IO depuis **un seul Web Service**. Les participants peuvent donc rejoindre la même salle depuis des réseaux différents (Wi-Fi, 4G/5G).

## 1. Préparer le dépôt GitHub

1. Décompresser `EmotionCompassLive_Render_Ready.zip`.
2. Ouvrir le dossier `EmotionCompassLive`.
3. Créer un dépôt GitHub **privé** (recommandé pour le projet de classe) et y envoyer tout le contenu du dossier, y compris `render.yaml`.
4. Vérifier que `package.json`, `package-lock.json`, `server.js`, `index.html`, `src/` et `render.yaml` sont à la racine du dépôt.

## 2. Créer le service Render

1. Se connecter à https://render.com/ et connecter GitHub.
2. Choisir **New + → Blueprint** si Render détecte `render.yaml`, puis sélectionner le dépôt.
   - Sinon, choisir **New + → Web Service** et saisir :
     - Runtime : Node
     - Build Command : `npm ci && npm run build`
     - Start Command : `npm start`
     - Health Check Path : `/api/health`
     - Instance : Free (si disponible dans votre compte)
3. Lancer le déploiement et attendre le statut **Live**.
4. Ouvrir l'URL `https://...onrender.com` fournie par Render.
5. Vérifier `https://...onrender.com/api/health` : le résultat doit contenir `"status":"ok"`.

## 3. Tester à distance

1. Sur l'ordinateur du présentateur, ouvrir l'URL Render et créer une salle.
2. Envoyer le lien/QR code et le code de salle aux étudiants.
3. Les étudiants ouvrent le lien sur leur téléphone, même en 4G/5G ou sur un autre Wi-Fi.
4. Tester avec au moins deux téléphones avant la présentation.

## À savoir

- Le plan gratuit Render peut mettre le service en veille après une période d'inactivité. Le premier accès peut donc prendre un peu de temps au réveil. Ouvrir le site quelques minutes avant le cours.
- Les salles et scores sont actuellement conservés en mémoire du serveur : ils peuvent être perdus si le service redémarre ou redéploie. Ne pas redéployer pendant une partie.
- Le serveur actuel ferme la salle si le navigateur du présentateur se déconnecte. Garder l'onglet présentateur ouvert pendant toute l'expérience.
- Le déploiement n'est pas effectué automatiquement par ce ZIP : il faut connecter le dépôt GitHub à votre compte Render et lancer le service.
