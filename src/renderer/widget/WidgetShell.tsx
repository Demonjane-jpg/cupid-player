import React from 'react';
import { deriveShadedPlanes } from '../../shared/colorEngine';
import { ThemePalette } from '../../shared/types';
import {
  DynamicSvgFillDef,
  resolveSvgFillUrl,
  resolveTexturePatternUrl,
} from '../components/SvgTextureDefs';

interface WidgetShellProps {
  theme: ThemePalette;
  idPrefix?: string;
}

/**
 * Renders the outer pixel-art Cupid Player shell faithful to the reference image:
 * - Rounded double-beveled blush-cream frame with optional pixel-stipple grain
 * - Protruding top-center pink pixel ribbon bow with ribbon base plate & V-tails
 * - Bottom-left & bottom-right tilted corner pixel hearts
 * - Protruding bottom-center layered heart emblem
 * - Scalloped pink heart corner brackets around the room viewport (66..374)
 * - Delicate inner pink frame around the lower metadata/controls panel (384..592) with tiny corner hearts
 */
export const WidgetShell: React.FC<WidgetShellProps> = ({ theme, idPrefix = 'w' }) => {
  const bgPlanes = deriveShadedPlanes(
    theme.widgetBackground.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const outline = theme.bordersAndOutlines;
  const outlineOp = theme.borderOpacity;
  const innerLine = theme.innerBorderColor;

  const bgGradId = `${idPrefix}-shell-bg`;
  const accentGradId = `${idPrefix}-shell-accent`;
  const bgTexUrl = resolveTexturePatternUrl(theme.widgetBackground);
  const accentTexUrl = resolveTexturePatternUrl(theme.accentColor);

  // Reusable crisp pixel-art heart path centered at (0, 0), ~18x16 logical size
  const heartPath =
    'M 0,7.5 L -2,5.5 L -5,2.5 L -7,0 L -8,-3 L -7,-6 L -4.5,-7.5 L -2,-7 L 0,-4.5 L 2,-7 L 4.5,-7.5 L 7,-6 L 8,-3 L 7,0 L 5,2.5 L 2,5.5 Z';

  return (
    <g>
      <defs>
        <DynamicSvgFillDef id={bgGradId} spec={theme.widgetBackground} />
        <DynamicSvgFillDef id={accentGradId} spec={theme.accentColor} />
        <clipPath id={`${idPrefix}-card-clip`}>
          <rect x="12" y="15" width="336" height="592" rx="16" />
        </clipPath>
      </defs>

      {/* Subtle ambient glow / outer soft card shadow */}
      {theme.shadowsAndGlow.glowOpacity > 0.02 && (
        <rect
          x="10"
          y="13"
          width="340"
          height="596"
          rx="18"
          fill="none"
          stroke={theme.shadowsAndGlow.glowColor}
          strokeOpacity={theme.shadowsAndGlow.glowOpacity * 0.38}
          strokeWidth="4"
        />
      )}

      {/* Main Outer Card Body */}
      <rect
        x="12"
        y="15"
        width="336"
        height="592"
        rx="16"
        fill={resolveSvgFillUrl(bgGradId, theme.widgetBackground)}
        fillOpacity={theme.widgetBackground.opacity}
      />

      {/* Optional Stipple / Paper Texture Overlay on Card */}
      {bgTexUrl && (
        <rect
          x="12"
          y="15"
          width="336"
          height="592"
          rx="16"
          fill={bgTexUrl}
          opacity={theme.widgetBackground.textureStrength}
        />
      )}

      {/* Inner Bevel Highlight, Satin Sheen & Delicate Gold Filigree Corner Flourishes */}
      <g clipPath={`url(#${idPrefix}-card-clip)`}>
        <rect x="12" y="15" width="336" height="592" rx="16" fill={`url(#${idPrefix}-satin-shell)`} pointerEvents="none" />
        <rect
          x="14"
          y="17"
          width="332"
          height="588"
          rx="14.5"
          fill="none"
          stroke={bgPlanes.specular}
          strokeOpacity="0.82"
          strokeWidth="2.2"
        />
        <path
          d="M 14,603 L 346,603"
          stroke={bgPlanes.sideShade}
          strokeWidth="4"
          strokeOpacity="0.55"
        />
      </g>

      {/* Outer Crisp Pixel-Art Outline */}
      <rect
        x="12"
        y="15"
        width="336"
        height="592"
        rx="16"
        fill="none"
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="2.4"
      />

      {/* Decorative Double Inset Trim Line + Delicate Burnished Filigree Scroll Accents */}
      <rect
        x="19.5"
        y="22.5"
        width="321"
        height="577"
        rx="11"
        fill="none"
        stroke={innerLine}
        strokeOpacity="0.88"
        strokeWidth="1.5"
      />
      {/* Delicate Filigree Corner Curls (Inspired by Image 3's Gold Border Flourishes) */}
      <g fill="none" stroke={`url(#${idPrefix}-jewel-gold)`} strokeWidth="1.25" strokeOpacity="0.72" strokeLinecap="round" pointerEvents="none">
        <path d="M 24,40 Q 24,27 37,27 M 29,34 Q 31,30 35,30" />
        <path d="M 336,40 Q 336,27 323,27 M 331,34 Q 329,30 325,30" />
        <path d="M 24,580 Q 24,593 37,593 M 29,586 Q 31,590 35,590" />
        <path d="M 336,580 Q 336,593 323,593 M 331,586 Q 329,590 325,590" />
      </g>

      {/* Lower Metadata & Controls Inner Frame + Tiny Upper Corner Pixel Hearts */}
      <rect
        x="28"
        y="383"
        width="304"
        height="208"
        rx="7"
        fill={bgPlanes.topFace}
        fillOpacity="0.32"
        stroke={innerLine}
        strokeOpacity="0.72"
        strokeWidth="1.2"
      />
      {/* Tiny decorative outline hearts inside upper corners of lower panel (exact match to photo!) */}
      <g transform="translate(38, 393) scale(0.56)">
        <path
          d={heartPath}
          fill={accentPlanes.highlight}
          fillOpacity="0.55"
          stroke={innerLine}
          strokeWidth="2.2"
        />
      </g>
      <g transform="translate(322, 393) scale(0.56)">
        <path
          d={heartPath}
          fill={accentPlanes.highlight}
          fillOpacity="0.55"
          stroke={innerLine}
          strokeWidth="2.2"
        />
      </g>

      {/* Bottom-Left & Bottom-Right Tilted Corner Hearts */}
      <g transform="translate(21, 595) rotate(-32) scale(0.82)">
        <path
          d={heartPath}
          fill={resolveSvgFillUrl(accentGradId, theme.accentColor)}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="2"
        />
        <circle cx="-3.5" cy="-3.5" r="1.5" fill={accentPlanes.specular} opacity="0.85" />
      </g>
      <g transform="translate(339, 595) rotate(32) scale(0.82)">
        <path
          d={heartPath}
          fill={resolveSvgFillUrl(accentGradId, theme.accentColor)}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="2"
        />
        <circle cx="-2.5" cy="-3.5" r="1.5" fill={accentPlanes.specular} opacity="0.85" />
      </g>

      {/* Bottom-Center Layered Protruding Heart Emblem */}
      <g transform="translate(180, 605)">
        {/* Outer cream-pink scalloped cushion rim */}
        <g transform="scale(1.42)">
          <path
            d={heartPath}
            fill={bgPlanes.specular}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.55"
          />
        </g>
        {/* Inner rich pink heart */}
        <g transform="translate(0, 0.4) scale(0.96)">
          <path
            d={heartPath}
            fill={resolveSvgFillUrl(accentGradId, theme.accentColor)}
            stroke={outline}
            strokeOpacity={outlineOp}
            strokeWidth="1.5"
          />
          {accentTexUrl && <path d={heartPath} fill={accentTexUrl} opacity="0.25" />}
          <path
            d="M -4.5,-4.5 L -2.5,-5.5 L -1,-4"
            fill="none"
            stroke={accentPlanes.specular}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      </g>

      {/* Top-Center Protruding Pixel-Art Ribbon Bow & Stepped Ribbon Plate */}
      <g transform="translate(180, 16)">
        {/* Stepped ribbon base tab straddling top border */}
        <path
          d="M -38,-2 L -34,-2 L -34,-5 L 34,-5 L 34,-2 L 38,-2 L 38,6 L 32,6 L 32,8 L -32,8 L -32,6 L -38,6 Z"
          fill={accentPlanes.highlight}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Tiny decorative pixel stitches on ribbon plate */}
        <rect x="-30" y="-1" width="2" height="2" fill={outline} opacity="0.55" />
        <rect x="-25" y="1" width="2" height="2" fill={outline} opacity="0.45" />
        <rect x="28" y="-1" width="2" height="2" fill={outline} opacity="0.55" />
        <rect x="23" y="1" width="2" height="2" fill={outline} opacity="0.45" />

        {/* Left & Right Hanging Ribbon Tails */}
        <path
          d="M -4,3 L -13,15 L -8,14 L -5,18 L -1,6 Z"
          fill={accentPlanes.sideShade}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M 4,3 L 13,15 L 8,14 L 5,18 L 1,6 Z"
          fill={accentPlanes.sideShade}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />

        {/* Left Ribbon Loop */}
        <path
          d="M -3,-2 C -8,-11 -20,-13 -22,-6 C -24,1 -19,8 -11,6 C -6,5 -3,2 -3,-2 Z"
          fill={resolveSvgFillUrl(accentGradId, theme.accentColor)}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Left Loop Highlight & Inner Crease */}
        <path
          d="M -18,-7 C -15,-9 -10,-8 -7,-4"
          fill="none"
          stroke={accentPlanes.specular}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M -14,0 L -6,-1"
          stroke={outline}
          strokeOpacity="0.65"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Right Ribbon Loop */}
        <path
          d="M 3,-2 C 8,-11 20,-13 22,-6 C 24,1 19,8 11,6 C 6,5 3,2 3,-2 Z"
          fill={resolveSvgFillUrl(accentGradId, theme.accentColor)}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Right Loop Highlight & Inner Crease */}
        <path
          d="M 18,-7 C 15,-9 10,-8 7,-4"
          fill="none"
          stroke={accentPlanes.specular}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M 14,0 L 6,-1"
          stroke={outline}
          strokeOpacity="0.65"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Center Bow Knot */}
        <rect
          x="-5.5"
          y="-5.5"
          width="11"
          height="10"
          rx="3.5"
          fill={accentPlanes.topFace}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="1.9"
        />
        <rect x="-2.5" y="-3.5" width="4" height="2" rx="1" fill={accentPlanes.specular} />
      </g>
    </g>
  );
};

