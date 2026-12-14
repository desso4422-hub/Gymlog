import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TabIcon, type TabName } from '@/components/TabIcon';
import { colors, type as t } from '@/theme';

/** Le composant est nommé : React a besoin d'un nom pour l'afficher dans ses outils. */
function icon(name: TabName) {
  const TabBarIcon = ({ color }: { color: ColorValue }) => <TabIcon name={name} color={color} />;
  TabBarIcon.displayName = `TabBarIcon(${name})`;
  return TabBarIcon;
}

export default function TabsLayout() {
  // Android dessine sous la barre de navigation du système : sans cette marge,
  // les icônes descendent derrière elle.
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: t.tab,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.separator,
          borderTopWidth: 1,
          height: 76 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom,
        },
        sceneStyle: { backgroundColor: colors.bg },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Séance', tabBarIcon: icon('workout') }} />
      <Tabs.Screen name="history" options={{ title: 'Historique', tabBarIcon: icon('history') }} />
      <Tabs.Screen
        name="exercises"
        options={{ title: 'Exercices', tabBarIcon: icon('exercises') }}
      />
      <Tabs.Screen name="settings" options={{ title: 'Réglages', tabBarIcon: icon('settings') }} />
    </Tabs>
  );
}
