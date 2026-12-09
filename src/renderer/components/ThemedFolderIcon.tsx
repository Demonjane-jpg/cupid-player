import React from 'react';
import { deriveShadedPlanes } from '../../shared/colorEngine';
import { ThemePalette } from '../../shared/types';

interface ThemedFolderIconProps {
  theme: ThemePalette;
  size?: number;
  open?: boolean;
  plus?: boolean;
}

/**
 * Custom theme-synchronized pixel-art folder icon (replaces the OS default yellow emoji folder!).
 * Inherits the active Cupid Player theme's accent, shell, and outline colors with a tiny heart detail.
 */
export const ThemedFolderIcon: React.FC<ThemedFolderIconProps> = ({
  theme,
  size = 18,
  open = false,
  plus = false,
}) => {
  const accent = deriveShadedPlanes(
    theme.accentColor.primary,
    theme.shadowsAndGlow.shadowColor
  );
  const outline = theme.bordersAndOutlines;
  const heartFill = theme.progressStarColor || '#FCE694';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-testid="themed-folder-icon"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      {/* Back Folder Tab & Body */}
      <path
        d="M 2.5,6.5 Q 2.5,4.5 4.5,4.5 L 9.5,4.5 L 11.5,7 L 19.5,7 Q 21.5,7 21.5,9 L 21.5,18.5 Q 21.5,20.5 19.5,20.5 L 4.5,20.5 Q 2.5,20.5 2.5,18.5 Z"
        fill={accent.sideShade}
        stroke={outline}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Front Pocket Flap (slightly tilted open when expanded!) */}
      <path
        d={
          open
            ? 'M 3.5,10.5 L 21.8,10.5 L 20.2,19.2 Q 19.9,20.5 18.5,20.5 L 4.8,20.5 Q 3.2,20.5 3.1,19 Z'
            : 'M 2.5,9.5 L 21.5,9.5 L 21.5,18.5 Q 21.5,20.5 19.5,20.5 L 4.5,20.5 Q 2.5,20.5 2.5,18.5 Z'
        }
        fill={accent.topFace}
        stroke={outline}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Top Rim Highlight */}
      <line
        x1="4.8"
        y1={open ? '12.2' : '11.4'}
        x2="19.2"
        y2={open ? '12.2' : '11.4'}
        stroke={accent.specular}
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.78"
      />
      {/* Tiny Theme-Matched Heart Emblem (or Crisp + Badge for New Folder) */}
      {plus ? (
        <g stroke={outline} strokeWidth="2.1" strokeLinecap="round">
          <line x1="12" y1="12.5" x2="12" y2="18.2" />
          <line x1="9.1" y1="15.35" x2="14.9" y2="15.35" />
        </g>
      ) : (
        <path
          d="M 12,17.8 C 9.2,16.1 8.8,13.6 10.4,13.1 C 11.2,12.8 11.8,13.4 12,14.1 C 12.2,13.4 12.8,12.8 13.6,13.1 C 15.2,13.6 14.8,16.1 12,17.8 Z"
          fill={heartFill}
          stroke={outline}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};
