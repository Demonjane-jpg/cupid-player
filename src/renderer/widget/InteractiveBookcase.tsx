import React, { useState } from 'react';
import { deriveShadedPlanes, ensureContrastText, mixHexColors } from '../../shared/colorEngine';
import { SceneryColors, ThemePalette } from '../../shared/types';

export interface InteractiveBookcaseProps {
  theme: ThemePalette;
  scenery: SceneryColors;
  envLightColor: string;
  envStrength: number;
  hoverEffects: boolean;
  interactive: boolean;
  reducedEffects?: boolean;
  idPrefix?: string;
  renderInlineTooltip?: boolean;
  onHoverChange?: (hovered: boolean) => void;
  onOpenLibrary?: () => void;
}

interface Pt {
  x: number;
  y: number;
}

/**
 * Exact 3/4 isometric left-wall coordinate projector locked to Cupid Player's
 * bedroom left-wall slope (`dy/dx = -0.606`, matching the wainscot chair rail).
 *
 * - `u in [0, 1]`: left-to-right along the wall (`x = 33..83.5`, `y` rises `-30.6px`)
 * - `v in [0, 1]`: top-to-bottom vertically (`dy = +75px`)
 * - `d in [0, 1]`: back-wall-to-room depth extrusion (`dx = +10.5`, `dy = +6.4`)
 *
 * Resulting front-right edge kisses `x = 94.0` (exact bedroom corner line, zero spill
 * onto gallery wall `x >= 96`), bottom-left rests at `y = 195.4` (`5.6px` cleanly clear
 * of volume bar `y = 201`), and top-right leaves clean headroom below `y = 66` for the
 * heart ceramic pothos planter and sculptural golden crescent moon.
 */
function iso(u: number, v: number, d: number): Pt {
  return {
    x: 33.0 + u * 50.5 + d * 10.5,
    y: 114.0 - u * 30.6 + v * 75.0 + d * 6.4,
  };
}

function pts(points: Pt[]): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

interface BookSpec {
  id: string;
  u0: number;
  u1: number;
  height: number; // in v-units
  dBack?: number;
  dFront?: number;
  coverFill: string;
  spineFill: string;
  spineHighlight: string;
  goldBands?: boolean;
  goldBottomOnly?: boolean;
  slideOnHover?: boolean;
  warmRightRim?: string;
}

/**
 * Storybook 3/4 isometric interactive wooden bookcase tucked against the left bedroom wall.
 * Follows ALL 12 built-in themes, Day/Night scenery transitions, and custom user color pickers
 * dynamically via the OKLCH color engine.
 */
