# GymLog

Suivi de séances de musculation, en français, 100 % hors-ligne.
Expo (React Native + TypeScript), expo-router, SQLite locale. Cible : APK Android via EAS Build.

## Développement

```
npm install
npm start          # Expo Go / development build
npm run web        # aperçu navigateur
npm run typecheck  # tsc --noEmit
npm test           # schéma SQL, via le SQLite intégré à Node 22
```

Le téléphone ne joint pas toujours Metro en Wi-Fi (isolation des clients sur
certaines box) : `npx expo start --tunnel ngrok` contourne le problème.

## Structure

```
app/            écrans (expo-router)
  (tabs)/       Séance · Historique · Exercices · Réglages
  workout/[id]  séance en cours, plein écran au-dessus des onglets
  routine/new   création d'une routine
src/
  components/   composants partagés
  db/           schéma, migrations, seed, repositories typés
  stats/        Epley, records, volume, pré-remplissage (logique pure)
  store/        séance en cours et minuteur de repos (zustand)
  parse.ts      saisie des poids et reps au clavier français
  format.ts     mise en forme fr-FR (kg, volume, durées, dates)
  theme.ts      tokens de la maquette (couleurs, rayons, typo)
```

Les exercices livrés ont un id en slug stable (`ex-pec-deck`), pour survivre à
une réinstallation et à un import JSON sans doublon. Tout ce qui est créé à
l'exécution reçoit un UUID.

## Build APK (EAS)

Compte gratuit sur [expo.dev](https://expo.dev), puis :

```
eas login                              # une fois
eas init                               # lie le projet, écrit extra.eas.projectId
eas build -p android --profile preview # APK, lien de téléchargement à la fin
```

Au premier build Android, EAS propose de générer un keystore : accepter
(il est conservé sur le compte Expo, ne pas le perdre — il signe toutes les
mises à jour de l'app).

Profils (`eas.json`) : `preview` = APK à installer à la main (sources inconnues
à autoriser sur le téléphone), `production` = AAB pour le Play Store.
Les numéros de version sont gérés côté EAS (`appVersionSource: remote`).

## Avancement

- [x] 1. Squelette : thème, polices, 4 onglets
- [x] 2. Base SQLite + migrations + seed des exercices
- [x] 3. Module `stats` (Epley, records, volume) + tests
- [x] 4. Écran Séance en cours
- [x] 5. Accueil + routines
- [ ] 6. Historique + fiche exercice
- [ ] 7. Réglages (repos, export/import, reset)
- [ ] 8. Finitions, icône, test sur téléphone
