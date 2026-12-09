import React from 'react';
import { deriveShadedPlanes, mixHexColors } from '../../../shared/colorEngine';
import { PlayerArtContext, PlayerGlassScreen } from './playerShared';

/**
 * High-craft 3D isometric renderers for:
 * - retro-jukebox (Wurlitzer 1015 Bubbler with vinyl carousel dome & sunburst grille)
 * - retro-tv (3D mid-century walnut CRT TV with live album art & rotary VHF/UHF dials)
 * - retro-arcade (3D angled tabletop arcade cabinet with side stripe art, marquee, joystick & coin door)
 * - retro-computer (3D CRT monitor + desktop floppy CPU unit + stepped keyboard + mouse on pad)
 * - cyberpunk-player (3D angular obsidian cyber-deck with emitter beams & floating holographic spectrum)
 */
export const renderScreenAndCabinetGroup = (ctx: PlayerArtContext): React.ReactNode => {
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
    plinthPlanes,
    vinylPlanes,
    knobPlanes,
    accentPlanes,
    creamPlanes,
    metalPlate,
    litAccent,
  } = ctx;

  const screenClipId = `${idPrefix}-scr-${playerId}`;

  switch (playerId) {
    case 'retro-jukebox': {
      // Authentic 3D Wurlitzer 1015 Bubbler Jukebox with vinyl carousel window, songbook & sunburst speaker grille!
      const wood = plinthPlanes;
      const chrome = metalPlate;
      return (
        <g>
          {/* Grounded 3D Shadow */}
          <ellipse cx="173" cy="332" rx="64" ry="14" fill={shadowHex} opacity={shadowOp * 0.6} />

          {/* 3D Left Side Wood Depth Wall Behind Outer Arch */}
          <path
            d="M 111,326 L 111,246 A 56,56 0 0,1 167,190 L 175,190 L 175,326 Z"
            fill={wood.sideShade}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />

          {/* Main Front Carved Walnut Jukebox Body */}
          <path
            d="M 119,326 L 119,246 A 55,55 0 0,1 229,246 L 229,326 Z"
            fill={wood.midFace}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Glowing Outer Accent Neon Arch Pilaster with Chrome Collar Bands */}
          <path
            d="M 127,318 L 127,247 A 47,47 0 0,1 221,247 L 221,318"
            fill="none"
            stroke={isPlaying ? accentPlanes.highlight : accentPlanes.midFace}
            strokeWidth="8.2"
            strokeLinecap="round"
          />
          <path
            d="M 127,318 L 127,247 A 47,47 0 0,1 221,247 L 221,318"
            fill="none"
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.5"
          />
          {/* Inner Warm Golden Bubble Tube Arch */}
          <path
            d="M 135,316 L 135,248 A 39,39 0 0,1 213,248 L 213,316"
            fill="none"
            stroke={isPlaying ? litAccent : knobPlanes.topFace}
            strokeWidth="5.6"
          />
          {/* Segmented Chrome Trim Rings Along Arch */}
          <rect x="122" y="260" width="16" height="4" rx="1.5" fill={chrome} stroke={outline} strokeWidth="1.1" />
          <rect x="210" y="260" width="16" height="4" rx="1.5" fill={chrome} stroke={outline} strokeWidth="1.1" />
          <rect x="122" y="294" width="16" height="4" rx="1.5" fill={chrome} stroke={outline} strokeWidth="1.1" />
          <rect x="210" y="294" width="16" height="4" rx="1.5" fill={chrome} stroke={outline} strokeWidth="1.1" />
          {/* Top Chrome Crown Finial */}
          <rect x="165" y="196" width="18" height="10" rx="3" fill={chrome} stroke={outline} strokeWidth="1.4" />
          <circle cx="174" cy="201" r="2.6" fill={isPlaying ? litAccent : accentPlanes.topFace} />

          {/* Animated Rising Bubbles Inside Warm Tubes */}
          {isPlaying && !reducedEffects && (
            <g fill="#FFFFFF" opacity="0.82">
              <circle cx="135" cy={306 - ((angle * 0.45) % 52)} r="1.9" />
              <circle cx="213" cy={306 - (((angle * 0.45) + 26) % 52)} r="1.9" />
            </g>
          )}

          {/* Arched Glass Showcase Window Revealing Miniature Vinyl Record Carousel & Brass Tonearm! */}
          <path
            d="M 143,253 A 31,30 0 0,1 205,253 Z"
            fill={vinylPlanes.midFace}
            stroke={chrome}
            strokeWidth="1.9"
          />
          {/* Warm Backlit Stage Glow Inside Dome */}
          <ellipse cx="174" cy="249" rx="22" ry="8" fill={litAccent} opacity={isPlaying ? 0.25 + pulse * 0.2 : 0.14} />
          {/* Stacked Miniature Vinyl Discs in Jukebox Mechanism */}
          {[247, 243, 239].map((vy, idx) => (
            <ellipse
              key={idx}
              cx="174"
              cy={vy}
              rx={19 - idx * 1.5}
              ry="4.2"
              fill={idx === 2 ? '#2B2230' : '#3C3242'}
              stroke={chrome}
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
          ))}
          <ellipse cx="174" cy="239" rx="6" ry="1.8" fill={accentPlanes.topFace} />
          {/* Miniature Chrome Picker Tonearm */}
          <path d="M 193,245 L 185,235 L 178,238" fill="none" stroke={chrome} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          {/* Curved Glass Dome Specular Glint */}
          <path d="M 150,247 A 24,23 0 0,1 169,227" fill="none" stroke="#FFFFFF" strokeOpacity="0.34" strokeWidth="2.2" strokeLinecap="round" />

          {/* Backlit Open Songbook Selector Strip & Chrome Keypad */}
          <rect x="142" y="257" width="64" height="17" rx="2.5" fill={creamPlanes.topFace} stroke={outline} strokeWidth="1.5" />
          <line x1="174" y1="257" x2="174" y2="274" stroke={outline} strokeWidth="1.4" />
          {[0, 1, 2].map((r) => (
            <g key={r} stroke={outline} strokeOpacity="0.52" strokeWidth="1">
              <line x1="146" y1={261.5 + r * 4} x2="170" y2={261.5 + r * 4} />
              <line x1="178" y1={261.5 + r * 4} x2="202" y2={261.5 + r * 4} />
            </g>
          ))}
          {/* Mini Chrome Track-Selection Buttons Row */}
          <rect x="144" y="275" width="60" height="5.5" rx="1.5" fill={chrome} stroke={outline} strokeWidth="1.1" />
          {[0, 1, 2, 3, 4, 5].map((b) => (
            <rect key={b} x={148 + b * 9.2} y="276.4" width="5.5" height="2.7" rx="0.7" fill={b % 2 === 0 ? accentPlanes.topFace : knobPlanes.topFace} />
          ))}

          {/* Ornate Art-Deco Sunburst Brass Speaker Grille */}
          <path d="M 146,283 L 202,283 L 202,312 A 28,15 0 0,1 146,312 Z" fill={wood.deepShade} stroke={chrome} strokeWidth="1.8" />
          {/* Radial Sunburst Brass Ribs */}
          <g stroke={knobPlanes.topFace} strokeOpacity="0.82" strokeWidth="1.3">
            <line x1="174" y1="316" x2="148" y2="288" />
            <line x1="174" y1="316" x2="158" y2="284" />
            <line x1="174" y1="316" x2="174" y2="283" />
            <line x1="174" y1="316" x2="190" y2="284" />
            <line x1="174" y1="316" x2="200" y2="288" />
            <path d="M 151,297 Q 174,289 197,297" fill="none" />
            <path d="M 156,307 Q 174,301 192,307" fill="none" />
          </g>
          {/* Central Art-Deco Medallion Crest */}
          <polygon points="174,308 179,314 174,320 169,314" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />

          {/* Fluted Walnut Base Pillars */}
          <rect x="114" y="311" width="23" height="18" rx="3" fill={wood.sideShade} stroke={outline} strokeWidth="1.8" />
          <rect x="211" y="311" width="23" height="18" rx="3" fill={wood.sideShade} stroke={outline} strokeWidth="1.8" />
          <rect x="137" y="321" width="74" height="8" rx="2" fill={wood.deepShade} stroke={outline} strokeWidth="1.6" />
        </g>
      );
    }

    case 'retro-tv': {
      // True 3D isometric mid-century walnut CRT TV with deep left side wall, chrome bezel, live album art & VHF/UHF click dials!
      const wood = plinthPlanes;
      return (
        <g>
          <polygon points="96,318 114,335 246,335 236,318" fill={shadowHex} opacity={shadowOp * 0.58} />
          {/* Rabbit Ear V-Antennas Mounted on Turret Base */}
          <ellipse cx="174" cy="215" rx="12" ry="4.2" fill={metalPlate} stroke={outline} strokeWidth="1.5" />
          <line x1="169" y1="213" x2="147" y2="185" stroke={outline} strokeWidth="3.8" strokeLinecap="round" />
          <line x1="169" y1="213" x2="147" y2="185" stroke={metalPlate} strokeWidth="1.7" strokeLinecap="round" />
          <line x1="179" y1="213" x2="201" y2="184" stroke={outline} strokeWidth="3.8" strokeLinecap="round" />
          <line x1="179" y1="213" x2="201" y2="184" stroke={metalPlate} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="147" cy="185" r="3.4" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.3" />
          <circle cx="201" cy="184" r="3.4" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.3" />

          {/* 3D Isometric Deep Wooden CRT Cabinet (True Parallel 3D Prism) */}
          <polygon points="94,215 106,226 106,324 94,313" fill={wood.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="94,215 232,215 244,226 106,226" fill={wood.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <rect x="106" y="226" width="138" height="98" rx="6" fill={wood.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />
          <rect x="112" y="232" width="126" height="86" rx="7" fill={wood.topFace} stroke={outline} strokeOpacity="0.45" strokeWidth="1.2" />

          {/* Recessed Brushed-Chrome CRT Bezel & Live Album Art / Starry Screen */}
          <rect x="116" y="236" width="90" height="78" rx="12" fill={metalPlate} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" />
          <PlayerGlassScreen ctx={ctx} clipId={screenClipId} x={121} y={241} w={80} h={68} rx={9} showEq={true} />

          {/* Right Control Column: Recessed Panel with VHF/UHF Click Dials, Power Switch & Speaker Vents */}
          <rect x="210" y="237" width="24" height="76" rx="4" fill={wood.deepShade} fillOpacity="0.4" stroke={outline} strokeOpacity="0.6" strokeWidth="1.2" />
          {[250, 271].map((dy, i) => (
            <g key={i} transform={`translate(222, ${dy})`}>
              <circle cx="0" cy="0" r="8" fill={metalPlate} stroke={outline} strokeWidth="1.5" />
              <circle cx="0" cy="0" r="5.2" fill={knobPlanes.topFace} stroke={outline} strokeWidth="1.2" />
              <line x1={i === 0 ? -3.4 : -2.5} y1={i === 0 ? -2.4 : 3.2} x2={i === 0 ? 3.4 : 2.5} y2={i === 0 ? 2.4 : -3.2} stroke={outline} strokeWidth="1.6" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="222" cy="285" r="2.2" fill={isPlaying ? litAccent : '#6B5E6E'} stroke={outline} strokeWidth="0.9" />
          {[0, 1, 2, 3].map((v) => (
            <line key={v} x1="214" y1={292 + v * 4.5} x2="230" y2={292 + v * 4.5} stroke={outline} strokeOpacity="0.82" strokeWidth="1.8" strokeLinecap="round" />
          ))}

          {/* Tapered Mid-Century Wood Legs */}
          <polygon points="118,324 130,324 127,333 121,333" fill={wood.deepShade} stroke={outline} strokeWidth="1.5" />
          <polygon points="218,324 230,324 227,333 221,333" fill={wood.deepShade} stroke={outline} strokeWidth="1.5" />
        </g>
      );
    }

    case 'retro-arcade': {
      // True 3D isometric tabletop arcade cabinet with angled side stripe artwork, recessed marquee, joystick deck & glowing coin slots!
      const body = deriveShadedPlanes(
        mixHexColors(theme.recordPlayerBody.primary, '#6B5688', 0.48),
        shadowHex,
        envLightColor,
        envStrength * 0.72
      );
      return (
        <g>
          {/* Grounded 3D Shadow */}
          <polygon points="112,318 134,335 232,335 218,318" fill={shadowHex} opacity={shadowOp * 0.6} />

          {/* Visible Left Shaded 3D Angled Arcade Side Panel + Retro Diagonal Stripe Art (True Parallel 3D Prism) */}
          <polygon
            points="116,193 134,201 134,327 116,317 116,282 110,275 116,262"
            fill={body.sideShade}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Retro Side Accent Stripes on Left Panel */}
          <polygon points="118,292 132,299 132,306 118,299" fill={accentPlanes.topFace} opacity="0.85" />
          <polygon points="118,302 132,309 132,314 118,307" fill={litAccent} opacity="0.78" />
          {/* Top Cabinet Roof Aligned Exactly to Front-Right x=218 */}
          <polygon points="116,193 200,193 218,201 134,201" fill={body.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />

          {/* Front Cabinet Body */}
          <rect x="134" y="201" width="84" height="126" rx="3" fill={body.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" />

          {/* Recessed Illuminated Top Marquee Box */}
          <rect x="139" y="205" width="74" height="17" rx="3" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.6" />
          <rect x="141.5" y="207.5" width="69" height="12" rx="2" fill={accentPlanes.topFace} />
          {/* Crisp Pixel Star & Marquee Bar Graphic */}
          <rect x="155" y="211.5" width="42" height="4" rx="1.5" fill={creamPlanes.specular} opacity="0.9" />
          <circle cx="147.5" cy="213.5" r="2.2" fill={litAccent} />
          <circle cx="204.5" cy="213.5" r="2.2" fill={litAccent} />

          {/* Deeply Shaded Angled CRT Screen Bezel Hood */}
          <rect x="139" y="226" width="74" height="48" rx="4" fill={vinylPlanes.deepShade} stroke={outline} strokeWidth="1.6" />
          <PlayerGlassScreen ctx={ctx} clipId={screenClipId} x={144} y={230} w={64} h={40} rx={4} showEq={true} />

          {/* Sculpted 3D Jutting Control Deck (With Front Edge Thickness!) */}
          <polygon points="122,276 220,276 226,291 128,291" fill={body.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="128,291 226,291 226,299 128,299" fill={body.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          {/* Ball-Top Arcade Joystick + Dust Washer */}
          <ellipse cx="151" cy="284" rx="6.5" ry="2.8" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.2" />
          <line x1="151" y1="284" x2={151 + (isPlaying ? Math.sin(rad * 2) * 3 : 0)} y2="271" stroke={outline} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="151" y1="284" x2={151 + (isPlaying ? Math.sin(rad * 2) * 3 : 0)} y2="271" stroke={metalPlate} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx={151 + (isPlaying ? Math.sin(rad * 2) * 3 : 0)} cy="270" r="4.8" fill={accentPlanes.highlight} stroke={outline} strokeWidth="1.5" />
          <circle cx={149.5 + (isPlaying ? Math.sin(rad * 2) * 3 : 0)} cy="268.5" r="1.4" fill="#FFFFFF" opacity="0.7" />
          {/* 4 Beveled Arcade Action Buttons + Start Button */}
          {[
            { cx: 178, cy: 281, fill: litAccent },
            { cx: 190, cy: 280, fill: accentPlanes.topFace },
            { cx: 184, cy: 286, fill: knobPlanes.topFace },
            { cx: 196, cy: 285, fill: accentPlanes.highlight },
          ].map((b, i) => (
            <ellipse key={i} cx={b.cx} cy={b.cy} rx="4" ry="2.2" fill={b.fill} stroke={outline} strokeWidth="1.2" />
          ))}
          <circle cx="209" cy="282" r="2.2" fill={creamPlanes.specular} stroke={outline} strokeWidth="1" />

          {/* Lower Cabinet Front: Recessed Glowing Twin Coin-Return Door + Speaker Vents */}
          <rect x="155" y="303" width="42" height="20" rx="2.5" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.5" />
          <rect x="163" y="307" width="8" height="10" rx="1.2" fill="#D9526B" stroke={outline} strokeWidth="1" />
          <rect x="181" y="307" width="8" height="10" rx="1.2" fill="#D9526B" stroke={outline} strokeWidth="1" />
          <line x1="167" y1="309" x2="167" y2="315" stroke={litAccent} strokeWidth="1.2" />
          <line x1="185" y1="309" x2="185" y2="315" stroke={litAccent} strokeWidth="1.2" />
        </g>
      );
    }

    case 'retro-computer': {
      // True 3D isometric vintage beige desktop workstation: CRT monitor + horizontal 3.5" floppy CPU unit + 3D mechanical keyboard + mouse on pad!
      const beige = creamPlanes;
      return (
        <g>
          {/* Grounded Shadows Under Desktop CPU, Keyboard & Mousepad */}
          <ellipse cx="174" cy="303" rx="64" ry="12" fill={shadowHex} opacity={shadowOp * 0.45} />
          <polygon points="103,318 112,331 209,331 204,318" fill={shadowHex} opacity={shadowOp * 0.5} />

          {/* 1. HORIZONTAL DESKTOP CPU & 3.5" FLOPPY DRIVE UNIT (True Parallel 3D Prism) */}
          <polygon points="110,266 122,274 122,298 110,290" fill={beige.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="110,266 212,266 224,274 122,274" fill={beige.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="122" y="274" width="102" height="24" rx="2.5" fill={beige.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" />
          {/* Left Ventilation Louvers */}
          {[0, 1, 2, 3].map((v) => (
            <line key={v} x1="128" y1={280 + v * 4} x2="148" y2={280 + v * 4} stroke={outline} strokeOpacity="0.52" strokeWidth="1.4" strokeLinecap="round" />
          ))}
          {/* 3.5" Floppy Disk Drive Bay & Eject Button */}
          <rect x="158" y="279" width="38" height="12" rx="2" fill={beige.sideShade} stroke={outline} strokeWidth="1.2" />
          <rect x="163" y="283.5" width="24" height="3" rx="1" fill={vinylPlanes.midFace} />
          <rect x="189" y="287" width="4.5" height="2.6" rx="0.6" fill={beige.specular} stroke={outline} strokeWidth="0.8" />
          {/* Power Switch & Glowing Turbo/HDD LEDs */}
          <circle cx="204" cy="285" r="2.2" fill={isPlaying ? '#7CE2A6' : knobPlanes.sideShade} stroke={outline} strokeWidth="0.9" />
          <circle cx="212" cy="285" r="2.2" fill={isPlaying ? litAccent : beige.deepShade} stroke={outline} strokeWidth="0.9" />

          {/* 2. 3D ISOMETRIC CRT MONITOR WITH DEEP REAR SHELL */}
          {/* Swivel Pedestal Neck */}
          <rect x="156" y="264" width="34" height="10" rx="2" fill={beige.sideShade} stroke={outline} strokeWidth="1.6" />
          {/* Shaded Left Monitor Depth Wall & Top Roof (True Parallel 3D Prism) */}
          <polygon points="118,187 131,196 131,265 118,256" fill={beige.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="118,187 202,187 215,196 131,196" fill={beige.specular} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.7" strokeLinejoin="round" />
          {/* Chamfered Monitor Front Bezel */}
          <rect x="131" y="196" width="84" height="69" rx="4.5" fill={beige.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" />
          <rect x="136" y="201" width="74" height="59" rx="5" fill={beige.topFace} />
          {/* Recessed Glass CRT Screen with Live Album Art & Mini Retro OS Titlebar */}
          <rect x="141" y="205" width="64" height="46" rx="4" fill={vinylPlanes.midFace} stroke={outline} strokeWidth="1.4" />
          <rect x="142.5" y="206.5" width="61" height="6" rx="1.2" fill={metalPlate} />
          <circle cx="146" cy="209.5" r="1.3" fill={accentPlanes.topFace} />
          <circle cx="150" cy="209.5" r="1.3" fill={litAccent} />
          <PlayerGlassScreen ctx={ctx} clipId={screenClipId} x={142.5} y={213} w={61} h={36.5} rx={2} showEq={true} />
          {/* Monitor Bottom Control Dots & Power LED */}
          <circle cx="201" cy="256" r="2.2" fill={isPlaying ? '#7CE2A6' : knobPlanes.sideShade} stroke={outline} strokeWidth="0.9" />
          <rect x="184" y="254.5" width="10" height="3" rx="1" fill={beige.sideShade} />

          {/* 3. COILED KEYBOARD CABLE + TRUE 3D STEPPED MECHANICAL KEYBOARD */}
          <path d="M 122,290 C 110,292 108,302 116,306" fill="none" stroke={outline} strokeWidth="2.1" strokeLinecap="round" />
          {/* 3D Front Edge Thickness of Keyboard */}
          <polygon points="106,323 207,323 207,329 106,329" fill={beige.sideShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Sloped Keyboard Top Deck */}
          <polygon points="113,302 200,302 207,323 106,323" fill={beige.topFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Stepped Mechanical Keycaps + Accent Enter & Spacebar */}
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3, 4, 5, 6].map((col) => {
              if (row === 2 && (col === 2 || col === 3 || col === 4)) return null;
              return (
                <rect
                  key={`${row}-${col}`}
                  x={116 + col * 11.4 - row * 1.4}
                  y={305 + row * 5.6}
                  width="8.8"
                  height="4.2"
                  rx="0.9"
                  fill={row === 1 && col === 6 ? accentPlanes.topFace : beige.specular}
                  stroke={outline}
                  strokeOpacity="0.48"
                  strokeWidth="0.8"
                />
              );
            })
          )}
          {/* Wide Spacebar */}
          <rect x="136" y="316.2" width="33" height="4.2" rx="0.9" fill={beige.specular} stroke={outline} strokeOpacity="0.48" strokeWidth="0.8" />

          {/* 4. ROUNDED MOUSEPAD + SCULPTED 3D 2-BUTTON MOUSE WITH CORD */}
          <path d="M 224,290 C 236,292 238,298 232,304" fill="none" stroke={outline} strokeWidth="1.9" strokeLinecap="round" />
          <polygon points="212,303 244,303 248,329 216,329" fill={accentPlanes.sideShade} fillOpacity="0.55" stroke={outline} strokeWidth="1.3" strokeLinejoin="round" />
          <ellipse cx="230" cy="316" rx="9" ry="11.5" fill={beige.sideShade} stroke={outline} strokeWidth="1.6" />
          <ellipse cx="230" cy="314" rx="8.6" ry="10.8" fill={beige.topFace} stroke={outline} strokeWidth="1.6" />
          <line x1="230" y1="303.5" x2="230" y2="312" stroke={outline} strokeWidth="1.2" />
          <line x1="222" y1="312" x2="238" y2="312" stroke={outline} strokeWidth="1.1" />
        </g>
      );
    }

    case 'cyberpunk-player': {
      // True 3D isometric angular obsidian holographic cyber-deck synth console with emitter beams & floating spectrum display!
      const deck = deriveShadedPlanes(
        mixHexColors(vinylPlanes.midFace, '#2B223D', 0.55),
        shadowHex,
        envLightColor,
        envStrength * 0.4
      );
      const holoCyan = '#72F2FF';
      const holoPink = accentPlanes.highlight;
      return (
        <g>
          {/* Grounded Shadow */}
          <polygon points="96,312 122,335 246,335 234,312" fill={shadowHex} opacity={shadowOp * 0.64} />

          {/* 1. ANGULAR 3D OBSIDIAN CYBER-DECK BASE CONSOLE */}
          {/* Front Beveled Skirt Edge with Glowing Neon Fiber-Optic Trim */}
          <polygon points="102,315 244,315 238,327 108,327" fill={deck.deepShade} stroke={outline} strokeOpacity={outlineOp} strokeWidth="1.9" strokeLinejoin="round" />
          <line x1="112" y1="321" x2="234" y2="321" stroke={holoCyan} strokeWidth="2.2" strokeLinecap="round" opacity={isPlaying ? 0.92 : 0.5} />
          {/* Sloped Isometric Top Deck Surface */}
          <polygon points="116,272 230,272 244,315 102,315" fill={deck.midFace} stroke={outline} strokeOpacity={outlineOp} strokeWidth="2" strokeLinejoin="round" />
          <line x1="120" y1="274" x2="226" y2="274" stroke={holoPink} strokeWidth="2" />

          {/* Dual Holographic Emitter Ports on Back of Deck */}
          <ellipse cx="144" cy="275" rx="9" ry="3" fill={holoCyan} fillOpacity="0.65" stroke={outline} strokeWidth="1.1" />
          <ellipse cx="202" cy="275" rx="9" ry="3" fill={holoPink} fillOpacity="0.65" stroke={outline} strokeWidth="1.1" />

          {/* Left Section: 2x3 Backlit Tactile Synth Cue Pads */}
          {[0, 1].map((r) =>
            [0, 1, 2].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={116 + c * 11 - r * 2}
                y={285 + r * 11}
                width="8.5"
                height="7.5"
                rx="1.5"
                fill={(r + c) % 2 === 0 ? holoPink : holoCyan}
                fillOpacity={isPlaying ? 0.62 + pulse * 0.32 : 0.4}
                stroke={outline}
                strokeWidth="1"
              />
            ))
          )}

          {/* Center Section: Recessed Spinning Neon Optical Turntable Disc */}
          <g transform="translate(178, 294)">
            <ellipse cx="0" cy="0" rx="25" ry="12.5" fill="#140F20" stroke={holoCyan} strokeWidth="1.6" />
            <ellipse cx="0" cy="0" rx="18" ry="8.8" fill="none" stroke={holoPink} strokeOpacity="0.65" strokeWidth="1.2" strokeDasharray="7 4" />
            <g transform={`scale(1, 0.5) rotate(${(angle * 2).toFixed(1)})`}>
              <path d="M -18,-5 A 19,19 0 0,1 -5,-18" fill="none" stroke={holoCyan} strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="0" cy="0" r="8" fill={holoPink} opacity={0.72 + pulse * 0.25} stroke={outline} strokeWidth="1.4" />
              <circle cx="0" cy="0" r="2.6" fill="#FFFFFF" />
            </g>
          </g>

          {/* Right Section: Twin Illuminated Vertical Pitch / Mix Faders */}
          {[215, 226].map((fx, i) => (
            <g key={i}>
              <line x1={fx} y1="283" x2={fx + 4} y2="307" stroke="#140F20" strokeWidth="4" strokeLinecap="round" />
              <rect x={fx - 2 + i * 2} y={i === 0 ? 290 : 297} width="8" height="4.5" rx="1.2" fill={i === 0 ? holoCyan : holoPink} stroke={outline} strokeWidth="1" />
            </g>
          ))}

          {/* 2. SOFT RISING HOLOGRAPHIC EMITTER CONES */}
          <polygon points="136,274 152,274 134,262 122,262" fill={holoCyan} opacity="0.2" pointerEvents="none" />
          <polygon points="194,274 210,274 224,262 212,262" fill={holoPink} opacity="0.2" pointerEvents="none" />

          {/* 3. FLOATING TRANSLUCENT HOLOGRAPHIC GLASS PROJECTOR DISPLAY (Supports Live Lyrics & Fitted Cover Art!) */}
          <g>
            {/* Outer Floating Neon Glow Frame */}
            <rect
              x="120"
              y="198"
              width="106"
              height="64"
              rx="7"
              fill={theme.nightScenery.skyTop}
              fillOpacity="0.86"
              stroke={holoCyan}
              strokeWidth="2"
            />
            <PlayerGlassScreen ctx={ctx} clipId={screenClipId} x={125} y={203} w={96} h={54} rx={4} showEq={true} />
            {/* Faint Horizontal HUD Grid Overlay */}
            {[216, 230, 244].map((gy) => (
              <line key={gy} x1="127" y1={gy} x2="219" y2={gy} stroke={holoCyan} strokeOpacity="0.16" strokeWidth="0.9" pointerEvents="none" />
            ))}
            <rect x="130" y="205.5" width="22" height="2.6" rx="1" fill={holoCyan} opacity="0.72" pointerEvents="none" />
            <circle cx="214" cy="206.8" r="1.8" fill={holoPink} pointerEvents="none" />
          </g>
        </g>
      );
    }

    default:
      return null;
  }
};
