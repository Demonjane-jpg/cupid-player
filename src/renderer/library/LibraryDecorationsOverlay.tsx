import React from 'react';
import { deriveShadedPlanes, hexWithAlpha, mixHexColors } from '../../shared/colorEngine';
import {
  LibraryBotanicalStyle,
  LibraryCornerSticker,
  LibraryDecorationsConfig,
  LibraryPatternStyle,
  ThemePalette,
} from '../../shared/types';

/**
 * Generates a subtle, theme-synchronized CSS background pattern for the
 * Spotify Music Library canvas while preserving crisp text readability.
 */
export function getLibraryPatternStyle(
  pattern: LibraryPatternStyle,
  theme: ThemePalette,
  isNight: boolean
): React.CSSProperties {
  if (pattern === 'none') return {};

  const tintA = encodeURIComponent(
    hexWithAlpha(theme.accentColor.primary, isNight ? 0.1 : 0.12)
  );
  const tintB = encodeURIComponent(
    hexWithAlpha(theme.innerBorderColor, isNight ? 0.11 : 0.13)
  );
  const starColor = encodeURIComponent(
    hexWithAlpha(theme.progressStarColor, isNight ? 0.18 : 0.16)
  );

  if (pattern === 'gingham') {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><rect width='14' height='28' fill='${tintA}'/><rect width='28' height='14' fill='${tintB}'/></svg>`;
    return {
      backgroundImage: `url("data:image/svg+xml,${svg}")`,
      backgroundSize: '28px 28px',
    };
  }

  if (pattern === 'polka-hearts') {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><path d='M10 13 C10 10.6 7 10.6 7 13 C7 15.2 10 17 10 17 C10 17 13 15.2 13 13 C13 10.6 10 10.6 10 13 Z' fill='${tintA}'/><path d='M30 33 C30 30.6 27 30.6 27 33 C27 35.2 30 37 30 37 C30 37 33 35.2 33 33 C33 30.6 30 30.6 30 33 Z' fill='${tintB}'/></svg>`;
    return {
      backgroundImage: `url("data:image/svg+xml,${svg}")`,
      backgroundSize: '40px 40px',
    };
  }

  if (pattern === 'pixel-stars') {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><path d='M11 7 L12 10 L15 11 L12 12 L11 15 L10 12 L7 11 L10 10 Z' fill='${starColor}'/><path d='M33 28 L33.8 30.2 L36 31 L33.8 31.8 L33 34 L32.2 31.8 L30 31 L32.2 30.2 Z' fill='${tintA}'/><rect x='27' y='11' width='2' height='2' fill='${tintB}'/></svg>`;
    return {
      backgroundImage: `url("data:image/svg+xml,${svg}")`,
      backgroundSize: '44px 44px',
    };
  }

  // 'stipple'
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><rect x='2' y='2' width='2' height='2' fill='${tintB}'/><rect x='10' y='10' width='2' height='2' fill='${tintA}'/></svg>`;
  return {
    backgroundImage: `url("data:image/svg+xml,${svg}")`,
    backgroundSize: '16px 16px',
  };
}

interface BotanicalPalette {
  outline: string;
  leafMain: string;
  leafLight: string;
  leafDark: string;
  stem: string;
  blossomMain: string;
  blossomLight: string;
  blossomDeep: string;
  cream: string;
  berry: string;
  berryLight: string;
  starGold: string;
  lavender: string;
}

function deriveBotanicalPalette(theme: ThemePalette, isNight: boolean): BotanicalPalette {
  const scenery = isNight ? theme.nightScenery : theme.dayScenery;
  const outline = theme.bordersAndOutlines;
  const leafMain = scenery.tulipLeaves;
  const leafLight = mixHexColors(leafMain, '#EBF7DF', isNight ? 0.22 : 0.36);
  const leafDark = mixHexColors(leafMain, outline, 0.34);
  const stem = mixHexColors(leafMain, outline, 0.42);
  const blossomMain = theme.accentColor.primary;
  const blossomLight = mixHexColors(blossomMain, '#FFFDFC', 0.52);
  const blossomDeep = theme.accentColor.secondary;
  const cream = mixHexColors(theme.widgetBackground.primary, '#FFFDF9', 0.78);
  const berry = mixHexColors(theme.accentColor.secondary, '#E95D74', 0.42);
  const berryLight = mixHexColors(berry, '#FFDCE2', 0.48);
  const starGold = theme.progressStarColor;
  const lavender = mixHexColors(theme.environmentalLighting.primary, blossomMain, 0.45);
  return {
    outline,
    leafMain,
    leafLight,
    leafDark,
    stem,
    blossomMain,
    blossomLight,
    blossomDeep,
    cream,
    berry,
    berryLight,
    starGold,
    lavender,
  };
}

/** Reusable plump hand-drawn teardrop leaf matching Reference 1's cozy eucalyptus garland */
const HandLeaf: React.FC<{
  x: number;
  y: number;
  rot: number;
  scale?: number;
  flip?: boolean;
  light?: boolean;
  pal: BotanicalPalette;
}> = ({ x, y, rot, scale = 1, flip = false, light = false, pal }) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${flip ? -scale : scale}, ${scale})`}>
    <path
      d="M 0,0 C 4,-5.5 11.5,-5.5 14,-0.5 C 12,5 5,5.8 0,0 Z"
      fill={light ? pal.leafLight : pal.leafMain}
      stroke={pal.outline}
      strokeWidth="1.65"
      strokeLinejoin="round"
    />
    <path
      d="M 2,-0.2 C 6,-2.4 9.5,-2.2 11.5,-0.5"
      fill="none"
      stroke={light ? pal.leafMain : pal.leafLight}
      strokeWidth="1.05"
      strokeLinecap="round"
      opacity="0.72"
    />
  </g>
);

/** Reusable 5-petal cozy blossom (Reference 2 & 3) */
const CozyBlossom: React.FC<{
  x: number;
  y: number;
  scale?: number;
  petalFill: string;
  centerFill: string;
  outline: string;
}> = ({ x, y, scale = 1, petalFill, centerFill, outline }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {[0, 72, 144, 216, 288].map((deg) => (
      <ellipse
        key={deg}
        cx="0"
        cy="-6.2"
        rx="4.4"
        ry="5.4"
        fill={petalFill}
        stroke={outline}
        strokeWidth="1.5"
        transform={`rotate(${deg})`}
      />
    ))}
    <circle cx="0" cy="0" r="3.8" fill={centerFill} stroke={outline} strokeWidth="1.4" />
    <circle cx="-1.1" cy="-1.1" r="1.1" fill="#FFFFFF" opacity="0.65" />
  </g>
);

/** Reusable cupped vintage rose (Reference 3, adapted to Cupid Player's crisp pastel outlines) */
const VintageRose: React.FC<{
  x: number;
  y: number;
  scale?: number;
  pal: BotanicalPalette;
  warm?: boolean;
}> = ({ x, y, scale = 1, pal, warm = false }) => {
  const outer = warm ? pal.blossomLight : pal.blossomMain;
  const mid = warm ? pal.blossomMain : pal.blossomDeep;
  const inner = warm ? pal.cream : pal.blossomLight;
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Outer lush scalloped petals */}
      <circle cx="-6" cy="-4" r="6.8" fill={outer} stroke={pal.outline} strokeWidth="1.5" />
      <circle cx="6.2" cy="-3.5" r="6.6" fill={outer} stroke={pal.outline} strokeWidth="1.5" />
      <circle cx="5.2" cy="5.5" r="6.8" fill={outer} stroke={pal.outline} strokeWidth="1.5" />
      <circle cx="-5.4" cy="5.2" r="6.8" fill={outer} stroke={pal.outline} strokeWidth="1.5" />
      <circle cx="0" cy="-6.5" r="6.4" fill={inner} stroke={pal.outline} strokeWidth="1.45" />
      {/* Inner cupped rose swirl */}
      <circle cx="0" cy="0.5" r="7.2" fill={mid} stroke={pal.outline} strokeWidth="1.45" />
      <path
        d="M -4.2,0.5 C -4.2,-3.2 0.2,-4.4 3.2,-2.2 C 5.4,-0.2 3.8,4 0,4.2 C -2.8,4.2 -3.6,1.8 -1.4,0.6 C 0.4,-0.2 2,1.2 0.8,2.2"
        fill="none"
        stroke={inner}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M -2.5,-2 C 0.5,-3.6 3.2,-1.5 2.4,1.2"
        fill="none"
        stroke={pal.outline}
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.7"
      />
    </g>
  );
};

/** Reusable hand-drawn strawberry with cream seeds & sage leaf cap (Reference 2) */
const CozyStrawberry: React.FC<{
  x: number;
  y: number;
  rot?: number;
  scale?: number;
  pal: BotanicalPalette;
}> = ({ x, y, rot = 0, scale = 1, pal }) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}>
    {/* Plump berry body */}
    <path
      d="M -9,-4 C -10,-10 10,-10 9,-4 C 8.5,4.5 3.6,11.5 0,12.5 C -3.6,11.5 -8.5,4.5 -9,-4 Z"
      fill={pal.berry}
      stroke={pal.outline}
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    {/* Soft glossy highlight */}
    <ellipse cx="-3.6" cy="-1.5" rx="2.3" ry="4.4" fill={pal.berryLight} opacity="0.55" transform="rotate(-12 -3.6 -1.5)" />
    {/* Cute tiny cream seeds */}
    {[
      [-4.2, -3],
      [0, -4],
      [4.2, -2.8],
      [-3, 2],
      [1.4, 1.5],
      [4.5, 2.2],
      [-1.4, 6.6],
      [2.2, 6.2],
    ].map(([sx, sy], i) => (
      <circle key={i} cx={sx} cy={sy} r="1.05" fill={pal.cream} />
    ))}
    {/* 3-leaf sage calyx cap */}
    <path
      d="M 0,-8 C -4,-12 -9,-9 -8,-5 C -5,-4.5 -2,-6 0,-6.5 C 2,-6 5,-4.5 8,-5 C 9,-9 4,-12 0,-8 Z"
      fill={pal.leafMain}
      stroke={pal.outline}
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M 0,-7.5 C -2.5,-13.5 2.5,-13.5 0,-7.5 Z"
      fill={pal.leafLight}
      stroke={pal.outline}
      strokeWidth="1.4"
    />
  </g>
);

/** Reusable 8-petal dreamy pastel daisy/cosmos blossom (Reference 4) */
const DreamyDaisy: React.FC<{
  x: number;
  y: number;
  scale?: number;
  petalFill: string;
  petalAlt: string;
  centerFill: string;
  outline: string;
}> = ({ x, y, scale = 1, petalFill, petalAlt, centerFill, outline }) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
      <ellipse
        key={deg}
        cx="0"
        cy="-9.5"
        rx="3.9"
        ry="7.4"
        fill={idx % 2 === 0 ? petalFill : petalAlt}
        stroke={outline}
        strokeWidth="1.4"
        transform={`rotate(${deg})`}
      />
    ))}
    <circle cx="0" cy="0" r="4.6" fill={centerFill} stroke={outline} strokeWidth="1.45" />
    <circle cx="-1.4" cy="-1.4" r="1.3" fill="#FFFFFF" opacity="0.7" />
  </g>
);

/** Reusable dainty fluttering pastel butterfly (Reference 4) */
const PastelButterfly: React.FC<{
  x: number;
  y: number;
  rot?: number;
  scale?: number;
  pal: BotanicalPalette;
}> = ({ x, y, rot = 0, scale = 1, pal }) => (
  <g transform={`translate(${x}, ${y}) rotate(${rot}) scale(${scale})`}>
    <path
      d="M 0,0 C -3,-8 -12,-9 -10,-2 C -9,2 -3,2 0,1 Z"
      fill={pal.blossomLight}
      stroke={pal.outline}
      strokeWidth="1.3"
    />
    <path
      d="M 0,0 C 3,-8 12,-9 10,-2 C 9,2 3,2 0,1 Z"
      fill={pal.blossomLight}
      stroke={pal.outline}
      strokeWidth="1.3"
    />
    <path
      d="M 0,1 C -4,2 -8,7 -5,9 C -2,10 0,6 0,2 Z"
      fill={pal.lavender}
      stroke={pal.outline}
      strokeWidth="1.2"
    />
    <path
      d="M 0,1 C 4,2 8,7 5,9 C 2,10 0,6 0,2 Z"
      fill={pal.lavender}
      stroke={pal.outline}
      strokeWidth="1.2"
    />
    <line x1="0" y1="-2.5" x2="0" y2="5.5" stroke={pal.outline} strokeWidth="1.5" strokeLinecap="round" />
  </g>
);

/**
 * STYLE 1: TRAILING LEAFY VINES (Inspired by Reference 1)
 * Anchored directly onto the exact shell border (left=20, top=17, right=20, bottom=15)
 * so the organic eucalyptus garlands hug and wrap seamlessly around the frame!
 */
const LeafyVinesArt: React.FC<{ pal: BotanicalPalette }> = ({ pal }) => (
  <>
    {/* Top-Left Cascading Leaf Garland hugging exact border (x=20, y=17, r=16) */}
    <svg
      width="160"
      height="232"
      viewBox="0 0 160 232"
      data-testid="library-vine-left"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      {/* Graceful organic stem riding along y=17 top border, curving tightly around corner (20,33), and hugging x=20 left border */}
      <path
        d="M 148,17 C 118,12 80,21 44,17 C 26,16 19,25 20,46 C 22,82 18,126 21,168 C 22,190 18,208 20,222"
        fill="none"
        stroke={pal.outline}
        strokeWidth="3.8"
        strokeLinecap="round"
      />
      <path
        d="M 148,17 C 118,12 80,21 44,17 C 26,16 19,25 20,46 C 22,82 18,126 21,168 C 22,190 18,208 20,222"
        fill="none"
        stroke={pal.stem}
        strokeWidth="1.9"
        strokeLinecap="round"
      />

      {/* Top horizontal alternating eucalyptus leaves gripping top border */}
      <HandLeaf x={142} y={16} rot={-28} scale={0.82} light pal={pal} />
      <HandLeaf x={128} y={14} rot={-144} scale={0.88} pal={pal} />
      <HandLeaf x={112} y={15} rot={22} scale={0.88} light pal={pal} />
      <HandLeaf x={94} y={17} rot={-136} scale={0.94} pal={pal} />
      <HandLeaf x={76} y={18} rot={26} scale={0.86} light pal={pal} />
      <HandLeaf x={58} y={17} rot={-134} scale={0.94} pal={pal} />
      <HandLeaf x={40} y={17} rot={-62} scale={0.92} light pal={pal} />

      {/* Corner & cascading vertical leaves hugging x=20 left border cleanly */}
      <HandLeaf x={24} y={26} rot={-148} scale={0.96} pal={pal} />
      <HandLeaf x={20} y={44} rot={162} scale={0.92} light pal={pal} />
      <HandLeaf x={21} y={62} rot={24} scale={0.9} pal={pal} />
      <HandLeaf x={20} y={82} rot={154} scale={0.95} light pal={pal} />
      <HandLeaf x={20} y={102} rot={32} scale={0.88} pal={pal} />
      <HandLeaf x={19} y={122} rot={148} scale={0.94} light pal={pal} />
      <HandLeaf x={20} y={142} rot={28} scale={0.88} pal={pal} />
      <HandLeaf x={20} y={162} rot={152} scale={0.9} light pal={pal} />
      <HandLeaf x={21} y={182} rot={36} scale={0.84} pal={pal} />
      <HandLeaf x={19} y={200} rot={145} scale={0.84} light pal={pal} />
      <HandLeaf x={20} y={218} rot={92} scale={0.82} pal={pal} />

      {/* Dainty Reference-1 floating sparkle dots */}
      <circle cx="8" cy="92" r="2.1" fill={pal.cream} stroke={pal.outline} strokeWidth="1.15" />
      <circle cx="9" cy="178" r="1.8" fill={pal.blossomLight} stroke={pal.outline} strokeWidth="1.1" />
      <circle cx="102" cy="6" r="2" fill={pal.cream} stroke={pal.outline} strokeWidth="1.15" />
    </svg>

    {/* Upper-Right Asymmetric Trailing Sprig anchored directly onto right shell border (x = 48 - 20 = 28) */}
    <svg
      width="48"
      height="160"
      viewBox="0 0 48 160"
      data-testid="library-vine-right"
      style={{
        position: 'absolute',
        top: 52,
        right: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 27,4 C 31,26 26,58 29,92 C 31,116 26,136 28,152"
        fill="none"
        stroke={pal.outline}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M 27,4 C 31,26 26,58 29,92 C 31,116 26,136 28,152"
        fill="none"
        stroke={pal.stem}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <HandLeaf x={28} y={16} rot={-28} scale={0.88} light pal={pal} />
      <HandLeaf x={28} y={36} rot={148} scale={0.88} pal={pal} />
      <HandLeaf x={28} y={56} rot={-22} scale={0.9} light pal={pal} />
      <HandLeaf x={28} y={76} rot={150} scale={0.88} pal={pal} />
      <HandLeaf x={29} y={96} rot={-18} scale={0.88} light pal={pal} />
      <HandLeaf x={28} y={116} rot={148} scale={0.84} pal={pal} />
      <HandLeaf x={28} y={134} rot={-16} scale={0.82} light pal={pal} />
      <HandLeaf x={28} y={149} rot={88} scale={0.8} pal={pal} />
      <circle cx="40" cy="68" r="2.1" fill={pal.cream} stroke={pal.outline} strokeWidth="1.15" />
    </svg>

    {/* Bottom-Right Corner Sprig hugging exact corner (x = 92 - 20 = 72, y = 60 - 15 = 45) */}
    <svg
      width="92"
      height="60"
      viewBox="0 0 92 60"
      style={{
        position: 'absolute',
        bottom: 0,
        right: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 72,8 C 73,26 68,42 50,45 C 36,46 22,44 10,45"
        fill="none"
        stroke={pal.outline}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M 72,8 C 73,26 68,42 50,45 C 36,46 22,44 10,45"
        fill="none"
        stroke={pal.stem}
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <HandLeaf x={72} y={18} rot={-38} scale={0.84} light pal={pal} />
      <HandLeaf x={68} y={36} rot={36} scale={0.88} pal={pal} />
      <HandLeaf x={52} y={45} rot={-152} scale={0.84} light pal={pal} />
      <HandLeaf x={34} y={45} rot={32} scale={0.82} pal={pal} />
      <HandLeaf x={16} y={45} rot={174} scale={0.78} light pal={pal} />
    </svg>
  </>
);

/**
 * STYLE 2: STRAWBERRY & BLOSSOM VINES (Inspired by Reference 2)
 * Anchored directly onto the exact shell border corners (x=20, y=17 / right=20, bottom=15)!
 */
const StrawberryVinesArt: React.FC<{ pal: BotanicalPalette }> = ({ pal }) => (
  <>
    {/* Top-Left Strawberry & Leaf Corner hugging (x=20, y=17) */}
    <svg
      width="118"
      height="134"
      viewBox="0 0 118 134"
      data-testid="library-vine-left"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 94,17 C 70,12 46,12 28,21 C 19,26 19,46 20,74 C 21,88 19,104 21,118"
        fill="none"
        stroke={pal.outline}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M 94,17 C 70,12 46,12 28,21 C 19,26 19,46 20,74 C 21,88 19,104 21,118"
        fill="none"
        stroke={pal.stem}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M 56,16 C 46,6 34,8 32,17"
        fill="none"
        stroke={pal.outline}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <HandLeaf x={72} y={16} rot={-34} scale={0.95} light pal={pal} />
      <HandLeaf x={48} y={16} rot={-140} scale={0.92} pal={pal} />
      <HandLeaf x={22} y={34} rot={158} scale={0.9} light pal={pal} />
      <CozyStrawberry x={19} y={66} rot={12} scale={1.1} pal={pal} />
      <CozyBlossom
        x={20}
        y={106}
        scale={0.78}
        petalFill={pal.cream}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
    </svg>

    {/* Bottom-Left Big Cream Blossom & Tendril Cluster hugging (x=20, y=104-15=89) */}
    <svg
      width="120"
      height="104"
      viewBox="0 0 120 104"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 20,16 C 19,46 20,76 34,86 C 54,93 84,91 104,88"
        fill="none"
        stroke={pal.outline}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M 20,16 C 19,46 20,76 34,86 C 54,93 84,91 104,88"
        fill="none"
        stroke={pal.stem}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <HandLeaf x={19} y={68} rot={196} scale={1.06} pal={pal} />
      <HandLeaf x={30} y={88} rot={112} scale={0.98} light pal={pal} />
      <HandLeaf x={50} y={90} rot={42} scale={0.94} pal={pal} />
      <CozyBlossom
        x={26}
        y={80}
        scale={1.34}
        petalFill={pal.cream}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
      <CozyBlossom
        x={102}
        y={88}
        scale={0.72}
        petalFill={pal.cream}
        centerFill={pal.blossomLight}
        outline={pal.outline}
      />
    </svg>

    {/* Upper-Right Hanging Strawberry & Leaf Sprig hugging right border (x = 64 - 20 = 44) */}
    <svg
      width="64"
      height="112"
      viewBox="0 0 64 112"
      data-testid="library-vine-right"
      style={{
        position: 'absolute',
        top: 52,
        right: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 43,10 C 54,8 57,26 46,38 C 44,42 44,50 44,58"
        fill="none"
        stroke={pal.outline}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 43,10 C 54,8 57,26 46,38 C 44,42 44,50 44,58"
        fill="none"
        stroke={pal.stem}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <HandLeaf x={46} y={24} rot={-32} scale={1.0} light pal={pal} />
      <HandLeaf x={44} y={38} rot={148} scale={0.92} pal={pal} />
      <CozyStrawberry x={44} y={66} rot={-8} scale={1.08} pal={pal} />
      <CozyBlossom
        x={44}
        y={98}
        scale={0.72}
        petalFill={pal.cream}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
    </svg>
  </>
);

/**
 * STYLE 3: VINTAGE ROSE & HEART CLUSTERS (Inspired by Reference 3)
 * Hugs the exact rounded shell corners (x=20, y=17 / right=20, bottom=15) seamlessly!
 */
const VintageRoseClustersArt: React.FC<{ pal: BotanicalPalette }> = ({ pal }) => (
  <>
    {/* Top-Left Vintage Rose & Scrolling Heart Bouquet */}
    <svg
      width="160"
      height="168"
      viewBox="0 0 160 168"
      data-testid="library-vine-left"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 150,17 C 126,11 102,21 78,16 C 52,12 26,16 20,38 C 18,68 21,108 19,148"
        fill="none"
        stroke={pal.outline}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 150,17 C 126,11 102,21 78,16 C 52,12 26,16 20,38 C 18,68 21,108 19,148"
        fill="none"
        stroke={pal.blossomMain}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M 114,13 C 114,9.5 108,9.5 108,13.5 C 108,17 114,20.5 114,20.5 C 114,20.5 120,17 120,13.5 C 120,9.5 114,9.5 114,13 Z"
        fill={pal.blossomLight}
        stroke={pal.outline}
        strokeWidth="1.4"
      />

      <HandLeaf x={58} y={17} rot={-22} scale={1.06} light pal={pal} />
      <HandLeaf x={44} y={24} rot={-152} scale={1.08} pal={pal} />
      <HandLeaf x={22} y={56} rot={162} scale={1.06} light pal={pal} />
      <HandLeaf x={20} y={88} rot={148} scale={0.96} pal={pal} />
      <HandLeaf x={20} y={118} rot={158} scale={0.9} light pal={pal} />
      <HandLeaf x={20} y={142} rot={85} scale={0.82} pal={pal} />

      <VintageRose x={26} y={26} scale={1.06} pal={pal} />
      <VintageRose x={48} y={17} scale={0.82} pal={pal} warm />

      <CozyBlossom
        x={20}
        y={68}
        scale={0.82}
        petalFill={pal.blossomLight}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
      <CozyBlossom
        x={84}
        y={16}
        scale={0.72}
        petalFill={pal.cream}
        centerFill={pal.blossomDeep}
        outline={pal.outline}
      />
      <CozyBlossom
        x={20}
        y={104}
        scale={0.68}
        petalFill={pal.blossomMain}
        centerFill={pal.cream}
        outline={pal.outline}
      />
      <circle cx="20" cy="128" r="3.4" fill={pal.blossomDeep} stroke={pal.outline} strokeWidth="1.3" />
    </svg>

    {/* Bottom-Right Matching Vintage Rose Cluster hugging (x=148-20=128, y=118-15=103) */}
    <svg
      width="148"
      height="118"
      viewBox="0 0 148 118"
      data-testid="library-vine-right"
      style={{
        position: 'absolute',
        bottom: 0,
        right: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 128,14 C 130,46 129,82 118,96 C 98,108 56,102 20,104"
        fill="none"
        stroke={pal.outline}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M 128,14 C 130,46 129,82 118,96 C 98,108 56,102 20,104"
        fill="none"
        stroke={pal.blossomMain}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <HandLeaf x={128} y={42} rot={-62} scale={0.96} light pal={pal} />
      <HandLeaf x={126} y={70} rot={-36} scale={1.06} pal={pal} />
      <HandLeaf x={100} y={102} rot={138} scale={1.04} light pal={pal} />
      <HandLeaf x={72} y={103} rot={172} scale={0.94} pal={pal} />
      <HandLeaf x={44} y={104} rot={160} scale={0.86} light pal={pal} />

      <VintageRose x={122} y={96} scale={1.1} pal={pal} />
      <VintageRose x={100} y={102} scale={0.82} pal={pal} warm />

      <CozyBlossom
        x={128}
        y={58}
        scale={0.78}
        petalFill={pal.cream}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
      <CozyBlossom
        x={64}
        y={104}
        scale={0.76}
        petalFill={pal.blossomLight}
        centerFill={pal.blossomDeep}
        outline={pal.outline}
      />
      <path
        d="M 32,100 C 32,97 27,97 27,100.5 C 27,103.8 32,107 32,107 C 32,107 37,103.8 37,100.5 C 37,97 32,97 32,100 Z"
        fill={pal.blossomMain}
        stroke={pal.outline}
        strokeWidth="1.35"
      />
    </svg>

    {/* Small Upper-Right Rosebud Sprig hugging right border (x = 48 - 20 = 28) */}
    <svg
      width="48"
      height="92"
      viewBox="0 0 48 92"
      style={{
        position: 'absolute',
        top: 56,
        right: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 28,8 C 30,32 27,58 29,84"
        fill="none"
        stroke={pal.outline}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <HandLeaf x={28} y={24} rot={-32} scale={0.88} light pal={pal} />
      <HandLeaf x={28} y={54} rot={150} scale={0.88} pal={pal} />
      <VintageRose x={28} y={38} scale={0.72} pal={pal} warm />
      <CozyBlossom
        x={28}
        y={72}
        scale={0.65}
        petalFill={pal.blossomLight}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
    </svg>
  </>
);

/**
 * STYLE 4: DREAMY FLORAL & LAVENDER CLUSTERS (Inspired by Reference 4)
 * Anchored seamlessly onto exact shell borders (x=20, y=17 / right=20, bottom=15)!
 */
const CelestialFloralClustersArt: React.FC<{ pal: BotanicalPalette }> = ({ pal }) => (
  <>
    {/* Bottom-Left Lush Daisy, Lavender Stalks & Butterfly hugging (x=20, y=152-15=137) */}
    <svg
      width="136"
      height="152"
      viewBox="0 0 136 152"
      data-testid="library-vine-left"
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <path
        d="M 20,132 C 19,98 19,58 20,20"
        fill="none"
        stroke={pal.outline}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {[26, 38, 50, 62, 74, 86, 98].map((ly, i) => (
        <g key={i} transform={`translate(${20 + (i % 2 === 0 ? -3 : 3)}, ${ly})`}>
          <ellipse
            cx="0"
            cy="0"
            rx="4.2"
            ry="5.8"
            fill={i % 2 === 0 ? pal.lavender : pal.blossomLight}
            stroke={pal.outline}
            strokeWidth="1.25"
            transform={`rotate(${i % 2 === 0 ? -24 : 24})`}
          />
        </g>
      ))}

      <HandLeaf x={26} y={134} rot={-62} scale={1.1} pal={pal} />
      <HandLeaf x={50} y={137} rot={-18} scale={1.02} light pal={pal} />
      <HandLeaf x={80} y={138} rot={-8} scale={0.92} pal={pal} />

      <DreamyDaisy
        x={28}
        y={132}
        scale={1.24}
        petalFill={pal.blossomMain}
        petalAlt={pal.blossomLight}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
      <DreamyDaisy
        x={64}
        y={137}
        scale={0.86}
        petalFill={pal.cream}
        petalAlt={pal.blossomLight}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
      <DreamyDaisy
        x={98}
        y={138}
        scale={0.68}
        petalFill={pal.lavender}
        petalAlt={pal.cream}
        centerFill={pal.starGold}
        outline={pal.outline}
      />

      <PastelButterfly x={20} y={14} rot={-18} scale={0.95} pal={pal} />
    </svg>

    {/* Top-Right Crescent Moon, Hanging Stars & Lavender hugging right border (x = 116 - 20 = 96, y = 17) */}
    <svg
      width="116"
      height="168"
      viewBox="0 0 116 168"
      data-testid="library-vine-right"
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <line x1="97" y1="68" x2="97" y2="122" stroke={pal.outline} strokeWidth="1.2" opacity="0.65" />
      <line x1="89" y1="74" x2="89" y2="104" stroke={pal.outline} strokeWidth="1.1" opacity="0.55" />
      <path
        d="M 97,118 L 98.6,122.4 L 103,124 L 98.6,125.6 L 97,130 L 95.4,125.6 L 91,124 L 95.4,122.4 Z"
        fill={pal.starGold}
        stroke={pal.outline}
        strokeWidth="1.1"
      />
      <path
        d="M 89,100 L 90.2,103.2 L 93.4,104.4 L 90.2,105.6 L 89,108.8 L 87.8,105.6 L 84.6,104.4 L 87.8,103.2 Z"
        fill={pal.cream}
        stroke={pal.outline}
        strokeWidth="1"
      />

      <path d="M 96,158 C 98,136 97,102 95,72" fill="none" stroke={pal.outline} strokeWidth="2.4" strokeLinecap="round" />
      {[82, 96, 110, 124, 138].map((ly, i) => (
        <ellipse
          key={i}
          cx={96 + (i % 2 === 0 ? 3 : -2)}
          cy={ly}
          rx="3.8"
          ry="5.2"
          fill={i % 2 === 0 ? pal.lavender : pal.blossomLight}
          stroke={pal.outline}
          strokeWidth="1.2"
          transform={`rotate(${i % 2 === 0 ? 22 : -22} ${96 + (i % 2 === 0 ? 3 : -2)} ${ly})`}
        />
      ))}

      <path
        d="M 89,6 A 15 15 0 1 0 103,30 A 11.5 11.5 0 1 1 89,6 Z"
        fill={pal.starGold}
        stroke={pal.outline}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <DreamyDaisy
        x={95}
        y={26}
        scale={0.82}
        petalFill={pal.blossomLight}
        petalAlt={pal.lavender}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
      <DreamyDaisy
        x={97}
        y={50}
        scale={0.62}
        petalFill={pal.cream}
        petalAlt={pal.blossomMain}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
    </svg>

    {/* Top-Left Dainty Floral & Butterfly Accent hugging (x=20, y=17) */}
    <svg
      width="88"
      height="78"
      viewBox="0 0 88 78"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 19,
        overflow: 'visible',
      }}
      aria-hidden="true"
    >
      <HandLeaf x={36} y={17} rot={-20} scale={0.85} light pal={pal} />
      <HandLeaf x={20} y={36} rot={160} scale={0.85} pal={pal} />
      <DreamyDaisy
        x={22}
        y={22}
        scale={0.88}
        petalFill={pal.blossomLight}
        petalAlt={pal.cream}
        centerFill={pal.starGold}
        outline={pal.outline}
      />
      <PastelButterfly x={58} y={13} rot={12} scale={0.84} pal={pal} />
    </svg>
  </>
);

interface CornerMascotProps {
  sticker: LibraryCornerSticker;
  theme: ThemePalette;
  isNight: boolean;
}

/**
 * Cute pixel-art mascot peeking cleanly over the top-right clear rim
 * (between the center bow and Settings gear — inspired by Reference 1 & Reference 4's peeking cats!).
 */
const CornerMascotSticker: React.FC<CornerMascotProps> = ({ sticker, theme, isNight }) => {
  if (sticker === 'none') return null;

  const outline = theme.bordersAndOutlines;
  const accent = theme.accentColor.primary;
  const accentLight = mixHexColors(accent, '#FFFFFF', 0.45);
  const star = theme.progressStarColor;
  const cream = mixHexColors(theme.widgetBackground.primary, '#FFFDF9', 0.68);
  const scenery = isNight ? theme.nightScenery : theme.dayScenery;

  return (
    <div
      data-testid={`library-sticker-${sticker}`}
      style={{
        position: 'absolute',
        top: 0,
        right: 172,
        zIndex: 22,
        pointerEvents: 'none',
        filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.16))',
      }}
    >
      {sticker === 'kitty' && (
        <svg width="42" height="30" viewBox="0 0 42 30">
          {/* Plump Cozy Peeking Cat (Reference 1 & 4 inspired!) */}
          <path
            d="M 7 21 L 7 10 L 10.5 4 L 16 10 L 26 10 L 31.5 4 L 35 10 L 35 21 C 35 25 29.5 27 21 27 C 12.5 27 7 25 7 21 Z"
            fill={cream}
            stroke={outline}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polygon points="9.8,10.2 11.4,6.6 14.2,10.2" fill={accent} />
          <polygon points="27.8,10.2 30.6,6.6 32.2,10.2" fill={accent} />
          <circle cx="15" cy="16.2" r="1.5" fill={outline} />
          <circle cx="27" cy="16.2" r="1.5" fill={outline} />
          <ellipse cx="12" cy="18.8" rx="2.4" ry="1.2" fill={accent} opacity="0.72" />
          <ellipse cx="30" cy="18.8" rx="2.4" ry="1.2" fill={accent} opacity="0.72" />
          <path d="M 19 17.8 Q 20 19.4 21 17.8 Q 22 19.4 23 17.8" fill="none" stroke={outline} strokeWidth="1.35" strokeLinecap="round" />
          {/* Little paws resting on frame edge */}
          <ellipse cx="12.5" cy="25.2" rx="3.8" ry="2.4" fill={cream} stroke={outline} strokeWidth="1.55" />
          <ellipse cx="29.5" cy="25.2" rx="3.8" ry="2.4" fill={cream} stroke={outline} strokeWidth="1.55" />
        </svg>
      )}

      {sticker === 'bunny' && (
        <svg width="40" height="34" viewBox="0 0 40 34">
          <rect x="11" y="2" width="5.5" height="13" rx="2.8" fill={cream} stroke={outline} strokeWidth="1.7" />
          <rect x="23.5" y="2" width="5.5" height="13" rx="2.8" fill={cream} stroke={outline} strokeWidth="1.7" />
          <rect x="12.7" y="4.5" width="2.2" height="7.5" rx="1" fill={accent} />
          <rect x="25.2" y="4.5" width="2.2" height="7.5" rx="1" fill={accent} />
          <ellipse cx="20" cy="21" rx="12.5" ry="8.5" fill={cream} stroke={outline} strokeWidth="1.8" />
          <circle cx="15.2" cy="20" r="1.45" fill={outline} />
          <circle cx="24.8" cy="20" r="1.45" fill={outline} />
          <ellipse cx="12.2" cy="22.4" rx="2.2" ry="1.1" fill={accent} opacity="0.75" />
          <ellipse cx="27.8" cy="22.4" rx="2.2" ry="1.1" fill={accent} opacity="0.75" />
          <path d="M 19 21.6 L 20 22.8 L 21 21.6" fill="none" stroke={outline} strokeWidth="1.3" />
          <ellipse cx="12.5" cy="28.4" rx="3.4" ry="2.1" fill={cream} stroke={outline} strokeWidth="1.45" />
          <ellipse cx="27.5" cy="28.4" rx="3.4" ry="2.1" fill={cream} stroke={outline} strokeWidth="1.45" />
        </svg>
      )}

      {sticker === 'cherub' && (
        <svg width="44" height="28" viewBox="0 0 44 28">
          <path d="M 15 14 C 8 8, 3 10, 5 15 C 6 18, 10 19, 15 18 Z" fill={cream} stroke={outline} strokeWidth="1.5" />
          <path d="M 29 14 C 36 8, 41 10, 39 15 C 38 18, 34 19, 29 18 Z" fill={cream} stroke={outline} strokeWidth="1.5" />
          <ellipse cx="22" cy="5.5" rx="5.5" ry="2" fill="none" stroke={star} strokeWidth="1.8" />
          <path
            d="M 22 12.5 C 22 9.2 15.8 9.2 15.8 13.5 C 15.8 17.5 22 21.8 22 21.8 C 22 21.8 28.2 17.5 28.2 13.5 C 28.2 9.2 22 9.2 22 12.5 Z"
            fill={accent}
            stroke={outline}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="19.2" cy="13.2" r="1.2" fill={accentLight} />
        </svg>
      )}

      {sticker === 'tulips' && (
        <svg width="36" height="30" viewBox="0 0 36 30">
          <path d="M 12 22 L 10 11 M 18 22 L 18 9 M 24 22 L 26 12" stroke={scenery.tulipLeaves} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M 11 22 C 6 19, 6 15, 11 16" fill={scenery.tulipLeaves} stroke={outline} strokeWidth="1.2" />
          <path d="M 25 22 C 30 19, 30 15, 25 16" fill={scenery.tulipLeaves} stroke={outline} strokeWidth="1.2" />
          <path d="M 7 11 C 7 6, 13 6, 13 11 C 13 13, 7 13, 7 11 Z" fill={scenery.tulipPetals} stroke={outline} strokeWidth="1.3" />
          <path d="M 15 9 C 15 4, 21 4, 21 9 C 21 11.5, 15 11.5, 15 9 Z" fill={accent} stroke={outline} strokeWidth="1.3" />
          <path d="M 23 12 C 23 7, 29 7, 29 12 C 29 14, 23 14, 23 12 Z" fill={scenery.tulipPetals} stroke={outline} strokeWidth="1.3" />
          <path d="M 11 20 L 25 20 L 23 27 L 13 27 Z" fill={scenery.vase} stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      )}

      {sticker === 'stars' && (
        <svg width="42" height="28" viewBox="0 0 42 28">
          <path
            d="M 16 5 A 8 8 0 1 0 23 18 A 6.2 6.2 0 1 1 16 5 Z"
            fill={star}
            stroke={outline}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 29 6 L 30.6 10.4 L 35 12 L 30.6 13.6 L 29 18 L 27.4 13.6 L 23 12 L 27.4 10.4 Z"
            fill={accentLight}
            stroke={outline}
            strokeWidth="1.3"
          />
          <path
            d="M 8 18 L 9 20.5 L 11.5 21.5 L 9 22.5 L 8 25 L 7 22.5 L 4.5 21.5 L 7 20.5 Z"
            fill={star}
            stroke={outline}
            strokeWidth="1.1"
          />
        </svg>
      )}
    </div>
  );
};

interface LibraryDecorationsOverlayProps {
  decorations: LibraryDecorationsConfig;
  theme: ThemePalette;
  isNight: boolean;
  layer: 'back' | 'front';
}

/**
 * Renders Cupid Player's hand-illustrated organic vines, strawberry garlands,
 * vintage rose bouquets, or dreamy floral clusters around the Spotify Library frame
 * at true fixed aspect ratios (zero distortion, zero overlap over controls).
 */
export const LibraryDecorationsOverlay: React.FC<LibraryDecorationsOverlayProps> = ({
  decorations,
  theme,
  isNight,
  layer,
}) => {
  // Back layer intentionally clean now so fixed-ratio organic corner botanicals render crisp without distortion
  if (layer === 'back') return null;

  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const outline = theme.bordersAndOutlines;
  const star = theme.progressStarColor;
  const pal = deriveBotanicalPalette(theme, isNight);

  const effectiveStyle: LibraryBotanicalStyle = !decorations.vinesEnabled
    ? 'none'
    : decorations.botanicalStyle ?? 'leafy-vines';

  return (
    <>
      {/* Selected Hand-Illustrated Botanical Frame Style */}
      {effectiveStyle === 'leafy-vines' && <LeafyVinesArt pal={pal} />}
      {effectiveStyle === 'strawberry-vines' && <StrawberryVinesArt pal={pal} />}
      {effectiveStyle === 'rose-clusters' && <VintageRoseClustersArt pal={pal} />}
      {effectiveStyle === 'celestial-floral' && <CelestialFloralClustersArt pal={pal} />}

      {/* Peeking Corner Mascot Sticker on Clear Top Rim */}
      <CornerMascotSticker
        sticker={decorations.cornerSticker}
        theme={theme}
        isNight={isNight}
      />

      {/* Scalloped Lace Bottom Cupid Heart Jewel & Corner Hearts */}
      {decorations.laceAndBows && (
        <div
          data-testid="library-lace-decor"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 18,
          }}
        >
          {/* Subtle corner hearts only when botanical style is 'none' so they never crowd flowers */}
          {effectiveStyle === 'none' &&
            [
              { top: 12, left: 16 },
              { top: 12, right: 16 },
              { bottom: 10, left: 16 },
              { bottom: 10, right: 16 },
            ].map((pos, idx) => (
              <svg
                key={idx}
                width="16"
                height="16"
                viewBox="-8 -8 16 16"
                style={{ position: 'absolute', ...pos }}
              >
                <path
                  d="M 0,-2 C 0,-6 -6.5,-6 -6.5,-1.5 C -6.5,2.5 0,6.2 0,6.2 C 0,6.2 6.5,2.5 6.5,-1.5 C 6.5,-6 0,-6 0,-2 Z"
                  fill={accentPlanes.highlight}
                  stroke={outline}
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            ))}

          {/* Bottom-Center Signature Cupid Heart Jewel (matching the Record Player Widget!) */}
          <svg
            width="24"
            height="20"
            viewBox="-12 -10 24 20"
            style={{
              position: 'absolute',
              bottom: 3,
              left: '50%',
              transform: 'translateX(-50%)',
            }}
          >
            <path
              d="M 0,-3 C 0,-8 -9,-8 -9,-2 C -9,3.5 0,8.5 0,8.5 C 0,8.5 9,3.5 9,-2 C 9,-8 0,-8 0,-3 Z"
              fill={theme.accentColor.primary}
              stroke={outline}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="-3" cy="-2.5" r="1.4" fill={accentPlanes.specular} />
          </svg>
        </div>
      )}

      {/* Ambient Twinkling Pixel Sparkles in Outer Margins */}
      {decorations.ambientSparkles && (
        <div
          data-testid="library-sparkles-decor"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 21,
          }}
        >
          {[
            { top: 4, left: '34%', size: 12, delay: '0s' },
            { top: 3, right: '32%', size: 11, delay: '0.9s' },
            { bottom: 4, left: '28%', size: 10, delay: '0.5s' },
            { bottom: 4, right: '26%', size: 11, delay: '1.3s' },
          ].map((sp, i) => (
            <svg
              key={i}
              width={sp.size}
              height={sp.size}
              viewBox="-6 -6 12 12"
              className="cupid-twinkle-sparkle"
              style={{
                position: 'absolute',
                top: sp.top,
                bottom: sp.bottom,
                left: sp.left,
                right: sp.right,
                animationDelay: sp.delay,
              }}
            >
              <path
                d="M 0,-5.2 L 1.4,-1.4 L 5.2,0 L 1.4,1.4 L 0,5.2 L -1.4,1.4 L -5.2,0 L -1.4,-1.4 Z"
                fill={i % 2 === 0 ? star : accentPlanes.highlight}
                stroke={outline}
                strokeWidth="0.9"
              />
            </svg>
          ))}
        </div>
      )}
    </>
  );
};
