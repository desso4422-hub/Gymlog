# GymLog

Suivi de séances de musculation, en français, 100 % hors-ligne.
Expo (React Native + TypeScript), expo-router, SQLite locale. Cible : APK Android via EAS Build.

## Développement

```
npm install
npm start          # Expo Go / development build
npm run web        # aperçu navigateur
npm run typecheck  # tsc --noEmit
```

## Structure

```
app/            écrans (expo-router)
  (tabs)/       Séance · Historique · Exercices · Réglages
src/
  components/   composants partagés
  theme.ts      tokens de la maquette (couleurs, rayons, typo)
```

## Avancement

- [x] 1. Squelette : thème, polices, 4 onglets
- [ ] 2. Base SQLite + migrations + seed des exercices
- [ ] 3. Module `stats` (Epley, records, volume) + tests
- [ ] 4. Écran Séance en cours
- [ ] 5. Accueil + routines
- [ ] 6. Historique + fiche exercice
- [ ] 7. Réglages (repos, export/import, reset)
- [ ] 8. Finitions, icône, test sur téléphone
