import type { SQLiteDatabase } from 'expo-sqlite';

import type { Muscle } from './types';

/**
 * Exercices livrés avec l'application.
 * Leur id est un slug stable (et non un UUID comme les lignes créées à
 * l'exécution) : il doit survivre à une réinstallation et à un import JSON
 * sans créer de doublon.
 */
export const SEED_EXERCISES: { id: string; name: string; muscle: Muscle }[] = [
  // Pectoraux
  { id: 'ex-developpe-couche', name: 'Développé couché', muscle: 'Pectoraux' },
  { id: 'ex-developpe-incline-halteres', name: 'Développé incliné haltères', muscle: 'Pectoraux' },
  { id: 'ex-developpe-couche-smith', name: 'Développé couché Smith', muscle: 'Pectoraux' },
  { id: 'ex-pec-deck', name: 'Pec deck', muscle: 'Pectoraux' },
  { id: 'ex-ecartes-poulie', name: 'Écartés à la poulie', muscle: 'Pectoraux' },

  // Dos
  { id: 'ex-tractions', name: 'Tractions', muscle: 'Dos' },
  { id: 'ex-tirage-vertical', name: 'Tirage vertical', muscle: 'Dos' },
  { id: 'ex-tirage-horizontal', name: 'Tirage horizontal', muscle: 'Dos' },
  { id: 'ex-rowing-haltere', name: 'Rowing haltère', muscle: 'Dos' },
  { id: 'ex-rowing-barre', name: 'Rowing barre', muscle: 'Dos' },
  { id: 'ex-pull-over-poulie', name: 'Pull-over à la poulie', muscle: 'Dos' },

  // Épaules
  { id: 'ex-developpe-militaire-halteres', name: 'Développé militaire haltères', muscle: 'Épaules' },
  { id: 'ex-elevations-laterales', name: 'Élévations latérales', muscle: 'Épaules' },
  { id: 'ex-elevations-frontales', name: 'Élévations frontales', muscle: 'Épaules' },
  { id: 'ex-oiseau', name: 'Oiseau (élévations postérieures)', muscle: 'Épaules' },
  { id: 'ex-face-pull', name: 'Face pull', muscle: 'Épaules' },

  // Biceps
  { id: 'ex-curl-barre', name: 'Curl barre', muscle: 'Biceps' },
  { id: 'ex-curl-halteres', name: 'Curl haltères', muscle: 'Biceps' },
  { id: 'ex-curl-marteau', name: 'Curl marteau', muscle: 'Biceps' },
  { id: 'ex-curl-pupitre', name: 'Curl pupitre', muscle: 'Biceps' },

  // Triceps
  { id: 'ex-dips', name: 'Dips', muscle: 'Triceps' },
  { id: 'ex-extension-triceps-poulie', name: 'Extension triceps poulie', muscle: 'Triceps' },
  { id: 'ex-extension-triceps-nuque', name: 'Extension triceps nuque', muscle: 'Triceps' },
  { id: 'ex-barre-au-front', name: 'Barre au front', muscle: 'Triceps' },

  // Jambes
  { id: 'ex-squat-smith', name: 'Squat Smith', muscle: 'Jambes' },
  { id: 'ex-presse-a-cuisses', name: 'Presse à cuisses', muscle: 'Jambes' },
  { id: 'ex-leg-extension', name: 'Leg extension', muscle: 'Jambes' },
  { id: 'ex-leg-curl', name: 'Leg curl', muscle: 'Jambes' },
  { id: 'ex-fentes-halteres', name: 'Fentes haltères', muscle: 'Jambes' },
  { id: 'ex-mollets-debout', name: 'Mollets debout', muscle: 'Jambes' },

  // Fessiers
  { id: 'ex-hip-thrust', name: 'Hip thrust', muscle: 'Fessiers' },
  { id: 'ex-souleve-de-terre-roumain', name: 'Soulevé de terre roumain', muscle: 'Fessiers' },
  { id: 'ex-abduction-hanche', name: 'Abduction hanche à la machine', muscle: 'Fessiers' },

  // Abdos
  { id: 'ex-releves-de-jambes', name: 'Relevés de jambes suspendu', muscle: 'Abdos' },
  { id: 'ex-gainage', name: 'Gainage', muscle: 'Abdos' },
  { id: 'ex-crunch-poulie', name: 'Crunch à la poulie', muscle: 'Abdos' },
];

/**
 * Insère les exercices livrés manquants.
 * Idempotent, et ne touche pas à ceux que l'utilisateur a renommés ou créés :
 * une nouvelle version de l'app peut donc ajouter des exercices à la liste.
 */
export async function seedExercises(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const e of SEED_EXERCISES) {
      await db.runAsync(
        'INSERT OR IGNORE INTO exercises (id, name, muscle, custom) VALUES (?, ?, ?, 0)',
        e.id,
        e.name,
        e.muscle,
      );
    }
  });
}
