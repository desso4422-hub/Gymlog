import type { ColorValue } from 'react-native';
import Svg, { Path, Polyline } from 'react-native-svg';

/** Icônes en trait, reprises des maquettes. Pas d'emoji dans l'UI. */
export type IconName = 'check' | 'chevronDown' | 'chevronLeft' | 'plus' | 'trophy' | 'more' | 'search' | 'close';

const paths: Record<IconName, React.ReactNode> = {
  check: <Polyline points="4,12 9,17 20,6" />,
  chevronDown: <Polyline points="6,9 12,15 18,9" />,
  chevronLeft: <Polyline points="15,18 9,12 15,6" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  more: <Path d="M5 12h.01M12 12h.01M19 12h.01" />,
  search: (
    <>
      <Path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z" />
      <Path d="M20 20l-4-4" />
    </>
  ),
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  trophy: (
    <>
      <Path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <Path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3" />
      <Path d="M10 17h4M12 13v4M9 20h6" />
    </>
  ),
};

export function Icon({
  name,
  color,
  size = 24,
  strokeWidth = 2,
}: {
  name: IconName;
  color: ColorValue;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      {paths[name]}
    </Svg>
  );
}
