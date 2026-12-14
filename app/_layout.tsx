import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Animated } from 'react-native';

import { colors } from '@/theme';

SplashScreen.preventAutoHideAsync();
// Le fondu de l'écran de démarrage n'existe que sur iOS ; sur Android
// l'ouverture est animée côté app, juste en dessous.
SplashScreen.setOptions({ fade: true, duration: 300 });

const OPEN_MS = 300;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    BarlowCondensed_700Bold,
  });

  // L'app apparaît en fondu, en remontant d'un cheveu. Court : on vient
  // d'attendre l'écran de démarrage, personne n'a envie d'attendre encore.
  const [open] = useState(() => new Animated.Value(0));

  useEffect(() => {
    // On démarre même si une police manque : l'app reste utilisable.
    if (!fontsLoaded && !fontError) return;
    SplashScreen.hideAsync();
    Animated.timing(open, {
      toValue: 1,
      duration: OPEN_MS,
      useNativeDriver: true,
    }).start();
  }, [fontsLoaded, fontError, open]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <StatusBar style="light" />
      <Animated.View
        style={{
          flex: 1,
          opacity: open,
          transform: [{ translateY: open.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        }}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
          }}>
          <Stack.Screen name="(tabs)" />
          {/* La séance en cours couvre les onglets. */}
          <Stack.Screen name="workout/[id]" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen name="routine/new" options={{ presentation: 'modal' }} />
        </Stack>
      </Animated.View>
    </>
  );
}