/**
 * Renders the 4 scalloped pink corner brackets & tilted upper-corner pixel hearts
 * overlaid on top of the Room Diorama viewport (`x = 28..332, y = 66..374`).
 */
export const ViewportCornerOrnaments: React.FC<{ theme: ThemePalette }> = ({ theme }) => {
  const accentPlanes = deriveShadedPlanes(
    theme.accentColor.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const outline = theme.bordersAndOutlines;
  const outlineOp = theme.borderOpacity;
  const heartPath =
    'M 0,7.5 L -2,5.5 L -5,2.5 L -7,0 L -8,-3 L -7,-6 L -4.5,-7.5 L -2,-7 L 0,-4.5 L 2,-7 L 4.5,-7.5 L 7,-6 L 8,-3 L 7,0 L 5,2.5 L 2,5.5 Z';

  return (
    <g pointerEvents="none">
      {/* Room Viewport Crisp Frame */}
      <rect
        x="28"
        y="66"
        width="304"
        height="308"
        rx="4"
        fill="none"
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="2.2"
      />

      {/* Bottom-Left & Bottom-Right Scalloped Gussets */}
      <path
        d="M 28,358 A 16,16 0 0,1 44,374 L 28,374 Z"
        fill={accentPlanes.midFace}
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="1.8"
      />
      <path
        d="M 332,358 A 16,16 0 0,0 316,374 L 332,374 Z"
        fill={accentPlanes.midFace}
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="1.8"
      />

      {/* Top-Left & Top-Right Scalloped Gussets + Overlapping Tilted Pixel Hearts */}
      <path
        d="M 28,82 A 16,16 0 0,0 44,66 L 28,66 Z"
        fill={accentPlanes.midFace}
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="1.8"
      />
      <path
        d="M 332,82 A 16,16 0 0,1 316,66 L 332,66 Z"
        fill={accentPlanes.midFace}
        stroke={outline}
        strokeOpacity={outlineOp}
        strokeWidth="1.8"
      />

      <g transform="translate(24, 65) rotate(-28) scale(0.76)">
        <path
          d={heartPath}
          fill={accentPlanes.topFace}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="2"
        />
        <circle cx="-3" cy="-3" r="1.4" fill={accentPlanes.specular} />
      </g>
      <g transform="translate(336, 65) rotate(28) scale(0.76)">
        <path
          d={heartPath}
          fill={accentPlanes.topFace}
          stroke={outline}
          strokeOpacity={outlineOp}
          strokeWidth="2"
        />
        <circle cx="-2.5" cy="-3" r="1.4" fill={accentPlanes.specular} />
      </g>
    </g>
  );
};
