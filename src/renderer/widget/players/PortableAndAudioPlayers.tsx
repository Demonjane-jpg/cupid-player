import React from 'react';
import { deriveShadedPlanes, mixHexColors } from '../../../shared/colorEngine';
import { PlayerArtContext, PlayerGlassScreen } from './playerShared';

/**
 * High-craft 3D isometric renderers for:
 * - retro-boombox
 * - cassette-player
 * - walkman
 * - portable-cd
 * - ipod-classic
 * - vintage-radio
 * - retro-alarm-clock
 * - bluetooth-speaker
 * - retro-stereo-system
 * - reel-to-reel
 */
export const renderPortableAndAudioGroup = (ctx: PlayerArtContext): React.ReactNode => {
  const {
    playerId,
    theme,
    envLightColor,
    envStrength,
    isPlaying,
    reducedEffects,
    idPrefix,
    outline,
    outlineOp,
    shadowHex,
    shadowOp,
    angle,
    rad,
    pulse,
    wooferScale,
    plinthPlanes,
    vinylPlanes,
    knobPlanes,
    accentPlanes,
    creamPlanes,
    metalPlate,
    litAccent,
  } = ctx;

  const cdGradId = `${idPrefix}-cd-${playerId}`;
  const screenClipId = `${idPrefix}-scr-${playerId}`;

  switch (playerId) {
    case 'retro-boombox': {
      const body = deriveShadedPlanes(
        mixHexColors(theme.recordPlayerBody.primary, '#9C6B62', 0.35),
        shadowHex,
        envLightColor,
        envStrength * 0.72
      );
      return (
        <g>
          {/* Grounded 3D Shadow */}
          <polygon points="94,316 110,334 252,334 242,316" fill={shadowHex} opacity={shadowOp * 0.58} />
          {/* Telescoping Chrome Whip Antenna Mounted Cleanly on Back-Right Top */}
          <line x1="214" y1="234" x2="248" y2="195" stroke={outline} strokeWidth="3.6" strokeLinecap="round" />
          <line x1="214" y1="234" x2="248" y2="195" stroke={metalPlate} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="248" cy="195" r="2.8" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />

          {/* Sculpted Chrome Carry Handle Mounted on Top Deck Brackets */}
          <rect x="131" y="232" width="10" height="8" rx="1.5" fill={body.deepShade} stroke={outline} strokeWidth="1.4" />
          <rect x="205" y="232" width="10" height="8" rx="1.5" fill={body.deepShade} stroke={outline} strokeWidth="1.4" />
          <path d="M 136,235 L 136,217 Q 136,212 142,212 L 204,212 Q 210,212 210,217 L 210,235" fill="none" stroke={outline} strokeWidth="7.8" strokeLinecap="round" />
          <path d="M 136,235 L 136,217 Q 136,212 142,212 L 204,212 Q 210,212 210,217 L 210,235" fill="none" stroke={metalPlate} strokeWidth="4" strokeLinecap="round" />

          {/* 3D Isometric Depth: Left Shaded Side Wall + Top Bevel Deck (True Parallel 3D Prism) */}
          <polygon points="94,234 104,244 104,326 94,316" fill={body.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="94,234 238,234 248,244 104,244" fill={body.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Front Faceplate */}
          <rect x="104" y="244" width="144" height="82" rx="4" fill={body.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" />
          <line x1="108" y1="246.5" x2="244" y2="246.5" stroke={body.specular} strokeOpacity="0.6" strokeWidth="1.3" />

          {/* Brushed Metal Radio Tuning Strip */}
          <rect x="110" y="250" width="132" height="14" rx="3" fill={metalPlate} stroke={outline} strokeWidth="1.4" />
          <rect x="116" y="254" width="84" height="6" rx="1.5" fill={vinylPlanes.midFace} />
          {[0, 1, 2, 3, 4, 5, 6].map((t) => (
            <line key={t} x1={122 + t * 12} y1="255" x2={122 + t * 12} y2="259" stroke={creamPlanes.specular} strokeOpacity="0.45" strokeWidth="0.9" />
          ))}
          <rect x={128 + pulse * 38} y="253" width="2.6" height="8" rx="1" fill={litAccent} />
          <circle cx="214" cy="257" r="3.4" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />
          <circle cx="228" cy="257" r="3.4" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />

          {/* Dual 2-Way Speakers (Pulsing Ribbed Woofers + Tweeter Domes) */}
          {[129, 223].map((cx, idx) => (
            <g key={idx}>
              <circle cx={cx} cy="296" r="21" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.8" />
              <circle cx={cx} cy="296" r="17.5" fill="none" stroke={metalPlate} strokeWidth="1.6" />
              <g transform={`translate(${cx}, 296) scale(${wooferScale.toFixed(3)})`}>
                <circle cx="0" cy="0" r="14" fill={body.deepShade} stroke={outline} strokeWidth="1.2" />
                <circle cx="0" cy="0" r="9.5" fill={vinylPlanes.deepShade} stroke={metalPlate} strokeOpacity="0.35" strokeWidth="1" />
                <circle cx="0" cy="0" r="4.6" fill={metalPlate} stroke={outline} strokeWidth="1.2" />
              </g>
              {/* Mini Corner Tweeter */}
              <circle cx={idx === 0 ? cx - 14 : cx + 14} cy="272" r="4.4" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.2" />
              <circle cx={idx === 0 ? cx - 14 : cx + 14} cy="272" r="1.8" fill={metalPlate} />
            </g>
          ))}

          {/* Center Smoked-Glass Cassette Door & Live Stereo LED Bar */}
          <rect x="155" y="269" width="42" height="33" rx="4" fill={body.deepShade} stroke={outline} strokeWidth="1.6" />
          <rect x="159" y="274" width="34" height="15" rx="2.2" fill={creamPlanes.topFace} stroke={outline} strokeWidth="1.2" />
          <rect x="163" y="278" width="26" height="7" rx="1.5" fill={vinylPlanes.midFace} />
          {[168, 184].map((rx, i) => (
            <g key={i} transform={`translate(${rx}, 281.5) rotate(${(angle * 2.1).toFixed(1)})`}>
              <circle cx="0" cy="0" r="3.6" fill={creamPlanes.specular} />
              <line x1="-2.6" y1="0" x2="2.6" y2="0" stroke={outline} strokeWidth="1.2" />
              <line x1="0" y1="-2.6" x2="0" y2="2.6" stroke={outline} strokeWidth="1.2" />
            </g>
          ))}
          {[0, 1, 2, 3, 4].map((i) => {
            const h = isPlaying && !reducedEffects ? 2 + Math.round(Math.abs(Math.sin(rad * (2.2 + i * 0.55))) * 5.5) : 2;
            return <rect key={i} x={160 + i * 6.5} y={299 - h} width="4.4" height={h} rx="0.9" fill={i % 2 === 0 ? litAccent : accentPlanes.topFace} />;
          })}
          {/* 5 Sculpted Metallic Transport Keys */}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={156 + i * 8.2} y="307" width="6.6" height="12" rx="1.4" fill={metalPlate} stroke={outline} strokeWidth="1.2" />
          ))}
          {/* Rubber Feet */}
          <rect x="112" y="325" width="14" height="4.5" rx="1.5" fill={body.deepShade} stroke={outline} strokeWidth="1.2" />
          <rect x="226" y="325" width="14" height="4.5" rx="1.5" fill={body.deepShade} stroke={outline} strokeWidth="1.2" />
        </g>
      );
    }

    case 'cassette-player': {
      // True 3D isometric hi-fi cassette deck + grounded plush over-ear headphones plugged into the front jack!
      const body = deriveShadedPlanes(
        mixHexColors(theme.recordPlayerBody.primary, '#8E7B9C', 0.42),
        shadowHex,
        envLightColor,
        envStrength * 0.72
      );
      return (
        <g>
          {/* Grounded Shadow Under Deck & Headphones */}
          <ellipse cx="154" cy="326" rx="58" ry="12" fill={shadowHex} opacity={shadowOp * 0.56} />
          <ellipse cx="228" cy="316" rx="22" ry="9" fill={shadowHex} opacity={shadowOp * 0.5} />

          {/* 3D Isometric Deck Chassis (True Parallel 3D Prism: Left Shaded Side + Top Deck + Front Faceplate) */}
          <polygon points="92,238 104,250 104,322 92,310" fill={body.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="92,238 190,238 202,250 104,250" fill={body.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Flush Recessed Top Transport Piano Keys Set Inside Top Surface */}
          {[0, 1, 2, 3, 4].map((i) => (
            <polygon
              key={i}
              points={`${108 + i * 16},247 ${102 + i * 16},241 ${114 + i * 16},241 ${120 + i * 16},247`}
              fill={i === 1 ? accentPlanes.topFace : metalPlate}
              stroke={outline}
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          ))}
          {/* Front Metallic-Trimmed Deck Face */}
          <rect x="104" y="250" width="98" height="72" rx="3.5" fill={body.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" />
          <rect x="109" y="254" width="88" height="15" rx="2.5" fill={metalPlate} stroke={outline} strokeWidth="1.3" />
          {/* Dual Illuminated Analog VU Meters in Top Strip */}
          {[114, 142].map((vx, i) => (
            <g key={i}>
              <rect x={vx} y="256.5" width="23" height="10" rx="1.8" fill={creamPlanes.topFace} stroke={outline} strokeWidth="1.1" />
              <line x1={vx + 11.5} y1="266" x2={vx + 7 + (i === 0 ? pulse : 1 - pulse) * 10} y2="258.5" stroke={outline} strokeWidth="1.3" />
            </g>
          ))}
          {/* Mini Record/Play LED & Rotary Level Knob */}
          <circle cx="176" cy="261.5" r="2.3" fill={isPlaying ? litAccent : body.deepShade} stroke={outline} strokeWidth="1" />
          <circle cx="188" cy="261.5" r="4.2" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />

          {/* Detailed Smoked-Glass Cassette Door + Labeled Tape Shell */}
          <rect x="112" y="274" width="70" height="41" rx="4.5" fill={body.deepShade} stroke={outline} strokeWidth="1.6" />
          <rect x="118" y="279" width="58" height="31" rx="3" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.2" />
          {/* Tape Label Strip */}
          <rect x="122" y="282" width="50" height="10" rx="1.5" fill={creamPlanes.topFace} />
          <line x1="126" y1="286" x2="158" y2="286" stroke={accentPlanes.midFace} strokeWidth="1.4" />
          {/* Central Tape Window + Dual 6-Tooth Geared Reels */}
          <rect x="128" y="294" width="38" height="12" rx="3" fill="#2A1F26" stroke={metalPlate} strokeWidth="1" />
          {[137, 157].map((rx, i) => (
            <g key={i} transform={`translate(${rx}, 300) rotate(${(angle * 2.2).toFixed(1)})`}>
              <circle cx="0" cy="0" r="4.6" fill={creamPlanes.specular} stroke={outline} strokeWidth="1.1" />
              <line x1="-3.2" y1="0" x2="3.2" y2="0" stroke={outline} strokeWidth="1.1" />
              <line x1="0" y1="-3.2" x2="0" y2="3.2" stroke={outline} strokeWidth="1.1" />
            </g>
          ))}
          {/* Right Side Front Controls + 3.5mm Headphone Jack */}
          <rect x="187" y="276" width="10" height="16" rx="2" fill={metalPlate} stroke={outline} strokeWidth="1.2" />
          <circle cx="192" cy="306" r="3.4" fill={vinylPlanes.deepShade} stroke={metalPlate} strokeWidth="1.3" />
          {/* Plugged-In 3.5mm Headphone Connector + Smooth Coiled Cord to Headphones */}
          <rect x="193" y="304.5" width="9" height="3" rx="1" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1" />
          <path d="M 202,306 C 209,306 208,320 216,320 C 221,320 223,316 225,312" fill="none" stroke={outline} strokeWidth="2.2" strokeLinecap="round" />

          {/* Grounded 3D Cushioned Studio Headphones Resting Naturally on Floor Right Next to Deck */}
          <g transform="translate(226, 297)">
            {/* Arched Padded Headband */}
            <path d="M -16,6 C -18,-18 18,-18 16,6" fill="none" stroke={outline} strokeWidth="7.4" strokeLinecap="round" />
            <path d="M -16,6 C -18,-18 18,-18 16,6" fill="none" stroke={knobPlanes.topFace} strokeWidth="3.8" strokeLinecap="round" />
            {/* Left & Right Plush Earcups Resting on Floor */}
            <ellipse cx="-14" cy="11" rx="7.5" ry="11" transform="rotate(-14 -14 11)" fill={body.deepShade} stroke={outline} strokeWidth="1.6" />
            <ellipse cx="-16" cy="11" rx="4.6" ry="8" transform="rotate(-14 -16 11)" fill={knobPlanes.midFace} stroke={outline} strokeWidth="1.3" />
            <ellipse cx="14" cy="11" rx="7.5" ry="11" transform="rotate(14 14 11)" fill={body.deepShade} stroke={outline} strokeWidth="1.6" />
            <ellipse cx="16" cy="11" rx="4.6" ry="8" transform="rotate(14 16 11)" fill={knobPlanes.midFace} stroke={outline} strokeWidth="1.3" />
          </g>
        </g>
      );
    }

    case 'walkman': {
      // True 3D angled Sony TPS-L2 Walkman resting on a tiny display stand with plugged top jack & foam earbuds!
      const body = deriveShadedPlanes(
        mixHexColors(theme.recordPlayerBody.primary, '#5E6FA4', 0.56),
        shadowHex,
        envLightColor,
        envStrength * 0.65
      );
      return (
        <g>
          {/* Grounded Shadow */}
          <ellipse cx="174" cy="331" rx="62" ry="12" fill={shadowHex} opacity={shadowOp * 0.58} />

          {/* Subtle Rear Acrylic Easel Foot Supporting the Upright Walkman */}
          <polygon points="122,318 134,302 204,302 212,324 128,324" fill={metalPlate} fillOpacity="0.45" stroke={outline} strokeWidth="1.4" strokeLinejoin="round" />

          {/* 3.5mm Headphone Plug Inserted Cleanly into Top Jack + Flowing Cord to Floor Earbuds */}
          <rect x="172" y="191" width="6" height="10" rx="1.5" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.3" />
          <path
            d="M 175,191 C 175,179 216,184 222,226 C 228,266 218,298 228,314"
            fill="none"
            stroke={outline}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M 224,296 C 234,304 238,314 238,318" fill="none" stroke={outline} strokeWidth="2" strokeLinecap="round" />
          {/* Detailed Retro Dual-Tone Earbuds Resting Grounded on Floor */}
          <g transform="translate(226, 321)">
            <ellipse cx="0" cy="0" rx="6.2" ry="4.6" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.4" />
            <ellipse cx="-2" cy="-1" rx="3.2" ry="2.6" fill={metalPlate} stroke={outline} strokeWidth="1.1" />
          </g>
          <g transform="translate(240, 324)">
            <ellipse cx="0" cy="0" rx="6.2" ry="4.6" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.4" />
            <ellipse cx="-2" cy="-1" rx="3.2" ry="2.6" fill={metalPlate} stroke={outline} strokeWidth="1.1" />
          </g>

          {/* 3D Isometric Walkman Body (True Parallel 3D Prism) */}
          <polygon points="121,198 130,206 130,324 121,316" fill={body.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="121,198 195,198 204,206 130,206" fill={metalPlate} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          {/* Tactile Top Play / Rew / FF & Signature Orange HOTLINE Button */}
          <rect x="132" y="192" width="14" height="7" rx="1.8" fill="#E88652" stroke={outline} strokeWidth="1.4" />
          <rect x="149" y="193" width="14" height="6" rx="1.6" fill={metalPlate} stroke={outline} strokeWidth="1.3" />

          {/* Front Walkman Shell */}
          <rect x="130" y="206" width="74" height="118" rx="7" fill={body.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />
          {/* Iconic Silver Brushed Control Column on Left */}
          <rect x="130" y="206" width="21" height="118" rx="6" fill={metalPlate} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" />
          {/* Raised Side Play / Stop / Volume Slider Controls */}
          <circle cx="140.5" cy="224" r="4" fill="#E88652" stroke={outline} strokeWidth="1.3" />
          <rect x="136.5" y="236" width="8" height="12" rx="2" fill={body.topFace} stroke={outline} strokeWidth="1.2" />
          <rect x="138" y="258" width="5" height="32" rx="2.5" fill={body.deepShade} stroke={outline} strokeWidth="1.2" />
          <rect x="136" y="268" width="9" height="6" rx="1.5" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />
          <circle cx="140.5" cy="306" r="2.6" fill={isPlaying ? litAccent : body.deepShade} stroke={outline} strokeWidth="1" />

          {/* Clean Unclipped Brushed Nameplate Header */}
          <rect x="155" y="213" width="44" height="15" rx="2.5" fill={body.deepShade} stroke={outline} strokeWidth="1.3" />
          <text x="177" y="223" textAnchor="middle" fontSize="6.4" fontWeight="700" letterSpacing="0.4" fill={creamPlanes.specular} fontFamily="monospace">
            WALKMAN
          </text>

          {/* Deep Beveled Clear Cassette Door with Labeled Cassette & Geared Reels */}
          <rect x="155" y="234" width="44" height="66" rx="4.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.6" />
          <rect x="160" y="239" width="34" height="56" rx="3" fill={creamPlanes.topFace} fillOpacity="0.88" stroke={outline} strokeWidth="1.1" />
          {/* Cassette Colored Stripe */}
          <rect x="161" y="240" width="8" height="54" rx="1.5" fill={accentPlanes.midFace} />
          {/* Central Tape Spool Bay */}
          <rect x="171" y="246" width="18" height="42" rx="3" fill="#2A1F26" stroke={outline} strokeWidth="1" />
          {[257, 277].map((ry, i) => (
            <g key={i} transform={`translate(180, ${ry}) rotate(${(angle * 2.4).toFixed(1)})`}>
              <circle cx="0" cy="0" r="6" fill={creamPlanes.specular} stroke={outline} strokeWidth="1.2" />
              <circle cx="0" cy="0" r="2.2" fill={vinylPlanes.midFace} />
              {[0, 60, 120].map((d) => (
                <line key={d} x1="-4.5" y1="0" x2="4.5" y2="0" transform={`rotate(${d})`} stroke={outline} strokeWidth="1.1" />
              ))}
            </g>
          ))}
          {/* Diagonal Glass Sheen Across Tape Window */}
          <polygon points="157,246 174,235 184,235 157,258" fill="#FFFFFF" fillOpacity="0.2" />
          {/* Lower Metallic Latch Bar */}
          <rect x="155" y="306" width="44" height="11" rx="2.5" fill={metalPlate} stroke={outline} strokeWidth="1.3" />
          <line x1="162" y1="311.5" x2="192" y2="311.5" stroke={outline} strokeOpacity="0.5" strokeWidth="1.2" />
        </g>
      );
    }

    case 'portable-cd': {
      // FIXED PORTABLE CD PLAYER: Curved crescent LCD hugging the exact elliptical front lip,
      // arc-aligned tactile buttons, prismatic iridescent CD viewport (with optional album-art center),
      // and zero overflowing rectangular corners!
      const body = deriveShadedPlanes(
        mixHexColors(theme.recordPlayerBody.primary, '#A89CC6', 0.48),
        shadowHex,
        envLightColor,
        envStrength * 0.65
      );
      const cdArtClipId = `${idPrefix}-cdart-${playerId}`;
      const lidGradId = `${idPrefix}-cdlid-${playerId}`;
      return (
        <g>
          <defs>
            <linearGradient id={cdGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F8D2EE" />
              <stop offset="28%" stopColor="#C4E6FA" />
              <stop offset="62%" stopColor="#FDF0C8" />
              <stop offset="100%" stopColor="#DEC2F8" />
            </linearGradient>
            <linearGradient id={lidGradId} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor={body.highlight} />
              <stop offset="50%" stopColor={body.topFace} />
              <stop offset="100%" stopColor={body.midFace} />
            </linearGradient>
            <clipPath id={cdArtClipId}>
              <circle cx="0" cy="0" r="18" />
            </clipPath>
          </defs>
          <ellipse cx="168" cy="326" rx="68" ry="15" fill={shadowHex} opacity={shadowOp * 0.56} />

          {/* Clean Side 3.5mm Plug & Earbuds Grounded on Floor */}
          <rect x="223" y="286" width="8" height="4" rx="1.2" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />
          <path d="M 231,288 C 246,290 248,308 236,317 C 228,323 220,322 216,320" fill="none" stroke={outline} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 238,314 C 242,320 240,326 234,327" fill="none" stroke={outline} strokeWidth="1.9" strokeLinecap="round" />
          <ellipse cx="215" cy="321" rx="5.5" ry="4" fill={metalPlate} stroke={outline} strokeWidth="1.4" />
          <ellipse cx="233" cy="327" rx="5.5" ry="4" fill={metalPlate} stroke={outline} strokeWidth="1.4" />

          {/* 3D Sculpted Lower Clamshell Rim */}
          <ellipse cx="166" cy="285" rx="63" ry="41" fill={body.deepShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />
          <ellipse cx="166" cy="280" rx="63" ry="40" fill={body.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" />
          {/* Upper Chamfered Luminous Discman Lid */}
          <ellipse cx="166" cy="272" rx="61" ry="38.5" fill={`url(#${lidGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" />
          <ellipse cx="166" cy="270" rx="55" ry="34.2" fill="none" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="1.35" />

          {/* Recessed Circular Prismatic Glass Viewport Showing Spinning Holographic CD */}
          <g transform="translate(166, 264)">
            <ellipse cx="0" cy="1.4" rx="37.5" ry="23.2" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.5" />
            <ellipse cx="0" cy="0" rx="35.5" ry="21.8" fill={`url(#${cdGradId})`} stroke={outline} strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx="28.5" ry="17.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.48" strokeWidth="1" />
            <ellipse cx="0" cy="0" rx="21" ry="12.8" fill="none" stroke={outline} strokeOpacity="0.2" strokeWidth="0.9" />
            <g transform={`scale(1, 0.615) rotate(${(angle * 2.5).toFixed(1)})`}>
              {ctx.artworkUrl && ctx.screenDisplayMode !== 'lyrics' && (
                <g clipPath={`url(#${cdArtClipId})`} opacity="0.58">
                  <image href={ctx.artworkUrl} x="-18" y="-18" width="36" height="36" preserveAspectRatio="xMidYMid slice" />
                </g>
              )}
              <path d="M 0,0 L -31,-15 A 35,35 0 0,1 -13,-32 Z" fill="#FFFFFF" opacity="0.52" />
              <path d="M 0,0 L 31,15 A 35,35 0 0,1 13,32 Z" fill="#FFD6EE" opacity="0.4" />
              <circle cx="0" cy="0" r="10.2" fill="#F6EEFA" stroke={outline} strokeWidth="1.5" />
              <circle cx="0" cy="0" r="4.3" fill={body.deepShade} stroke={outline} strokeWidth="1.2" />
            </g>
          </g>

          {/* CURVED CRESCENT LCD BEZEL STRICTLY CONTOURED INSIDE LOWER ELLIPTICAL RIM (Zero Corner Overhang!) */}
          <g data-testid="portable-cd-lcd">
            <path
              d="M 131,294.5 A 52,33 0 0,0 167,304.5 L 167,294.5 A 40,25 0 0,1 138,287.2 Z"
              fill={vinylPlanes.midFace}
              stroke={outline}
              strokeOpacity={outlineOp}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M 134,293.5 A 48,30 0 0,0 165,301.8"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.18"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <text
              x="151"
              y="298.5"
              textAnchor="middle"
              transform="rotate(11 151 298.5)"
              fontSize="6.8"
              fontWeight="700"
              fill={litAccent}
              fontFamily="monospace"
            >
              {isPlaying ? '▶ 01' : '‖ 01'}
            </text>
          </g>

          {/* Arc-Aligned Tactile Play / Skip / Mode Buttons Hugging Right Rim Smoothly */}
          <circle cx="179.5" cy="299.5" r="4.8" fill={accentPlanes.topFace} stroke={outline} strokeWidth="1.35" />
          <polygon points="178,297.2 182.2,299.5 178,301.8" fill={outline} />
          <circle cx="192.5" cy="295.5" r="3.6" fill={metalPlate} stroke={outline} strokeWidth="1.25" />
          <circle cx="203.2" cy="289.5" r="3.6" fill={metalPlate} stroke={outline} strokeWidth="1.25" />
          {/* Flush Silver Clasp Latch */}
          <rect x="160" y="311.5" width="13" height="4.2" rx="1.8" fill={metalPlate} stroke={outline} strokeWidth="1.2" />
        </g>
      );
    }

    case 'ipod-classic': {
      // 3D Chamfered Aluminum iPod Classic seated inside an isometric desktop charging dock + clean SVG wheel icons + top-jack earbuds!
      const dock = plinthPlanes;
      return (
        <g>
          {/* Grounded Shadow Under Desktop Dock */}
          <polygon points="104,312 152,337 238,318 192,294" fill={shadowHex} opacity={shadowOp * 0.58} />

          {/* 3.5mm Headphone Plug Inserted into TOP Jack + Smooth Cord to Grounded White Earbuds */}
          <rect x="184" y="187" width="5.5" height="9" rx="1.5" fill={creamPlanes.specular} stroke={outline} strokeWidth="1.3" />
          <path d="M 186.5,187 C 186.5,176 226,184 228,236 C 230,276 220,304 232,315" fill="none" stroke={outline} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 225,296 C 236,302 242,312 242,318" fill="none" stroke={outline} strokeWidth="1.9" strokeLinecap="round" />
          <ellipse cx="230" cy="319" rx="5.5" ry="4" fill={creamPlanes.specular} stroke={outline} strokeWidth="1.4" />
          <ellipse cx="243" cy="322" rx="5.5" ry="4" fill={creamPlanes.specular} stroke={outline} strokeWidth="1.4" />

          {/* 3D Isometric Desktop Charging Dock (Behind & Around iPod Base) */}
          <polygon points="108,302 152,324 152,334 108,312" fill={dock.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="152,324 226,307 226,317 152,334" fill={dock.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="108,302 182,286 226,307 152,324" fill={dock.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          {/* Dock Front IR Receiver & Power LED */}
          <polygon points="178,321 196,317 196,322 178,326" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.1" />
          <circle cx="164" cy="326" r="2" fill={isPlaying ? litAccent : dock.deepShade} />

          {/* 3D Chamfered Brushed-Aluminum iPod Classic Seated Securely in Dock (True Parallel 3D Prism) */}
          <polygon points="127,192 134,198 134,310 127,304" fill={creamPlanes.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="127,192 197,192 204,198 134,198" fill={creamPlanes.specular} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Front Faceplate */}
          <rect x="134" y="198" width="70" height="112" rx="6" fill={creamPlanes.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" />
          <rect x="138" y="202" width="62" height="104" rx="6.5" fill={creamPlanes.topFace} />

          {/* Recessed Glossy Now Playing LCD Screen with Mini Header Bar */}
          <rect x="142" y="206" width="54" height="44" rx="3.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.4" />
          <rect x="143.5" y="207.5" width="51" height="7" rx="1.5" fill={metalPlate} />
          <text x="147" y="213" fontSize="4.8" fontWeight="700" fill={outline} fontFamily="monospace">
            {isPlaying ? '▶ PLAY' : '‖ PAUSE'}
          </text>
          <rect x="184" y="209.2" width="8" height="3.6" rx="0.8" fill={accentPlanes.topFace} stroke={outline} strokeWidth="0.7" />
          <PlayerGlassScreen ctx={ctx} clipId={screenClipId} x={143.5} y={215.5} w={51} h={33} rx={2} showEq={true} />

          {/* Iconic Tactile Click Wheel with Crisp SVG Vector Glyphs (No Cramped Unicode!) */}
          <circle cx="169" cy="278" r="22.5" fill={metalPlate} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" />
          <circle cx="169" cy="278" r="8.8" fill={creamPlanes.specular} stroke={outline} strokeWidth="1.5" />
          {/* Crisp MENU label */}
          <text x="169" y="263.5" textAnchor="middle" fontSize="5" fontWeight="700" fill={outline} fontFamily="monospace">
            MENU
          </text>
          {/* Crisp SVG Skip Prev / Skip Next / Play-Pause Icons */}
          <g fill={outline}>
            {/* Left: Prev */}
            <rect x="150.5" y="275.5" width="1.4" height="5" />
            <polygon points="156,275.5 152.2,278 156,280.5" />
            {/* Right: Next */}
            <polygon points="182,275.5 185.8,278 182,280.5" />
            <rect x="186.2" y="275.5" width="1.4" height="5" />
            {/* Bottom: Play/Pause */}
            <polygon points="164.5,292 168.5,294.2 164.5,296.4" />
            <rect x="170" y="292.2" width="1.5" height="4.2" />
            <rect x="172.5" y="292.2" width="1.5" height="4.2" />
          </g>
        </g>
      );
    }

    case 'vintage-radio': {
      // True 3D isometric mid-century tabletop wood tube radio with woven cross-hatch cloth grille & backlit frequency scale!
      const wood = plinthPlanes;
      return (
        <g>
          {/* Grounded 3D Isometric Shadow */}
          <polygon points="98,314 114,333 246,333 236,314" fill={shadowHex} opacity={shadowOp * 0.58} />
          {/* Swivel-Mounted Telescoping Chrome Antenna on Back-Right Top Corner */}
          <ellipse cx="160" cy="233" rx="5.5" ry="2.6" fill={metalPlate} stroke={outline} strokeWidth="1.3" />
          <line x1="160" y1="232" x2="224" y2="188" stroke={outline} strokeWidth="3.8" strokeLinecap="round" />
          <line x1="160" y1="232" x2="224" y2="188" stroke={metalPlate} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="224" cy="188" r="3" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.3" />

          {/* True 3D Isometric Wooden Cabinet (True Parallel 3D Prism) */}
          <polygon points="96,235 108,246 108,324 96,313" fill={wood.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="96,235 230,235 242,246 108,246" fill={wood.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          {/* Subtle Wood Grain Lines on Top */}
          <line x1="108" y1="240.5" x2="224" y2="240.5" stroke={wood.sideShade} strokeOpacity="0.35" strokeWidth="1.1" />
          {/* Front Beveled Cabinet Face */}
          <rect x="108" y="246" width="134" height="78" rx="4.5" fill={wood.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />
          <rect x="114" y="252" width="122" height="66" rx="5.5" fill={wood.topFace} stroke={outline} strokeOpacity="0.45" strokeWidth="1.2" />

          {/* Woven Cross-Hatch Acoustic Speaker Cloth Grille with Brass Trim */}
          <rect x="120" y="256" width="110" height="34" rx="4" fill={metalPlate} stroke={outline} strokeWidth="1.6" />
          <g stroke={wood.sideShade} strokeOpacity="0.38" strokeWidth="1">
            {[0, 1, 2, 3, 4].map((r) => (
              <line key={`h-${r}`} x1="122" y1={261 + r * 6} x2="228" y2={261 + r * 6} />
            ))}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
              <line key={`v-${c}`} x1={128 + c * 10.5} y1="258" x2={128 + c * 10.5} y2="288" />
            ))}
          </g>
          {/* Vintage Brass Horizontal Center Trim & Emblem */}
          <line x1="120" y1="273" x2="230" y2="273" stroke={knobPlanes.topFace} strokeWidth="2.4" />
          <rect x="166" y="269" width="18" height="8" rx="2" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />

          {/* Deeply Recessed Illuminated Warm-Amber Glass Tuning Dial */}
          <rect x="145" y="295" width="60" height="17" rx="3.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.5" />
          <rect x="148" y="298" width="54" height="11" rx="2" fill={isPlaying ? litAccent : knobPlanes.topFace} opacity="0.82" />
          {/* Frequency Scale Tick Marks */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((t) => (
            <line key={t} x1={152 + t * 6.5} y1="305" x2={152 + t * 6.5} y2={t % 2 === 0 ? 309 : 307.5} stroke={outline} strokeOpacity="0.7" strokeWidth="0.9" />
          ))}
          {/* Moving Red/Accent Tuning Needle */}
          <line x1={156 + pulse * 36} y1="297" x2={156 + pulse * 36} y2="310" stroke="#D9485F" strokeWidth="2" />
          {/* Glass Sheen on Dial */}
          <polygon points="149,298 164,298 158,309 149,309" fill="#FFFFFF" fillOpacity="0.24" />

          {/* Twin Knurled Brass Rotary Knobs */}
          {[130, 220].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, 303.5)`}>
              <circle cx="0" cy="1.2" r="8.4" fill={wood.deepShade} />
              <circle cx="0" cy="0" r="8" fill={knobPlanes.midFace} stroke={outline} strokeWidth="1.6" />
              <circle cx="0" cy="0" r="5" fill={knobPlanes.topFace} stroke={outline} strokeOpacity="0.5" strokeWidth="1" />
              <line x1="0" y1="0" x2={i === 0 ? '-3' : '3'} y2="-3.5" stroke={outline} strokeWidth="1.5" strokeLinecap="round" />
            </g>
          ))}
          {/* Tapered Mid-Century Legs */}
          <polygon points="118,324 128,324 126,331 120,331" fill={wood.deepShade} stroke={outline} strokeWidth="1.4" />
          <polygon points="222,324 232,324 230,331 224,331" fill={wood.deepShade} stroke={outline} strokeWidth="1.4" />
        </g>
      );
    }

    case 'retro-alarm-clock': {
      // FIXED LIVE PC CLOCK: Driven by 1-second system clock hook (updates even when Spotify is paused!)
      // Supports 12-hour AM/PM (matching Windows taskbar) or 24-hour format.
      const wood = plinthPlanes;
      const { liveClock, clockFormat } = ctx;
      const hh =
        clockFormat === '24h'
          ? String(liveClock.hours24).padStart(2, '0')
          : String(liveClock.hours12).padStart(2, '0');
      const mm = String(liveClock.minutes).padStart(2, '0');
      const colonOn = reducedEffects ? true : liveClock.seconds % 2 === 0;
      const clkFaceGradId = `${idPrefix}-clkf-${playerId}`;

      return (
        <g>
          <defs>
            <linearGradient id={clkFaceGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={wood.highlight} />
              <stop offset="55%" stopColor={wood.midFace} />
              <stop offset="100%" stopColor={wood.sideShade} />
            </linearGradient>
          </defs>
          <polygon points="98,314 114,332 246,332 236,314" fill={shadowHex} opacity={shadowOp * 0.58} />
          {/* 3D Isometric Wood Cabinet (True Parallel 3D Prism) */}
          <polygon points="96,244 108,256 108,322 96,310" fill={wood.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="96,244 230,244 242,256 108,256" fill={wood.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          {/* Flush Top Snooze Bar & Tactile Rocker Switches Set Cleanly Inside Top Face */}
          <polygon points="118,253 112,247 150,247 156,253" fill={accentPlanes.topFace} stroke={outline} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="168,253 163,248 180,248 185,253" fill={metalPlate} stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />
          <polygon points="195,253 190,248 207,248 212,253" fill={metalPlate} stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />

          {/* Front Brushed Aluminum & Wood Faceplate */}
          <rect x="108" y="256" width="134" height="66" rx="4.5" fill={`url(#${clkFaceGradId})`} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />
          <rect x="114" y="262" width="122" height="54" rx="5" fill={metalPlate} stroke={outline} strokeWidth="1.4" />

          {/* Recessed Smoked-Glass Split-Flip Digital Display Showing Real PC Local Time */}
          <rect x="119" y="267" width="72" height="44" rx="4.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.6" />
          {/* Individual Split-Flip Hour & Minute Cards */}
          <rect x="122.5" y="272" width="26.5" height="33" rx="2.5" fill="#2A2330" stroke="#534660" strokeWidth="1" />
          <rect x="153.5" y="272" width="26.5" height="33" rx="2.5" fill="#2A2330" stroke="#534660" strokeWidth="1" />
          <text
            data-testid="alarm-clock-time"
            x="151.5"
            y="294.5"
            textAnchor="middle"
            fontSize="15.5"
            fontWeight="700"
            fill={creamPlanes.specular}
            fontFamily="monospace"
          >
            <tspan x="135.8">{hh}</tspan>
            <tspan x="166.8">{mm}</tspan>
          </text>
          {/* Iconic Horizontal Split-Flap Hinge Seam */}
          <line x1="122.5" y1="288.5" x2="149" y2="288.5" stroke="#14101A" strokeWidth="1.5" />
          <line x1="153.5" y1="288.5" x2="180" y2="288.5" stroke="#14101A" strokeWidth="1.5" />
          {/* Live 1-Second Blinking Colon */}
          <circle cx="151.3" cy="283.5" r="1.4" fill={litAccent} opacity={colonOn ? 1 : 0.28} />
          <circle cx="151.3" cy="293.5" r="1.4" fill={litAccent} opacity={colonOn ? 1 : 0.28} />
          {/* Crisp AM / PM / 24H Indicator Column */}
          <text
            data-testid="alarm-clock-ampm"
            x="185.5"
            y="282"
            textAnchor="middle"
            fontSize="5.2"
            fontWeight="700"
            fill={clockFormat === '12h' ? litAccent : '#9A8EA8'}
            fontFamily="monospace"
          >
            {clockFormat === '12h' ? liveClock.ampm : '24H'}
          </text>
          <circle cx="185.5" cy="296" r="1.7" fill={isPlaying ? litAccent : '#6B5E6E'} />
          {/* Diagonal Smoked Glass Sheen */}
          <polygon points="121,269 144,269 128,309 121,309" fill="#FFFFFF" fillOpacity="0.1" pointerEvents="none" />

          {/* Horizontal Louvered Speaker Grille on Right */}
          <rect x="195" y="268" width="35" height="42" rx="3.5" fill={wood.deepShade} stroke={outline} strokeWidth="1.4" />
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <line key={r} x1="199" y1={274 + r * 6} x2="226" y2={274 + r * 6} stroke={metalPlate} strokeWidth="2.1" strokeLinecap="round" />
          ))}
          <rect x="242" y="276" width="5" height="20" rx="2" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.4" />
          <rect x="118" y="322" width="16" height="5" rx="2" fill={wood.deepShade} stroke={outline} strokeWidth="1.3" />
          <rect x="218" y="322" width="16" height="5" rx="2" fill={wood.deepShade} stroke={outline} strokeWidth="1.3" />
        </g>
      );
    }

    case 'bluetooth-speaker': {
      // FIXED BLUETOOTH SPEAKER: Recessed top control strip sits 100% FLUSH INSIDE the curved drum silhouette
      // (zero protruding box above y=256!) + multi-stop lustrous cylindrical shading + pulsing passive radiator!
      const body = deriveShadedPlanes(
        mixHexColors(theme.recordPlayerBody.primary, theme.accentColor.primary, 0.34),
        shadowHex,
        envLightColor,
        envStrength * 0.65
      );
      const drumGradId = `${idPrefix}-btdrum-${playerId}`;
      return (
        <g>
          <defs>
            <linearGradient id={drumGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={body.highlight} />
              <stop offset="28%" stopColor={body.topFace} />
              <stop offset="68%" stopColor={body.midFace} />
              <stop offset="100%" stopColor={body.sideShade} />
            </linearGradient>
          </defs>
          <ellipse cx="172" cy="327" rx="70" ry="14" fill={shadowHex} opacity={shadowOp * 0.58} />
          <rect x="122" y="317" width="18" height="7" rx="3" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.4" />
          <rect x="200" y="317" width="18" height="7" rx="3" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.4" />

          {/* Woven Leather Side Carry Loop Tucked Cleanly on Left Rear */}
          <path d="M 110,272 C 94,274 94,302 110,304" fill="none" stroke={outline} strokeWidth="6.2" strokeLinecap="round" />
          <path d="M 110,272 C 94,274 94,302 110,304" fill="none" stroke={knobPlanes.topFace} strokeWidth="3" strokeLinecap="round" />

          {/* Main 3D Cylindrical Fabric-Wrapped Acoustic Drum with Luminous Cylindrical Shading */}
          <path
            d="M 122,256 L 214,256 A 22,32 0 0,1 214,320 L 122,320 A 22,32 0 0,1 122,256 Z"
            fill={`url(#${drumGradId})`}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="2.1"
          />
          <g stroke={body.deepShade} strokeOpacity="0.3" strokeWidth="1">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <line key={`a-${i}`} x1={122 + i * 11.5} y1="259" x2={114 + i * 11.5} y2="317" />
            ))}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <line key={`b-${i}`} x1={116 + i * 11.5} y1="259" x2={124 + i * 11.5} y2="317" />
            ))}
          </g>

          {/* FIXED TOP CONTROL BAR: Recessed Flush INSIDE Upper Cylinder Curve (y=259.5..269.5, Strictly Inside Drum!) */}
          <g data-testid="bluetooth-top-controls">
            <rect x="136" y="259.5" width="56" height="10" rx="5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.35" />
            <rect x="138" y="260.7" width="52" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.16" />
            {/* Minus Button */}
            <line x1="145" y1="264.5" x2="151" y2="264.5" stroke={creamPlanes.specular} strokeWidth="1.5" strokeLinecap="round" />
            {/* Center Play Button */}
            <polygon points="161.5,261.8 167,264.5 161.5,267.2" fill={litAccent} />
            {/* Plus Button */}
            <line x1="177" y1="264.5" x2="183" y2="264.5" stroke={creamPlanes.specular} strokeWidth="1.5" strokeLinecap="round" />
            <line x1="180" y1="261.8" x2="180" y2="267.2" stroke={creamPlanes.specular} strokeWidth="1.5" strokeLinecap="round" />
          </g>

          {/* Glowing Front Bluetooth Emblem Plaque + Subtle Battery LED Strip */}
          <circle cx="164" cy="291" r="13.2" fill={vinylPlanes.midFace} fillOpacity="0.86" stroke={metalPlate} strokeWidth="1.5" />
          <path
            d="M 160.8,285.8 L 167.2,295.2 L 164,298.5 L 164,283.5 L 167.2,286.8 L 160.8,296.2"
            fill="none"
            stroke={isPlaying ? litAccent : creamPlanes.specular}
            strokeWidth="1.95"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[0, 1, 2, 3].map((d) => (
            <circle key={d} cx={154 + d * 6.5} cy="312.5" r="1.55" fill={d < 3 && isPlaying ? litAccent : metalPlate} />
          ))}

          {/* Right 3D Brushed-Metal End Cap with Pulsing Passive Bass Radiator Cone */}
          <ellipse cx="214" cy="288" rx="21" ry="32" fill={metalPlate} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />
          <ellipse cx="214" cy="288" rx="16.5" ry="25.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.5" />
          <g transform={`translate(214, 288) scale(${wooferScale.toFixed(3)})`}>
            <ellipse cx="0" cy="0" rx="11.5" ry="18" fill={body.deepShade} stroke={knobPlanes.topFace} strokeWidth="1.4" />
            <ellipse cx="0" cy="0" rx="5" ry="8" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />
          </g>
        </g>
      );
    }

    case 'retro-stereo-system': {
      // True 3D isometric hi-fi rack tower flanked by twin 3D 3-way walnut bookshelf speakers!
      const wood = plinthPlanes;
      return (
        <g>
          <polygon points="92,318 106,334 252,334 242,318" fill={shadowHex} opacity={shadowOp * 0.58} />
          {/* Left & Right 3D Isometric 3-Way Hi-Fi Speakers */}
          {[96, 212].map((sx, idx) => (
            <g key={idx}>
              {/* 3D Side & Top Depth */}
              <polygon
                points={idx === 0 ? `${sx},232 ${sx + 7},225 ${sx + 38},225 ${sx + 33},232` : `${sx},232 ${sx - 5},225 ${sx + 26},225 ${sx + 33},232`}
                fill={wood.topFace}
                stroke={outline}
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <rect x={sx} y="232" width="34" height="94" rx="4" fill={wood.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" />
              <rect x={sx + 4} y="236" width="26" height="86" rx="2.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.3" />
              {/* Silk-Dome Tweeter */}
              <circle cx={sx + 17} cy="249" r="6.8" fill={wood.deepShade} stroke={metalPlate} strokeWidth="1.2" />
              <circle cx={sx + 17} cy="249" r="2.6" fill={metalPlate} />
              {/* Mid-Range Driver */}
              <circle cx={sx + 17} cy="268" r="8.2" fill={wood.deepShade} stroke={metalPlate} strokeWidth="1.2" />
              <circle cx={sx + 17} cy="268" r="3" fill={knobPlanes.topFace} />
              {/* Pulsing Bass Woofer */}
              <g transform={`translate(${sx + 17}, 294) scale(${wooferScale.toFixed(3)})`}>
                <circle cx="0" cy="0" r="11.2" fill={wood.deepShade} stroke={metalPlate} strokeWidth="1.4" />
                <circle cx="0" cy="0" r="7.5" fill={vinylPlanes.deepShade} />
                <circle cx="0" cy="0" r="3.8" fill={metalPlate} stroke={outline} strokeWidth="1.1" />
              </g>
              {/* Bass-Reflex Port */}
              <rect x={sx + 10} y="312" width="14" height="4.5" rx="2" fill="#18131B" />
            </g>
          ))}

          {/* Stacked 3D Brushed-Metal Component Rack Between Speakers */}
          <polygon points="134,244 140,238 202,238 208,244" fill={metalPlate} stroke={outline} strokeWidth="1.5" strokeLinejoin="round" />
          {/* Top Module: Graphic Spectrum Equalizer */}
          <rect x="134" y="244" width="74" height="27" rx="3" fill={metalPlate} stroke={outline} strokeWidth="1.7" />
          <rect x="139" y="248" width="64" height="19" rx="2.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.2" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const bh = isPlaying && !reducedEffects ? 3 + Math.round(Math.abs(Math.sin(rad * (2.1 + i * 0.45) + i)) * 12) : 4;
            return <rect key={i} x={143 + i * 7.2} y={265 - bh} width="5" height={bh} rx="0.8" fill={i % 2 === 0 ? litAccent : accentPlanes.topFace} />;
          })}
          {/* Middle Module: Dual Cassette / CD Deck */}
          <rect x="134" y="273" width="74" height="24" rx="3" fill={wood.topFace} stroke={outline} strokeWidth="1.7" />
          <rect x="140" y="278" width="44" height="14" rx="2" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.2" />
          <circle cx="152" cy="285" r="3.4" fill={creamPlanes.specular} />
          <circle cx="172" cy="285" r="3.4" fill={creamPlanes.specular} />
          <circle cx="195" cy="285" r="4.5" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />
          {/* Bottom Module: Stereo Amplifier with Machined Volume Knob & Toggle Switches */}
          <rect x="134" y="299" width="74" height="27" rx="3" fill={metalPlate} stroke={outline} strokeWidth="1.7" />
          {[142, 152, 162, 172].map((kx, i) => (
            <circle key={i} cx={kx} cy="312.5" r="3.4" fill={i === 0 ? accentPlanes.topFace : knobPlanes.topFace} stroke={outline} strokeWidth="1.1" />
          ))}
          <circle cx="193" cy="312.5" r="7.2" fill={knobPlanes.midFace} stroke={outline} strokeWidth="1.4" />
          <line x1="193" y1="312.5" x2="197" y2="309" stroke={outline} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      );
    }

    case 'reel-to-reel': {
      // True 3D isometric studio Revox/Teac open-reel recorder with walnut cheeks, 3-spoke NAB aluminum reels & analog VU meters!
      const wood = plinthPlanes;
      return (
        <g>
          <polygon points="104,316 118,334 236,334 226,316" fill={shadowHex} opacity={shadowOp * 0.58} />
          {/* 3D Walnut Side Cheeks & Top Bevel (True Parallel 3D Prism) */}
          <polygon points="104,234 114,244 114,326 104,316" fill={wood.sideShade} stroke={outline} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="104,234 222,234 232,244 114,244" fill={wood.topFace} stroke={outline} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Main Brushed-Aluminum & Walnut Studio Faceplate */}
          <rect x="114" y="244" width="118" height="82" rx="4" fill={wood.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />
          <rect x="121" y="248" width="104" height="50" rx="3" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.4" />
          <rect x="121" y="301" width="104" height="21" rx="3" fill={metalPlate} stroke={outline} strokeWidth="1.4" />

          {/* Dual Precision 3-Spoke NAB Aluminum Tape Reels with Wound Magnetic Tape */}
          {[144, 202].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, 233)`}>
              <circle cx="0" cy="0" r="27" fill={metalPlate} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" />
              {/* Dark Wound Magnetic Tape Pack */}
              <circle cx="0" cy="0" r={i === 0 ? 22 : 19} fill="#362426" stroke={outline} strokeWidth="1.2" />
              {/* Rotating 3-Spoke Precision Cutout Flange */}
              <g transform={`rotate(${(i === 0 ? angle * 1.8 : -angle * 1.8).toFixed(1)})`}>
                {[0, 120, 240].map((deg) => (
                  <path
                    key={deg}
                    d="M -4,-7 L -7,-22 A 23,23 0 0,1 7,-22 L 4,-7 Z"
                    transform={`rotate(${deg})`}
                    fill={creamPlanes.topFace}
                    stroke={outline}
                    strokeWidth="1.1"
                  />
                ))}
                <circle cx="0" cy="0" r="6.8" fill={metalPlate} stroke={outline} strokeWidth="1.4" />
                <circle cx="0" cy="0" r="2.4" fill={outline} />
              </g>
            </g>
          ))}

          {/* Chrome Tension Rollers, Threaded Tape Path & Magnetic Read/Write Headblock */}
          <path d="M 128,255 L 136,277 L 154,284 L 192,284 L 210,277 L 218,255" fill="none" stroke="#1E1418" strokeWidth="2" />
          {[
            [136, 277],
            [210, 277],
          ].map(([rx, ry], i) => (
            <circle key={i} cx={rx} cy={ry} r="4.2" fill={metalPlate} stroke={outline} strokeWidth="1.3" />
          ))}
          <rect x="155" y="278" width="36" height="14" rx="2.5" fill={metalPlate} stroke={outline} strokeWidth="1.3" />
          <line x1="160" y1="285" x2="186" y2="285" stroke={outline} strokeOpacity="0.6" strokeWidth="1.2" />

          {/* Twin Illuminated Warm Amber Analog VU Meters */}
          {[147, 178].map((vx, i) => (
            <g key={i}>
              <rect x={vx} y="256" width="21" height="14" rx="2" fill={creamPlanes.topFace} stroke={outline} strokeWidth="1.2" />
              <path d={`M ${vx + 3},267 Q ${vx + 10.5},260 ${vx + 18},267`} fill="none" stroke={outline} strokeOpacity="0.45" strokeWidth="1" />
              <line x1={vx + 10.5} y1="269" x2={vx + 6 + (i === 0 ? pulse : 1 - pulse) * 10} y2="259" stroke="#D9485F" strokeWidth="1.4" />
            </g>
          ))}

          {/* Bottom Studio Transport Knobs & Chrome Toggle Switches */}
          {[132, 148, 198, 214].map((kx, i) => (
            <circle key={i} cx={kx} cy="311.5" r="4.8" fill={i % 2 === 0 ? knobPlanes.topFace : accentPlanes.topFace} stroke={outline} strokeWidth="1.3" />
          ))}
          {[164, 173, 182].map((sx, i) => (
            <rect key={i} x={sx} y="307" width="4.5" height="9" rx="1.2" fill={wood.deepShade} stroke={outline} strokeWidth="1.1" />
          ))}
        </g>
      );
    }

    default:
      return null;
  }
};
