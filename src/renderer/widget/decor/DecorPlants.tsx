import React from 'react';
import { RoomDecorId, SceneryColors, ThemePalette } from '../../../shared/types';
import { getPlantLayoutMeta } from './plantAssets';

export type DecorRenderContext = 'desk' | 'windowsill' | 'card';

export interface DecorSubRendererProps {
  id: RoomDecorId;
  idPrefix?: string;
  renderContext?: DecorRenderContext;
  theme: ThemePalette;
  scenery: SceneryColors;
  envLightColor: string;
  envStrength: number;
  phase: number; // Continuous radians for smooth animation
  isPlaying: boolean;
  reducedEffects: boolean;
}

/**
 * Renders all 15 studio-illustrated Plants (`512x512` Porter-Duff decontaminated RGBA PNGs)
 * with baseline grounding, pot-anchored organic breeze motion, gentle ambient room-light
 * harmonization, and subtle sparkles/petals/spores.
 */
export const DecorPlants: React.FC<DecorSubRendererProps> = ({
  id,
  renderContext = 'desk',
  theme,
  envStrength,
  phase,
  isPlaying,
  reducedEffects,
}) => {
  const meta = getPlantLayoutMeta(id);
  const outline = theme.bordersAndOutlines;

  const isCard = renderContext === 'card';

  // Subtle ambient lighting harmonization in-room (keeps catalog cards bright & crisp!)
  const roomBrightness = isCard ? 1 : Math.max(0.88, 1 - envStrength * 0.24);
  const roomContrast = isCard ? 1 : 1.03;
  const roomFilter = isCard
    ? undefined
    : `brightness(${roomBrightness.toFixed(3)}) contrast(${roomContrast.toFixed(2)}) saturate(1.03)`;

  // Organic pot-anchored motion (pot stays 100% flat on the desk — zero cardboard hinge bug!)
  const activeAnim = isPlaying && !reducedEffects && !isCard;
  const swaySkew = activeAnim && meta.motion === 'breeze' ? Math.sin(phase * 0.9) * 1.45 : 0;
  const breathY = activeAnim
    ? 1 + Math.sin(phase * 1.25) * (meta.motion === 'gentle-pulse' ? 0.011 : 0.014)
    : 1;

  const size = meta.boxSize;
  const half = size / 2;
  const baseY = 11; // Exact tabletop / card resting baseline
  const imgX = -half;
  const imgY = baseY - size;

  const motionTransform = activeAnim
    ? `translate(0, ${baseY}) skewX(${swaySkew.toFixed(2)}) scale(1, ${breathY.toFixed(4)}) translate(0, ${-baseY})`
    : undefined;

  return (
    <g data-testid={`plant-illustrated-${id}`}>
      <g transform={motionTransform}>
        {/* High-Resolution 512x512 Porter-Duff Decontaminated Botanical Illustration */}
        <image
          href={meta.src}
          x={imgX}
          y={imgY}
          width={size}
          height={size}
          preserveAspectRatio="xMidYMax meet"
          style={{ filter: roomFilter, imageRendering: 'auto' }}
        />

        {/* Subtle Live Ambient Micro-Overlays (Zero Clutter) */}
        {!reducedEffects && !isCard && meta.ambientOverlay === 'petals' && (
          <g pointerEvents="none" opacity={isPlaying ? 0.9 : 0.65}>
            <ellipse
              cx={-26 + Math.sin(phase * 0.7) * 2.5}
              cy={-22 + ((phase * 3.5) % 24)}
              rx="2.6"
              ry="1.4"
              transform={`rotate(${(-28 + Math.sin(phase) * 18).toFixed(0)} ${(-26 + Math.sin(phase * 0.7) * 2.5).toFixed(1)} ${(-22 + ((phase * 3.5) % 24)).toFixed(1)})`}
              fill="#FFD1DF"
              stroke={outline}
              strokeWidth="0.7"
            />
            <ellipse
              cx={-31 + Math.cos(phase * 0.6) * 2.2}
              cy={-8 + ((phase * 2.8 + 11) % 20)}
              rx="2.1"
              ry="1.1"
              transform={`rotate(${(24 + Math.cos(phase) * 14).toFixed(0)} ${(-31 + Math.cos(phase * 0.6) * 2.2).toFixed(1)} ${(-8 + ((phase * 2.8 + 11) % 20)).toFixed(1)})`}
              fill="#FFE4ED"
              stroke={outline}
              strokeWidth="0.65"
            />
          </g>
        )}

        {!reducedEffects && !isCard && meta.ambientOverlay === 'spores' && (
          <g pointerEvents="none">
            <circle
              cx={-11}
              cy={-34 + Math.sin(phase * 1.1) * 3.2}
              r="1.45"
              fill="#FFF4AE"
              opacity={0.7 + Math.sin(phase * 2) * 0.25}
            />
            <circle
              cx={11}
              cy={-38 + Math.cos(phase * 0.9) * 3}
              r="1.25"
              fill="#FFF4AE"
              opacity={0.68 + Math.cos(phase * 1.8) * 0.25}
            />
            <circle
              cx={2}
              cy={-48 + Math.sin(phase * 1.3 + 1.2) * 2.5}
              r="1.1"
              fill="#FFE98A"
              opacity={0.75}
            />
          </g>
        )}

        {/* Delicate Cozy 4-Point Card Sparkles Matching the Cupid Player Plants Catalog Sheet */}
        {isCard && (
          <g pointerEvents="none" opacity="0.88">
            <path
              d="M -33,-49 Q -33,-46 -30,-46 Q -33,-46 -33,-43 Q -33,-46 -36,-46 Q -33,-46 -33,-49 Z"
              fill="#FCE184"
              stroke={outline}
              strokeWidth="0.55"
            />
            <path
              d="M 33,-38 Q 33,-35.2 35.8,-35.2 Q 33,-35.2 33,-32.4 Q 33,-35.2 30.2,-35.2 Q 33,-35.2 33,-38 Z"
              fill="#FCE184"
              stroke={outline}
              strokeWidth="0.55"
            />
            <circle cx="-30" cy="-21" r="1.2" fill="#FBE184" />
            <circle cx="30" cy="-54" r="1.2" fill="#FBE184" />
          </g>
        )}
      </g>
    </g>
  );
};
