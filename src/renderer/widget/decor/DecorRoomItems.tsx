import React from 'react';
import { PRIDE_FLAG_PRESETS } from '../../../shared/roomCatalog';
import { PictureFrameConfig, PrideFlagConfig } from '../../../shared/types';
import { DecorSubRendererProps } from './DecorPlants';
import { getRoomDecorLayoutMeta } from './roomDecorAssets';

interface DecorRoomItemsProps extends DecorSubRendererProps {
  prideFlagConfig: PrideFlagConfig;
  pictureFrameConfig: PictureFrameConfig;
  idPrefix: string;
}

/**
 * Renders ALL 36 Studio-Illustrated Room Decor & Accent items:
 * - 35 zero-halo 512x512 Porter-Duff decontaminated studio PNGs with true architectural bedroom
 *   mounting (real window curtains, upper-wall star garland & fairy lights, gallery wall frames/shelves,
 *   grounded tabletops) and 60 FPS GPU living animations (candlelight, lava blobs, lunar/salt halos,
 *   rising incense & coffee/tea steam, sparkling fountain drops, twinkling tree/garland lights, and
 *   live photo upload inside Personalized Picture Frames).
 * - Richly hand-inked waving storybook Custom Pride Flags preserving all 12+ live Pride presets
 *   and custom 4-stripe editing.
 */
