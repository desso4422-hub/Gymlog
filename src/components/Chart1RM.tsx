import Svg, { Circle, Path } from 'react-native-svg';

import { linePath, linePoints } from '@/stats/chart';
import { colors } from '@/theme';

/** Proportions de la maquette. */
const WIDTH = 326;
const HEIGHT = 130;

/**
 * Courbe du 1RM estimé, une valeur par séance, de la plus ancienne à la plus
 * récente. Dessinée à la main en SVG : pas de librairie de graphiques.
 */
export function Chart1RM({ values, label }: { values: number[]; label: string }) {
  const points = linePoints(values, WIDTH, HEIGHT);
  if (points.length === 0) return null;

  const path = linePath(points);

  return (
    <Svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width="100%"
      height={HEIGHT}
      accessibilityRole="image"
      accessibilityLabel={label}>
      {path !== '' && (
        <Path
          d={path}
          fill="none"
          stroke={colors.accent}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {points.map((p, i) => (
        <Circle
          key={i}
          cx={p.x}
          cy={p.y}
          // La dernière séance est mise en avant.
          r={i === points.length - 1 ? 5 : 3.5}
          fill={colors.accent}
        />
      ))}
    </Svg>
  );
}
