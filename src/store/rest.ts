import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform, Vibration } from 'react-native';

/**
 * Notification de fin de repos.
 * Tout est encapsulé ici et tolérant à l'échec : dans Expo Go les
 * notifications Android sont bridées, l'app doit continuer de marcher.
 */

const CHANNEL_ID = 'repos';

let configured = false;

async function configure(): Promise<void> {
  if (configured) return;
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: false,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Fin de repos',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 300, 150, 300],
      sound: 'default',
    });
  }
}

/** Planifie la notification de fin de repos. Rend son identifiant. */
export async function scheduleRestEnd(seconds: number): Promise<string | null> {
  if (Platform.OS === 'web' || seconds <= 0) return null;
  try {
    await configure();
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const asked = await Notifications.requestPermissionsAsync();
      if (asked.status !== 'granted') return null;
    }
    return await Notifications.scheduleNotificationAsync({
      content: { title: 'Repos terminé', body: 'Série suivante.', sound: 'default' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: CHANNEL_ID,
      },
    });
  } catch {
    // Pas de notification possible : le chrono à l'écran reste la référence.
    return null;
  }
}

export async function cancelRestEnd(id: string | null): Promise<void> {
  if (!id) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // rien à faire
  }
}

/** Vibration de fin de repos quand l'app est au premier plan. */
export function vibrateRestEnd(): void {
  if (Platform.OS === 'web') return;
  Vibration.vibrate([0, 300, 150, 300]);
}
