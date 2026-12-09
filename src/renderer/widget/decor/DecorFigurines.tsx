import React from 'react';
import { DecorSubRendererProps } from './DecorPlants';
import { getFigurineLayoutMeta } from './figurineAssets';

/**
 * Renders all 16 studio-illustrated `512x512` Porter-Duff decontaminated RGBA PNG figurines
 * with base-anchored grounded motion (zero tabletop floating!), 60 FPS swirling Snow Globe snow,
 * warm flickering Skeleton lantern glow, rhythmic Mini Robot antenna pulse, Crystal Dragon glints,
 * and Angel halo shimmer.
 */
export const DecorFigurines: React.FC<DecorSubRendererProps> = ({
  id,
  idPrefix = 'fg',
  renderContext = 'desk',
  theme,
  phase,
  isPlaying,
  reducedEffects,
}) => {
  const themeOutline = theme.bordersAndOutlines;
  const isCard = renderContext === 'card';
  const activeAnim = !reducedEffects && !isCard;
  const speed = isPlaying ? 1 : 0.45;
  const amp = isPlaying ? 1 : 0.45;

  // =========================================================================
  // 16 STUDIO-ILLUSTRATED FIGURINES (`512x512` ZERO-HALO RGBA PNGs)
  // =========================================================================
  const meta = getFigurineLayoutMeta(id);
  const roomBrightness = isCard ? 1 : Math.max(0.89, 1 - 0.16);
  const roomFilter = isCard
    ? undefined
    : `brightness(${roomBrightness.toFixed(3)}) contrast(1.03) saturate(1.03)`;

  const size = meta.boxSize;
  const half = size / 2;
  const baseY = 11; // Exact tabletop / card resting baseline
  const imgX = -half;
  const imgY = baseY - size;

  // Base-anchored subtle motion — pedestals, clouds, and display stands stay firmly grounded!
  let motionTransform: string | undefined;
  if (activeAnim) {
    if (meta.motion === 'wave-bob') {
      const tilt = Math.sin(phase * 0.9 * speed) * 1.45 * amp;
      const sy = 1 + Math.sin(phase * 1.3 * speed) * 0.012 * amp;
      motionTransform = `translate(0, ${baseY}) rotate(${tilt.toFixed(2)}) scale(1, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
    } else if (meta.motion === 'celestial') {
      const sy = 1 + Math.sin(phase * 1.15 * speed) * 0.016 * amp;
      const tilt = Math.sin(phase * 0.7 * speed) * 0.85 * amp;
      motionTransform = `translate(0, ${baseY}) rotate(${tilt.toFixed(2)}) scale(1, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
    } else if (meta.motion === 'plush-breath') {
      const sy = 1 + Math.sin(phase * 1.2 * speed) * 0.014 * amp;
      const sx = 1 - Math.sin(phase * 1.2 * speed) * 0.008 * amp;
      motionTransform = `translate(0, ${baseY}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
    } else {
      // Sculpted statues & snow globe stay rock-solid (tiny subtle musical shimmer breath when playing)
      if (isPlaying) {
        const sy = 1 + Math.sin(phase * 0.85) * 0.006;
        motionTransform = `translate(0, ${baseY}) scale(1, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
      }
    }
  }

  const snowClipId = `${idPrefix}-snowglobe-clip`;
  const lanternGradId = `${idPrefix}-lantern-glow`;

  return (
    <g data-testid={`figurine-illustrated-${id}`}>
      <g transform={motionTransform}>
        {/* High-Resolution 512x512 Porter-Duff Decontaminated Studio Figurine */}
        <image
          href={meta.src}
          x={imgX}
          y={imgY}
          width={size}
          height={size}
          preserveAspectRatio="xMidYMax meet"
          style={{ filter: roomFilter, imageRendering: 'auto' }}
        />

        {/* 1. 60 FPS GPU-Animated Swirling Snowfall strictly clipped inside Snow Globe Glass Dome */}
        {!reducedEffects && !isCard && meta.ambientOverlay === 'snow' && (
          <g data-testid="animated-snow-globe-overlay" pointerEvents="none">
            <defs>
              <clipPath id={snowClipId}>
                {/* Exact measured glass sphere dome center (0, -39.5, r = 25.5) */}
                <circle cx="0" cy="-39.5" r="25.5" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${snowClipId})`} fill="#FFFFFF">
              <g className="cupid-snow-a">
                <circle cx="-11" cy="-61" r="1.45" />
                <circle cx="7" cy="-54" r="1.15" />
                <circle cx="-2" cy="-48" r="1.35" />
              </g>
              <g className="cupid-snow-b">
                <circle cx="12" cy="-60" r="1.3" />
                <circle cx="-7" cy="-55" r="1.1" />
                <circle cx="4" cy="-50" r="1.4" />
              </g>
              <g className="cupid-snow-c">
                <circle cx="-16" cy="-57" r="1.1" />
                <circle cx="15" cy="-53" r="1.2" />
              </g>
            </g>
            {/* Delicate curved glass glare aligned to dome (0, -39.5) */}
            <path
              d="M -18,-50 A 21.5,21.5 0 0,1 -5,-60"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.1"
              strokeLinecap="round"
              opacity="0.34"
            />
          </g>
        )}

        {/* 2. Warm Flickering Golden Lantern Aura Shape-Matched to Skeleton's Lantern Glass */}
        {!reducedEffects && !isCard && meta.ambientOverlay === 'lantern' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lanternGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFEC94" stopOpacity="0.78" />
                <stop offset="52%" stopColor="#FFB84D" stopOpacity="0.30" />
                <stop offset="100%" stopColor="#FFB84D" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g className="cupid-lantern-glow" style={{ transformOrigin: '26.5px -20px' }}>
              <ellipse cx="26.5" cy="-20" rx="11.5" ry="13.5" fill={`url(#${lanternGradId})`} />
            </g>
          </g>
        )}

        {/* 3. Faceted Amethyst Crystal Glints Aligned Dead-On Crystal Dragon's Crystal Spires */}
        {!reducedEffects && !isCard && meta.ambientOverlay === 'crystals' && (
          <g pointerEvents="none">
            <path
              d="M -17.5,-17.1 L -16.4,-14.6 L -13.9,-13.5 L -16.4,-12.4 L -17.5,-9.9 L -18.6,-12.4 L -21.1,-13.5 L -18.6,-14.6 Z"
              fill="#FFF3B0"
              opacity={(0.4 + Math.abs(Math.sin(phase * 1.5)) * 0.6).toFixed(2)}
            />
            <path
              d="M 16.5,-13.1 L 17.3,-11.3 L 19.1,-10.5 L 17.3,-9.7 L 16.5,-7.9 L 15.7,-9.7 L 13.9,-10.5 L 15.7,-11.3 Z"
              fill="#FFFFFF"
              opacity={(0.35 + Math.abs(Math.cos(phase * 1.35)) * 0.6).toFixed(2)}
            />
          </g>
        )}

        {/* 4. Soft Oval Golden Halo Glow + Rim Sparkle Aligned Dead-On Angel's Halo (-1.5, -63.5) */}
        {!reducedEffects && !isCard && meta.ambientOverlay === 'halo' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lanternGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF6B8" stopOpacity="0.68" />
                <stop offset="55%" stopColor="#FFD966" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#FFD966" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse
              cx="-1.5"
              cy="-63.5"
              rx="13.5"
              ry="5.5"
              fill={`url(#${lanternGradId})`}
              opacity={(0.55 + Math.abs(Math.sin(phase * 1.3)) * 0.45).toFixed(2)}
            />
            <path
              d="M 6.5,-66.3 L 7.4,-64.4 L 9.3,-63.5 L 7.4,-62.6 L 6.5,-60.7 L 5.6,-62.6 L 3.7,-63.5 L 5.6,-64.4 Z"
              fill="#FFF9D6"
              opacity={(0.45 + Math.abs(Math.sin(phase * 1.5)) * 0.55).toFixed(2)}
            />
          </g>
        )}

        {/* 5. Soft Feathered Antenna Bulb Glow + Subtle CRT Face Shimmer for Miniature Robot */}
        {!reducedEffects && !isCard && meta.ambientOverlay === 'robot-glow' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lanternGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF3B8" stopOpacity="0.82" />
                <stop offset="52%" stopColor="#FFA8B8" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#FFA8B8" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle
              cx="3.0"
              cy="-64.0"
              r="6.2"
              fill={`url(#${lanternGradId})`}
              opacity={(0.4 + Math.abs(Math.sin(phase * (isPlaying ? 2.4 : 1.0))) * 0.58).toFixed(2)}
            />
            <rect
              x="-13"
              y="-48"
              width="23"
              height="16"
              rx="3"
              fill="#FFE49E"
              opacity={(0.05 + Math.abs(Math.sin(phase * (isPlaying ? 2.2 : 0.9))) * 0.1).toFixed(2)}
            />
          </g>
        )}

        {/* Cozy 4-Point Sparkles strictly inside Room Customizer Catalog Cards */}
        {isCard && (
          <g pointerEvents="none" fill="#FFE082" stroke={themeOutline} strokeWidth="0.55">
            <path d="M -30,-48 L -28.6,-44.4 L -25,-43 L -28.6,-41.6 L -30,-38 L -31.4,-41.6 L -35,-43 L -31.4,-44.4 Z" />
            <path
              d="M 29,-34 L 30.2,-31 L 33.2,-29.8 L 30.2,-28.6 L 29,-25.6 L 27.8,-28.6 L 24.8,-29.8 L 27.8,-31 Z"
              opacity="0.92"
            />
            <circle cx="26" cy="-54" r="1.4" fill="#FFE8A3" stroke="none" opacity="0.85" />
          </g>
        )}
      </g>
    </g>
  );
};
