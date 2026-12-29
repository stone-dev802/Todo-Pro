# Todo Pro 🚀

Application Todo en React Native + Expo SDK 54, avec compte utilisateur, synchronisation Firestore et rappels avec alarme.

## Fonctionnalités

- ✅ Ajouter, modifier, supprimer des tâches
- 📌 Priorités (Haute / Moyenne / Basse) avec couleurs
- 🏷️ Catégories (Perso, Travail, Courses, Santé, Autre)
- 🔍 Recherche en temps réel (titres, descriptions, catégories, priorités)
- 🗂️ Filtres : Toutes / En cours / Terminées + filtre par catégorie
- ⏰ Rappels avec alarme (3 notifications : à l'heure, +5 min, +15 min)
- 🔔 Sons de rappel configurables
- 👤 Comptes e-mail (Firebase Auth) et synchronisation multi-appareils (Firestore)
- 💾 Persistance locale (AsyncStorage) et mode local si Firebase n'est pas configuré
- 📊 Statistiques et progression
- 🌙 Mode sombre / clair
- 📳 Retour haptique, animations

## Stack technique

| Partie          | Technologie                          |
| --------------- | ------------------------------------ |
| Frontend        | React Native + Expo SDK 54           |
| Langage         | TypeScript (strict)                  |
| State           | Zustand                              |
| Persistance     | AsyncStorage + Firestore             |
| Auth            | Firebase Authentication (e-mail)     |
| Notifications   | expo-notifications                   |
| Navigation      | React Navigation v7 (native stack)   |
| Icons           | @expo/vector-icons (Ionicons)        |

## Installation

```bash
# 1. Dépendances
npm install

# 2. Configuration Firebase (voir ci-dessous)
cp .env.example .env

# 3. Lancer
npx expo start
# ou en LAN
npm run start:lan
```

### Configuration Firebase

1. Crée un projet sur [console.firebase.google.com](https://console.firebase.google.com).
2. Active **Authentication > Sign-in method > E-mail/Mot de passe**.
3. Crée une base **Firestore** (mode production).
4. Récupère la configuration SDK (Paramètres du projet > Général > Vos applications) et renseigne `.env` :
   `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `EXPO_PUBLIC_FIREBASE_APP_ID`.
5. Déploie les règles Firestore :

```bash
firebase deploy --only firestore:rules
# ou colle le contenu de firestore.rules dans la console Firestore > Règles
```

Les données sont stockées sous `users/{uid}/tasks/{taskId}` et `users/{uid}/tombstones/{taskId}`.
Chaque utilisateur ne peut lire/écrire que son propre espace.

Sans `.env`, l'application fonctionne en **mode local** (pas d'écran de connexion, données AsyncStorage uniquement).

## Build natif

Le dossier `android/` est un projet natif **bare** (généré par `expo prebuild`).

```bash
npm run android            # build + installation debug
npx expo prebuild --clean  # régénère android/ depuis app.json (sons, permissions, package)
```

### Signature release

Le build release utilise le keystore défini par ces variables d'environnement
(ou propriétés Gradle `-P`) :

- `TODO_PRO_UPLOAD_STORE_FILE` (chemin du `.keystore`)
- `TODO_PRO_UPLOAD_STORE_PASSWORD`
- `TODO_PRO_UPLOAD_KEY_ALIAS`
- `TODO_PRO_UPLOAD_KEY_PASSWORD`

Sans keystore, Gradle exporte un avertissement et retombe sur la signature debug :
ce build n'est **pas distribuable**. Pour le Play Store, utilise `eas build` avec
les credentials EAS, ou fournis ton propre keystore.

Le fichier `*.keystore` et `.env` sont ignorés par Git.

### Rappels Android/iOS

- Permissions déclarées : `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`.
- Les sons sont copiés dans `android/app/src/main/res/raw/` via le plugin `expo-notifications`.
- ⚠️ iOS ne supporte pas le MP3 comme son de notification (formats `.wav`, `.caf`, `.aiff`, ≤ 30 s).
  Les fichiers actuels sont des MP3 : sur iOS le son système sera utilisé.
- Les sons embarqués (`assets/sounds/*.mp3`) sont des morceaux protégés : remplace-les par des sons libres de droits avant publication.

## Structure

```
todo_pro/
├── App.tsx                        # Entrée + auth + navigation + ouverture depuis notification
├── plugins/withAndroidHardening.js# allowBackup=false + blocage de permissions inutiles
├── firestore.rules                # Règles d'accès Firestore (par uid)
├── src/
│   ├── types/                     # Task, Priority, Category, navigation
│   ├── theme/                     # Themes + catégories + priorités
│   ├── utils/tasks.ts             # Normalisation, fusion des tâches
│   ├── store/useTaskStore.ts      # Zustand, persistance, sync, rappels
│   ├── services/
│   │   ├── firebaseClient.ts      # Init Firebase app/auth/db
│   │   ├── authService.ts         # Connexion / inscription / déconnexion
│   │   ├── firebaseSync.ts        # Pull/push Firestore + tombstones
│   │   └── notificationService.ts # Planification et réconciliation des rappels
│   ├── screens/                   # Auth, Home, TaskForm
│   ├── components/                # TaskCard, EmptyState
│   ├── constants/alarmSounds.ts   # Sons disponibles
│   └── navigation/ref.ts          # Ref de navigation (deep link notification)
```

## Commandes

```bash
npm run typecheck        # Vérification TypeScript
npx expo start --clear   # Reset du cache Metro
npx expo start --android # Android direct
```

## Limites connues / suite

- Pas encore de tests automatisés ni de lint configuré.
- Actions de notification (Snooze / Marquer terminée) non implémentées.
- Son de rappel personnalisé depuis le téléphone non implémenté.
- Les horloges des appareils servent au merge (`updatedAt`) : un décalage important peut fausser la résolution de conflits.
