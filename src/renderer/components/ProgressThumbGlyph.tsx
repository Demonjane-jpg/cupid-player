import React from 'react';
import { ProgressThumbSymbol } from '../../shared/types';

export const PROGRESS_SYMBOL_OPTIONS: { id: ProgressThumbSymbol; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'moon', label: 'Crescent' },
  { id: 'sparkle', label: 'Sparkle' },
  { id: 'flower', label: 'Blossom' },
  { id: 'music-note', label: 'Note' },
  { id: 'bow', label: 'Ribbon Bow' },
  { id: 'vinyl', label: 'Mini Vinyl' },
  { id: 'cat', label: 'Pixel Cat' },
  { id: 'cherry', label: 'Cherries' },
];

interface ProgressThumbGlyphProps {
  symbol: ProgressThumbSymbol;
  fillColor: string;
  outlineColor: string;
  outlineOpacity?: number;
  accentColor?: string;
  shadowColor?: string;
}

/**
 * Renders 10 crisp pixel-art song time bar handle symbols centered at `(0, 0)`
 * within a ~20x20 logical bounding box.
 */
export const ProgressThumbGlyph: React.FC<ProgressThumbGlyphProps> = ({
  symbol,
  fillColor,
  outlineColor,
  outlineOpacity = 1,
  accentColor = '#F3A4B5',
  shadowColor = '#4A2433',
}) => {
  switch (symbol) {
    case 'heart': {
      const p =
        'M 0,8.2 L -2.2,6.2 L -5.5,3 L -7.6,0.2 L -8.6,-3 L -7.5,-6.3 L -4.8,-8 L -2,-7.3 L 0,-4.6 L 2,-7.3 L 4.8,-8 L 7.5,-6.3 L 8.6,-3 L 7.6,0.2 L 5.5,3 L 2.2,6.2 Z';
      return (
        <g>
          <path d={p} transform="translate(0, 1.5)" fill={shadowColor} opacity="0.3" />
          <path
            d={p}
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="-3.3" cy="-3.4" r="1.5" fill="#FFFFFF" opacity="0.75" />
        </g>
      );
    }

    case 'moon': {
      const p = 'M 2.5,-8.5 A 8.8,8.8 0 1,0 8,4.8 A 6.8,6.8 0 1,1 2.5,-8.5 Z';
      return (
        <g>
          <path d={p} transform="translate(0, 1.5)" fill={shadowColor} opacity="0.3" />
          <path
            d={p}
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="-3.2" cy="-2.2" r="1.3" fill="#FFFFFF" opacity="0.7" />
        </g>
      );
    }

    case 'sparkle': {
      const p =
        'M 0,-9.8 L 2.6,-2.6 L 9.8,0 L 2.6,2.6 L 0,9.8 L -2.6,2.6 L -9.8,0 L -2.6,-2.6 Z';
      return (
        <g>
          <path d={p} transform="translate(0, 1.4)" fill={shadowColor} opacity="0.28" />
          <path
            d={p}
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          <circle cx="0" cy="0" r="1.8" fill="#FFFFFF" opacity="0.82" />
        </g>
      );
    }

    case 'flower': {
      return (
        <g>
          <circle cx="0" cy="1.5" r="8.5" fill={shadowColor} opacity="0.22" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-5.2"
              rx="3.6"
              ry="4.4"
              transform={`rotate(${deg})`}
              fill={fillColor}
              stroke={outlineColor}
              strokeOpacity={outlineOpacity}
              strokeWidth="1.5"
            />
          ))}
          <circle
            cx="0"
            cy="0"
            r="3.2"
            fill={accentColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.4"
          />
          <circle cx="-0.9" cy="-0.9" r="0.9" fill="#FFFFFF" opacity="0.8" />
        </g>
      );
    }

    case 'music-note': {
      return (
        <g>
          <g transform="translate(0, 1.4)" fill={shadowColor} opacity="0.28">
            <ellipse cx="-2.8" cy="4.8" rx="4.2" ry="3.2" />
            <rect x="0.2" y="-8" width="2.4" height="12.5" />
          </g>
          <path
            d="M 1.2,4.5 L 1.2,-8.2 L 7.8,-6.2 L 7.8,-2.2 L 3.4,-3.6 L 3.4,4.5 Z"
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <ellipse
            cx="-2.2"
            cy="5"
            rx="4.5"
            ry="3.4"
            transform="rotate(-18 -2.2 5)"
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.65"
          />
          <circle cx="-3.6" cy="4.2" r="1.1" fill="#FFFFFF" opacity="0.75" />
        </g>
      );
    }

    case 'bow': {
      return (
        <g>
          <path
            d="M -2,0 C -5,-6.5 -10.5,-7 -10.8,-1.2 C -11,4.2 -6,6.8 -2,2.5 Z"
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 2,0 C 5,-6.5 10.5,-7 10.8,-1.2 C 11,4.2 6,6.8 2,2.5 Z"
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect
            x="-3.2"
            y="-3.2"
            width="6.4"
            height="6.4"
            rx="2"
            fill={accentColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.6"
          />
          <circle cx="-6" cy="-2.2" r="1.2" fill="#FFFFFF" opacity="0.75" />
        </g>
      );
    }

    case 'vinyl': {
      return (
        <g>
          <circle cx="0" cy="1.4" r="8.8" fill={shadowColor} opacity="0.28" />
          <circle
            cx="0"
            cy="0"
            r="8.6"
            fill="#241B29"
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.65"
          />
          <circle cx="0" cy="0" r="6" fill="none" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="0.9" />
          <circle
            cx="0"
            cy="0"
            r="3.7"
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.2"
          />
          <circle cx="0" cy="0" r="1.2" fill={outlineColor} />
        </g>
      );
    }

    case 'cat': {
      const p =
        'M -7.5,-2 L -7.5,-8.5 L -2.8,-5.2 Q 0,-6 2.8,-5.2 L 7.5,-8.5 L 7.5,-2 C 8.4,3.5 5.2,7.5 0,7.5 C -5.2,7.5 -8.4,3.5 -7.5,-2 Z';
      return (
        <g>
          <path d={p} transform="translate(0, 1.4)" fill={shadowColor} opacity="0.28" />
          <path
            d={p}
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="-3" cy="0.2" r="1.2" fill={outlineColor} />
          <circle cx="3" cy="0.2" r="1.2" fill={outlineColor} />
          <path d="M -1.4,2.8 Q 0,4.2 1.4,2.8" fill="none" stroke={outlineColor} strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    }

    case 'cherry': {
      return (
        <g>
          <path
            d="M -3.6,3 C -3,-3 1,-7.5 4.2,-8.5 M 4.4,3.2 C 3.8,-2.5 3.6,-6.2 4.2,-8.5"
            fill="none"
            stroke="#5D8758"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 4.2,-8.5 C 7.5,-9.5 9.5,-7.5 8,-5.2 C 6.2,-5.5 4.8,-6.8 4.2,-8.5 Z"
            fill="#7DB376"
            stroke={outlineColor}
            strokeWidth="1.2"
          />
          <circle
            cx="-4"
            cy="4"
            r="4.5"
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.6"
          />
          <circle
            cx="4.2"
            cy="4.4"
            r="4.5"
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.6"
          />
          <circle cx="-5.4" cy="2.6" r="1.2" fill="#FFFFFF" opacity="0.8" />
          <circle cx="2.8" cy="3" r="1.2" fill="#FFFFFF" opacity="0.8" />
        </g>
      );
    }

    case 'star':
    default: {
      const starPoints =
        '0,-9.5 2.7,-3.2 9.5,-2.5 4.3,2.1 5.9,8.8 0,5.2 -5.9,8.8 -4.3,2.1 -9.5,-2.5 -2.7,-3.2';
      return (
        <g>
          <polygon points={starPoints} transform="translate(0, 1.5)" fill={shadowColor} opacity="0.3" />
          <polygon
            points={starPoints}
            fill={fillColor}
            stroke={outlineColor}
            strokeOpacity={outlineOpacity}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="-1.5" cy="-2" r="1.6" fill="#FFFFFF" opacity="0.72" />
        </g>
      );
    }
  }
};
