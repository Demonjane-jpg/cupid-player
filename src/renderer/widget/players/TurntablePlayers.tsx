import React from 'react';
import { clamp, deriveShadedPlanes, mixHexColors } from '../../../shared/colorEngine';
import { PlayerArtContext } from './playerShared';

/**
 * High-craft Jewel-Toned Filigree & Prismatic-Glass 3D Isometric Renderers for:
 * - vintage-vinyl (signature Cupid Player turntable with luminous wood gradients & prismatic crystal dust cover)
 * - modern-turntable (slimline brushed-aluminum audiophile deck with strobe platter, carbon arm & pitch fader)
 * - gramophone (fixed exterior-only fluted Morning-Glory burnished-gold horn + ornate carved mahogany cabinet)
 * - wooden-music-box-player (heirloom Victorian filigree treasure box inspired by Image 3: prismatic mirror lid,
 *   pleated satin lining, sculpted porcelain ballerina, crystal-covered brass comb/cylinder & seated wind-up key)
 */
export const renderTurntableGroup = (ctx: PlayerArtContext): React.ReactNode => {
  const {
    playerId,
    theme,
    envLightColor,
    envStrength,
    turntableSettings,
    artworkUrl,
    isPlaying,
    volumePercent,
    reducedEffects,
    idPrefix,
    knobHandlers,
    outline,
    outlineOp,
    shadowHex,
    shadowOp,
    angle,
    rad,
    armAngle,
    armLift,
    plinthPlanes,
    vinylPlanes,
    armPlanes,
    knobPlanes,
    accentPlanes,
    creamPlanes,
    metalPlate,
    litAccent,
  } = ctx;

  const labelClipId = `${idPrefix}-lbl-${playerId}`;
  const glassGradId = `${idPrefix}-glass-${playerId}`;
  const woodTopGradId = `${idPrefix}-wtop-${playerId}`;
  const woodFrontGradId = `${idPrefix}-wfr-${playerId}`;
  const goldGradId = `${idPrefix}-gld-${playerId}`;
  const hornGradId = `${idPrefix}-horn-${playerId}`;
  const hornMouthGradId = `${idPrefix}-hmouth-${playerId}`;
  const labelScale = clamp(turntableSettings.vinylLabelScale ?? 0.34, 0.24, 0.48);
  const knobRotation = -135 + (clamp(volumePercent, 0, 100) / 100) * 270;

  const goldBase = mixHexColors('#E6B668', knobPlanes.topFace, 0.38);
  const brass = deriveShadedPlanes(goldBase, shadowHex, envLightColor, envStrength * 0.35);

  const renderSharedDefs = () => (
    <defs>
      <linearGradient id={woodTopGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={plinthPlanes.highlight} />
        <stop offset="55%" stopColor={plinthPlanes.topFace} />
        <stop offset="100%" stopColor={plinthPlanes.midFace} />
      </linearGradient>
      <linearGradient id={woodFrontGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={plinthPlanes.topFace} />
        <stop offset="48%" stopColor={plinthPlanes.midFace} />
        <stop offset="100%" stopColor={plinthPlanes.sideShade} />
      </linearGradient>
      <linearGradient id={goldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF8DE" />
        <stop offset="32%" stopColor={brass.highlight} />
        <stop offset="68%" stopColor={brass.midFace} />
        <stop offset="100%" stopColor={brass.sideShade} />
      </linearGradient>
      <linearGradient id={glassGradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.44" />
        <stop offset="28%" stopColor="#FFD3EA" stopOpacity="0.22" />
        <stop offset="58%" stopColor="#C8ECFF" stopOpacity="0.2" />
        <stop offset="86%" stopColor="#E4CCFF" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#FFF0C8" stopOpacity="0.3" />
      </linearGradient>
    </defs>
  );

  // Shared grooved spinning vinyl platter builder
  const renderSpinningLp = (cx: number, cy: number, rx: number, ry: number, strobeRing = false) => {
    const scaleY = ry / rx;
    const lr = rx * labelScale;
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <ellipse cx="0" cy="2.2" rx={rx + 3.2} ry={ry + 2.1} fill={plinthPlanes.deepShade} stroke={outline} strokeOpacity={outlineOp * 0.85} strokeWidth="1.5" />
        <ellipse
          cx="0"
          cy="1.1"
          rx={rx + 1.6}
          ry={ry + 1.1}
          fill={strobeRing ? '#DCE4F0' : `url(#${goldGradId})`}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.4"
        />
        {strobeRing && (
          <g>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
              const a = ((i * 30 + angle * 0.6) * Math.PI) / 180;
              const sx = Math.cos(a) * (rx + 0.5);
              const sy = Math.sin(a) * (ry + 0.5) + 1.1;
              return sy > 0 ? <circle key={i} cx={sx} cy={sy} r="0.95" fill={isPlaying ? litAccent : '#7C869A'} /> : null;
            })}
          </g>
        )}
        <ellipse cx="0" cy="0" rx={rx} ry={ry} fill={vinylPlanes.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.6" />
        {[0.88, 0.78, 0.68, 0.58, 0.49].map((ratio, idx) => (
          <ellipse
            key={idx}
            cx="0"
            cy="0"
            rx={rx * ratio}
            ry={ry * ratio}
            fill="none"
            stroke={idx % 2 === 0 ? vinylPlanes.specular : vinylPlanes.deepShade}
            strokeOpacity={idx % 2 === 0 ? 0.16 : 0.44}
            strokeWidth="0.88"
          />
        ))}
        {/* Prismatic Opposing Gloss Wedges */}
        <g transform={`scale(1, ${scaleY.toFixed(4)})`}>
          <path d={`M 0,0 L ${-rx * 0.86},${-rx * 0.5} A ${rx},${rx} 0 0,1 ${-rx * 0.36},${-rx * 0.93} Z`} fill="#FFE4F2" opacity="0.18" />
          <path d={`M 0,0 L ${rx * 0.86},${rx * 0.5} A ${rx},${rx} 0 0,1 ${rx * 0.36},${rx * 0.93} Z`} fill="#D4F0FF" opacity="0.15" />
        </g>
        <defs>
          <clipPath id={labelClipId}>
            <circle cx="0" cy="0" r={lr - 1.2} />
          </clipPath>
        </defs>
        <g transform={`scale(1, ${scaleY.toFixed(4)}) rotate(${angle.toFixed(1)})`}>
          <path
            d={`M ${-rx * 0.72},${-rx * 0.18} A ${rx * 0.75},${rx * 0.75} 0 0,1 ${-rx * 0.2},${-rx * 0.72}`}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity={isPlaying ? 0.3 : 0.15}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="0" cy="0" r={lr} fill={accentPlanes.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2.2" />
          {turntableSettings.showAlbumArtOnVinyl && artworkUrl ? (
            <g clipPath={`url(#${labelClipId})`}>
              <image href={artworkUrl} x={-lr} y={-lr} width={lr * 2} height={lr * 2} preserveAspectRatio="xMidYMid slice" />
            </g>
          ) : (
            <>
              <circle cx="0" cy="0" r={lr * 0.62} fill={accentPlanes.topFace} opacity="0.65" />
              <circle cx="0" cy="0" r={lr * 0.35} fill={creamPlanes.topFace} opacity="0.72" />
            </>
          )}
          <circle cx="0" cy="0" r="2.8" fill="#FFF7EE" stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.5" />
        </g>
      </g>
    );
  };

  switch (playerId) {
    case 'vintage-vinyl':
      return (
        <g>
          {renderSharedDefs()}
          <polygon points="94,292 135,342 258,312 222,266" fill={shadowHex} opacity={shadowOp * 0.56} />
          <ellipse cx="101" cy="290" rx="6.5" ry="3.6" fill={plinthPlanes.deepShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.4" />
          <ellipse cx="139" cy="333" rx="7.5" ry="4" fill={plinthPlanes.deepShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.4" />
          <ellipse cx="242" cy="309" rx="7.5" ry="4" fill={plinthPlanes.deepShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.4" />

          {/* Luminous Multi-Stop Gradient Isometric Cabinet */}
          <polygon points="92,266 135,313 135,334 92,287" fill={plinthPlanes.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="135,313 253,285 253,307 135,334" fill={`url(#${woodFrontGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="92,266 210,239 253,285 135,313" fill={`url(#${woodTopGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Delicate Burnished-Gold Corner Trim & Specular Rim */}
          <polyline points="95,267 135,310.5 249,284" fill="none" stroke={`url(#${goldGradId})`} strokeOpacity="0.82" strokeWidth="1.7" strokeLinecap="round" />

          {/* Recessed Brushed Gold/Metal Control Faceplate */}
          <polygon points="182,308 242,294 242,306 182,320" fill={metalPlate} stroke={outline} strokeOpacity={outlineOp * 0.9} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="189" cy="313.5" r="1.15" fill={outline} opacity="0.72" />
          <circle cx="194" cy="312.3" r="1.15" fill={outline} opacity="0.72" />
          <circle cx="199" cy="311.1" r="1.15" fill={outline} opacity="0.72" />
          <line x1="204.5" y1="306.8" x2="204.5" y2="312.6" stroke={outline} strokeOpacity="0.65" strokeWidth="1.2" />
          <line x1="208" y1="306" x2="208" y2="311.8" stroke={outline} strokeOpacity="0.65" strokeWidth="1.2" />
          <polygon points="216,302.5 223.5,300.8 223.5,307.2 216,308.9" fill={`url(#${goldGradId})`} stroke={outline} strokeOpacity={outlineOp * 0.9} strokeWidth="1.2" />
          <polygon points="227,299.9 234.5,298.2 234.5,304.6 227,306.3" fill={`url(#${goldGradId})`} stroke={outline} strokeOpacity={outlineOp * 0.9} strokeWidth="1.2" />
          <circle cx="148" cy="321" r="2.5" fill={isPlaying ? litAccent : knobPlanes.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.2" />
          <circle cx="159" cy="318.5" r="1.9" fill={plinthPlanes.deepShade} stroke={outline} strokeOpacity={outlineOp * 0.85} strokeWidth="1.1" />

          {/* Burnished Brass Hinges */}
          <polygon points="109,261 120,258.5 123,262.5 112,265" fill={`url(#${goldGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.3" />
          <polygon points="184,244 195,241.5 198,245.5 187,248" fill={`url(#${goldGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.3" />

          {renderSpinningLp(168, 274, 44.2, 21.4, false)}

          {/* Articulated Burnished-Gold Tonearm */}
          <g transform="translate(216, 257)">
            <ellipse cx="0" cy="3.5" rx="9" ry="5" fill={armPlanes.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.5" />
            <ellipse cx="0" cy="0.5" rx="8.5" ry="4.5" fill={`url(#${goldGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.5" />
            <circle cx="0" cy="-1.5" r="3.6" fill="#FFF8DE" stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.3" />
            <g transform={`translate(2, ${(4 + armLift * 3).toFixed(1)}) rotate(${(armAngle - 24).toFixed(2)})`} opacity="0.28">
              <path d="M 0,-6 L 6,21 L -2,31" fill="none" stroke={shadowHex} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <g transform={`translate(0, ${(-armLift * 2.5).toFixed(1)}) rotate(${(armAngle - 24).toFixed(2)})`}>
              <rect x="-3.4" y="-11" width="6.8" height="7" rx="2" fill={`url(#${goldGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.4" />
              <path d="M 0,-4 L 6,21 L -2,31" fill="none" stroke={outline} strokeOpacity={outlineOp} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M 0,-4 L 6,21 L -2,31" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="-6.5" y="26.5" width="8.5" height="10" rx="1.8" transform="rotate(28 -2 31)" fill={armPlanes.specular} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.5" />
              <circle cx="-2.2" cy="31.5" r="1.4" fill={outline} />
            </g>
          </g>

          {/* Interactive Burnished-Gold Rotary Volume Knob */}
          <g
            transform="translate(232, 281)"
            style={{ cursor: knobHandlers ? 'ns-resize' : 'default' }}
            pointerEvents={knobHandlers ? 'auto' : 'none'}
            onPointerEnter={() => knobHandlers?.setKnobHover(true)}
            onPointerLeave={() => knobHandlers?.setKnobHover(false)}
            onPointerDown={(e) => knobHandlers?.onPointerDown(e)}
            onPointerMove={(e) => knobHandlers?.onPointerMove(e)}
            onPointerUp={(e) => knobHandlers?.onPointerUp(e)}
            onWheel={(e) => knobHandlers?.onWheel(e)}
            onClick={(e) => e.stopPropagation()}
          >
            <ellipse cx="0" cy="3.4" rx="7.6" ry="4.4" fill={knobPlanes.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.5" />
            <ellipse
              cx="0"
              cy="0"
              rx="7.4"
              ry="4.2"
              fill={knobHandlers?.knobHover || knobHandlers?.knobDragging ? knobPlanes.highlight : `url(#${goldGradId})`}
              stroke={knobHandlers?.knobHover || knobHandlers?.knobDragging ? theme.progressStarColor : outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.5"
            />
            <g transform={`scale(1, 0.56) rotate(${knobRotation.toFixed(1)})`}>
              <line x1="0" y1="0" x2="0" y2="-5.4" stroke={outline} strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>

          {/* Prismatic Crystal 3D Isometric Acrylic Box Dust Cover (Image 3 Crystal Refraction!) */}
          <g pointerEvents="none">
            <polygon points="92,265 103,205 213,182 203,241" fill={`url(#${glassGradId})`} stroke="#FFFFFF" strokeOpacity="0.68" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points="92,265 100,272 110,213 103,205" fill="#FFD3EA" fillOpacity="0.18" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points="203,241 211,248 222,189 213,182" fill="#C8ECFF" fillOpacity="0.16" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points="103,205 213,182 222,189 110,213" fill="#FFFFFF" fillOpacity="0.3" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.35" strokeLinejoin="round" />
            {/* Prismatic Faceted Light Shards Across Glass */}
            <polygon points="122,257 134,199 154,195 142,253" fill="#FFFFFF" fillOpacity="0.2" />
            <polygon points="154,195 168,192 156,250 142,253" fill="#FFD3EA" fillOpacity="0.14" />
            <polygon points="172,246 183,189 191,187.5 180,244.5" fill="#C8ECFF" fillOpacity="0.18" />
            <polyline points="100,272 110,213 222,189 211,248" fill="none" stroke="#FFFFFF" strokeOpacity="0.92" strokeWidth="1.5" strokeLinejoin="round" />
            <line x1="100" y1="272" x2="211" y2="248" stroke="#FFFFFF" strokeOpacity="0.52" strokeWidth="1.1" />
          </g>
        </g>
      );

    case 'modern-turntable': {
      const alu = deriveShadedPlanes(
        mixHexColors('#C8D0DC', theme.widgetBackground.primary, 0.35),
        shadowHex,
        envLightColor,
        envStrength * 0.55
      );
      return (
        <g>
          {renderSharedDefs()}
          <polygon points="93,297 137,341 258,312 217,270" fill={shadowHex} opacity={shadowOp * 0.56} />
          {[
            [102, 294],
            [139, 331],
            [243, 307],
          ].map(([fx, fy], i) => (
            <g key={i}>
              <ellipse cx={fx} cy={fy + 2.5} rx="7.5" ry="4" fill="#2A2730" stroke={outline} strokeWidth="1.3" />
              <ellipse cx={fx} cy={fy} rx="7.5" ry="3.8" fill="#E8EEF6" stroke={outline} strokeWidth="1.3" />
            </g>
          ))}
          <polygon points="90,277 136,317 136,329 90,289" fill={alu.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="136,317 254,289 254,301 136,329" fill={alu.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="90,277 208,250 254,289 136,317" fill={alu.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polyline points="136,321 252,293" fill="none" stroke={isPlaying ? litAccent : accentPlanes.topFace} strokeOpacity="0.88" strokeWidth="1.9" strokeLinecap="round" />
          <polyline points="94,278 136,314.5 250,288" fill="none" stroke="#FFFFFF" strokeOpacity="0.78" strokeWidth="1.4" />

          <polygon points="122,298 135,295 142,301 129,304" fill={isPlaying ? litAccent : '#484556'} stroke={outline} strokeWidth="1.3" />
          <ellipse cx="114" cy="291" rx="4" ry="2.2" fill={accentPlanes.topFace} stroke={outline} strokeWidth="1.1" />
          <ellipse cx="122" cy="288" rx="4" ry="2.2" fill="#8C94A8" stroke={outline} strokeWidth="1.1" />

          {renderSpinningLp(164, 279, 43, 20.8, true)}

          <g>
            <polygon points="222,276 232,273.5 247,287 237,289.5" fill="#2E2B38" stroke={outline} strokeWidth="1.3" />
            <line x1="227" y1="276" x2="242" y2="288" stroke="#A8B4C8" strokeWidth="1.4" />
            <polygon points="231,279 239,277 242,280 234,282" fill={accentPlanes.highlight} stroke={outline} strokeWidth="1.2" />
            {[0, 1, 2, 3, 4].map((t) => (
              <line key={t} x1={219 + t * 3.5} y1={278 + t * 2.8} x2={221 + t * 3.5} y2={277.5 + t * 2.8} stroke={outline} strokeWidth="1" />
            ))}
          </g>

          <g transform="translate(212, 261)">
            <ellipse cx="0" cy="3" rx="9.5" ry="5.2" fill="#32303D" stroke={outline} strokeWidth="1.5" />
            <circle cx="0" cy="-1" r="5" fill="#E8EEF6" stroke={outline} strokeWidth="1.4" />
            <circle cx="0" cy="-1" r="2.2" fill="#2A2733" />
            <g transform={`translate(2, ${(4 + armLift * 3).toFixed(1)}) rotate(${(armAngle - 24).toFixed(2)})`} opacity="0.26">
              <line x1="0" y1="-9" x2="2" y2="33" stroke={shadowHex} strokeWidth="4" strokeLinecap="round" />
            </g>
            <g transform={`translate(0, ${(-armLift * 2.4).toFixed(1)}) rotate(${(armAngle - 24).toFixed(2)})`}>
              <rect x="-4" y="-12" width="8" height="7" rx="2" fill="#E8EEF6" stroke={outline} strokeWidth="1.3" />
              <line x1="0" y1="-6" x2="2" y2="31" stroke={outline} strokeWidth="4.4" strokeLinecap="round" />
              <line x1="0" y1="-6" x2="2" y2="31" stroke="#3E3B4A" strokeWidth="2.2" strokeLinecap="round" />
              <polygon points="-2,27 6,27 5,36 -1,36" fill={accentPlanes.highlight} stroke={outline} strokeWidth="1.3" />
            </g>
          </g>

          {/* Prismatic Smoked-Crystal Minimalist Dust Shield */}
          <g pointerEvents="none">
            <polygon points="90,276 105,222 216,197 202,250" fill={`url(#${glassGradId})`} stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.25" strokeLinejoin="round" />
            <polygon points="105,222 216,197 221,201 110,226" fill="#FFFFFF" fillOpacity="0.34" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="1.2" />
            <polygon points="128,266 142,216 158,212 144,262" fill="#FFFFFF" fillOpacity="0.2" />
          </g>
        </g>
      );
    }

    case 'gramophone': {
      // FIXED GRAMOPHONE: Sculpted burnished-gold Morning-Glory horn whose flute lines strictly follow the
      // exterior brass cone and stop cleanly behind the scalloped bell rim — NEVER crossing the open bell mouth!
      const wood = plinthPlanes;
      return (
        <g>
          {renderSharedDefs()}
          <defs>
            <linearGradient id={hornGradId} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#FFF7DC" />
              <stop offset="28%" stopColor={brass.highlight} />
              <stop offset="68%" stopColor={brass.midFace} />
              <stop offset="100%" stopColor={brass.sideShade} />
            </linearGradient>
            <radialGradient id={hornMouthGradId} cx="58%" cy="52%" r="55%">
              <stop offset="0%" stopColor="#1D1114" />
              <stop offset="52%" stopColor={brass.deepShade} />
              <stop offset="86%" stopColor={brass.sideShade} />
              <stop offset="100%" stopColor={brass.midFace} />
            </radialGradient>
          </defs>

          <polygon points="114,306 164,339 232,315 184,284" fill={shadowHex} opacity={shadowOp * 0.58} />

          {/* 1. ORNATE CARVED 3D ISOMETRIC MAHOGANY CABINET WITH GOLD FILIGREE */}
          <polygon points="116,298 164,327 164,335 116,306" fill={wood.deepShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="164,327 226,304 226,312 164,335" fill={wood.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="120,276 164,303 164,327 120,299" fill={wood.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="164,303 222,282 222,305 164,327" fill={`url(#${woodFrontGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Gilded Carved Filigree Panel Frames */}
          <polygon points="126,285 158,304 158,319 126,300" fill={wood.deepShade} fillOpacity="0.45" stroke={`url(#${goldGradId})`} strokeOpacity="0.72" strokeWidth="1.2" />
          <polygon points="170,305 216,288 216,302 170,319" fill={wood.sideShade} fillOpacity="0.45" stroke={`url(#${goldGradId})`} strokeOpacity="0.78" strokeWidth="1.2" />
          {/* Jeweled Gold Crest Medallion on Front Panel */}
          <ellipse cx="193" cy="304" rx="6.2" ry="4.4" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.2" />
          <ellipse cx="193" cy="304" rx="2.8" ry="2" fill={accentPlanes.highlight} />
          {/* Beveled Top Deck */}
          <polygon points="116,274 176,253 226,280 164,303" fill={`url(#${woodTopGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polyline points="119,275 164,301 223,280" fill="none" stroke={`url(#${goldGradId})`} strokeOpacity="0.78" strokeWidth="1.4" />

          {/* Seated Side Brass Winding Crank with Gilded Bushing & Turned Wood Grip */}
          <ellipse cx="222" cy="295" rx="3" ry="4.4" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.1" />
          <path d="M 222,295 L 235,293 L 238,305" fill="none" stroke={outline} strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 222,295 L 235,293 L 238,305" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="241" cy="307" rx="4.5" ry="2.8" fill={wood.topFace} stroke={outline} strokeWidth="1.4" />

          {/* 2. BRASS PLATTER & SPINNING SHELLAC 78 RPM RECORD */}
          <g transform="translate(170, 276)">
            <ellipse cx="0" cy="2" rx="33" ry="15" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.5" />
            <ellipse cx="0" cy="0" rx="31" ry="13.8" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.5" />
            <ellipse cx="0" cy="0" rx="25" ry="11" fill="none" stroke={vinylPlanes.specular} strokeOpacity="0.16" strokeWidth="0.9" />
            <ellipse cx="0" cy="0" rx="19" ry="8.4" fill="none" stroke={vinylPlanes.specular} strokeOpacity="0.14" strokeWidth="0.9" />
            <g transform={`scale(1, 0.445) rotate(${angle.toFixed(1)})`}>
              <path d="M -22,-6 A 23,23 0 0,1 -6,-22" fill="none" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="0" cy="0" r="9.5" fill={accentPlanes.midFace} stroke={outline} strokeWidth="1.8" />
              <circle cx="0" cy="0" r="2.2" fill="#FFF8DE" stroke={outline} strokeWidth="1.2" />
            </g>
          </g>

          {/* 3. CONNECTED BACK-CORNER BRASS GOOSENECK BRACKET + TONEARM + REPRODUCER */}
          <ellipse cx="204" cy="270" rx="7.2" ry="3.9" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.5" />
          <path d="M 204,269 C 216,257 214,242 199,237" fill="none" stroke={outline} strokeWidth="7.4" strokeLinecap="round" />
          <path d="M 204,269 C 216,257 214,242 199,237" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="4" strokeLinecap="round" />
          <path d="M 202,262 C 194,266 186,272 179,278" fill="none" stroke={outline} strokeWidth="4.6" strokeLinecap="round" />
          <path d="M 202,262 C 194,266 186,272 179,278" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="177" cy="279" r="4.6" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.4" />
          <circle cx="177" cy="279" r="2.1" fill="#FFF8DE" />

          {/* 4. SCULPTED FLUTED MORNING-GLORY BRASS HORN (Exact Tangent Connection at Top & Bottom Rim!) */}
          <g>
            {/* Exterior Tapered Brass Cone Shell — Mathematically C1-Tangent to Bell Ellipse at (137.8, 194.0) & (147.4, 249.5) */}
            <path
              d="M 199,235 C 185,220 163,197.5 137.8,194.0 L 147.4,249.5 C 169,246 186,244 199,241 Z"
              fill={`url(#${hornGradId})`}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.95"
              strokeLinejoin="round"
            />
            {/* Exterior Brass Fluted Petal Ribs — Terminate on Exact Calculated Rim Points Behind Bell Ellipse */}
            <path d="M 197,236 Q 177,218 150.6,203.0" fill="none" stroke="#FFF8DE" strokeOpacity="0.82" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 197,238 Q 178,227 157.1,218.4" fill="none" stroke={outline} strokeOpacity="0.48" strokeWidth="1.25" strokeLinecap="round" />
            <path d="M 197,239.5 Q 178,236 157.4,235.0" fill="none" stroke="#FFF8DE" strokeOpacity="0.58" strokeWidth="1.35" strokeLinecap="round" />
            <path d="M 197,241 Q 176,243 153.3,244.9" fill="none" stroke={outline} strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
            {/* Turned Brass Collar Band at Throat Joint */}
            <ellipse cx="198" cy="238" rx="3.2" ry="4.5" transform="rotate(-12 198 238)" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.3" />

            {/* Scalloped Golden Bell Rim + Recessed Deeply Shaded Interior Mouth Drawn Cleanly ON TOP */}
            <ellipse
              cx="140"
              cy="222"
              rx="17.5"
              ry="28.5"
              transform="rotate(-12 140 222)"
              fill={`url(#${goldGradId})`}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="2"
            />
            <ellipse
              cx="141.5"
              cy="222.5"
              rx="13.2"
              ry="22.5"
              transform="rotate(-12 141.5 222.5)"
              fill={`url(#${hornMouthGradId})`}
              stroke={outline}
              strokeOpacity="0.72"
              strokeWidth="1.4"
            />
            {/* Deep Inner Acoustic Throat Aperture */}
            <ellipse cx="145" cy="224" rx="5.8" ry="10.2" transform="rotate(-12 145 224)" fill="#180D10" />
            {/* Luminous Curved Specular Glint Centered Strictly Inside Left Golden Bell Rim */}
            <g transform="translate(140, 222) rotate(-12)">
              <path
                d="M -9.4,-19.2 A 15.2,25.3 0 0,0 -9.4,19.6"
                fill="none"
                stroke="#FFF9E6"
                strokeOpacity="0.88"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          </g>
        </g>
      );
    }

    case 'wooden-music-box-player': {
      // COMPLETE HEIRLOOM REDESIGN INSPIRED BY IMAGE 3:
      // Ornate Victorian mahogany & gold-filigree treasure music box, prismatic crystal mirror lid,
      // pleated satin lining, sculpted porcelain ballerina, crystal-covered brass comb/cylinder & seated wind-up key!
      const wood = plinthPlanes;
      const velvet = deriveShadedPlanes(
        mixHexColors(theme.accentColor.primary, '#7A4369', 0.45),
        shadowHex,
        envLightColor,
        envStrength * 0.35
      );
      const swayX = isPlaying && !reducedEffects ? Math.sin(rad * 1.4) * 2.0 : 0;
      const tutuScaleX = isPlaying && !reducedEffects ? 0.88 + 0.12 * Math.abs(Math.cos(rad * 1.4)) : 1;
      const armTilt = isPlaying && !reducedEffects ? Math.sin(rad * 1.4) * 5.5 : 0;

      return (
        <g>
          {renderSharedDefs()}
          <polygon points="100,295 162,337 244,308 184,270" fill={shadowHex} opacity={shadowOp * 0.58} />

          {/* 1. OPEN HINGED VICTORIAN LID WITH PRISMATIC CRYSTAL MIRROR & GOLD FILIGREE */}
          <polygon points="104,264 111,201 196,177 190,240" fill={wood.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="111,201 196,177 203,182 118,206" fill={`url(#${woodTopGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Inner Gold-Framed Prismatic Mirror Panel */}
          <polygon points="112,258 118,208 191,187 185,237" fill={theme.nightScenery.skyTop} stroke={`url(#${goldGradId})`} strokeWidth="2.1" strokeLinejoin="round" />
          {/* Prismatic Crystal Mirror Refraction Shards (Image 3 Crystal Lid Feel!) */}
          <polygon points="114,256 120,210 144,203 136,249" fill="#FFD3EA" fillOpacity="0.22" />
          <polygon points="136,249 144,203 162,198 154,244" fill="#C8ECFF" fillOpacity="0.2" />
          <polygon points="164,242 172,195 182,192 174,239" fill="#FFFFFF" fillOpacity="0.16" />
          {/* Delicate Gold Crest Scrollwork & Crescent Moon Inlay Inside Mirror */}
          <path d="M 142,202 Q 155,193 168,195" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="173" cy="209" r="5.5" fill="#FFF2B8" />
          <circle cx="175.4" cy="207.5" r="4.5" fill={theme.nightScenery.skyTop} />
          <circle cx="131" cy="221" r="1.4" fill="#FFF8DD" />
          <circle cx="147" cy="212" r="1.2" fill="#FFF8DD" />
          {/* Articulated Burnished-Gold Lid Stay Arm Connecting Lid to Right Rim */}
          <line x1="187" y1="226" x2="207" y2="254" stroke={outline} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="187" y1="226" x2="207" y2="254" stroke={`url(#${goldGradId})`} strokeWidth="1.5" strokeLinecap="round" />

          {/* 2. ORNATE 3D CARVED MAHOGANY & GOLD-FILIGREE CHEST BASE */}
          {/* Pleated Velvet Interior Top Tray */}
          <polygon points="104,264 190,240 240,274 160,300" fill={velvet.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Cushioned Velvet Rim & Soft Satin Pleat Creases */}
          <polygon points="111,265 189,243 233,273 160,295" fill={velvet.sideShade} stroke={`url(#${goldGradId})`} strokeWidth="2.1" strokeLinejoin="round" />
          <path d="M 122,268 Q 134,274 128,280" fill="none" stroke={velvet.highlight} strokeOpacity="0.42" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M 176,251 Q 186,256 180,261" fill="none" stroke={velvet.highlight} strokeOpacity="0.42" strokeWidth="1.2" strokeLinecap="round" />

          {/* Left Shaded Chest Wall + Carved Gold-Trimmed Panel */}
          <polygon points="104,264 160,300 160,328 104,292" fill={wood.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="111,275 153,302 153,318 111,291" fill={wood.deepShade} fillOpacity="0.45" stroke={`url(#${goldGradId})`} strokeOpacity="0.72" strokeWidth="1.2" />
          {/* Front-Right Lustrous Chest Wall + Filigree Scrollwork + Jeweled Heart Clasp */}
          <polygon points="160,300 240,274 240,302 160,328" fill={`url(#${woodFrontGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="167,304 233,282 233,298 167,320" fill={wood.sideShade} fillOpacity="0.4" stroke={`url(#${goldGradId})`} strokeOpacity="0.78" strokeWidth="1.2" />
          {/* Filigree Flourish Curls Flanking Front Clasp */}
          <path d="M 174,311 Q 183,304 191,306" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M 226,294 Q 217,295 210,299" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.3" strokeLinecap="round" />
          {/* Ornate Gold Escutcheon & Faceted Heart Jewel Clasp */}
          <polygon points="194,291 208,286.5 208,301 194,305.5" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M 201,294.5 C 199.4,292 196.6,293.5 198,296.8 L 201,299.6 L 204,296.8 C 205.4,293.5 202.6,292 201,294.5 Z" fill={accentPlanes.highlight} stroke={outline} strokeWidth="0.9" />
          {/* Carved Brass Corner Claw Feet */}
          <ellipse cx="108" cy="295" rx="4.5" ry="2.6" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.2" />
          <ellipse cx="160" cy="329" rx="5.5" ry="3" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.2" />
          <ellipse cx="236" cy="304" rx="5" ry="2.8" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.2" />

          {/* 3. PROPERLY SEATED ANTIQUE CLOVER-LEAF BRASS WIND-UP KEY (Plugged Flush into Right Wall Bushing!) */}
          <g>
            {/* Gilded Keyhole Collar Seated Flush on Right Wall at (240, 287) */}
            <ellipse cx="240" cy="287" rx="2.8" ry="4.6" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.2" />
            {/* Short Tapered Brass Shaft Plugging Straight Into Collar */}
            <line x1="240" y1="287" x2="249" y2="284" stroke={outline} strokeWidth="4.2" strokeLinecap="round" />
            <line x1="240" y1="287" x2="249" y2="284" stroke={`url(#${goldGradId})`} strokeWidth="2.1" strokeLinecap="round" />
            {/* Ornate Antique Clover-Leaf Bow Handle Connected Directly to Shaft End (249,284) */}
            <circle cx="250" cy="279.5" r="4.2" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.4" />
            <circle cx="250" cy="279.5" r="1.6" fill={velvet.deepShade} />
            <circle cx="252" cy="287.5" r="4.2" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.4" />
            <circle cx="252" cy="287.5" r="1.6" fill={velvet.deepShade} />
            <circle cx="255" cy="283" r="3" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.3" />
          </g>

          {/* 4. CRYSTAL-COVERED BRASS CLOCKWORK MOVEMENT COMPARTMENT (Right Interior Bay — Authentic Detail!) */}
          <g>
            {/* Recessed Gold-Framed Compartment */}
            <polygon points="181,263 204,256 225,270 202,277" fill="#231720" stroke={`url(#${goldGradId})`} strokeWidth="1.6" strokeLinejoin="round" />
            {/* Rotating Studded Golden Brass Drum Cylinder */}
            <g transform="translate(201, 263) rotate(-18)">
              <rect x="-10" y="-4" width="20" height="8" rx="3.5" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.1" />
              {/* Tiny Raised Musical Pins Catching Light */}
              {[-6, -2, 2, 6].map((px, i) => (
                <circle key={i} cx={px} cy={((i * 2 + Math.floor(angle / 25)) % 5) - 2} r="0.85" fill="#FFF9E6" />
              ))}
            </g>
            {/* Gleaming Multi-Tooth Steel/Brass Music Comb */}
            <polygon points="196,269 214,264 218,268 200,273" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="0.9" />
            {[0, 1, 2, 3, 4, 5].map((t) => (
              <line key={t} x1={194 + t * 2.8} y1={266.5 - t * 0.85} x2={199 + t * 2.8} y2={270.5 - t * 0.85} stroke="#FFF6DC" strokeWidth="1" />
            ))}
            {/* Miniature Brass Clockwork Gear Wheel */}
            <g transform={`translate(214, 269) rotate(${(angle * 1.6).toFixed(1)})`}>
              <circle cx="0" cy="0" r="3.4" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="0.9" strokeDasharray="2 1" />
              <circle cx="0" cy="0" r="1.2" fill="#231720" />
            </g>
            {/* Beveled Prismatic Crystal Pane Over Movement Bay */}
            <polygon points="181,263 204,256 225,270 202,277" fill={`url(#${glassGradId})`} opacity="0.52" pointerEvents="none" />
          </g>

          {/* 5. GILDED MIRROR STAGE & SCULPTED ILLUSTRATED PORCELAIN BALLERINA (Graceful, Detailed, Zero Stick-Figure!) */}
          <ellipse cx="155" cy="274" rx="19" ry="8.2" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="1.5" />
          <ellipse cx="155" cy="273.5" rx="15" ry="6.2" fill={creamPlanes.specular} fillOpacity="0.85" stroke={outline} strokeOpacity="0.45" strokeWidth="0.9" />
          <g transform={`translate(${(155 + swayX).toFixed(2)}, 273) rotate(${(armTilt * 0.3).toFixed(1)})`}>
            {/* Graceful Sculpted Standing Leg & Arabesque Raised Leg with Pink Pointe Ribbons */}
            <path d="M -1.5,0 L -2.2,-11 L 1.6,-11 L 1.2,0 Z" fill="#FFF3EA" stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M 1.2,-9 Q 7,-9 11,-4 Q 10,-2 8,-3 Q 5,-6 1,-6 Z" fill="#FFF3EA" stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />
            {/* Tiny Pink Satin Pointe Slippers */}
            <ellipse cx="0" cy="0" rx="2.4" ry="1.3" fill={accentPlanes.midFace} stroke={outline} strokeWidth="0.9" />
            <ellipse cx="10.2" cy="-3.3" rx="2.2" ry="1.2" transform="rotate(24 10.2 -3.3)" fill={accentPlanes.midFace} stroke={outline} strokeWidth="0.9" />

            {/* Multi-Layered Pleated Luminous Tulle Tutu Skirt with Satin Highlights */}
            <g transform={`scale(${tutuScaleX.toFixed(3)}, 1)`}>
              {/* Back Underskirt */}
              <path
                d="M -17,-12 C -14,-19 -6,-21 0,-21 C 6,-21 14,-19 17,-12 C 11,-7 -11,-7 -17,-12 Z"
                fill={accentPlanes.sideShade}
                stroke={outline}
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Main Layered Scalloped Pink Tulle Tutu */}
              <path
                d="M -16,-13 C -12,-20 -5,-22 0,-22 C 5,-22 12,-20 16,-13 C 12,-10 8,-12 4,-10 C 0,-8 -4,-12 -8,-10 C -12,-9 -14,-11 -16,-13 Z"
                fill={accentPlanes.highlight}
                stroke={outline}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              {/* Delicate Tulle Pleat Highlight Lines & Golden Waist Sash */}
              <path d="M -9,-15 L -12,-11 M -3,-16 L -4,-10 M 3,-16 L 4,-10 M 9,-15 L 12,-11" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round" />
              <ellipse cx="0" cy="-19.5" rx="4.6" ry="1.6" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="0.9" />
            </g>

            {/* Sculpted Fitted Corset Bodice */}
            <path d="M -4,-19.5 L -4.8,-27.5 Q 0,-29 4.8,-27.5 L 4,-19.5 Z" fill={accentPlanes.midFace} stroke={outline} strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M -2,-26.5 L 0,-23 L 2,-26.5" fill="none" stroke={`url(#${goldGradId})`} strokeWidth="1.1" />

            {/* Gracefully Tapered Raised Ballet Arms in En Haut Crown Pose */}
            <path d="M -4.2,-26.5 C -11,-30 -12,-39 -4.5,-42 C -3.2,-42.5 -2.5,-41 -3.8,-40 C -9.2,-37.5 -8.8,-31.5 -3.5,-28.2 Z" fill="#FFF3EA" stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />
            <path d="M 4.2,-26.5 C 11,-30 12,-39 4.5,-42 C 3.2,-42.5 2.5,-41 3.8,-40 C 9.2,-37.5 8.8,-31.5 3.5,-28.2 Z" fill="#FFF3EA" stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />

            {/* Expressive Porcelain Head, Flowing Sculpted Hair, Chignon Bun & Golden Tiara */}
            <circle cx="0" cy="-32.5" r="5" fill="#FFF3EA" stroke={outline} strokeWidth="1.35" />
            {/* Soft Rosy Cheeks & Peaceful Closed Lashes */}
            <circle cx="-2.4" cy="-31.5" r="0.9" fill="#F59BB0" opacity="0.65" />
            <circle cx="2.4" cy="-31.5" r="0.9" fill="#F59BB0" opacity="0.65" />
            <path d="M -2.6,-32.8 Q -1.6,-32 -0.8,-32.8 M 0.8,-32.8 Q 1.6,-32 2.6,-32.8" fill="none" stroke={outline} strokeWidth="0.9" strokeLinecap="round" />
            {/* Sculpted Swept Hair & Top Chignon Bun */}
            <path d="M -5.2,-32.8 C -5.5,-38 5.5,-38 5.2,-32.8 C 3.2,-34.8 -3.2,-34.8 -5.2,-32.8 Z" fill={wood.midFace} stroke={outline} strokeWidth="1.2" />
            <circle cx="0" cy="-38.8" r="2.7" fill={wood.midFace} stroke={outline} strokeWidth="1.2" />
            {/* Tiny Golden Jeweled Tiara Crown */}
            <path d="M -3.2,-36.8 L -1.5,-38.8 L 0,-37.5 L 1.5,-38.8 L 3.2,-36.8 Z" fill={`url(#${goldGradId})`} stroke={outline} strokeWidth="0.9" strokeLinejoin="round" />
          </g>
        </g>
      );
    }

    default:
      return null;
  }
};
