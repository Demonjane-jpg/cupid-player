import React from 'react';
import { deriveShadedPlanes, mixHexColors } from '../../shared/colorEngine';
import { ThemePalette } from '../../shared/types';

interface JewelStyleDefsProps {
  theme: ThemePalette;
  idPrefix: string;
}

/**
 * Shared SVG gradient & prismatic crystal library inspired by luminous jewel-toned
 * illustrated fantasy/filigree art — dynamically harmonized with the user's active Cupid theme
 * so dark, caramel, blush, matcha, and lavender themes all receive crisp metallic gold,
 * prismatic faceted glass, and silky velvet sheen with zero raster blur.
 */
export const JewelStyleDefs: React.FC<JewelStyleDefsProps> = ({ theme, idPrefix }) => {
  const goldBase = mixHexColors('#E8B668', theme.turntableParts.knobs.primary, 0.32);
  const goldPlanes = deriveShadedPlanes(goldBase, theme.shadowsAndGlow.shadowColor);
  const accentPlanes = deriveShadedPlanes(theme.accentColor.primary, theme.shadowsAndGlow.shadowColor);
  const shellPlanes = deriveShadedPlanes(theme.widgetBackground.primary, theme.shadowsAndGlow.shadowColor);

  return (
    <defs>
      {/* Multi-Stop Burnished Gold Filigree Gradient */}
      <linearGradient id={`${idPrefix}-jewel-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFF7DC" />
        <stop offset="28%" stopColor={goldPlanes.highlight} />
        <stop offset="65%" stopColor={goldPlanes.midFace} />
        <stop offset="100%" stopColor={goldPlanes.deepShade} />
      </linearGradient>

      {/* Prismatic Faceted Crystal / Glass Refraction Gradient (Blush -> Ice Blue -> Lavender -> Gold) */}
      <linearGradient id={`${idPrefix}-prism-glass`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.52" />
        <stop offset="24%" stopColor="#FFD3E8" stopOpacity="0.28" />
        <stop offset="52%" stopColor="#C8EAFF" stopOpacity="0.24" />
        <stop offset="78%" stopColor="#DFC6FF" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#FFF1C2" stopOpacity="0.34" />
      </linearGradient>

      {/* Luminous Gem / Heart Jewel Radial Facet */}
      <radialGradient id={`${idPrefix}-gem-heart`} cx="35%" cy="30%" r="72%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
        <stop offset="28%" stopColor={accentPlanes.highlight} />
        <stop offset="68%" stopColor={accentPlanes.midFace} />
        <stop offset="100%" stopColor={accentPlanes.deepShade} />
      </radialGradient>

      {/* Soft Satin / Velvet Cushion Gradient */}
      <linearGradient id={`${idPrefix}-velvet-sheen`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={accentPlanes.highlight} />
        <stop offset="45%" stopColor={accentPlanes.midFace} />
        <stop offset="100%" stopColor={accentPlanes.deepShade} />
      </linearGradient>

      {/* Luminous Beveled Shell Sheen */}
      <linearGradient id={`${idPrefix}-satin-shell`} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor={shellPlanes.specular} stopOpacity="0.55" />
        <stop offset="22%" stopColor={shellPlanes.topFace} stopOpacity="0.06" />
        <stop offset="85%" stopColor={shellPlanes.sideShade} stopOpacity="0.08" />
        <stop offset="100%" stopColor={shellPlanes.deepShade} stopOpacity="0.24" />
      </linearGradient>
    </defs>
  );
};
