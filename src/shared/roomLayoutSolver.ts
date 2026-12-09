import { MusicPlayerId, RoomDecorId } from './types';

export interface PlayerFootprint {
  /** Leftmost rendered SVG x coordinate of the music player in unshifted RoomDiorama space. */
  minX: number;
  /** Rightmost rendered SVG x coordinate of the music player in unshifted RoomDiorama space. */
  maxX: number;
  /** Vertical desk-contact pivot used when subtle scale-to-fit is required. */
  anchorY: number;
}

/**
 * Exact measured horizontal footprints of all 19 music players inside RoomDiorama's
 * 360x640 isometric room clip (usable tabletop x = 67..328, clear of volume bar x = 39..61).
 */
export const PLAYER_FOOTPRINTS: Record<MusicPlayerId, PlayerFootprint> = {
  'vintage-vinyl': { minX: 92, maxX: 258, anchorY: 306 },
  'modern-turntable': { minX: 90, maxX: 258, anchorY: 306 },
  gramophone: { minX: 114, maxX: 241, anchorY: 304 },
  'wooden-music-box-player': { minX: 100, maxX: 255, anchorY: 306 },
  'retro-boombox': { minX: 94, maxX: 252, anchorY: 306 },
  'cassette-player': { minX: 92, maxX: 228, anchorY: 304 },
  walkman: { minX: 121, maxX: 234, anchorY: 304 },
  'portable-cd': { minX: 131, maxX: 246, anchorY: 302 },
  'ipod-classic': { minX: 104, maxX: 243, anchorY: 304 },
  'vintage-radio': { minX: 96, maxX: 246, anchorY: 304 },
  'retro-alarm-clock': { minX: 96, maxX: 246, anchorY: 304 },
  'bluetooth-speaker': { minX: 94, maxX: 214, anchorY: 302 },
  'retro-stereo-system': { minX: 92, maxX: 252, anchorY: 306 },
  'reel-to-reel': { minX: 104, maxX: 236, anchorY: 304 },
  'retro-jukebox': { minX: 111, maxX: 229, anchorY: 306 },
  'retro-tv': { minX: 94, maxX: 246, anchorY: 304 },
  'retro-arcade': { minX: 110, maxX: 232, anchorY: 306 },
  'retro-computer': { minX: 103, maxX: 248, anchorY: 304 },
  'cyberpunk-player': { minX: 96, maxX: 246, anchorY: 304 },
};

const LEFT_WALL_BRANCH_IDS = new Set<string>(['gecko', 'owl']);
const LEFT_WALL_GALLERY_IDS = new Set<string>([
  'dreamcatcher',
  'hanging-moon-mobile',
  'wall-shelf-display',
  'butterfly-wall-art',
  'ribbon-mirror',
  'framed-artwork',
]);
const WINDOW_CURTAIN_IDS = new Set<string>(['window-curtains']);
const UPPER_DRAPE_IDS = new Set<string>(['star-garland', 'fairy-lights']);
const FLOOR_RUG_IDS = new Set<string>(['cozy-rug']);
const SUSPENDED_DECOR_IDS = new Set<string>([
  'bat',
  ...LEFT_WALL_BRANCH_IDS,
  ...LEFT_WALL_GALLERY_IDS,
  ...WINDOW_CURTAIN_IDS,
  ...UPPER_DRAPE_IDS,
  ...FLOOR_RUG_IDS,
]);

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RoomDeskLayout {
  /** SVG transform attribute to apply to the <MusicPlayerRenderer /> wrapper group. */
  playerTransform: string;
  /** Resulting leftmost rendered pixel of the player (>= 67, clear of volume bar x = 61). */
  playerLeft: number;
  /** Resulting rightmost rendered pixel of the player. */
  playerRight: number;
  /** Applied uniform scale on the player (1.0 for nearly all players, >= 0.94 on widest turntables). */
  playerScale: number;
  /** Non-overlapping interactive hitbox for clicking/hovering the music player. */
  playerHitbox: RectBox;
  /** Center X for the active desk decor group (ignored when decorId === 'none'). */
  decorX: number;
  /** Baseline Y for the active desk decor group. */
  decorY: number;
  /** Multiplier applied on top of or replacing decor scale. */
  decorScale: number;
  /** Resulting leftmost rendered pixel of the decor item. */
  decorLeft: number;
  /** Resulting rightmost rendered pixel of the decor item (<= 328, clear of right room wall x = 332). */
  decorRight: number;
  /** True for ceiling/upper-wall mounted decor ('bat', 'gecko', 'owl', wall art, curtains) or floor rugs under the player. */
  isSuspendedDecor: boolean;
  /** True for flat floor rugs ('cozy-rug') rendered underneath the music player on the floor plane. */
  isFloorRug?: boolean;
  /** Non-overlapping interactive hitbox for clicking/hovering the desk decor. */
  decorHitbox: RectBox;
}