export const InteractiveBookcase: React.FC<InteractiveBookcaseProps> = ({
  theme,
  scenery,
  envLightColor,
  envStrength,
  hoverEffects,
  interactive,
  reducedEffects = false,
  idPrefix = 'bc',
  renderInlineTooltip = true,
  onHoverChange,
  onOpenLibrary,
}) => {
  const [hovered, setHovered] = useState(false);

  const setHoverState = (next: boolean) => {
    setHovered(next);
    onHoverChange?.(next);
  };

  const shadowHex = theme.shadowsAndGlow.shadowColor;
  const shadowOp = theme.shadowsAndGlow.shadowOpacity;
  const outline = theme.bordersAndOutlines;
  const outlineOp = theme.borderOpacity;

  // =========================================================================
  // DYNAMIC OKLCH CUSTOM-COLOR PALETTE DERIVATION (Adapts to EVERY theme!)
  // =========================================================================
  // 1. Wood cabinet derived from room's windowFrame + tabletop so custom wood/room colors flow seamlessly
  const woodBase = mixHexColors(scenery.windowFrame, scenery.tabletop, 0.45);
  const woodPlanes = deriveShadedPlanes(woodBase, shadowHex, envLightColor, envStrength * 0.9);
  const interiorBackTop = mixHexColors(woodPlanes.deepShade, shadowHex, 0.56);
  const interiorBackMid = mixHexColors(woodPlanes.deepShade, shadowHex, 0.34);
  const plinthAccent = mixHexColors(woodPlanes.sideShade, theme.accentColor.secondary, 0.34);

  // 2. Harmonized multi-volume book palettes derived from user's Accent, Progress, Body & Cream
  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    shadowHex,
    envLightColor,
    envStrength * 0.55
  );
  const progPlanes = deriveShadedPlanes(
    mixHexColors(theme.progressBar.primary, theme.environmentalLighting.primary, 0.28),
    shadowHex,
    envLightColor,
    envStrength * 0.5
  );
  const progDeepPlanes = deriveShadedPlanes(
    mixHexColors(
      theme.progressBar.secondary || theme.progressBar.primary,
      theme.environmentalLighting.primary,
      0.34
    ),
    shadowHex,
    envLightColor,
    envStrength * 0.45
  );
  const plinthPlanes = deriveShadedPlanes(
    theme.recordPlayerBody.primary,
    shadowHex,
    envLightColor,
    envStrength * 0.45
  );
  const coralBlushBase = mixHexColors(
    theme.accentColor.primary,
    mixHexColors(theme.recordPlayerBody.primary, '#F4A99A', 0.38),
    0.45
  );
  const coralPlanes = deriveShadedPlanes(coralBlushBase, shadowHex, envLightColor, envStrength * 0.45);
  const dustyRoseBase = mixHexColors(theme.accentColor.secondary, woodBase, 0.25);
  const dustyRosePlanes = deriveShadedPlanes(
    dustyRoseBase,
    shadowHex,
    envLightColor,
    envStrength * 0.45
  );
  const creamBookBase = mixHexColors(plinthPlanes.specular, '#FFF3E4', 0.58);
  const creamPlanes = deriveShadedPlanes(creamBookBase, shadowHex, envLightColor, envStrength * 0.3);
  const pageCream = mixHexColors('#FFF5E4', envLightColor, 0.16);
  const pageCreamShade = mixHexColors(pageCream, shadowHex, 0.24);

  // 3. Botanical pothos leaves & blush ceramic heart planter
  const leafPlanes = deriveShadedPlanes(
    scenery.tulipLeaves,
    shadowHex,
    envLightColor,
    envStrength * 0.4
  );
  const planterBase = mixHexColors(
    mixHexColors(scenery.vase, theme.recordPlayerBody.primary, 0.48),
    '#FFEAE6',
    0.44
  );
  const planterPlanes = deriveShadedPlanes(planterBase, shadowHex, envLightColor, envStrength * 0.35);

  // 4. Sculptural golden crescent moon, brass pedestals, crystal orb & sparkles
  const goldCore = mixHexColors(scenery.celestialPrimary, theme.progressStarColor, 0.42);
  const goldLight = mixHexColors(goldCore, '#FFFBE6', 0.55);
  const goldWarm = mixHexColors(goldCore, '#E6A84C', 0.32);
  const brassBase = mixHexColors(goldCore, '#B6752A', 0.42);
  const brassDark = mixHexColors(brassBase, shadowHex, 0.44);
  const foilGold = mixHexColors(goldCore, '#F9DC82', 0.45);

  // 5. Glossy heart charm colors
  const heartLight = mixHexColors(accentPlanes.highlight, '#FFF1F4', 0.32);
  const heartMid = accentPlanes.topFace;
  const heartShade = accentPlanes.sideShade;

  const showGlow = interactive && hoverEffects && hovered;
  const animateAmbient = !reducedEffects;

  // Scoped SVG def IDs so preview and main widget instances never clash
  const p = `${idPrefix}-bc`;

  // =========================================================================
  // UPPER SHELF BOOKS (8 standing + 1 leaning, painted RIGHT -> LEFT for true 3D!)
  // =========================================================================
  const vUpperShelf = 0.468;
  const upperBooksLeftToRight: BookSpec[] = [
    {
      id: 'b1-rose',
      u0: 0.105,
      u1: 0.195,
      height: 0.305,
      coverFill: coralPlanes.midFace,
      spineFill: coralPlanes.highlight,
      spineHighlight: coralPlanes.specular,
      goldBands: true,
    },
    {
      id: 'b2-dusty',
      u0: 0.195,
      u1: 0.268,
      height: 0.292,
      coverFill: dustyRosePlanes.midFace,
      spineFill: dustyRosePlanes.topFace,
      spineHighlight: dustyRosePlanes.highlight,
    },
    {
      id: 'b3-cream',
      u0: 0.268,
      u1: 0.348,
      height: 0.304,
      coverFill: creamPlanes.sideShade,
      spineFill: creamPlanes.highlight,
      spineHighlight: creamPlanes.specular,
    },
    {
      id: 'b4-short-lav',
      u0: 0.348,
      u1: 0.425,
      height: 0.238, // charming shorter volume matching inspo rhythm!
      coverFill: progPlanes.sideShade,
      spineFill: progPlanes.topFace,
      spineHighlight: progPlanes.highlight,
      goldBands: true,
    },
    {
      id: 'b5-plum-featured',
      u0: 0.425,
      u1: 0.522,
      height: 0.332, // FEATURED INTERACTIVE BOOK: glides cleanly forward along +d on hover!
      coverFill: progDeepPlanes.midFace,
      spineFill: showGlow
        ? mixHexColors(progPlanes.highlight, theme.progressStarColor, 0.35)
        : progPlanes.highlight,
      spineHighlight: progPlanes.specular,
      goldBands: true,
      slideOnHover: true,
    },
    {
      id: 'b6-coral',
      u0: 0.522,
      u1: 0.614,
      height: 0.326,
      coverFill: coralPlanes.sideShade,
      spineFill: coralPlanes.topFace,
      spineHighlight: coralPlanes.highlight,
      goldBottomOnly: true,
    },
    {
      id: 'b7-blush',
      u0: 0.614,
      u1: 0.684,
      height: 0.312,
      coverFill: accentPlanes.sideShade,
      spineFill: accentPlanes.topFace,
      spineHighlight: accentPlanes.highlight,
    },
    {
      id: 'b8-cream-right',
      u0: 0.684,
      u1: 0.766,
      height: 0.322,
      coverFill: creamPlanes.sideShade,
      spineFill: creamPlanes.highlight,
      spineHighlight: creamPlanes.specular,
    },
  ];

  // Lower shelf twin chunky standing books (painted RIGHT -> LEFT)
  const vLowerShelf = 0.888;
  const lowerBooksLeftToRight: BookSpec[] = [
    {
      id: 'lb1-peach',
      u0: 0.42,
      u1: 0.502,
      height: 0.262,
      dBack: 0.22,
      dFront: 0.90,
      coverFill: coralPlanes.midFace,
      spineFill: coralPlanes.highlight,
      spineHighlight: coralPlanes.specular,
    },
    {
      id: 'lb2-blush',
      u0: 0.526,
      u1: 0.608,
      height: 0.268,
      dBack: 0.20,
      dFront: 0.88,
      coverFill: mixHexColors(coralPlanes.midFace, accentPlanes.topFace, 0.4),
      spineFill: mixHexColors(coralPlanes.highlight, goldLight, 0.22),
      spineHighlight: goldLight,
      warmRightRim: goldCore,
    },
  ];

  const renderStandingBook = (book: BookSpec, shelfV: number) => {
    const d0 = book.dBack ?? 0.20;
    const d1 = book.dFront ?? 0.91;
    const vBot = shelfV;
    const vTop = shelfV - book.height;

    // Smooth non-clipping isometric forward glide along +d for Book 5 on hover
    const slideDx = book.slideOnHover && showGlow ? 2.8 : 0;
    const slideDy = book.slideOnHover && showGlow ? 1.7 : 0;

    // 3D faces of standing book:
    // 1. Left side cover (u = u0, d = d0..d1, v = vTop..vBot)
    const leftCover = [
      iso(book.u0, vTop, d0),
      iso(book.u0, vTop, d1),
      iso(book.u0, vBot, d1),
      iso(book.u0, vBot, d0),
    ];
    // 2. Top cream page block (u = u0..u1, d = d0..d1, v = vTop)
    const topPages = [
      iso(book.u0, vTop, d0),
      iso(book.u1, vTop, d0),
      iso(book.u1, vTop, d1),
      iso(book.u0, vTop, d1),
    ];
    // 3. Front spine facing room (u = u0..u1, d = d1, v = vTop..vBot)
    const frontSpine = [
      iso(book.u0, vTop, d1),
      iso(book.u1, vTop, d1),
      iso(book.u1, vBot, d1),
      iso(book.u0, vBot, d1),
    ];
    // Shelf contact shadow directly under book
    const bookShadow = [
      iso(book.u0 - 0.008, vBot + 0.002, d0),
      iso(book.u1 + 0.012, vBot + 0.002, d0),
      iso(book.u1 + 0.014, vBot + 0.005, d1 + 0.06),
      iso(book.u0 - 0.008, vBot + 0.005, d1 + 0.06),
    ];

    const uMid = (book.u0 + book.u1) * 0.5;
    const bandTopA = iso(book.u0 + 0.008, vTop + 0.045, d1);
    const bandTopB = iso(book.u1 - 0.008, vTop + 0.045, d1);
    const bandBotA = iso(book.u0 + 0.008, vBot - 0.042, d1);
    const bandBotB = iso(book.u1 - 0.008, vBot - 0.042, d1);
    const shineTop = iso(book.u0 + (book.u1 - book.u0) * 0.3, vTop + 0.025, d1);
    const shineBot = iso(book.u0 + (book.u1 - book.u0) * 0.3, vBot - 0.025, d1);

    // Subtle page-edge crease lines on top page block
    const pageLine1A = iso(uMid, vTop, d0 + 0.08);
    const pageLine1B = iso(uMid, vTop, d1 - 0.08);

    return (
      <g
        key={book.id}
        data-book-id={book.id}
        style={
          book.slideOnHover
            ? {
                transform: `translate(${slideDx}px, ${slideDy}px)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
              }
            : undefined
        }
      >
        {/* Grounded contact shadow on wooden shelf */}
        <polygon points={pts(bookShadow)} fill={shadowHex} opacity={shadowOp * 0.45} />

        {/* Left Broad Cover Face */}
        <polygon
          points={pts(leftCover)}
          fill={book.coverFill}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="0.95"
          strokeLinejoin="round"
        />

        {/* Top Cream Page Block */}
        <polygon
          points={pts(topPages)}
          fill={pageCream}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="0.88"
          strokeLinejoin="round"
        />
        <line
          x1={pageLine1A.x.toFixed(2)}
          y1={pageLine1A.y.toFixed(2)}
          x2={pageLine1B.x.toFixed(2)}
          y2={pageLine1B.y.toFixed(2)}
          stroke={pageCreamShade}
          strokeWidth="0.65"
          opacity="0.7"
        />

        {/* Front Rounded Spine */}
        <polygon
          points={pts(frontSpine)}
          fill={book.spineFill}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="0.98"
          strokeLinejoin="round"
        />

        {/* Soft Vertical Specular Sheen on Spine */}
        <line
          x1={shineTop.x.toFixed(2)}
          y1={shineTop.y.toFixed(2)}
          x2={shineBot.x.toFixed(2)}
          y2={shineBot.y.toFixed(2)}
          stroke={book.spineHighlight}
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.58"
        />

        {/* Optional Gold Foil Spine Bands */}
        {book.goldBands && (
          <line
            x1={bandTopA.x.toFixed(2)}
            y1={bandTopA.y.toFixed(2)}
            x2={bandTopB.x.toFixed(2)}
            y2={bandTopB.y.toFixed(2)}
            stroke={foilGold}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        )}
        {(book.goldBands || book.goldBottomOnly) && (
          <line
            x1={bandBotA.x.toFixed(2)}
            y1={bandBotA.y.toFixed(2)}
            x2={bandBotB.x.toFixed(2)}
            y2={bandBotB.y.toFixed(2)}
            stroke={foilGold}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        )}

        {/* Warm golden bounce light from adjacent moon-orb lamp */}
        {book.warmRightRim && (
          <line
            x1={iso(book.u1 - 0.006, vTop + 0.02, d1).x.toFixed(2)}
            y1={iso(book.u1 - 0.006, vTop + 0.02, d1).y.toFixed(2)}
            x2={iso(book.u1 - 0.006, vBot - 0.02, d1).x.toFixed(2)}
            y2={iso(book.u1 - 0.006, vBot - 0.02, d1).y.toFixed(2)}
            stroke={book.warmRightRim}
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.65"
          />
        )}
      </g>
    );
  };

  // =========================================================================
  // KEY ANCHOR POINTS FOR CABINET, PROPS & CLIPS
  // =========================================================================
  const upperCubbyClip = [
    iso(0.068, 0.062, 0.0),
    iso(0.938, 0.062, 0.0),
    iso(0.938, vUpperShelf, 0.96),
    iso(0.068, vUpperShelf, 0.96),
  ];
  const lowerCubbyClip = [
    iso(0.068, 0.525, 0.0),
    iso(0.938, 0.525, 0.0),
    iso(0.938, vLowerShelf, 0.96),
    iso(0.068, vLowerShelf, 0.96),
  ];

  // Top-left heart planter & pothos anchor on top crown
  const planterBasePt = iso(0.32, 0.0, 0.54);
  // Top-right golden crescent moon pedestal anchor on top crown
  const moonBasePt = iso(0.765, 0.0, 0.52);
  // Lower-right crystal moon-orb lamp anchor on lower shelf
  const orbShelfPt = iso(0.79, vLowerShelf, 0.56);
  // Tucked upper-right cubby heart charm
  const upperHeartPt = iso(0.875, 0.245, 0.85);
  // Front-left stile plump glossy heart charm (where middle shelf meets left cheek!)
  const leftHeartPt = iso(0.032, 0.495, 1.03);

  // Horizontal lying heart journal on lower-left shelf
  const jU0 = 0.105;
  const jU1 = 0.34;
  const jVBot = vLowerShelf;
  const jVTop = vLowerShelf - 0.074;
  const jD0 = 0.24;
  const jD1 = 0.91;
  const journalCenter = iso((jU0 + jU1) * 0.5, jVTop, (jD0 + jD1) * 0.5);

  // Leaning coral book on upper-right (leaning playfully leftward against Book 8)
  const leanVBot = vUpperShelf;
  const leanVTop = vUpperShelf - 0.275;
  const leanD0 = 0.24;
  const leanD1 = 0.89;
  const leanLeftCover = [
    iso(0.755, leanVTop, leanD0),
    iso(0.755, leanVTop, leanD1),
    iso(0.805, leanVBot, leanD1),
    iso(0.805, leanVBot, leanD0),
  ];
  const leanTopPages = [
    iso(0.755, leanVTop, leanD0),
    iso(0.812, leanVTop + 0.018, leanD0),
    iso(0.812, leanVTop + 0.018, leanD1),
    iso(0.755, leanVTop, leanD1),
  ];
  const leanFrontSpine = [
    iso(0.755, leanVTop, leanD1),
    iso(0.812, leanVTop + 0.018, leanD1),
    iso(0.862, leanVBot, leanD1),
    iso(0.805, leanVBot, leanD1),
  ];

  // Outer rounded-corner silhouette for soft ambient hover aura & hit area
  const hitPoly = [
    iso(-0.04, -0.24, 0.0),
    iso(1.04, -0.24, 0.5),
    iso(1.04, 1.02, 1.0),
    iso(-0.04, 1.02, 1.0),
  ];

  // Helper for a crisp storybook 4-point sparkle star
  const renderSparkle = (cx: number, cy: number, r: number, cls: string) => (
    <g
      transform={`translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`}
      className={animateAmbient ? cls : undefined}
      style={{ transformOrigin: 'center', transformBox: 'fill-box' }}
      pointerEvents="none"
    >
      <path
        d={`M 0,${-r} Q ${r * 0.18},${-r * 0.18} ${r * 0.78},0 Q ${r * 0.18},${r * 0.18} 0,${r} Q ${-r * 0.18},${r * 0.18} ${-r * 0.78},0 Q ${-r * 0.18},${-r * 0.18} 0,${-r} Z`}
        fill={goldLight}
        stroke={brassDark}
        strokeWidth="0.65"
        strokeLinejoin="round"
        opacity={showGlow ? 0.98 : 0.78}
      />
    </g>
  );

  // Helper for plump glossy 3D storybook heart charm
  const renderHeartCharm = (cx: number, cy: number, scale: number, testId?: string) => (
    <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale})`} data-testid={testId}>
      {/* Soft contact drop shadow */}
      <path
        d="M 0,6.8 C -5.8,2.6 -8.4,-1.8 -6.4,-5.4 C -4.6,-8.2 -1.2,-7.6 0,-4.4 C 1.2,-7.6 4.6,-8.2 6.4,-5.4 C 8.4,-1.8 5.8,2.6 0,6.8 Z"
        transform="translate(0.9, 1.3)"
        fill={shadowHex}
        opacity={shadowOp * 0.52}
      />
      {/* Plump blush gradient heart body */}
      <path
        d="M 0,6.8 C -5.8,2.6 -8.4,-1.8 -6.4,-5.4 C -4.6,-8.2 -1.2,-7.6 0,-4.4 C 1.2,-7.6 4.6,-8.2 6.4,-5.4 C 8.4,-1.8 5.8,2.6 0,6.8 Z"
        fill={`url(#${p}-heart-grad)`}
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      {/* Cute glossy specular highlight dot */}
      <ellipse
        cx="-2.8"
        cy="-3.5"
        rx="1.65"
        ry="1.05"
        transform="rotate(-24 -2.8 -3.5)"
        fill="#FFFFFF"
        opacity="0.72"
      />
    </g>
  );

  // Helper for lush organic heart-shaped pothos leaf with center vein
  const renderPothosLeaf = (
    cx: number,
    cy: number,
    rotDeg: number,
    scale: number,
    shade: 'light' | 'mid' | 'deep' = 'mid'
  ) => {
    const fill =
      shade === 'light'
        ? `url(#${p}-leaf-light)`
        : shade === 'deep'
          ? leafPlanes.sideShade
          : `url(#${p}-leaf-mid)`;
    return (
      <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${rotDeg}) scale(${scale})`}>
        <path
          d="M 0,6.5 C -4.6,3.2 -6.2,-1.6 -3.8,-4.5 C -2.2,-6.4 -0.4,-5.2 0,-3.2 C 0.4,-5.2 2.2,-6.4 3.8,-4.5 C 6.2,-1.6 4.6,3.2 0,6.5 Z"
          fill={fill}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* Delicate curved center vein */}
        <path
          d="M 0,-2.6 Q 0.4,1.2 0,4.8"
          fill="none"
          stroke={leafPlanes.deepShade}
          strokeWidth="0.85"
          strokeLinecap="round"
          opacity="0.75"
        />
      </g>
    );
  };

  return (
    <g>
      <defs>
        {/* Cabinet Wood Gradients */}
        <linearGradient id={`${p}-wood-top`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={woodPlanes.topFace} />
          <stop offset="55%" stopColor={woodPlanes.highlight} />
          <stop offset="100%" stopColor={woodPlanes.topFace} />
        </linearGradient>
        <linearGradient id={`${p}-wood-left`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={woodPlanes.topFace} />
          <stop offset="55%" stopColor={woodPlanes.midFace} />
          <stop offset="100%" stopColor={woodPlanes.sideShade} />
        </linearGradient>
        <linearGradient id={`${p}-wood-front`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={woodPlanes.midFace} />
          <stop offset="100%" stopColor={woodPlanes.sideShade} />
        </linearGradient>

        {/* Deep Interior Cubby Shadow (Top-Down Ambient Occlusion) */}
        <linearGradient id={`${p}-cubby-back`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={interiorBackTop} />
          <stop offset="38%" stopColor={interiorBackMid} />
          <stop offset="100%" stopColor={woodPlanes.deepShade} />
        </linearGradient>

        {/* Soft Hover Bloom Aura Behind Bookcase */}
        <radialGradient id={`${p}-hover-aura`} cx="52%" cy="48%" r="55%">
          <stop offset="0%" stopColor={theme.shadowsAndGlow.glowColor} stopOpacity="0.46" />
          <stop offset="62%" stopColor={theme.progressStarColor} stopOpacity="0.18" />
          <stop offset="100%" stopColor={theme.shadowsAndGlow.glowColor} stopOpacity="0" />
        </radialGradient>

        {/* Crystal Moon-Orb Lamp & Warm Interior Light Spill */}
        <radialGradient id={`${p}-orb-spill`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={goldLight} stopOpacity={showGlow ? 0.62 : 0.44} />
          <stop offset="48%" stopColor={goldCore} stopOpacity={showGlow ? 0.28 : 0.18} />
          <stop offset="100%" stopColor={goldCore} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${p}-orb-glass`} cx="36%" cy="34%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="28%" stopColor={goldLight} />
          <stop offset="72%" stopColor={goldCore} />
          <stop offset="100%" stopColor={goldWarm} />
        </radialGradient>

        {/* Sculptural Crescent Moon & Brass Pedestal */}
        <linearGradient id={`${p}-moon-grad`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FFFDF0" />
          <stop offset="40%" stopColor={goldLight} />
          <stop offset="82%" stopColor={goldCore} />
          <stop offset="100%" stopColor={goldWarm} />
        </linearGradient>
        <linearGradient id={`${p}-brass-grad`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={brassDark} />
          <stop offset="38%" stopColor={goldLight} />
          <stop offset="68%" stopColor={brassBase} />
          <stop offset="100%" stopColor={brassDark} />
        </linearGradient>

        {/* Blush Ceramic Planter & Pothos Foliage */}
        <linearGradient id={`${p}-pot-grad`} x1="15%" y1="15%" x2="88%" y2="88%">
          <stop offset="0%" stopColor={planterPlanes.specular} />
          <stop offset="48%" stopColor={planterPlanes.highlight} />
          <stop offset="100%" stopColor={planterPlanes.sideShade} />
        </linearGradient>
        <linearGradient id={`${p}-leaf-light`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={leafPlanes.specular} />
          <stop offset="55%" stopColor={leafPlanes.highlight} />
          <stop offset="100%" stopColor={leafPlanes.topFace} />
        </linearGradient>
        <linearGradient id={`${p}-leaf-mid`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={leafPlanes.highlight} />
          <stop offset="55%" stopColor={leafPlanes.midFace} />
          <stop offset="100%" stopColor={leafPlanes.sideShade} />
        </linearGradient>

        {/* Plump 3D Glossy Heart Charm */}
        <radialGradient id={`${p}-heart-grad`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={heartLight} />
          <stop offset="58%" stopColor={heartMid} />
          <stop offset="100%" stopColor={heartShade} />
        </radialGradient>

        {/* Clip Paths for Cubby Interior Light Spill & AO */}
        <clipPath id={`${p}-upper-cubby-clip`}>
          <polygon points={pts(upperCubbyClip)} />
        </clipPath>
        <clipPath id={`${p}-lower-cubby-clip`}>
          <polygon points={pts(lowerCubbyClip)} />
        </clipPath>
      </defs>

      <g
        data-testid="interactive-bookcase"
        role={interactive ? 'button' : undefined}
        aria-label={interactive ? 'Open Music Library' : undefined}
        style={{ cursor: interactive ? 'pointer' : 'default' }}
        onPointerEnter={() => interactive && setHoverState(true)}
        onPointerLeave={() => setHoverState(false)}
        onClick={(e) => {
          if (!interactive || !onOpenLibrary) return;
          e.stopPropagation();
          onOpenLibrary();
        }}
      >
        {/* Solid transparent hit polygon spanning cabinet + top crown props */}
        <polygon points={pts(hitPoly)} fill="transparent" />

        {/* Soft Ambient Wall Contact Shadow Behind & Below Cabinet */}
        <polygon
          points={pts([
            iso(-0.02, 0.04, 0.0),
            iso(1.03, 0.04, 0.0),
            iso(1.03, 1.04, 0.92),
            iso(-0.02, 1.04, 0.92),
          ])}
          fill={shadowHex}
          opacity={shadowOp * 0.36}
        />

        {/* Soft Radial Hover Glow Bloom (Replaces old harsh wireframe box!) */}
        {showGlow && (
          <ellipse
            cx="63"
            cy="138"
            rx="42"
            ry="66"
            fill={`url(#${p}-hover-aura)`}
            pointerEvents="none"
          />
        )}

        {/* ============================================================
            1. RECESSED INTERIOR CUBBY BACK WALLS (With Deep Top AO Shading)
           ============================================================ */}
        {/* Upper Cubby Back Wall */}
        <polygon
          points={pts([
            iso(0.06, 0.055, 0.04),
            iso(0.94, 0.055, 0.04),
            iso(0.94, vUpperShelf + 0.01, 0.04),
            iso(0.06, vUpperShelf + 0.01, 0.04),
          ])}
          fill={`url(#${p}-cubby-back)`}
        />
        {/* Lower Cubby Back Wall */}
        <polygon
          points={pts([
            iso(0.06, 0.515, 0.04),
            iso(0.94, 0.515, 0.04),
            iso(0.94, vLowerShelf + 0.01, 0.04),
            iso(0.06, vLowerShelf + 0.01, 0.04),
          ])}
          fill={`url(#${p}-cubby-back)`}
        />
        {/* Subtle Inner Right Cheek Wall Visible Inside Both Cubbies */}
        <polygon
          points={pts([
            iso(0.935, 0.06, 0.04),
            iso(0.935, 0.06, 0.96),
            iso(0.935, vLowerShelf, 0.96),
            iso(0.935, vLowerShelf, 0.04),
          ])}
          fill={woodPlanes.sideShade}
          opacity="0.88"
        />

        {/* ============================================================
            2. MIDDLE SHELF & BOTTOM SHELF PLANKS
           ============================================================ */}
        {/* Middle Shelf Top Deck */}
        <polygon
          points={pts([
            iso(0.06, vUpperShelf, 0.04),
            iso(0.94, vUpperShelf, 0.04),
            iso(0.94, vUpperShelf, 0.96),
            iso(0.06, vUpperShelf, 0.96),
          ])}
          fill={`url(#${p}-wood-top)`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.05"
          strokeLinejoin="round"
        />
        {/* Middle Shelf Cast Under-Shadow on Lower Cubby Back Wall */}
        <polygon
          points={pts([
            iso(0.06, 0.525, 0.04),
            iso(0.94, 0.525, 0.04),
            iso(0.94, 0.595, 0.04),
            iso(0.06, 0.595, 0.04),
          ])}
          fill={shadowHex}
          opacity={shadowOp * 0.42}
        />
        {/* Middle Shelf Front Thickness Lip */}
        <polygon
          points={pts([
            iso(0.06, vUpperShelf, 0.96),
            iso(0.94, vUpperShelf, 0.96),
            iso(0.94, 0.525, 0.96),
            iso(0.06, 0.525, 0.96),
          ])}
          fill={`url(#${p}-wood-front)`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        {/* Bottom Shelf Top Deck */}
        <polygon
          points={pts([
            iso(0.06, vLowerShelf, 0.04),
            iso(0.94, vLowerShelf, 0.04),
            iso(0.94, vLowerShelf, 0.96),
            iso(0.06, vLowerShelf, 0.96),
          ])}
          fill={`url(#${p}-wood-top)`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.05"
          strokeLinejoin="round"
        />

        {/* ============================================================
            3. UPPER SHELF CONTENTS (8 Standing Books + Leaning Coral Book + Heart!)
               Painted RIGHT -> LEFT for 100% mathematically true 3D overlap!
           ============================================================ */}
        <g data-testid="bookcase-upper-books">
          {/* Tucked Glossy Heart Charm in Upper-Right Nook */}
          {renderHeartCharm(upperHeartPt.x, upperHeartPt.y, 0.42)}

          {/* Book 9: Playful Leaning Coral-Blush Book on Far Right */}
          <g data-book-id="b9-leaning">
            <polygon
              points={pts([
                iso(0.79, leanVBot + 0.002, leanD0),
                iso(0.87, leanVBot + 0.002, leanD0),
                iso(0.875, leanVBot + 0.005, leanD1 + 0.05),
                iso(0.79, leanVBot + 0.005, leanD1 + 0.05),
              ])}
              fill={shadowHex}
              opacity={shadowOp * 0.4}
            />
            <polygon
              points={pts(leanLeftCover)}
              fill={coralPlanes.sideShade}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="0.92"
              strokeLinejoin="round"
            />
            <polygon
              points={pts(leanTopPages)}
              fill={pageCream}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="0.85"
              strokeLinejoin="round"
            />
            <polygon
              points={pts(leanFrontSpine)}
              fill={coralPlanes.highlight}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
          </g>

          {/* Books 8 -> 1 (Right-to-Left 3D Paint Order!) */}
          {[...upperBooksLeftToRight]
            .reverse()
            .map((book) => renderStandingBook(book, vUpperShelf))}
        </g>

        {/* ============================================================
            4. LOWER SHELF CONTENTS (Orb Light Spill + Crystal Orb Lamp +
               Twin Chunky Standing Books + Plump Horizontal Heart Journal!)
           ============================================================ */}
        {/* Warm Clipped Ambient Light Spill Radiating from Crystal Orb Across Lower Cubby */}
        <g clipPath={`url(#${p}-lower-cubby-clip)`} pointerEvents="none">
          <circle
            cx={orbShelfPt.x.toFixed(2)}
            cy={(orbShelfPt.y - 8.5).toFixed(2)}
            r={showGlow ? 27 : 23}
            fill={`url(#${p}-orb-spill)`}
            className={animateAmbient ? 'cupid-orb-pulse' : undefined}
          />
        </g>

        {/* Luminous Crystal Moon-Orb Lamp on Sculpted Brass Pedestal (Lower-Right) */}
        <g
          data-testid="bookcase-crystal-orb"
          transform={`translate(${orbShelfPt.x.toFixed(2)}, ${orbShelfPt.y.toFixed(2)})`}
        >
          {/* Grounded Contact Shadow on Wooden Shelf */}
          <ellipse
            cx="0"
            cy="0.8"
            rx="6.2"
            ry="2.2"
            fill={shadowHex}
            opacity={shadowOp * 0.52}
          />
          {/* Sculpted Two-Tier Rounded Brass Pedestal */}
          <ellipse
            cx="0"
            cy="-0.5"
            rx="5.4"
            ry="2.0"
            fill={`url(#${p}-brass-grad)`}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.95"
          />
          <path
            d="M -4.2,-1.1 L -3.5,-3.6 L 3.5,-3.6 L 4.2,-1.1 Z"
            fill={`url(#${p}-brass-grad)`}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <ellipse
            cx="0"
            cy="-3.7"
            rx="3.7"
            ry="1.25"
            fill={goldCore}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.85"
          />
          {/* Outer Soft Radiant Glow Halo */}
          <circle
            cx="0"
            cy="-10.2"
            r={showGlow ? 11.4 : 9.4}
            fill={`url(#${p}-orb-spill)`}
            className={animateAmbient ? 'cupid-orb-pulse' : undefined}
            pointerEvents="none"
          />
          {/* Translucent Luminous Crystal Moon-Orb Sphere */}
          <circle
            cx="0"
            cy="-10.0"
            r="6.5"
            fill={`url(#${p}-orb-glass)`}
            stroke={outline}
            strokeOpacity={outlineOp * 0.92}
            strokeWidth="1.05"
          />
          {/* Crisp Glass Specular Glints */}
          <circle cx="-2.1" cy="-12.2" r="1.6" fill="#FFFFFF" opacity="0.88" />
          <circle cx="0.6" cy="-9.6" r="1.15" fill="#FFFFFF" opacity="0.52" />
        </g>

        {/* Twin Chunky Standing Books in Center of Lower Shelf (Right -> Left) */}
        {[...lowerBooksLeftToRight]
          .reverse()
          .map((book) => renderStandingBook(book, vLowerShelf))}

        {/* Plump Horizontal Lying Heart Journal on Lower-Left Shelf */}
        <g data-testid="bookcase-heart-journal">
          {/* Contact Shadow */}
          <polygon
            points={pts([
              iso(jU0 - 0.01, jVBot + 0.004, jD0),
              iso(jU1 + 0.015, jVBot + 0.004, jD0),
              iso(jU1 + 0.015, jVBot + 0.008, jD1 + 0.06),
              iso(jU0 - 0.01, jVBot + 0.008, jD1 + 0.06),
            ])}
            fill={shadowHex}
            opacity={shadowOp * 0.48}
          />
          {/* Left Front Spine Edge (Rounded Rose Hardcover Spine) */}
          <polygon
            points={pts([
              iso(jU0, jVTop, jD0),
              iso(jU0, jVTop, jD1),
              iso(jU0, jVBot, jD1),
              iso(jU0, jVBot, jD0),
            ])}
            fill={accentPlanes.sideShade}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          {/* Front-Right Cream Stacked Gilt Page Block */}
          <polygon
            points={pts([
              iso(jU0, jVTop, jD1),
              iso(jU1, jVTop, jD1),
              iso(jU1, jVBot, jD1),
              iso(jU0, jVBot, jD1),
            ])}
            fill={pageCream}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.92"
            strokeLinejoin="round"
          />
          {/* Fine Horizontal Page-Stack Lines */}
          <line
            x1={iso(jU0 + 0.01, jVTop + 0.025, jD1).x.toFixed(2)}
            y1={iso(jU0 + 0.01, jVTop + 0.025, jD1).y.toFixed(2)}
            x2={iso(jU1 - 0.01, jVTop + 0.025, jD1).x.toFixed(2)}
            y2={iso(jU1 - 0.01, jVTop + 0.025, jD1).y.toFixed(2)}
            stroke={pageCreamShade}
            strokeWidth="0.65"
          />
          <line
            x1={iso(jU0 + 0.01, jVTop + 0.048, jD1).x.toFixed(2)}
            y1={iso(jU0 + 0.01, jVTop + 0.048, jD1).y.toFixed(2)}
            x2={iso(jU1 - 0.01, jVTop + 0.048, jD1).x.toFixed(2)}
            y2={iso(jU1 - 0.01, jVTop + 0.048, jD1).y.toFixed(2)}
            stroke={pageCreamShade}
            strokeWidth="0.65"
          />
          {/* Top Hardcover Face */}
          <polygon
            points={pts([
              iso(jU0, jVTop, jD0),
              iso(jU1, jVTop, jD0),
              iso(jU1, jVTop, jD1),
              iso(jU0, jVTop, jD1),
            ])}
            fill={accentPlanes.highlight}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.98"
            strokeLinejoin="round"
          />
          {/* Inner Delicate Gold Border Trim on Journal Cover */}
          <polygon
            points={pts([
              iso(jU0 + 0.03, jVTop, jD0 + 0.10),
              iso(jU1 - 0.03, jVTop, jD0 + 0.10),
              iso(jU1 - 0.03, jVTop, jD1 - 0.10),
              iso(jU0 + 0.03, jVTop, jD1 - 0.10),
            ])}
            fill="none"
            stroke={foilGold}
            strokeWidth="0.65"
            opacity="0.72"
          />
          {/* Debossed Cream-Outlined Heart Emblem Centered on Journal Cover */}
          <g
            transform={`translate(${journalCenter.x.toFixed(2)}, ${journalCenter.y.toFixed(2)}) rotate(-31) scale(0.36, 0.25)`}
          >
            <path
              d="M 0,6.2 C -5.2,2.2 -7.6,-1.6 -5.6,-4.8 C -4,-7.2 -1,-6.6 0,-3.8 C 1,-6.6 4,-7.2 5.6,-4.8 C 7.6,-1.6 5.2,2.2 0,6.2 Z"
              fill="none"
              stroke={pageCream}
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* ============================================================
            5. CHUNKY ROUNDED-BEVEL 3D WOODEN BOOKCASE OUTER FRAME
           ============================================================ */}
        {/* Recessed Accent Bottom Plinth Apron Strip (Inspo's Mauve/Plum Base Trim!) */}
        <polygon
          points={pts([
            iso(0.06, 0.942, 0.78),
            iso(0.955, 0.942, 0.78),
            iso(0.955, 1.0, 0.78),
            iso(0.06, 1.0, 0.78),
          ])}
          fill={plinthAccent}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* Bottom Shelf Front Apron Lip */}
        <polygon
          points={pts([
            iso(0.06, vLowerShelf, 0.98),
            iso(0.96, vLowerShelf, 0.98),
            iso(0.96, 0.948, 0.98),
            iso(0.06, 0.948, 0.98),
          ])}
          fill={`url(#${p}-wood-front)`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        {/* Right Vertical Frame Stile */}
        <polygon
          points={pts([
            iso(0.938, 0.052, 0.98),
            iso(1.0, 0.015, 0.98),
            iso(1.0, 0.965, 0.98),
            iso(0.938, 0.948, 0.98),
          ])}
          fill={woodPlanes.sideShade}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Left Broad Wooden Side Cheek Panel */}
        <polygon
          points={pts([
            iso(0.0, 0.0, 0.0),
            iso(0.0, 0.0, 0.98),
            iso(0.0, 1.0, 0.98),
            iso(0.0, 1.0, 0.0),
          ])}
          fill={`url(#${p}-wood-left)`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* Subtle Vertical Woodgrain Lines Along Left Cheek */}
        <line
          x1={iso(0.0, 0.14, 0.34).x.toFixed(1)}
          y1={iso(0.0, 0.14, 0.34).y.toFixed(1)}
          x2={iso(0.0, 0.86, 0.34).x.toFixed(1)}
          y2={iso(0.0, 0.86, 0.34).y.toFixed(1)}
          stroke={woodPlanes.deepShade}
          strokeWidth="0.7"
          strokeLinecap="round"
          opacity="0.34"
        />
        <line
          x1={iso(0.0, 0.22, 0.68).x.toFixed(1)}
          y1={iso(0.0, 0.22, 0.68).y.toFixed(1)}
          x2={iso(0.0, 0.92, 0.68).x.toFixed(1)}
          y2={iso(0.0, 0.92, 0.68).y.toFixed(1)}
          stroke={woodPlanes.highlight}
          strokeWidth="0.7"
          strokeLinecap="round"
          opacity="0.24"
        />
        {/* Left Vertical Front Stile Face */}
        <polygon
          points={pts([
            iso(0.0, 0.0, 0.98),
            iso(0.068, 0.04, 0.98),
            iso(0.068, 0.99, 0.98),
            iso(0.0, 1.0, 0.98),
          ])}
          fill={woodPlanes.midFace}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        {/* Top Crown Front Bevel Lip */}
        <polygon
          points={pts([
            iso(0.0, 0.0, 0.98),
            iso(1.0, 0.0, 0.98),
            iso(1.0, 0.058, 0.98),
            iso(0.0, 0.058, 0.98),
          ])}
          fill={`url(#${p}-wood-front)`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        {/* Top Crown Roof Plank (Warm Lit Surface + Diagonal Woodgrain) */}
        <polygon
          points={pts([
            iso(0.0, 0.0, 0.0),
            iso(1.0, 0.0, 0.0),
            iso(1.0, 0.0, 0.98),
            iso(0.0, 0.0, 0.98),
          ])}
          fill={`url(#${p}-wood-top)`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* Subtle Woodgrain & Front Specular Edge Highlight on Top Crown */}
        <line
          x1={iso(0.08, 0.0, 0.44).x.toFixed(1)}
          y1={iso(0.08, 0.0, 0.44).y.toFixed(1)}
          x2={iso(0.92, 0.0, 0.44).x.toFixed(1)}
          y2={iso(0.92, 0.0, 0.44).y.toFixed(1)}
          stroke={woodPlanes.sideShade}
          strokeWidth="0.7"
          strokeLinecap="round"
          opacity="0.34"
        />
        <line
          x1={iso(0.04, 0.0, 0.94).x.toFixed(1)}
          y1={iso(0.04, 0.0, 0.94).y.toFixed(1)}
          x2={iso(0.96, 0.0, 0.94).x.toFixed(1)}
          y2={iso(0.96, 0.0, 0.94).y.toFixed(1)}
          stroke={woodPlanes.specular}
          strokeWidth="1.1"
          strokeLinecap="round"
          opacity="0.62"
        />

        {/* Signature Plump 3D Glossy Heart Charm on Front-Left Frame Stile! */}
        {renderHeartCharm(leftHeartPt.x, leftHeartPt.y, 0.56, 'bookcase-left-heart')}

        {/* ============================================================
            6. TOP CROWN PROPS: HEART CERAMIC POTHOS PLANTER & CRESCENT MOON
           ============================================================ */}
        {/* Lush Heart-Leaf Pothos in Blush Heart Ceramic Planter (Top-Left) */}
        <g data-testid="bookcase-pothos-planter">
          {/* Soft Contact Shadow on Top Wood Crown */}
          <ellipse
            cx={planterBasePt.x.toFixed(2)}
            cy={(planterBasePt.y + 0.6).toFixed(2)}
            rx="6.6"
            ry="2.5"
            transform={`rotate(-31 ${planterBasePt.x.toFixed(2)} ${(planterBasePt.y + 0.6).toFixed(2)})`}
            fill={shadowHex}
            opacity={shadowOp * 0.46}
          />

          {/* Soft Vine Shadow Falling Down Left Cheek */}
          <path
            d="M 48,108 Q 40,117 42,130 Q 43,140 39,150"
            fill="none"
            stroke={shadowHex}
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity={shadowOp * 0.28}
          />

          {/* Plump Rounded Ceramic Planter Body */}
          <g transform={`translate(${planterBasePt.x.toFixed(2)}, ${planterBasePt.y.toFixed(2)})`}>
            {/* Back Leaf Depth Layer Behind Pot */}
            {renderPothosLeaf(-4.5, -12.5, -36, 0.72, 'deep')}
            {renderPothosLeaf(4.2, -13.0, 32, 0.75, 'deep')}
            {renderPothosLeaf(7.8, -8.8, 56, 0.68, 'deep')}

            {/* Rounded Blush-Cream Ceramic Belly */}
            <path
              d="M -6.4,-8.2 C -6.6,-2.0 -5.0,1.9 0,2.0 C 5.0,1.9 6.6,-2.0 6.4,-8.2 Z"
              fill={`url(#${p}-pot-grad)`}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            {/* Top Rim + Cozy Dark Soil Oval */}
            <ellipse
              cx="0"
              cy="-8.1"
              rx="6.6"
              ry="2.0"
              fill={woodPlanes.deepShade}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.15"
            />
            {/* Cute Hand-Drawn Outline Heart on Front of Planter! */}
            <path
              d="M 0,-0.8 C -2.4,-2.5 -3.6,-4.2 -2.6,-5.4 C -1.8,-6.3 -0.4,-6.0 0,-4.8 C 0.4,-6.0 1.8,-6.3 2.6,-5.4 C 3.6,-4.2 2.4,-2.5 0,-0.8 Z"
              fill="none"
              stroke={accentPlanes.sideShade}
              strokeWidth="1.15"
              strokeLinejoin="round"
            />

            {/* Lush Overlapping Pothos Crown Leaves (Framed Above Pot Heart) */}
            {renderPothosLeaf(-8.0, -10.8, -58, 0.76, 'mid')}
            {renderPothosLeaf(-1.5, -16.0, -14, 0.88, 'light')}
            {renderPothosLeaf(3.4, -12.2, 22, 0.80, 'light')}
            {renderPothosLeaf(-6.6, -8.4, -46, 0.68, 'light')}
            {renderPothosLeaf(7.4, -7.0, 68, 0.66, 'mid')}
          </g>
        </g>

        {/* Sculptural Golden Crescent Moon Figurine on Brass Pedestal (Top-Right) */}
        <g
          data-testid="bookcase-crescent-moon"
          transform={`translate(${moonBasePt.x.toFixed(2)}, ${moonBasePt.y.toFixed(2)})`}
        >
          {/* Soft Ambient Golden Glow Behind Crescent */}
          <circle
            cx="0.5"
            cy="-11.5"
            r={showGlow ? 12.8 : 9.8}
            fill={`url(#${p}-orb-spill)`}
            pointerEvents="none"
          />
          {/* Contact Shadow on Wood Crown */}
          <ellipse
            cx="0"
            cy="0.6"
            rx="6.2"
            ry="2.2"
            transform="rotate(-31 0 0.6)"
            fill={shadowHex}
            opacity={shadowOp * 0.46}
          />
          {/* Sculpted Rounded Two-Tier Brass Pedestal */}
          <ellipse
            cx="0"
            cy="-0.3"
            rx="5.4"
            ry="2.0"
            fill={`url(#${p}-brass-grad)`}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.05"
          />
          <path
            d="M -4.2,-0.9 L -3.3,-3.4 L 3.3,-3.4 L 4.2,-0.9 Z"
            fill={`url(#${p}-brass-grad)`}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          <ellipse
            cx="0"
            cy="-3.5"
            rx="3.5"
            ry="1.2"
            fill={goldLight}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="0.9"
          />
          {/* Plump Sculptural 3D Crescent Moon Tilted Cheerfully Up-Right */}
          <path
            d="M 1.2,-19.2 C -4.6,-19.0 -8.2,-14.0 -7.2,-8.6 C -6.3,-3.8 -1.2,-1.6 3.5,-3.2 C 6.6,-4.3 8.4,-7.0 8.5,-9.8 C 6.1,-7.6 2.2,-7.6 -0.2,-9.9 C -2.6,-12.2 -2.4,-16.4 1.2,-19.2 Z"
            fill={`url(#${p}-moon-grad)`}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {/* Inner Crescent Specular Highlight Rim */}
          <path
            d="M -4.8,-14.6 C -5.8,-11.5 -4.4,-7.2 -0.6,-5.8"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      </g>

      {/* ============================================================
          7. NON-INTERACTIVE ANIMATED OVERLAYS (Cascading Vine & Sparkles)
             Rendered as a sibling <g pointerEvents="none"> so the interactive
             bookcase hit target's bounding box stays 100% rock-solid stable!
         ============================================================ */}
      <g pointerEvents="none">
        {/* Cascading Heart-Leaf Trailing Vine Draping Down the Left Side Cheek! */}
        <g
          className={animateAmbient ? 'cupid-vine-sway' : undefined}
          style={{ transformOrigin: '48px 104px' }}
        >
          {/* Graceful Curved Vine Stem */}
          <path
            d="M 50,101 C 44,104 39,112 41,122 C 42.5,131 39.5,140 37.5,148"
            fill="none"
            stroke={leafPlanes.deepShade}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* 6 Graduated Cascading Heart-Shaped Leaves Along Left Cheek */}
          {renderPothosLeaf(44.2, 107.0, 26, 0.70, 'light')}
          {renderPothosLeaf(39.4, 114.6, -24, 0.76, 'mid')}
          {renderPothosLeaf(43.2, 121.8, 22, 0.66, 'light')}
          {renderPothosLeaf(38.0, 130.8, -14, 0.74, 'light')}
          {renderPothosLeaf(40.6, 139.6, 18, 0.62, 'mid')}
          {renderPothosLeaf(38.2, 146.6, -18, 0.48, 'light')}
        </g>

        {/* Delicate Storybook 4-Point Golden Sparkles */}
        {renderSparkle(36.5, 92.5, 3.2, 'cupid-bc-sparkle-a')}
        {renderSparkle(87.8, 76.5, 3.6, 'cupid-bc-sparkle-b')}
        {renderSparkle(32.0, 165.0, 2.7, 'cupid-bc-sparkle-b')}
        {renderSparkle(91.5, 140.0, 2.9, 'cupid-bc-sparkle-a')}
      </g>

      {/* Fallback Inline Non-Occluding Speech-Bubble Tooltip (when rendered standalone) */}
      {renderInlineTooltip && showGlow && (
        <BookcaseHoverTooltip theme={theme} outline={outline} shadowHex={shadowHex} />
      )}
    </g>
  );
};

/**
 * Compact 2-line speech-bubble tooltip positioned cleanly to the right of the
 * bookcase crown (`x = 96..172, y = 84..113`), pointing left toward the bookcase so it
 * NEVER overlaps the potted pothos, crescent moon, books, window (`x >= 174`),
 * or music player (`y >= 174`). Exported so `RoomDiorama` can lift it into the top
 * overlay layer above any optional gallery wall art.
 */
export const BookcaseHoverTooltip: React.FC<{
  theme: ThemePalette;
  outline: string;
  shadowHex: string;
}> = ({ theme, outline, shadowHex }) => {
  const pillText = ensureContrastText(theme.primaryText, theme.widgetBackground.primary);
  return (
    <g transform="translate(96, 84)" pointerEvents="none" data-testid="bookcase-tooltip">
      {/* Drop Shadow */}
      <rect x="0" y="1.8" width="76" height="29" rx="6.5" fill={shadowHex} opacity="0.34" />
      {/* Speech Bubble Pill + Left Pointer Nib */}
      <path
        d="M 6.5,0 L 69.5,0 Q 76,0 76,6.5 L 76,22.5 Q 76,29 69.5,29 L 6.5,29 Q 0,29 0,22.5 L 0,17.2 L -4.4,14.2 L 0,11.2 L 0,6.5 Q 0,0 6.5,0 Z"
        fill={theme.widgetBackground.primary}
        fillOpacity="0.96"
        stroke={theme.progressStarColor}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M 6.5,0 L 69.5,0 Q 76,0 76,6.5 L 76,22.5 Q 76,29 69.5,29 L 6.5,29 Q 0,29 0,22.5 L 0,17.2 L -4.4,14.2 L 0,11.2 L 0,6.5 Q 0,0 6.5,0 Z"
        fill="none"
        stroke={outline}
        strokeOpacity="0.45"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <text
        x="38"
        y="12.2"
        textAnchor="middle"
        fontFamily="var(--cupid-font-family)"
        fontSize="9.4"
        fontWeight="700"
        fill={pillText}
      >
        <tspan x="38" dy="0">
          ♥ Open{' '}
        </tspan>
        <tspan x="38" dy="11.2">
          Music Library
        </tspan>
      </text>
    </g>
  );
};