export const DecorRoomItems: React.FC<DecorRoomItemsProps> = ({
  id,
  renderContext = 'desk',
  theme,
  phase,
  isPlaying,
  reducedEffects,
  prideFlagConfig,
  pictureFrameConfig,
  idPrefix,
}) => {
  const outline = theme.bordersAndOutlines;
  const inkOutline = '#3B2420';
  const isCard = renderContext === 'card';
  const activeAnim = !reducedEffects && !isCard;
  const glowPulse = !reducedEffects ? 0.5 + 0.5 * Math.sin(phase * 1.8) : 0.5;

  // =========================================================================
  // 1. STORYBOOK WAVING CUSTOM PRIDE FLAGS (100% Live 12+ Presets & Custom!)
  // =========================================================================
  if (id === 'custom-pride-flag') {
    const presetData =
      prideFlagConfig.preset === 'custom'
        ? { stripes: prideFlagConfig.customStripes, chevron: undefined }
        : PRIDE_FLAG_PRESETS[prideFlagConfig.preset];
    const stripes = presetData.stripes;
    const wave = activeAnim ? Math.sin(phase * (isPlaying ? 1.9 : 0.95)) * 1.8 : 0;
    const mainClipId = `${idPrefix}-pride-main-clip`;
    const shadeGradId = `${idPrefix}-pride-fold-shade`;

    const renderMiniFlag = (
      tx: number,
      ty: number,
      miniStripes: string[],
      clipSuffix: string,
      poleH: number,
      flagW: number,
      flagH: number,
      waveMul: number
    ) => {
      const mClip = `${idPrefix}-pride-${clipSuffix}`;
      const sh = flagH / miniStripes.length;
      const wOff = (wave * waveMul).toFixed(2);
      const pathD = `M 0,0 C ${(flagW * 0.34).toFixed(1)},${(-2.6 + Number(wOff) * 0.5).toFixed(2)} ${(flagW * 0.66).toFixed(1)},${(2.8 - Number(wOff) * 0.4).toFixed(2)} ${flagW},0.4 L ${flagW},${(flagH + 0.4).toFixed(1)} C ${(flagW * 0.66).toFixed(1)},${(flagH + 2.8 - Number(wOff) * 0.4).toFixed(2)} ${(flagW * 0.34).toFixed(1)},${(flagH - 2.6 + Number(wOff) * 0.5).toFixed(2)} 0,${flagH} Z`;
      return (
        <g transform={`translate(${tx}, ${ty})`}>
          <defs>
            <clipPath id={mClip}>
              <path d={pathD} />
            </clipPath>
          </defs>
          {/* Individual Grounded Pedestal Contact Shadow */}
          {!isCard && (
            <ellipse
              cx="0.5"
              cy="1.4"
              rx="10.2"
              ry="3.6"
              fill={theme.shadowsAndGlow.shadowColor}
              opacity={theme.shadowsAndGlow.shadowOpacity * 0.42}
            />
          )}
          <ellipse cx="0" cy="0" rx="8.8" ry="3.1" fill="#C99244" stroke={inkOutline} strokeWidth="1.6" />
          <ellipse cx="0" cy="-1.5" rx="6.6" ry="2.0" fill="#F2CB6B" stroke={inkOutline} strokeWidth="1.3" />
          <line x1="0" y1="-2" x2="0" y2={-poleH} stroke={inkOutline} strokeWidth="4.2" strokeLinecap="round" />
          <line x1="0" y1="-2" x2="0" y2={-poleH} stroke="#ECC262" strokeWidth="2.0" strokeLinecap="round" />
          <circle cx="0" cy={-poleH - 2.2} r="2.7" fill="#FAD978" stroke={inkOutline} strokeWidth="1.4" />
          <g transform={`translate(1.2, ${-poleH + 3})`}>
            <g clipPath={`url(#${mClip})`}>
              {miniStripes.map((c, idx) => (
                <rect key={`${c}-${idx}`} x="-1" y={idx * sh - 3} width={flagW + 2} height={sh + 3.6} fill={c} />
              ))}
              <rect x="0" y="-4" width={flagW} height={flagH + 8} fill={`url(#${shadeGradId})`} />
            </g>
            <path d={pathD} fill="none" stroke={inkOutline} strokeWidth="1.7" strokeLinejoin="round" />
          </g>
        </g>
      );
    };

    const flagW = 34;
    const flagH = 24;
    const stripeH = flagH / stripes.length;
    const heroPath = `M 0,0 C 11,${(-3.2 + wave * 0.55).toFixed(2)} 23,${(3.4 - wave * 0.45).toFixed(2)} ${flagW},0.4 L ${flagW},${(flagH + 0.4).toFixed(1)} C 23,${(flagH + 3.4 - wave * 0.45).toFixed(2)} 11,${(flagH - 3.2 + wave * 0.55).toFixed(2)} 0,${flagH} Z`;

    return (
      <g data-testid="decor-custom-pride-flag">
        <defs>
          <linearGradient id={shadeGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B2420" stopOpacity="0.14" />
            <stop offset="28%" stopColor="#FFFDF5" stopOpacity="0.22" />
            <stop offset="56%" stopColor="#3B2420" stopOpacity="0.16" />
            <stop offset="82%" stopColor="#FFFDF5" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#3B2420" stopOpacity="0.12" />
          </linearGradient>
          <clipPath id={mainClipId}>
            <path d={heroPath} />
          </clipPath>
        </defs>

        {renderMiniFlag(
          4,
          7.5,
          prideFlagConfig.preset === 'trans'
            ? PRIDE_FLAG_PRESETS.rainbow.stripes
            : PRIDE_FLAG_PRESETS.trans.stripes,
          'back-right',
          56,
          26,
          18,
          -0.85
        )}

        {renderMiniFlag(
          16,
          10.2,
          prideFlagConfig.preset === 'nonbinary'
            ? PRIDE_FLAG_PRESETS.bi.stripes
            : PRIDE_FLAG_PRESETS.nonbinary.stripes,
          'front-right',
          38,
          21,
          15,
          0.7
        )}

        <g transform="translate(-26, 9.5)">
          {!isCard && (
            <ellipse
              cx="0.5"
              cy="1.5"
              rx="11.8"
              ry="4.0"
              fill={theme.shadowsAndGlow.shadowColor}
              opacity={theme.shadowsAndGlow.shadowOpacity * 0.46}
            />
          )}
          <ellipse cx="0" cy="0" rx="10.2" ry="3.6" fill="#B87E38" stroke={inkOutline} strokeWidth="1.8" />
          <ellipse cx="0" cy="-1.9" rx="7.6" ry="2.4" fill="#F2C864" stroke={inkOutline} strokeWidth="1.4" />
          <ellipse cx="-1.5" cy="-2.4" rx="3.2" ry="0.9" fill="#FFF3C2" opacity="0.7" />
          <line x1="0" y1="-2.5" x2="0" y2="-50" stroke={inkOutline} strokeWidth="4.6" strokeLinecap="round" />
          <line x1="0" y1="-2.5" x2="0" y2="-50" stroke="#F0C662" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="0" cy="-52.8" r="3.2" fill="#FCE07A" stroke={inkOutline} strokeWidth="1.6" />
          <circle cx="-1" cy="-53.8" r="1.0" fill="#FFFDF5" />

          <g transform="translate(1.4, -47)">
            <g clipPath={`url(#${mainClipId})`}>
              {stripes.map((color, idx) => (
                <rect
                  key={`${color}-${idx}`}
                  x="-1"
                  y={idx * stripeH - 3.6}
                  width={flagW + 2}
                  height={stripeH + 4.4}
                  fill={color}
                />
              ))}
              {presetData.chevron && (
                <>
                  <polygon points="0,-2 17,12 0,26" fill="#231D29" />
                  <polygon points="0,1 13.5,12 0,23" fill="#6B3F22" />
                  <polygon points="0,4 10,12 0,20" fill="#77D7F0" />
                  <polygon points="0,7 6.8,12 0,17" fill="#FFAFC8" />
                  <polygon points="0,9.5 3.6,12 0,14.5" fill="#FFF4EC" />
                </>
              )}
              <rect x="0" y="-5" width={flagW} height={flagH + 10} fill={`url(#${shadeGradId})`} />
            </g>
            <path d={heroPath} fill="none" stroke={inkOutline} strokeWidth="1.95" strokeLinejoin="round" />
          </g>
        </g>

        {isCard && (
          <g pointerEvents="none" fill="#FFE082" stroke={outline} strokeWidth="0.55">
            <path d="M -31,-50 L -29.6,-46.4 L -26,-45 L -29.6,-43.6 L -31,-40 L -32.4,-43.6 L -36,-45 L -32.4,-46.4 Z" />
            <path
              d="M 31,-32 L 32.2,-29 L 35.2,-27.8 L 32.2,-26.6 L 31,-23.6 L 29.8,-26.6 L 26.8,-27.8 L 29.8,-29 Z"
              opacity="0.92"
            />
          </g>
        )}
      </g>
    );
  }

  // =========================================================================
  // 2. ALL 35 STUDIO-ILLUSTRATED ROOM DECOR & ACCENT PNGs (`512x512` RGBA)
  // =========================================================================
  const studioMeta = getRoomDecorLayoutMeta(id);
  if (!studioMeta || !studioMeta.src) return null;

  const roomBrightness = isCard ? 1 : 0.89;
  const roomFilter = isCard
    ? undefined
    : `brightness(${roomBrightness.toFixed(3)}) contrast(1.03) saturate(1.04)`;

  const size = studioMeta.boxSize;
  const half = size / 2;
  const baseY = 11;
  const isTopPinned = Boolean(studioMeta.pinTop);
  const imgX = -half;
  const imgY =
    (id === 'star-garland' || id === 'fairy-lights') && isCard
      ? -56
      : baseY - size;

  // A. Live architectural window curtains overlay framing the real clickable Day/Night window
  if (id === 'window-curtains' && !isCard && studioMeta.liveOverlaySrc) {
    const leftHalfClip = `${idPrefix}-curtain-left-half`;
    const rightHalfClip = `${idPrefix}-curtain-right-half`;
    return (
      <g data-testid="room-decor-window-curtains-live">
        <defs>
          <clipPath id={leftHalfClip}>
            <rect x="-120" y="-76" width="120" height="170" />
          </clipPath>
          <clipPath id={rightHalfClip}>
            <rect x="0" y="-76" width="120" height="170" />
          </clipPath>
        </defs>
        <line
          x1="-46"
          y1="-63.8"
          x2="48"
          y2="-63.8"
          stroke={inkOutline}
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <line
          x1="-46"
          y1="-63.8"
          x2="48"
          y2="-63.8"
          stroke="#E2B25C"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <g transform="translate(-8, 0)">
          <g clipPath={`url(#${leftHalfClip})`}>
            <image
              href={studioMeta.liveOverlaySrc}
              x="-82"
              y="-71"
              width="164"
              height="138"
              preserveAspectRatio="none"
              style={{ filter: roomFilter, imageRendering: 'auto' }}
            />
          </g>
        </g>
        <g transform="translate(15, 0)">
          <g clipPath={`url(#${rightHalfClip})`}>
            <image
              href={studioMeta.liveOverlaySrc}
              x="-82"
              y="-71"
              width="164"
              height="138"
              preserveAspectRatio="none"
              style={{ filter: roomFilter, imageRendering: 'auto' }}
            />
          </g>
        </g>
      </g>
    );
  }

  // B. Live draped upper-wall Star Garland & Fairy Lights (pixel-centroid calibrated!)
  if ((id === 'star-garland' || id === 'fairy-lights') && !isCard) {
    const glowId = `${idPrefix}-${id}-glow`;
    const isFairy = id === 'fairy-lights';
    const glowPoints = isFairy
      ? [
          // Exact measured centroids of all 13 glowing bulbs on fairy-lights.png (-74, -73, 148x148)
          { cx: -59.8, cy: -42.2, ph: 0.1 },
          { cx: -30.1, cy: -32.1, ph: 1.0 },
          { cx: 0.7, cy: -27.8, ph: 2.1 },
          { cx: 30.7, cy: -32.0, ph: 3.3 },
          { cx: 59.4, cy: -42.1, ph: 4.5 },
          { cx: -44.7, cy: -13.8, ph: 5.2 },
          { cx: 54.8, cy: -24.3, ph: 1.7 },
          { cx: 32.1, cy: -5.2, ph: 3.9 },
          { cx: -57.5, cy: 12.9, ph: 0.6 },
          { cx: -29.6, cy: 16.5, ph: 2.6 },
          { cx: 0.1, cy: 10.6, ph: 4.1 },
          { cx: 32.3, cy: 21.8, ph: 5.6 },
          { cx: 57.7, cy: 19.2, ph: 1.4 },
        ]
      : [
          // Exact measured centroids of all 5 hanging stars on star-garland.png (-84, -72, 168x168)
          { cx: -68.5, cy: -29.0, ph: 0.2 },
          { cx: -39.8, cy: -4.6, ph: 1.5 },
          { cx: -0.7, cy: 4.4, ph: 2.8 },
          { cx: 38.2, cy: -4.5, ph: 4.1 },
          { cx: 67.1, cy: -29.2, ph: 5.3 },
        ];
    return (
      <g data-testid={`room-decor-${id}-live`}>
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF4B0" stopOpacity="0.62" />
            <stop offset="52%" stopColor="#FFD966" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFD966" stopOpacity="0" />
          </radialGradient>
        </defs>
        {!reducedEffects &&
          glowPoints.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.cx}
              cy={pt.cy}
              r={isFairy ? 9.5 : 13}
              fill={`url(#${glowId})`}
              opacity={(0.32 + Math.abs(Math.sin(phase * 1.9 + pt.ph)) * 0.62).toFixed(2)}
              pointerEvents="none"
            />
          ))}
        <image
          href={studioMeta.src}
          x={isFairy ? '-74' : '-84'}
          y={isFairy ? '-73' : '-72'}
          width={isFairy ? '148' : '168'}
          height={isFairy ? '148' : '168'}
          preserveAspectRatio="xMidYMin meet"
          style={{ filter: roomFilter, imageRendering: 'auto' }}
        />
      </g>
    );
  }

  // B2. Live Flat-on-the-Floor Cozy Rug (true 3/4 isometric floor perspective underneath Music Player!)
  if (id === 'cozy-rug' && !isCard) {
    // Undo the PNG's -12deg illustration tilt (+15.5deg aligns flush with the +4.8deg floor slope)
    // and foreshorten vertically (scaleY = 0.60) so the braided crescent-moon rug lies 100% flat on the floorboards!
    return (
      <g data-testid="room-decor-cozy-rug-live">
        {/* Ultra-subtle 1px woven-rug edge seam directly under braided rim (zero floating drop shadow!) */}
        <ellipse
          cx="4"
          cy="3"
          rx="104"
          ry="41"
          transform="rotate(4.5 4 3)"
          fill={theme.shadowsAndGlow.shadowColor}
          opacity={theme.shadowsAndGlow.shadowOpacity * 0.22}
          pointerEvents="none"
        />
        <g transform="scale(1, 0.60) rotate(15.5)">
          <image
            href={studioMeta.src}
            x="-110"
            y="-108"
            width="220"
            height="220"
            preserveAspectRatio="xMidYMid meet"
            style={{ filter: roomFilter, imageRendering: 'auto' }}
          />
        </g>
      </g>
    );
  }

  // C. Grounded & Wall-Mounted Studio Sprites + Living Animations
  const speed = isPlaying ? 1 : 0.45;
  const amp = isPlaying ? 1 : 0.45;
  let motionTransform: string | undefined;
  if (activeAnim) {
    if (studioMeta.motion === 'pendulum-sway') {
      const deg = Math.sin(phase * 0.9 * speed) * 2.4 * amp;
      motionTransform = `translate(0, ${imgY}) rotate(${deg.toFixed(2)}) translate(0, ${-imgY})`;
    } else if (studioMeta.motion === 'cozy-breath') {
      const sy = 1 + Math.sin(phase * 1.15 * speed) * 0.011 * amp;
      motionTransform = `translate(0, ${baseY}) scale(1, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
    } else if (studioMeta.motion === 'music-shimmer' && isPlaying) {
      const sy = 1 + Math.sin(phase * 1.2) * 0.008;
      motionTransform = `translate(0, ${baseY}) scale(1, ${sy.toFixed(4)}) translate(0, ${-baseY})`;
    }
  }

  const photoClipId = `${idPrefix}-studio-photo-clip`;
  const lampGradId = `${idPrefix}-ambient-halo`;
  const lavaClipId = `${idPrefix}-lava-glass-clip`;

  return (
    <g data-testid={id === 'personalized-frame' ? 'decor-personalized-frame' : `decor-illustrated-${id}`}>
      {/* Tiny Brass Ceiling/Wall Hook for hanging dreamcatcher & moon mobile */}
      {!isCard && studioMeta.motion === 'pendulum-sway' && (
        <g pointerEvents="none">
          <line x1="0" y1={imgY - 4} x2="0" y2={imgY + 2} stroke={inkOutline} strokeWidth="2.2" />
          <circle cx="0" cy={imgY - 2} r="2.2" fill="#ECC262" stroke={inkOutline} strokeWidth="1.2" />
        </g>
      )}

      {/* Shape-Matched Soft Feathered Ambient Glows BEHIND Lamps, Lunar Globe & Salt Crystal */}
      {!reducedEffects &&
        !isCard &&
        (studioMeta.ambientOverlay === 'lamp-glow' ||
          studioMeta.ambientOverlay === 'lunar-glow' ||
          studioMeta.ambientOverlay === 'salt-glow' ||
          studioMeta.ambientOverlay === 'lava-blobs') && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lampGradId} cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={
                    studioMeta.ambientOverlay === 'salt-glow'
                      ? '#FFB680'
                      : studioMeta.ambientOverlay === 'lava-blobs'
                        ? '#FF9ED8'
                        : '#FFEA99'
                  }
                  stopOpacity={studioMeta.ambientOverlay === 'lava-blobs' ? '0.44' : '0.56'}
                />
                <stop
                  offset="55%"
                  stopColor={
                    studioMeta.ambientOverlay === 'salt-glow'
                      ? '#FF8A65'
                      : studioMeta.ambientOverlay === 'lava-blobs'
                        ? '#D182F0'
                        : '#FFCC6B'
                  }
                  stopOpacity="0.22"
                />
                <stop offset="100%" stopColor="#FFCC6B" stopOpacity="0" />
              </radialGradient>
            </defs>
            {studioMeta.ambientOverlay === 'lamp-glow' ? (
              <>
                {/* Scalloped lampshade halo + downward warm light pool onto books */}
                <ellipse
                  cx="-1"
                  cy="-49.5"
                  rx={(25 + glowPulse * 2.5).toFixed(1)}
                  ry={(19.5 + glowPulse * 2.0).toFixed(1)}
                  fill={`url(#${lampGradId})`}
                />
                <ellipse
                  cx="-1"
                  cy="-31.5"
                  rx={(19 + glowPulse * 1.8).toFixed(1)}
                  ry={(12 + glowPulse * 1.2).toFixed(1)}
                  fill={`url(#${lampGradId})`}
                  opacity="0.72"
                />
              </>
            ) : studioMeta.ambientOverlay === 'lunar-glow' ? (
              /* Round halo centered dead-on cratered moon sphere (0, -36.5) */
              <circle
                cx="0"
                cy="-36.5"
                r={(36.5 + glowPulse * 3.2).toFixed(1)}
                fill={`url(#${lampGradId})`}
              />
            ) : studioMeta.ambientOverlay === 'salt-glow' ? (
              /* Tall faceted crystal oval centered dead-on Himalayan salt rock (0, -36.5) */
              <ellipse
                cx="0"
                cy="-36.5"
                rx={(28.5 + glowPulse * 2.2).toFixed(1)}
                ry={(35.5 + glowPulse * 2.6).toFixed(1)}
                fill={`url(#${lampGradId})`}
              />
            ) : (
              /* Tall vertical oval hugging Lava Lamp glass cone (0, -35.5) */
              <ellipse
                cx="0"
                cy="-35.5"
                rx={(22 + glowPulse * 2.0).toFixed(1)}
                ry={(30 + glowPulse * 2.5).toFixed(1)}
                fill={`url(#${lampGradId})`}
              />
            )}
          </g>
        )}

      {/* Soft Wall Drop Shadow for Flush Gallery Wall Mounts (NO floating desk shadow!) */}
      {!isCard &&
        studioMeta.mountZone === 'left-wall-mount' &&
        studioMeta.motion !== 'pendulum-sway' && (
          <ellipse
            cx="2"
            cy="-24"
            rx="28"
            ry="31"
            fill={theme.shadowsAndGlow.shadowColor}
            opacity={theme.shadowsAndGlow.shadowOpacity * 0.22}
            pointerEvents="none"
          />
        )}

      <g transform={motionTransform}>
        <image
          href={studioMeta.src}
          x={imgX}
          y={imgY}
          width={size}
          height={size}
          preserveAspectRatio={isTopPinned ? 'xMidYMin meet' : 'xMidYMax meet'}
          style={{ filter: roomFilter, imageRendering: 'auto' }}
        />

        {/* Live User Uploaded Photo Composited Cleanly Inside Hero Gold Frame */}
        {id === 'personalized-frame' && pictureFrameConfig.imageDataUrl && (
          <g transform="rotate(-6.5 -19 -26)">
            <defs>
              <clipPath id={photoClipId}>
                <rect x="-29" y="-41" width="20.5" height="27.5" rx="1.5" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${photoClipId})`}>
              <image
                href={pictureFrameConfig.imageDataUrl}
                x="-29"
                y="-41"
                width="20.5"
                height="27.5"
                preserveAspectRatio="xMidYMid slice"
              />
              <polygon points="-29,-41 -17,-41 -29,-24" fill="#FFFFFF" opacity="0.16" />
            </g>
            <rect
              x="-29"
              y="-41"
              width="20.5"
              height="27.5"
              rx="1.5"
              fill="none"
              stroke={
                pictureFrameConfig.frameStyle === 'pastel'
                  ? theme.accentColor.primary
                  : pictureFrameConfig.frameStyle === 'wood'
                    ? '#9C6644'
                    : pictureFrameConfig.frameStyle === 'heart'
                      ? '#F2799B'
                      : '#E8C068'
              }
              strokeWidth="1.6"
            />
          </g>
        )}

        {/* Warm Flickering Candlelight Aligned Dead-On All 3 Scented Candle Flames */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'candle-flicker' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lampGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF2A6" stopOpacity="0.72" />
                <stop offset="52%" stopColor="#FFB84D" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#FFB84D" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g className="cupid-lantern-glow" style={{ transformOrigin: '-9px -60.5px' }}>
              <ellipse cx="-9" cy="-60.5" rx="9.5" ry="11.5" fill={`url(#${lampGradId})`} />
            </g>
            <g className="cupid-lantern-glow" style={{ transformOrigin: '20.5px -44.5px' }}>
              <ellipse cx="20.5" cy="-44.5" rx="8.5" ry="10.5" fill={`url(#${lampGradId})`} />
            </g>
            <g className="cupid-lantern-glow" style={{ transformOrigin: '4.5px -22.5px' }}>
              <ellipse cx="4.5" cy="-22.5" rx="7.5" ry="9.0" fill={`url(#${lampGradId})`} />
            </g>
          </g>
        )}

        {/* Buoyant 60 FPS Animated Lava Blobs Clipped Strictly Inside Lava Lamp Glass Cone */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'lava-blobs' && (
          <g pointerEvents="none">
            <defs>
              <clipPath id={lavaClipId}>
                <polygon points="-5.5,-54.5 5.5,-54.5 11.5,-16 -11.5,-16" />
              </clipPath>
            </defs>
            <g clipPath={`url(#${lavaClipId})`}>
              <circle className="cupid-lava-a" cx="-1.5" cy="-36" r="3.2" fill="#FFE082" opacity="0.62" />
              <circle className="cupid-lava-b" cx="2.5" cy="-31" r="2.7" fill="#FF8EC8" opacity="0.58" />
            </g>
          </g>
        )}

        {/* Rising Silky Incense Smoke Curls Anchored Dead-On Stick Ember Tip (23.5, -59.5) */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'incense-smoke' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lampGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFE082" stopOpacity="0.92" />
                <stop offset="48%" stopColor="#FF7A33" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#FF7A33" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle
              cx="23.5"
              cy="-59.5"
              r="3.6"
              fill={`url(#${lampGradId})`}
              opacity={(0.65 + glowPulse * 0.35).toFixed(2)}
            />
            <path
              className="cupid-steam-a"
              d="M 23.5,-60.5 C 19.5,-66.5 27.5,-72.5 22.5,-79.5"
              fill="none"
              stroke="#E9D8F5"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              className="cupid-steam-b"
              d="M 23.5,-60.5 C 28.5,-67.5 18.5,-73.5 24.5,-81.5"
              fill="none"
              stroke="#FFF2FA"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Rising Wispy Coffee & Tea Steam Curls */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'drink-steam' && (
          <g pointerEvents="none">
            <path
              className="cupid-steam-a"
              d={id === 'coffee-mug' ? 'M -5,-41 C -9,-48 -1,-54 -5,-62' : 'M -5,-36 C -9,-43 -1,-49 -5,-57'}
              fill="none"
              stroke="#FFF6EE"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <path
              className="cupid-steam-b"
              d={id === 'coffee-mug' ? 'M 4,-41 C 8,-48 0,-54 4,-62' : 'M 4,-37 C 8,-44 0,-50 4,-58'}
              fill="none"
              stroke="#FFF0F5"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Sparkling Cascading Fountain Water Droplets Aligned to Left/Right Spouts & Basin */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'fountain-drops' && (
          <g pointerEvents="none" fill="#E6FAFF">
            <circle className="cupid-water-drop-a" cx="-14.5" cy="-30" r="1.4" />
            <circle className="cupid-water-drop-b" cx="14.5" cy="-29" r="1.35" />
            <circle
              cx="0"
              cy="-9.5"
              r="1.4"
              fill="#FFFFFF"
              opacity={(0.3 + glowPulse * 0.65).toFixed(2)}
            />
          </g>
        )}

        {/* Warm Flickering Candlelight Shape-Matched to Jack-o'-Lantern Carved Face Oval */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'pumpkin-flicker' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lampGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF08A" stopOpacity="0.62" />
                <stop offset="58%" stopColor="#FF9E3D" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#FF9E3D" stopOpacity="0" />
              </radialGradient>
            </defs>
            <g className="cupid-lantern-glow" style={{ transformOrigin: '0px -14.5px' }}>
              <ellipse cx="0" cy="-14.5" rx="22" ry="14" fill={`url(#${lampGradId})`} />
            </g>
          </g>
        )}

        {/* Soft Feathered Star Topper Halo & Ornament Twinkles Aligned Dead-On Mini Christmas Tree */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'tree-twinkle' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={`${idPrefix}-tree-star-glow`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF8C4" stopOpacity="0.82" />
                <stop offset="48%" stopColor="#FFE073" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#FFE073" stopOpacity="0" />
              </radialGradient>
              <radialGradient id={`${idPrefix}-tree-bulb-glow`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF5B8" stopOpacity="0.85" />
                <stop offset="52%" stopColor="#FFD266" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#FFD266" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Feathered golden star topper glow centered dead-on (0.0, -61.4) */}
            <circle
              cx="0"
              cy="-61.4"
              r={(10.2 + glowPulse * 1.8).toFixed(1)}
              fill={`url(#${idPrefix}-tree-star-glow)`}
              opacity={(0.65 + glowPulse * 0.35).toFixed(2)}
            />
            <path
              d="M 0,-65.4 L 0.9,-62.3 L 4.0,-61.4 L 0.9,-60.5 L 0,-57.4 L -0.9,-60.5 L -4.0,-61.4 L -0.9,-62.3 Z"
              fill="#FFFDF0"
              opacity={(0.4 + glowPulse * 0.55).toFixed(2)}
            />
            {/* Soft feathered twinkle halos aligned to actual painted tree baubles */}
            {[
              { cx: -7.5, cy: -45.5, ph: 0.4 },
              { cx: 9.5, cy: -39.5, ph: 1.9 },
              { cx: -1.5, cy: -35.5, ph: 2.8 },
              { cx: -14.5, cy: -24.0, ph: 3.7 },
              { cx: 12.5, cy: -24.5, ph: 5.0 },
            ].map((dot, idx) => (
              <circle
                key={idx}
                cx={dot.cx}
                cy={dot.cy}
                r="4.2"
                fill={`url(#${idPrefix}-tree-bulb-glow)`}
                opacity={(0.22 + Math.abs(Math.sin(phase * 2.1 + dot.ph)) * 0.72).toFixed(2)}
              />
            ))}
          </g>
        )}

        {/* Warm Feathered Crystal Moon-Orb Glow on Wall Shelf Display (23.5, -45.5) */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'shelf-orb-glow' && (
          <g pointerEvents="none">
            <defs>
              <radialGradient id={lampGradId} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF7C2" stopOpacity="0.68" />
                <stop offset="52%" stopColor="#FFD86B" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#FFD86B" stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle
              cx="23.5"
              cy="-45.5"
              r={(12.5 + glowPulse * 1.8).toFixed(1)}
              fill={`url(#${lampGradId})`}
              opacity={(0.65 + glowPulse * 0.35).toFixed(2)}
            />
          </g>
        )}

        {/* Musical Sparkle Centered Above Ballerina Crown Inside Open Music Box Lid */}
        {!reducedEffects && !isCard && studioMeta.ambientOverlay === 'music-sparkle' && (
          <g pointerEvents="none">
            <path
              d="M 0.5,-58.2 L 1.6,-55.9 L 3.9,-54.8 L 1.6,-53.7 L 0.5,-51.4 L -0.6,-53.7 L -2.9,-54.8 L -0.6,-55.9 Z"
              fill="#FFF3B0"
              opacity={(0.38 + Math.abs(Math.sin(phase * (isPlaying ? 2.4 : 1.1))) * 0.62).toFixed(2)}
            />
            {isPlaying && (
              <circle
                cx="11.5"
                cy={(-47 - Math.sin(phase * 1.8) * 3.0).toFixed(1)}
                r="1.35"
                fill="#FFE699"
                opacity={(0.4 + glowPulse * 0.5).toFixed(2)}
              />
            )}
          </g>
        )}

        {/* Bespoke Pixel-Aligned Specular Glints for Crystals, Tarot, Hourglass, Potions, Camera & Mirror */}
        {!reducedEffects &&
          !isCard &&
          (studioMeta.ambientOverlay === 'mirror-glint' ||
            studioMeta.ambientOverlay === 'crystal-glint') && (
            <g pointerEvents="none">
              {id === 'tarot-cards' && (
                <>
                  <defs>
                    <radialGradient id={lampGradId} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#FFF4AE" stopOpacity="0.68" />
                      <stop offset="55%" stopColor="#FFD966" stopOpacity="0.22" />
                      <stop offset="100%" stopColor="#FFD966" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <circle
                    cx="0.5"
                    cy="-27.5"
                    r={(11 + glowPulse * 2.0).toFixed(1)}
                    fill={`url(#${lampGradId})`}
                    opacity={(0.55 + glowPulse * 0.4).toFixed(2)}
                  />
                </>
              )}
              {(() => {
                const glints: Array<{ x: number; y: number; r: number; ph: number }> =
                  id === 'film-camera'
                    ? [{ x: 21.5, y: -24.0, r: 3.4, ph: 0 }]
                    : id === 'crystal-collection'
                      ? [
                          { x: 0.5, y: -55.5, r: 3.5, ph: 0 },
                          { x: 15.5, y: -19.5, r: 2.5, ph: 2.1 },
                        ]
                      : id === 'tarot-cards'
                        ? [{ x: 0.5, y: -27.5, r: 3.8, ph: 0 }]
                        : id === 'hourglass'
                          ? [
                              { x: -4.5, y: -47.0, r: 3.0, ph: 0 },
                              { x: 0.0, y: -31.5, r: 2.2, ph: 1.8 },
                            ]
                          : id === 'potion-bottles'
                            ? [
                                { x: -1.5, y: -34.0, r: 3.0, ph: 0 },
                                { x: 17.5, y: -13.0, r: 2.6, ph: 2.4 },
                              ]
                            : [
                                // ribbon-mirror diagonal glass highlights
                                { x: 7.5, y: -37.5, r: 3.4, ph: 0 },
                                { x: -7.5, y: -24.5, r: 2.3, ph: 2.2 },
                              ];
                return glints.map((g, idx) => (
                  <path
                    key={idx}
                    d={`M ${g.x},${g.y - g.r} L ${g.x + g.r * 0.3},${g.y - g.r * 0.3} L ${g.x + g.r},${g.y} L ${g.x + g.r * 0.3},${g.y + g.r * 0.3} L ${g.x},${g.y + g.r} L ${g.x - g.r * 0.3},${g.y + g.r * 0.3} L ${g.x - g.r},${g.y} L ${g.x - g.r * 0.3},${g.y - g.r * 0.3} Z`}
                    fill="#FFF8D6"
                    opacity={(0.32 + Math.abs(Math.sin(phase * 1.6 + g.ph)) * 0.65).toFixed(2)}
                  />
                ));
              })()}
            </g>
          )}

        {/* Cozy 4-Point Sparkles strictly inside Room Customizer Catalog Cards */}
        {isCard && (
          <g pointerEvents="none" fill="#FFE082" stroke={outline} strokeWidth="0.55">
            <path d="M -31,-48 L -29.6,-44.4 L -26,-43 L -29.6,-41.6 L -31,-38 L -32.4,-41.6 L -36,-43 L -32.4,-44.4 Z" />
            <path
              d="M 30,-34 L 31.2,-31 L 34.2,-29.8 L 31.2,-28.6 L 30,-25.6 L 28.8,-28.6 L 25.8,-29.8 L 28.8,-31 Z"
              opacity="0.92"
            />
            <circle cx="26" cy="-54" r="1.4" fill="#FFE8A3" stroke="none" opacity="0.85" />
          </g>
        )}
      </g>
    </g>
  );
};
