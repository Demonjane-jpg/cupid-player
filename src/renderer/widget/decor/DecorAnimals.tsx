import React from 'react';
import { AQUARIUM_LAYER_ASSETS, getAnimalLayoutMeta } from './animalAssets';
import { DecorSubRendererProps } from './DecorPlants';

/**
 * Renders all 24 studio-illustrated Animal Companions (`512x512` Porter-Duff decontaminated
 * RGBA PNGs) with:
 * - Cushion/base-anchored cozy breathing, pond-bob, and sleepy motions (zero tabletop hover)
 * - Smooth 60 FPS layered animated Goldfish Aquarium (swimming fantail goldfish + gently
 *   swaying underwater plants + crystal glass reflection + rising micro-bubbles)
 * - Upper-right wall-branch-mounted Bat + left bookcase-adjacent wall-branch-mounted
 *   Gecko & Owl with seamless dark-bark branch extensions growing straight out of the walls
 * - Gentle ambient lighting harmonization in-room and warm 4-point sparkles in catalog cards
 */
export const DecorAnimals: React.FC<DecorSubRendererProps> = ({
  id,
  idPrefix = 'an',
  renderContext = 'desk',
  theme,
  envStrength,
  phase,
  isPlaying,
  reducedEffects,
}) => {
  const meta = getAnimalLayoutMeta(id);
  const outline = theme.bordersAndOutlines;
  const shadowColor = theme.shadowsAndGlow.shadowColor;
  const shadowOpacity = theme.shadowsAndGlow.shadowOpacity;

  const isCard = renderContext === 'card';
  const isDesk = renderContext === 'desk';
  const isRightWallBranch = meta.wallBranchMounted === 'right' && isDesk;
  const isLeftWallBranch = meta.wallBranchMounted === 'left' && isDesk;
  const isAnimatedAquarium = id === 'goldfish-aquarium' && !isCard;

  // Subtle ambient lighting harmonization in-room (keeps catalog cards crisp & vibrant!)
  const roomBrightness = isCard ? 1 : Math.max(0.89, 1 - envStrength * 0.22);
  const roomContrast = isCard ? 1 : 1.03;
  const roomFilter = isCard
    ? undefined
    : `brightness(${roomBrightness.toFixed(3)}) contrast(${roomContrast.toFixed(2)}) saturate(1.03)`;

  const size = meta.boxSize;
  const half = size / 2;
  const baseY = 11; // Exact tabletop / card resting baseline
  const imgX = -half;
  const imgY = baseY - size;

  const activeAnim = !reducedEffects && !isCard;
  const speed = isPlaying ? 1 : 0.45;
  const amp = isPlaying ? 1 : 0.45;

  let motionTransform: string | undefined;
  if (activeAnim && !isAnimatedAquarium && !isLeftWallBranch) {
    if (isRightWallBranch) {
      // Gentle upside-down pendulum sway around Bat's branch grip point
      const pivotY = imgY + 11.5;
      const swing = Math.sin(phase * 0.8 * speed) * 2.1 * amp;
      motionTransform = `translate(0, ${pivotY}) rotate(${swing.toFixed(2)}) translate(0, ${-pivotY})`;
    } else if (meta.motion === 'pond-bob') {
      const bobY = Math.sin(phase * 1.15 * speed) * 0.9 * amp;
      const tilt = Math.sin(phase * 0.7 * speed) * 0.9 * amp;
      motionTransform = `translate(0, ${(baseY + bobY).toFixed(2)}) rotate(${tilt.toFixed(2)}) translate(0, ${-baseY})`;
    } else if (meta.motion === 'sleepy') {
      const sy = 1 + Math.sin(phase * 0.9 * speed) * 0.014 * amp;
      const sx = 1 - Math.sin(phase * 0.9 * speed) * 0.008 * amp;
      motionTransform = `translate(0, ${baseY}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
    } else {
      const sy = 1 + Math.sin(phase * 1.25 * speed) * 0.017 * amp;
      const sx = 1 - Math.sin(phase * 1.25 * speed) * 0.01 * amp;
      const tilt = Math.sin(phase * 0.75 * speed) * 0.85 * amp;
      motionTransform = `translate(0, ${baseY}) rotate(${tilt.toFixed(2)}) scale(${sx.toFixed(4)}, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
    }
  } else if (activeAnim && isLeftWallBranch) {
    // Gentle branch-anchored breathing locked right at the x = 94 wall corner seam!
    const rootX = id === 'gecko' ? -35.4 : -37.5;
    const rootY = id === 'gecko' ? 4.0 : 8.0;
    const gentleSway = Math.sin(phase * 0.75 * speed) * 0.85 * amp;
    motionTransform = `translate(${rootX}, ${rootY}) rotate(${gentleSway.toFixed(2)}) translate(${-rootX}, ${-rootY})`;
  }

  const aquaClipId = `${idPrefix}-aqua-water-clip`;
  const leftWallClipId = `${idPrefix}-left-wall-clip`;
  // Exact local X corresponding to the vertical room corner seam x = 94 (zero nub sticking past the wall!)
  const leftWallClipX = id === 'gecko' ? -35.4 : -37.5;

  return (
    <g
      data-testid={`animal-illustrated-${id}`}
      clipPath={isLeftWallBranch ? `url(#${leftWallClipId})` : undefined}
    >
      {isLeftWallBranch && (
        <defs>
          <clipPath id={leftWallClipId}>
            <rect x={leftWallClipX} y="-90" width="120" height="140" />
          </clipPath>
        </defs>
      )}

      {/* Branch-hung Bat casts a soft diffused shadow down onto the wooden tabletop below */}
      {isRightWallBranch && (
        <ellipse
          cx="0"
          cy={66}
          rx={meta.shadowRx * 1.08}
          ry={meta.shadowRy}
          fill={shadowColor}
          opacity={shadowOpacity * 0.3}
        />
      )}

      {/* Seamless Dark-Bark Right-Wall Branch Extension anchoring Bat into the right bedroom wall */}
      {isRightWallBranch && (
        <g pointerEvents="none">
          <path
            d={`M ${half - 6},${imgY + 11.8} Q ${half + 14},${imgY + 11.2} ${half + 32},${imgY + 9.2}`}
            fill="none"
            stroke={outline}
            strokeWidth="7.0"
            strokeLinecap="round"
          />
          <path
            d={`M ${half - 6},${imgY + 11.8} Q ${half + 14},${imgY + 11.2} ${half + 32},${imgY + 9.2}`}
            fill="none"
            stroke="#7A4C31"
            strokeWidth="4.0"
            strokeLinecap="round"
          />
          <path
            d={`M ${half - 4},${imgY + 10.8} Q ${half + 14},${imgY + 10.2} ${half + 30},${imgY + 8.3}`}
            fill="none"
            stroke="#A87452"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Soft Wall Shadow + Seamless Left-Wall Branch Root for Gecko & Owl adjacent to Bookcase */}
      {isLeftWallBranch && (
        <g pointerEvents="none">
          {/* Diffused cast shadow resting directly on the bedroom back wall beneath the branch */}
          <ellipse
            cx={id === 'gecko' ? -3 : -2}
            cy={id === 'gecko' ? 8.5 : 10.5}
            rx={id === 'gecko' ? 32 : 28}
            ry={4.8}
            fill={shadowColor}
            opacity={shadowOpacity * 0.32}
          />
          {id === 'owl' ? (
            /* Owl twig extends straight past the x = 94 clip plane so it emerges razor-flush from the wall corner */
            <g>
              <path
                d="M -45,11.2 Q -38.5,7.6 -31.5,3.5"
                fill="none"
                stroke={outline}
                strokeWidth="6.8"
                strokeLinecap="butt"
              />
              <path
                d="M -45,11.2 Q -38.5,7.6 -31.5,3.5"
                fill="none"
                stroke="#7E4F33"
                strokeWidth="3.9"
                strokeLinecap="butt"
              />
              <path
                d="M -44,10.0 Q -38,6.5 -31.5,2.5"
                fill="none"
                stroke="#AF7A57"
                strokeWidth="1.2"
                strokeLinecap="butt"
              />
            </g>
          ) : (
            /* Gecko thick driftwood limb extends straight past the x = 94 clip plane (zero brown nub!) */
            <g>
              <path
                d="M -44,6.8 Q -37.5,4.4 -30.5,2.0"
                fill="none"
                stroke={outline}
                strokeWidth="13.6"
                strokeLinecap="butt"
              />
              <path
                d="M -44,6.8 Q -37.5,4.4 -30.5,2.0"
                fill="none"
                stroke="#6E4430"
                strokeWidth="10.0"
                strokeLinecap="butt"
              />
              <path
                d="M -43,3.8 Q -37,1.6 -30.5,-0.5"
                fill="none"
                stroke="#966549"
                strokeWidth="2.2"
                strokeLinecap="butt"
              />
              <path
                d="M -43,8.4 Q -36.8,6.2 -30.5,4.4"
                fill="none"
                stroke="#4B2B1E"
                strokeWidth="1.5"
                strokeLinecap="butt"
              />
            </g>
          )}
        </g>
      )}

      <g transform={motionTransform}>
        {isAnimatedAquarium ? (
          /* ================================================================
             SMOOTH 60 FPS LAYERED ANIMATED GOLDFISH AQUARIUM
             (Empty Crystal Bowl + Swaying Plants + Swimming Goldfish + Sheen)
             ================================================================ */
          <g data-testid="animated-goldfish-aquarium" style={{ filter: roomFilter }}>
            <defs>
              <clipPath id={aquaClipId}>
                {/* Interior water oval clipped strictly inside the glass bowl rim & pebbles */}
                <ellipse cx="0" cy="-24" rx="33.5" ry="20.5" />
              </clipPath>
            </defs>

            {/* Layer 1: Studio-Illustrated Empty Crystal Glass Bowl, Water & River Pebbles */}
            <image
              href={AQUARIUM_LAYER_ASSETS.bowlBg}
              x={imgX}
              y={imgY}
              width={size}
              height={size}
              preserveAspectRatio="xMidYMax meet"
              style={{ imageRendering: 'auto' }}
            />

            {/* Clipped Underwater Scene: Swaying Plants + Swimming Fantail Goldfish + Bubbles */}
            <g clipPath={`url(#${aquaClipId})`}>
              {/* Layer 2A: Gently Swaying Left Underwater Plant anchored in the pebbles */}
              <g
                className={!reducedEffects ? 'cupid-aqua-plant-left' : undefined}
                style={{ transformOrigin: '-18.5px -9.5px' }}
              >
                <image
                  href={AQUARIUM_LAYER_ASSETS.plantLeft}
                  x={imgX}
                  y={imgY}
                  width={size}
                  height={size}
                  preserveAspectRatio="xMidYMax meet"
                  style={{ imageRendering: 'auto' }}
                />
              </g>

              {/* Layer 2B: Gently Swaying Right Underwater Plant anchored in the pebbles */}
              <g
                className={!reducedEffects ? 'cupid-aqua-plant-right' : undefined}
                style={{ transformOrigin: '21px -9.8px' }}
              >
                <image
                  href={AQUARIUM_LAYER_ASSETS.plantRight}
                  x={imgX}
                  y={imgY}
                  width={size}
                  height={size}
                  preserveAspectRatio="xMidYMax meet"
                  style={{ imageRendering: 'auto' }}
                />
              </g>

              {/* Layer 3: Smoothly Swimming Fantail Goldfish gliding in a curved figure-8 */}
              <g
                data-testid="swimming-goldfish-layer"
                className={!reducedEffects ? 'cupid-fish-swim' : undefined}
                style={{ transformOrigin: '3px -24px' }}
              >
                <g className={!reducedEffects ? 'cupid-fish-bob' : undefined}>
                  <image
                    href={AQUARIUM_LAYER_ASSETS.fish}
                    x={imgX}
                    y={imgY}
                    width={size}
                    height={size}
                    preserveAspectRatio="xMidYMax meet"
                    style={{ imageRendering: 'auto' }}
                  />
                </g>
              </g>

              {/* Layer 4A: Subtle Rising Translucent Micro-Bubbles inside the water */}
              {!reducedEffects && (
                <g pointerEvents="none">
                  <g className="cupid-aqua-bubble-1">
                    <circle
                      cx="-11"
                      cy="-13"
                      r="1.65"
                      fill="#E8F9FF"
                      fillOpacity="0.72"
                      stroke="#5CA7C9"
                      strokeWidth="0.55"
                    />
                  </g>
                  <g className="cupid-aqua-bubble-2">
                    <circle
                      cx="12"
                      cy="-14"
                      r="1.25"
                      fill="#FFFFFF"
                      fillOpacity="0.78"
                      stroke="#5CA7C9"
                      strokeWidth="0.45"
                    />
                  </g>
                </g>
              )}
            </g>

            {/* Layer 4B: Delicate Front Crystal Glass Glaze Arc passing in front of the swimming fish */}
            <path
              d="M -27,-39 Q -31,-26 -25,-15"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.26"
              pointerEvents="none"
            />
          </g>
        ) : (
          /* Standard High-Resolution 512x512 Porter-Duff Decontaminated Animal Companion Illustration */
          <image
            href={meta.src}
            x={imgX}
            y={imgY}
            width={size}
            height={size}
            preserveAspectRatio={meta.wallBranchMounted === 'right' ? 'xMidYMin meet' : 'xMidYMax meet'}
            style={{ filter: roomFilter, imageRendering: 'auto' }}
          />
        )}

        {/* Subtle Amethyst Crystal Shimmer Aligned Dead-On Miniature Dragon's Crystal Spires */}
        {!reducedEffects && !isCard && meta.ambientOverlay === 'crystals' && (
          <g pointerEvents="none">
            <path
              d="M -24.5,-18.3 Q -24.5,-15.5 -21.7,-15.5 Q -24.5,-15.5 -24.5,-12.7 Q -24.5,-15.5 -27.3,-15.5 Q -24.5,-15.5 -24.5,-18.3 Z"
              fill="#FFF2A8"
              opacity={(0.45 + Math.abs(Math.sin(phase * 1.6)) * 0.55).toFixed(2)}
            />
            <path
              d="M -19.5,-13.7 Q -19.5,-11.5 -17.3,-11.5 Q -19.5,-11.5 -19.5,-9.3 Q -19.5,-11.5 -21.7,-11.5 Q -19.5,-11.5 -19.5,-13.7 Z"
              fill="#FFFFFF"
              opacity={(0.4 + Math.abs(Math.cos(phase * 1.4)) * 0.55).toFixed(2)}
            />
          </g>
        )}

        {/* Cozy 4-Point Sparkles strictly inside Room Customizer Catalog Cards */}
        {isCard && (
          <g pointerEvents="none" fill="#FFE082" stroke={outline} strokeWidth="0.55">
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
