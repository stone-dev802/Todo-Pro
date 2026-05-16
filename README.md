# Todo Pro 🚀

Application Todo professionnelle en React Native + Expo SDK 54.

## Fonctionnalités

- ✅ Ajouter, modifier, supprimer des tâches
- 📌 Priorités (Haute / Moyenne / Basse) avec couleurs
- 🏷️ Catégories (Perso, Travail, Courses, Santé, Autre)
- 🔍 Recherche en temps réel
- 🗂️ Filtres : Toutes / En cours / Terminées
- 💾 Sauvegarde locale (AsyncStorage)
- 🌙 Mode sombre / clair
- ✨ Animations fluides (entrée des cartes, FAB, checkbox, suppression)
- 📳 Retour haptique (iPhone/Android)

## Stack technique

| Partie       | Technologie                          |
|------------- |--------------------------------------|
| Frontend     | React Native + Expo SDK 54           |
| Langage      | TypeScript                           |
| State        | Zustand                              |
| Persistance  | AsyncStorage                         |
| Navigation   | React Navigation v7 (native stack)   |
| Icons        | @expo/vector-icons (Ionicons)        |
| Haptics      | expo-haptics                         |

## Installation

```bash
# 1. Installer les dépendances
npm install

# 2. Ajuster les versions pour ton SDK 54
npx expo install --fix

# 3. Lancer
npx expo start
```

## Structure du projet

```
todo_pro/
├── App.tsx                     # Entrée + navigation
├── src/
│   ├── types/
│   │   ├── index.ts            # Task, Priority, Category, FilterType
│   │   └── navigation.ts      # RootStackParamList
│   ├── theme/
│   │   └── index.ts            # lightTheme, darkTheme, CATEGORIES, PRIORITIES
│   ├── store/
│   │   └── useTaskStore.ts     # Zustand store + AsyncStorage
│   ├── screens/
│   │   ├── HomeScreen.tsx      # Écran principal
│   │   └── TaskFormScreen.tsx  # Formulaire ajout / modification
│   └── components/
│       ├── TaskCard.tsx        # Carte de tâche animée
│       ├── FilterTabs.tsx      # Onglets filtre avec indicateur glissant
│       └── EmptyState.tsx      # État vide animé
```

## Commandes utiles

```bash
npx expo start --clear      # Reset du cache
npx expo start --android    # Android direct
npx expo start --ios        # iOS direct
```