/** Room horizontal safety limits inside the 360x640 SVG viewport (clip x = 28..332). */
export const ROOM_SAFE_LEFT = 67; // Volume bar spans x = 39..61 (+ 2px shadow)
export const ROOM_SAFE_RIGHT = 327; // Right room clip wall is x = 332
export const ROOM_MIN_GAP = 10; // Guaranteed clear wooden tabletop breathing room

/**
 * Returns the visual width and default scale/offset for any desk decor item.
 */
function getDecorDeskProfile(
  decorId: RoomDecorId | 'none',
  customScale?: number,
  customOffsetX = 0,
  customOffsetY = 0
): {
  kind: 'none' | 'suspended' | 'illustrated' | 'legacy';
  baseScale: number;
  visualWidth: number;
  baseY: number;
  offsetX: number;
  offsetY: number;
} {
  if (decorId === 'none') {
    return { kind: 'none', baseScale: 1, visualWidth: 0, baseY: 298, offsetX: 0, offsetY: 0 };
  }
  if (SUSPENDED_DECOR_IDS.has(decorId)) {
    const sc = customScale ?? 1.06;
    return {
      kind: 'suspended',
      baseScale: sc,
      visualWidth: 82 * sc,
      baseY: 298,
      offsetX: customOffsetX,
      offsetY: customOffsetY,
    };
  }
  // All 91 Decor & Companion items (15 Plants, 24 Animals, 16 Figurines, 36 Room Decor)
  // sit in the true foreground floor plane (baseY = 315, aligned along the +4.8 deg floor slope
  // with the music player's foreground footprint while staying cleanly clear of the bottom bar!)
  const sc = customScale ?? 1.05;
  return {
    kind: 'illustrated',
    baseScale: sc,
    visualWidth: 80 * sc,
    baseY: 315,
    offsetX: customOffsetX,
    offsetY: customOffsetY,
  };
}

/**
 * Computes mathematically non-overlapping desk transforms and hitboxes for ANY
 * (musicPlayer, deskDecor) pair across all 19 players and 93 decor items.
 */
