import Svg, { Circle, Ellipse, Path, Rect } from "react-native-svg";

import { Brainstorm as B } from "../theme/brainstorm";

type TabIconProps = {
  color: string;
  size?: number;
};

const DEFAULT_SIZE = 24;

/** Document / list with clock badge — To-Do tab. */
export function TabIconTasks({ color, size = DEFAULT_SIZE }: TabIconProps) {
  const cut = B.tabBar;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Rect x="3.5" y="2.5" width="11.5" height="15" rx="2.2" ry="2.2" />
      <Rect x="5.8" y="5.5" width="6.5" height="2" rx={1} fill={cut} />
      <Rect x="5.8" y="9.2" width="3" height="3" rx="0.6" fill={cut} />
      <Circle cx="16.8" cy="16.2" r="4.6" />
      <Rect x="16.6" y="15.4" width="3.2" height="1.2" rx="0.5" fill={cut} />
    </Svg>
  );
}

/** House with flower badge — Garden tab. */
export function TabIconGarden({ color, size = DEFAULT_SIZE }: TabIconProps) {
  const cut = B.tabBar;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Path d="M12 5.2 L7.2 9.4 V9.4 H16.8 V9.4 L12 5.2 Z" />
      <Rect x="8" y="9.4" width="8" height="8.6" rx="1.2" />
      <Ellipse cx="17.2" cy="14.9" rx="1.35" ry="2" />
      <Ellipse cx="17.2" cy="17.9" rx="1.35" ry="2" />
      <Ellipse cx="15.7" cy="16.4" rx="2" ry="1.35" />
      <Ellipse cx="18.7" cy="16.4" rx="2" ry="1.35" />
      <Circle cx="17.2" cy="16.4" r="1.1" fill={cut} />
    </Svg>
  );
}

/** Two people — Socials tab. */
export function TabIconSocials({ color, size = DEFAULT_SIZE }: TabIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <Circle cx="9.2" cy="8.3" r="2.65" />
      <Path d="M4.5 19.2 C4.5 15.8 6.6 13.6 9.2 13.6 C11.8 13.6 13.9 15.8 13.9 19.2 Z" />
      <Circle cx="15.4" cy="7.6" r="2.2" opacity={0.92} />
      <Path
        d="M11.8 18.8 C11.8 16.1 13.3 14.3 15.4 14.3 C17.5 14.3 19 16.1 19 18.8 Z"
        opacity={0.92}
      />
    </Svg>
  );
}
