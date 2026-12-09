import React from 'react';
import { FillSpec } from '../../shared/types';

/**
 * Reusable SVG `<defs>` library providing crisp procedural pixel-art stipple,
 * warm paper grain, woodgrain, brushed metal, and concentric vinyl textures,
 * plus dynamic linear/radial gradient helpers so every custom fill & texture
 * works 100% offline at any scale without raster blur.
 */
export const SvgTextureDefs: React.FC = () => {
  return (
    <defs>
      {/* 2x2 / 4x4 Pixel Stipple Dither Pattern */}
      <pattern
        id="tex-pixel-stipple"
        width="4"
        height="4"
        patternUnits="userSpaceOnUse"
      >
        <rect x="0" y="0" width="1" height="1" fill="#FFFFFF" fillOpacity="0.28" />
        <rect x="2" y="2" width="1" height="1" fill="#000000" fillOpacity="0.18" />
        <rect x="1" y="3" width="1" height="1" fill="#FFFFFF" fillOpacity="0.14" />
        <rect x="3" y="1" width="1" height="1" fill="#000000" fillOpacity="0.12" />
      </pattern>

      {/* Cozy Warm Paper Grain */}
      <pattern
        id="tex-paper"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <rect x="0" y="0" width="2" height="1" fill="#FFFFFF" fillOpacity="0.22" />
        <rect x="4" y="2" width="1" height="2" fill="#000000" fillOpacity="0.12" />
        <rect x="2" y="5" width="2" height="1" fill="#FFFFFF" fillOpacity="0.18" />
        <rect x="6" y="6" width="1" height="1" fill="#000000" fillOpacity="0.16" />
        <rect x="1" y="7" width="1" height="1" fill="#000000" fillOpacity="0.1" />
      </pattern>

      {/* Isometric Subtle Woodgrain */}
      <pattern
        id="tex-woodgrain"
        width="16"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-11)"
      >
        <line x1="0" y1="2" x2="16" y2="2" stroke="#000000" strokeOpacity="0.14" strokeWidth="1" />
        <line x1="3" y1="5" x2="14" y2="5" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="1" />
        <line x1="0" y1="7" x2="11" y2="7" stroke="#000000" strokeOpacity="0.1" strokeWidth="1" />
      </pattern>

      {/* Brushed Tonearm / Metallic Sheen */}
      <pattern
        id="tex-brushed"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(35)"
      >
        <line x1="0" y1="1" x2="6" y2="1" stroke="#FFFFFF" strokeOpacity="0.26" strokeWidth="1" />
        <line x1="0" y1="4" x2="6" y2="4" stroke="#000000" strokeOpacity="0.14" strokeWidth="1" />
      </pattern>

      {/* Marble Swirl Accent */}
      <pattern
        id="tex-marble"
        width="12"
        height="12"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M0,3 Q4,1 8,4 T12,3 M0,9 Q5,11 9,7 T12,9"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.24"
          strokeWidth="1.2"
        />
      </pattern>
    </defs>
  );
};

export const DynamicSvgFillDef: React.FC<{ id: string; spec: FillSpec }> = ({ id, spec }) => {
  if (spec.mode === 'radial-gradient') {
    return (
      <radialGradient id={id} cx="38%" cy="35%" r="68%">
        <stop offset="0%" stopColor={spec.primary} stopOpacity={spec.opacity} />
        <stop
          offset="100%"
          stopColor={spec.secondary || spec.primary}
          stopOpacity={spec.opacity}
        />
      </radialGradient>
    );
  }
  const rad = ((spec.angleDeg ?? 135) * Math.PI) / 180;
  const x1 = 50 - Math.cos(rad) * 50;
  const y1 = 50 - Math.sin(rad) * 50;
  const x2 = 50 + Math.cos(rad) * 50;
  const y2 = 50 + Math.sin(rad) * 50;

  return (
    <linearGradient id={id} x1={`${x1}%`} y1={`${y1}%`} x2={`${x2}%`} y2={`${y2}%`}>
      <stop offset="0%" stopColor={spec.primary} stopOpacity={spec.opacity} />
      <stop
        offset="100%"
        stopColor={spec.secondary || spec.primary}
        stopOpacity={spec.opacity}
      />
    </linearGradient>
  );
};

export function resolveSvgFillUrl(id: string, spec: FillSpec): string {
  if (spec.mode === 'solid') return spec.primary;
  return `url(#${id})`;
}

export function resolveTexturePatternUrl(spec: FillSpec): string | null {
  if (!spec.texture || spec.texture === 'none' || spec.texture === 'vinyl-grooves') {
    return null;
  }
  return `url(#tex-${spec.texture})`;
}