export function computeRoomDeskLayout(
  playerId: MusicPlayerId,
  decorId: RoomDecorId | 'none',
  options?: {
    decorScale?: number;
    decorOffsetX?: number;
    decorOffsetY?: number;
  }
): RoomDeskLayout {
  const fp = PLAYER_FOOTPRINTS[playerId] ?? PLAYER_FOOTPRINTS['vintage-vinyl'];
  const rawW = fp.maxX - fp.minX;
  const rawCenterX = (fp.minX + fp.maxX) / 2;
  const profile = getDecorDeskProfile(
    decorId,
    options?.decorScale,
    options?.decorOffsetX ?? 0,
    options?.decorOffsetY ?? 0
  );

  // Case 1: Empty desk -> center player naturally in the open tabletop span
  if (profile.kind === 'none') {
    const idealCenterX = 186;
    let shiftX = idealCenterX - rawCenterX;
    if (fp.minX + shiftX < ROOM_SAFE_LEFT) shiftX = ROOM_SAFE_LEFT - fp.minX;
    if (fp.maxX + shiftX > ROOM_SAFE_RIGHT - 8) shiftX = ROOM_SAFE_RIGHT - 8 - fp.maxX;
    const pLeft = fp.minX + shiftX;
    const pRight = fp.maxX + shiftX;
    return {
      playerTransform: Math.abs(shiftX) < 0.05 ? '' : `translate(${shiftX.toFixed(2)}, 0)`,
      playerLeft: pLeft,
      playerRight: pRight,
      playerScale: 1,
      playerHitbox: { x: pLeft - 4, y: 156, width: pRight - pLeft + 8, height: 192 },
      decorX: 286,
      decorY: 298,
      decorScale: 1,
      decorLeft: 286,
      decorRight: 286,
      isSuspendedDecor: false,
      decorHitbox: { x: 256, y: 192, width: 70, height: 108 },
    };
  }

  // Case 2: Architectural wall, window, ceiling, and flat-floor rug mounted decor!
  // Includes 'bat', 'gecko'/'owl' branches, gallery wall mounts, real window curtains,
  // upper star garland / fairy lights, and flat floor rugs ('cozy-rug') lying underneath the player!
  if (profile.kind === 'suspended') {
    const isWindowCurtain = WINDOW_CURTAIN_IDS.has(decorId);
    const isUpperDrape = UPPER_DRAPE_IDS.has(decorId);
    const isLeftGallery = LEFT_WALL_GALLERY_IDS.has(decorId);
    const isLeftBranch = LEFT_WALL_BRANCH_IDS.has(decorId);
    const isFloorRug = FLOOR_RUG_IDS.has(decorId);

    if (isFloorRug) {
      // Cozy Rug lies flat on the bedroom floor plane underneath & extending right of the music player!
      // Nudge music player slightly left-center so the golden crescent moon & braided rim shine beside it.
      const idealCenterX = 166;
      let shiftX = idealCenterX - rawCenterX;
      if (fp.minX + shiftX < ROOM_SAFE_LEFT) shiftX = ROOM_SAFE_LEFT - fp.minX;
      if (fp.maxX + shiftX > 256) shiftX = 256 - fp.maxX;
      if (fp.minX + shiftX < ROOM_SAFE_LEFT) shiftX = ROOM_SAFE_LEFT - fp.minX;
      const pLeft = fp.minX + shiftX;
      const pRight = fp.maxX + shiftX;
      const rugHitLeft = Math.min(286, pRight + 4);

      return {
        playerTransform: Math.abs(shiftX) < 0.05 ? '' : `translate(${shiftX.toFixed(2)}, 0)`,
        playerLeft: pLeft,
        playerRight: pRight,
        playerScale: 1,
        playerHitbox: { x: pLeft - 3, y: 156, width: pRight - pLeft + 5, height: 190 },
        decorX: 214,
        decorY: 304,
        decorScale: 1,
        decorLeft: 108,
        decorRight: 320,
        isSuspendedDecor: true,
        isFloorRug: true,
        decorHitbox: {
          x: rugHitLeft,
          y: 266,
          width: Math.max(36, 326 - rugHitLeft),
          height: 70,
        },
      };
    }

    if (isLeftBranch || isLeftGallery || isWindowCurtain || isUpperDrape) {
      // Center music player naturally on the open tabletop below (strictly y >= 174)
      const idealCenterX = 186;
      let shiftX = idealCenterX - rawCenterX;
      if (fp.minX + shiftX < ROOM_SAFE_LEFT) shiftX = ROOM_SAFE_LEFT - fp.minX;
      if (fp.maxX + shiftX > ROOM_SAFE_RIGHT - 8) shiftX = ROOM_SAFE_RIGHT - 8 - fp.maxX;
      const pLeft = fp.minX + shiftX;
      const pRight = fp.maxX + shiftX;

      let decorScale = profile.baseScale;
      let decorX = 134;
      let decorY = 152;
      let decorHitbox: RectBox = { x: 96, y: 74, width: 76, height: 96 };

      if (isLeftBranch) {
        decorX = decorId === 'gecko' ? 128 : 130;
        decorY = decorId === 'gecko' ? 156 : 151;
        decorHitbox = { x: 94, y: 80, width: 80, height: 88 };
      } else if (isLeftGallery) {
        decorX = 134;
        // Ceiling-hung dreamcatcher/mobile pin their top at y = -71 -> decorY = 143 places top hook right at y = 68!
        if (decorId === 'dreamcatcher' || decorId === 'hanging-moon-mobile') {
          decorY = 145;
          decorHitbox = { x: 102, y: 68, width: 64, height: 96 };
        } else {
          decorY = 152;
          decorHitbox = { x: 96, y: 76, width: 76, height: 92 };
        }
      } else if (isWindowCurtain) {
        // Frame the REAL bedroom casement window (x = 174..316, y = 66..181) while keeping sky panes clickable!
        decorScale = 1;
        decorX = 244;
        decorY = 137;
        // Interactive hitbox on the left curtain drape so clicking center sky panes still toggles Day/Night!
        decorHitbox = { x: 154, y: 66, width: 42, height: 104 };
      } else if (isUpperDrape) {
        // Drape star garland gracefully across upper back wall & window header (y = 66..126)
        decorScale = 1;
        decorX = 214;
        decorY = 137;
        decorHitbox = { x: 102, y: 66, width: 222, height: 54 };
      }

      const halfDecor = isWindowCurtain ? 82 : isUpperDrape ? 110 : (80 * decorScale) / 2;
      return {
        playerTransform: Math.abs(shiftX) < 0.05 ? '' : `translate(${shiftX.toFixed(2)}, 0)`,
        playerLeft: pLeft,
        playerRight: pRight,
        playerScale: 1,
        playerHitbox: { x: pLeft - 3, y: 174, width: pRight - pLeft + 6, height: 172 },
        decorX,
        decorY,
        decorScale,
        decorLeft: decorX - halfDecor,
        decorRight: Math.min(ROOM_SAFE_RIGHT, decorX + halfDecor),
        isSuspendedDecor: true,
        decorHitbox,
      };
    }

    const halfDecor = profile.visualWidth / 2;
    const decorX = Math.min(ROOM_SAFE_RIGHT - halfDecor, 286 + profile.offsetX);
    const decorY = profile.baseY + profile.offsetY;
    const decorLeft = decorX - halfDecor;
    const decorRight = decorX + halfDecor;

    // Gentle leftward shift (max 16px) if player's upper-right edge crowds x = 236
    const maxPreferredRight = Math.min(238, decorLeft + 6);
    let shiftX = 0;
    if (fp.maxX > maxPreferredRight) {
      shiftX = maxPreferredRight - fp.maxX;
      if (fp.minX + shiftX < ROOM_SAFE_LEFT) {
        shiftX = ROOM_SAFE_LEFT - fp.minX;
      }
    }
    const pLeft = fp.minX + shiftX;
    const pRight = fp.maxX + shiftX;

    return {
      playerTransform: Math.abs(shiftX) < 0.05 ? '' : `translate(${shiftX.toFixed(2)}, 0)`,
      playerLeft: pLeft,
      playerRight: pRight,
      playerScale: 1,
      playerHitbox: { x: pLeft - 3, y: 156, width: pRight - pLeft + 4, height: 190 },
      decorX,
      decorY,
      decorScale: profile.baseScale,
      decorLeft,
      decorRight,
      isSuspendedDecor: true,
      decorHitbox: {
        x: Math.max(pRight + 2, decorLeft - 4),
        y: 136,
        width: Math.min(332, decorRight + 6) - Math.max(pRight + 2, decorLeft - 4),
        height: 126,
      },
    };
  }

  // Case 3: Tabletop Animal Companion, Plant, Figurine, or Room Decor!
  // Anchor decor snugly inside the right tabletop zone (decorRight <= 327)
  const decorScale = profile.baseScale;
  const halfDecor = profile.visualWidth / 2;
  const maxDecorX = ROOM_SAFE_RIGHT - halfDecor;
  const preferredDecorX = profile.kind === 'illustrated' ? 284 + profile.offsetX : 293;
  const decorX = Math.min(maxDecorX, Math.max(244 + halfDecor, preferredDecorX));
  const decorY = profile.baseY + profile.offsetY;
  const decorLeft = decorX - halfDecor;
  const decorRight = decorX + halfDecor;

  // Player zone: [ROOM_SAFE_LEFT .. decorLeft - ROOM_MIN_GAP]
  const playerZoneRight = decorLeft - ROOM_MIN_GAP;
  const playerZoneWidth = Math.max(100, playerZoneRight - ROOM_SAFE_LEFT);

  // Only scale player slightly if rawW exceeds the entire available playerZoneWidth (only affects
  // the 2 widest 166-168px turntables, giving ~0.955 scale - virtually imperceptible!)
  const playerScale = rawW > playerZoneWidth ? playerZoneWidth / rawW : 1;
  const scaledW = rawW * playerScale;

  // Center the player comfortably inside the available player zone, nudged slightly right
  // toward the middle of the room when there is generous extra breathing room
  const slack = Math.max(0, playerZoneWidth - scaledW);
  const targetLeft = ROOM_SAFE_LEFT + Math.min(slack * 0.58, slack);
  const targetCenterX = targetLeft + scaledW / 2;

  // Compute transform around (rawCenterX, fp.anchorY):
  // x' = targetCenterX + (x - rawCenterX) * playerScale
  // y' = fp.anchorY + (y - fp.anchorY) * playerScale
  const pLeft = targetCenterX - scaledW / 2;
  const pRight = targetCenterX + scaledW / 2;

  let playerTransform = '';
  if (Math.abs(playerScale - 1) < 0.001) {
    const dx = targetCenterX - rawCenterX;
    playerTransform = Math.abs(dx) < 0.05 ? '' : `translate(${dx.toFixed(2)}, 0)`;
  } else {
    playerTransform = `translate(${targetCenterX.toFixed(2)}, ${fp.anchorY.toFixed(2)}) scale(${playerScale.toFixed(4)}) translate(${(-rawCenterX).toFixed(2)}, ${(-fp.anchorY).toFixed(2)})`;
  }

  const gapMid = (pRight + decorLeft) / 2;

  return {
    playerTransform,
    playerLeft: pLeft,
    playerRight: pRight,
    playerScale,
    playerHitbox: {
      x: Math.max(ROOM_SAFE_LEFT - 2, pLeft - 3),
      y: 156,
      width: Math.max(40, gapMid - Math.max(ROOM_SAFE_LEFT - 2, pLeft - 3) - 1),
      height: 190,
    },
    decorX,
    decorY,
    decorScale,
    decorLeft,
    decorRight,
    isSuspendedDecor: false,
    decorHitbox: {
      x: gapMid + 1,
      y: profile.kind === 'illustrated' ? 186 : 192,
      width: Math.max(40, 331 - (gapMid + 1)),
      height: profile.kind === 'illustrated' ? 132 : 108,
    },
  };
}
