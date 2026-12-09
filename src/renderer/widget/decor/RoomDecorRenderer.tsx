import React from 'react';
import { ROOM_DECOR_CATALOG } from '../../../shared/roomCatalog';
import {
  RoomCustomization,
  RoomDecorSlotValue,
  SceneryColors,
  ThemePalette,
} from '../../../shared/types';
import { DecorAnimals } from './DecorAnimals';
import { DecorFigurines } from './DecorFigurines';
import { DecorPlants, DecorRenderContext } from './DecorPlants';
import { DecorRoomItems } from './DecorRoomItems';
import { getAnimalLayoutMeta } from './animalAssets';
import { getFigurineLayoutMeta } from './figurineAssets';
import { getPlantLayoutMeta } from './plantAssets';
import { getRoomDecorLayoutMeta, isArchitecturalRoomDecor } from './roomDecorAssets';

export interface RoomDecorRendererProps {
  decorId: RoomDecorSlotValue;
  room: RoomCustomization;
  theme: ThemePalette;
  scenery: SceneryColors;
  envLightColor: string;
  envStrength: number;
  phase: number;
  isPlaying: boolean;
  reducedEffects: boolean;
  idPrefix: string;
  showContactShadow?: boolean;
  renderContext?: DecorRenderContext;
}

const CATALOG_MAP = new Map(ROOM_DECOR_CATALOG.map((item) => [item.id, item]));

/**
 * Unified renderer for all 92 Decor & Companion items:
 * 15 Studio-Illustrated Plants + 24 Studio-Illustrated Animals + 17 Figurines + 36 Room Decor.
 */
export const RoomDecorRenderer: React.FC<RoomDecorRendererProps> = ({
  decorId,
  room,
  theme,
  scenery,
  envLightColor,
  envStrength,
  phase,
  isPlaying,
  reducedEffects,
  idPrefix,
  showContactShadow = true,
  renderContext = 'desk',
}) => {
  if (decorId === 'none') return null;

  const entry = CATALOG_MAP.get(decorId);
  const category = entry?.category ?? 'plants';
  const plantMeta = category === 'plants' ? getPlantLayoutMeta(decorId) : null;
  const animalMeta = category === 'animals' ? getAnimalLayoutMeta(decorId) : null;
  const figurineMeta = category === 'figurines' ? getFigurineLayoutMeta(decorId) : null;
  const roomDecorMeta = category === 'decor' ? getRoomDecorLayoutMeta(decorId) : null;
  const suppressBaseShadow = Boolean(
    (animalMeta?.wallBranchMounted && renderContext === 'desk') ||
      (roomDecorMeta && isArchitecturalRoomDecor(decorId) && renderContext !== 'card') ||
      decorId === 'cozy-rug' ||
      decorId === 'custom-pride-flag'
  );

  const renderCategorySvg = () => {
    switch (category) {
      case 'plants':
        return (
          <DecorPlants
            id={decorId}
            idPrefix={idPrefix}
            renderContext={renderContext}
            theme={theme}
            scenery={scenery}
            envLightColor={envLightColor}
            envStrength={envStrength}
            phase={phase}
            isPlaying={isPlaying}
            reducedEffects={reducedEffects}
          />
        );

      case 'animals':
        return (
          <DecorAnimals
            id={decorId}
            idPrefix={idPrefix}
            renderContext={renderContext}
            theme={theme}
            scenery={scenery}
            envLightColor={envLightColor}
            envStrength={envStrength}
            phase={phase}
            isPlaying={isPlaying}
            reducedEffects={reducedEffects}
          />
        );

      case 'figurines':
        return (
          <DecorFigurines
            id={decorId}
            idPrefix={idPrefix}
            renderContext={renderContext}
            theme={theme}
            scenery={scenery}
            envLightColor={envLightColor}
            envStrength={envStrength}
            phase={phase}
            isPlaying={isPlaying}
            reducedEffects={reducedEffects}
          />
        );

      case 'decor':
      default:
        return (
          <DecorRoomItems
            id={decorId}
            renderContext={renderContext}
            theme={theme}
            scenery={scenery}
            envLightColor={envLightColor}
            envStrength={envStrength}
            phase={phase}
            isPlaying={isPlaying}
            reducedEffects={reducedEffects}
            prideFlagConfig={room.prideFlagConfig}
            pictureFrameConfig={room.pictureFrameConfig}
            idPrefix={idPrefix}
          />
        );
    }
  };

  const shadowRx = plantMeta
    ? plantMeta.shadowRx
    : animalMeta
      ? animalMeta.shadowRx
      : figurineMeta
        ? figurineMeta.shadowRx
        : roomDecorMeta
          ? roomDecorMeta.shadowRx
          : 22;
  const shadowRy = plantMeta
    ? plantMeta.shadowRy
    : animalMeta
      ? animalMeta.shadowRy
      : figurineMeta
        ? figurineMeta.shadowRy
        : roomDecorMeta
          ? roomDecorMeta.shadowRy
          : 6.8;
  const shadowCx =
    plantMeta?.shadowCx ?? animalMeta?.shadowCx ?? figurineMeta?.shadowCx ?? roomDecorMeta?.shadowCx ?? 0;
  // Tuck feathered contact occlusion tightly beneath the sprite's measured resting base (botY ≈ 9.6)
  // and tilt +4.5 deg to match Cupid Player's exact isometric wood-floor slope — zero floating discs!
  const shadowCy =
    plantMeta?.shadowCy ??
    animalMeta?.shadowCy ??
    figurineMeta?.shadowCy ??
    roomDecorMeta?.shadowCy ??
    8.2;
  const shadowGradId = `${idPrefix}-ground-ao`;

  return (
    <g data-testid={`room-decor-${decorId}`}>
      {showContactShadow && !suppressBaseShadow && shadowRx > 0 && (
        <g
          pointerEvents="none"
          transform={`rotate(4.5 ${shadowCx.toFixed(1)} ${shadowCy.toFixed(1)})`}
        >
          <defs>
            <radialGradient id={shadowGradId} cx="50%" cy="46%" r="50%">
              <stop
                offset="0%"
                stopColor={theme.shadowsAndGlow.shadowColor}
                stopOpacity={Math.min(0.72, theme.shadowsAndGlow.shadowOpacity * 0.72)}
              />
              <stop
                offset="52%"
                stopColor={theme.shadowsAndGlow.shadowColor}
                stopOpacity={Math.min(0.42, theme.shadowsAndGlow.shadowOpacity * 0.42)}
              />
              <stop offset="100%" stopColor={theme.shadowsAndGlow.shadowColor} stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Soft Feathered Ambient Occlusion Contact Shadow Nestled Tightly Under Resting Base */}
          <ellipse
            cx={shadowCx}
            cy={shadowCy}
            rx={shadowRx * 1.1}
            ry={Math.min(5.4, Math.max(4.2, shadowRy * 0.88))}
            fill={`url(#${shadowGradId})`}
          />
          {/* Subtle Tight Dark Core Seam Right Along Bottom Ink Contact Line */}
          <ellipse
            cx={shadowCx}
            cy={shadowCy + 0.5}
            rx={shadowRx * 0.84}
            ry={Math.min(2.8, Math.max(2.1, shadowRy * 0.45))}
            fill={theme.shadowsAndGlow.shadowColor}
            opacity={theme.shadowsAndGlow.shadowOpacity * 0.34}
          />
        </g>
      )}
      {renderCategorySvg()}
    </g>
  );
};
