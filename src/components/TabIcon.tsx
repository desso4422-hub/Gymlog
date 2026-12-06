import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

/** Icônes en trait des 4 onglets, reprises telles quelles des maquettes. */
export type TabName = 'workout' | 'history' | 'exercises' | 'settings';

const paths: Record<TabName, React.ReactNode> = {
  workout: <Path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12" />,
  history: (
    <>
      <Path d="M3 10h18M8 3v4M16 3v4" />
      <Path d="M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" />
    </>
  ),
  exercises: (
    <>
      <Path d="M3 17l6-6 4 4 8-8" />
      <Path d="M15 7h6v6" />
    </>
  ),
  settings: (
    <>
      <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
      <Circle cx={16} cy={7} r={2} />
      <Circle cx={8} cy={17} r={2} />
    </>
  ),
};

export function TabIcon({ name, color, size = 24 }: { name: TabName; color: ColorValue; size?: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round">
      {paths[name]}
    </Svg>
  );
}
