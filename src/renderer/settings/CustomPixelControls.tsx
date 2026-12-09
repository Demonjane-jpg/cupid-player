import React, { useEffect, useRef, useState } from 'react';
import {
  clamp,
  deriveShadedPlanes,
  fillSpecToCss,
  hexToRgb,
  hsvToRgb,
  normalizeHex,
  rgbToHex,
  rgbToHsv,
} from '../../shared/colorEngine';
import { FillSpec, TextureKind, ThemePalette } from '../../shared/types';
import { ProgressThumbGlyph } from '../components/ProgressThumbGlyph';

export const PixelSectionCard: React.FC<{
  theme: ThemePalette;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ theme, title, subtitle, children }) => {
  const planes = deriveShadedPlanes(
    theme.widgetBackground.primary,
    theme.shadowsAndGlow.shadowColor
  );
  return (
    <div
      style={{
        background: planes.topFace,
        border: `2px solid ${theme.bordersAndOutlines}`,
        borderRadius: 12,
        padding: '12px 14px',
        marginBottom: 12,
        boxShadow: `inset 0 2px 0 ${planes.specular}, 0 3px 0 ${planes.sideShade}`,
      }}
    >
      <div
        style={{
          fontFamily: "'Pixelify Sans', sans-serif",
          fontSize: 15.5,
          fontWeight: 700,
          color: theme.primaryText,
          marginBottom: subtitle ? 2 : 8,
        }}
      >
        {title}
      </div>
      {subtitle && (
        <div
          style={{
            fontSize: 12,
            color: theme.secondaryText,
            marginBottom: 10,
            lineHeight: 1.35,
          }}
        >
          {subtitle}
        </div>
      )}
      {children}
    </div>
  );
};

export const PixelButton: React.FC<{
  theme: ThemePalette;
  active?: boolean;
  variant?: 'default' | 'accent' | 'danger';
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
  testId?: string;
  small?: boolean;
}> = ({
  theme,
  active = false,
  variant = 'default',
  onClick,
  children,
  title,
  testId,
  small = false,
}) => {
  const baseHex =
    variant === 'danger'
      ? '#E57F8E'
      : active || variant === 'accent'
        ? theme.accentColor.primary
        : theme.buttonsAndControls.primary;
  const planes = deriveShadedPlanes(baseHex, theme.shadowsAndGlow.shadowColor);

  return (
    <button
      type="button"
      title={title}
      data-testid={testId}
      onClick={onClick}
      className="cupid-ui-btn"
      style={{
        background: active ? planes.midFace : planes.topFace,
        color: theme.primaryText,
        border: `2px solid ${theme.bordersAndOutlines}`,
        borderRadius: small ? 7 : 9,
        padding: small ? '4px 9px' : '6px 12px',
        fontFamily: "'Pixelify Sans', sans-serif",
        fontSize: small ? 12 : 13.5,
        fontWeight: 600,
        cursor: 'pointer',
        boxShadow: `inset 0 1.5px 0 ${planes.specular}, 0 2.5px 0 ${planes.sideShade}`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
      }}
    >
      {children}
    </button>
  );
};

export const PixelToggle: React.FC<{
  theme: ThemePalette;
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  testId?: string;
}> = ({ theme, label, description, checked, disabled = false, onChange, testId }) => {
  const planes = deriveShadedPlanes(
    checked ? theme.accentColor.primary : theme.buttonsAndControls.primary,
    theme.shadowsAndGlow.shadowColor
  );

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '6px 0',
        opacity: disabled ? 0.52 : 1,
      }}
    >
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: theme.primaryText }}>{label}</div>
        {description && (
          <div style={{ fontSize: 11.5, color: theme.secondaryText, marginTop: 1 }}>
            {description}
          </div>
        )}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        data-testid={testId}
        onClick={() => !disabled && onChange(!checked)}
        style={{
          position: 'relative',
          width: 46,
          height: 24,
          borderRadius: 12,
          border: `2px solid ${theme.bordersAndOutlines}`,
          background: checked ? planes.midFace : planes.sideShade,
          cursor: disabled ? 'not-allowed' : 'pointer',
          padding: 0,
          flexShrink: 0,
          boxShadow: `inset 0 1.5px 2px rgba(0,0,0,0.16)`,
          transition: 'background 140ms ease',
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: checked ? 23 : 2,
            width: 16,
            height: 16,
            borderRadius: '50%',
            background: checked ? theme.progressStarColor : planes.specular,
            border: `1.6px solid ${theme.bordersAndOutlines}`,
            transition: 'left 140ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </button>
    </div>
  );
};

export const PixelSlider: React.FC<{
  theme: ThemePalette;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (next: number) => void;
  testId?: string;
}> = ({ theme, label, value, min, max, step = 1, unit = '', onChange, testId }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const ratio = clamp((value - min) / Math.max(0.0001, max - min), 0, 1);

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const r = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const raw = min + r * (max - min);
    const snapped = Math.round(raw / step) * step;
    const decimals = step < 0.1 ? 2 : step < 1 ? 1 : 0;
    onChange(clamp(Number(snapped.toFixed(decimals)), min, max));
  };

  return (
    <div style={{ padding: '6px 0' }} data-testid={testId}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 13,
          marginBottom: 5,
          color: theme.primaryText,
        }}
      >
        <span style={{ fontWeight: 600 }}>{label}</span>
        <span
          style={{
            fontFamily: "'Silkscreen', monospace",
            fontSize: 11,
            color: theme.secondaryText,
          }}
        >
          {value}
          {unit}
        </span>
      </div>

      <div
        ref={trackRef}
        role="slider"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange(clamp(Number((value + step).toFixed(2)), min, max));
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange(clamp(Number((value - step).toFixed(2)), min, max));
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        style={{
          position: 'relative',
          height: 20,
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer',
          touchAction: 'none',
        }}
      >
        <div
          style={{
            width: '100%',
            height: 8,
            borderRadius: 4,
            background: deriveShadedPlanes(theme.buttonsAndControls.primary).sideShade,
            border: `1.6px solid ${theme.bordersAndOutlines}`,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${ratio * 100}%`,
              height: '100%',
              background: fillSpecToCss(theme.progressBar),
            }}
          />
        </div>

        {/* Custom Pixel Slider Thumb Symbol */}
        <svg
          width="20"
          height="20"
          viewBox="-11 -11 22 22"
          style={{
            position: 'absolute',
            left: `calc(${ratio * 100}% - 10px)`,
            pointerEvents: 'none',
          }}
        >
          <ProgressThumbGlyph
            symbol={theme.progressThumbSymbol || 'star'}
            fillColor={theme.progressStarColor}
            outlineColor={theme.bordersAndOutlines}
            accentColor={theme.accentColor.primary}
            shadowColor={theme.shadowsAndGlow.shadowColor}
          />
        </svg>
      </div>
    </div>
  );
};

export const PixelDropdown: React.FC<{
  theme: ThemePalette;
  label?: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (nextValue: string) => void;
  testId?: string;
}> = ({ theme, label, value, options, onChange, testId }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const planes = deriveShadedPlanes(
    theme.buttonsAndControls.primary,
    theme.shadowsAndGlow.shadowColor
  );

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [open]);

  const currentLabel = options.find((o) => o.value === value)?.label ?? value;

  return (
    <div ref={rootRef} style={{ position: 'relative', marginBottom: 8 }} data-testid={testId}>
      {label && (
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: theme.primaryText,
            marginBottom: 4,
          }}
        >
          {label}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: planes.topFace,
          color: theme.primaryText,
          border: `2px solid ${theme.bordersAndOutlines}`,
          borderRadius: 8,
          padding: '6px 10px',
          fontFamily: "'Pixelify Sans', sans-serif",
          fontSize: 13,
          cursor: 'pointer',
          boxShadow: `inset 0 1.5px 0 ${planes.specular}, 0 2px 0 ${planes.sideShade}`,
        }}
      >
        <span>{currentLabel}</span>
        <span style={{ fontSize: 10 }}>▼</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: '100%',
            marginTop: 4,
            background: theme.widgetBackground.primary,
            border: `2px solid ${theme.bordersAndOutlines}`,
            borderRadius: 9,
            padding: 4,
            zIndex: 50,
            boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
            maxHeight: 200,
            overflowY: 'auto',
          }}
        >
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                padding: '6px 8px',
                borderRadius: 6,
                border: 'none',
                background: opt.value === value ? theme.accentColor.primary : 'transparent',
                color: theme.primaryText,
                fontFamily: "'Pixelify Sans', sans-serif",
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const PixelTextInput: React.FC<{
  theme: ThemePalette;
  label?: string;
  value: string;
  placeholder?: string;
  onChange: (val: string) => void;
  width?: number | string;
  mono?: boolean;
  testId?: string;
}> = ({ theme, label, value, placeholder, onChange, width = '100%', mono = false, testId }) => {
  const planes = deriveShadedPlanes(theme.widgetBackground.primary);
  return (
    <div style={{ width }}>
      {label && (
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: theme.primaryText,
            marginBottom: 3,
          }}
        >
          {label}
        </div>
      )}
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        data-testid={testId}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          background: planes.specular,
          color: theme.primaryText,
          border: `2px solid ${theme.bordersAndOutlines}`,
          borderRadius: 7,
          padding: '5px 8px',
          fontFamily: mono ? "'Silkscreen', monospace" : "'Pixelify Sans', sans-serif",
          fontSize: mono ? 11.5 : 13,
          outline: 'none',
        }}
      />
    </div>
  );
};

/**
 * Custom Visual Colour Picker Studio (2D Saturation/Value square + Hue slider +
 * HEX input + R/G/B steppers + Opacity + optional Gradient & Texture controls).
 */
export const CustomColorPicker: React.FC<{
  theme: ThemePalette;
  label: string;
  hex: string;
  opacity?: number;
  onChangeHex: (nextHex: string) => void;
  onChangeOpacity?: (nextOpacity: number) => void;
  fillSpec?: FillSpec;
  onChangeFillSpec?: (nextFill: FillSpec) => void;
  testId?: string;
}> = ({
  theme,
  label,
  hex,
  opacity,
  onChangeHex,
  onChangeOpacity,
  fillSpec,
  onChangeFillSpec,
  testId,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [editingStop, setEditingStop] = useState<'primary' | 'secondary'>('primary');
  const [hexDraft, setHexDraft] = useState(hex);
  const svBoxRef = useRef<HTMLDivElement | null>(null);
  const [svDragging, setSvDragging] = useState(false);

  const activeHex =
    fillSpec && editingStop === 'secondary' ? fillSpec.secondary || fillSpec.primary : hex;

  useEffect(() => {
    setHexDraft(activeHex);
  }, [activeHex]);

  const applyNewHex = (nextHex: string) => {
    const norm = normalizeHex(nextHex, activeHex);
    if (fillSpec && onChangeFillSpec) {
      if (editingStop === 'secondary') {
        onChangeFillSpec({ ...fillSpec, secondary: norm });
      } else {
        onChangeFillSpec({ ...fillSpec, primary: norm });
      }
    } else {
      onChangeHex(norm);
    }
  };

  const rgb = hexToRgb(activeHex);
  const hsv = rgbToHsv(rgb);
  const pureHueHex = rgbToHex(hsvToRgb({ h: hsv.h, s: 100, v: 100 }));

  const updateSvFromPointer = (clientX: number, clientY: number) => {
    const el = svBoxRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
    const v = clamp((1 - (clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);
    applyNewHex(rgbToHex(hsvToRgb({ h: hsv.h, s, v })));
  };

  const planes = deriveShadedPlanes(theme.buttonsAndControls.primary);

  return (
    <div
      data-testid={testId}
      style={{
        border: `1.6px solid ${theme.innerBorderColor}`,
        borderRadius: 9,
        padding: '7px 10px',
        marginBottom: 8,
        background: planes.topFace,
      }}
    >
      {/* Compact Header Row with Live Swatch & Quick HEX Input */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div
          onClick={() => setExpanded((v) => !v)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            flex: 1,
          }}
        >
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              background: fillSpec ? fillSpecToCss(fillSpec) : activeHex,
              border: `2px solid ${theme.bordersAndOutlines}`,
              flexShrink: 0,
            }}
          />
          <span style={{ fontSize: 13, fontWeight: 600, color: theme.primaryText }}>{label}</span>
        </div>

        <input
          type="text"
          aria-label={`${label} HEX`}
          value={hexDraft}
          maxLength={7}
          onChange={(e) => {
            const v = e.target.value;
            setHexDraft(v);
            if (/^#?[0-9A-Fa-f]{6}$/.test(v.trim())) {
              applyNewHex(v);
            }
          }}
          onBlur={() => setHexDraft(activeHex)}
          style={{
            width: 78,
            background: planes.specular,
            color: theme.primaryText,
            border: `1.6px solid ${theme.bordersAndOutlines}`,
            borderRadius: 6,
            padding: '3px 6px',
            fontFamily: "'Silkscreen', monospace",
            fontSize: 10.5,
            textTransform: 'uppercase',
          }}
        />

        <PixelButton theme={theme} small onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Hide' : 'Edit'}
        </PixelButton>
      </div>

      {/* Expanded Full Studio Picker */}
      {expanded && (
        <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px dashed ${theme.innerBorderColor}` }}>
          {/* Solid / Gradient Mode Selector if FillSpec */}
          {fillSpec && onChangeFillSpec && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                {(
                  [
                    ['solid', 'Solid'],
                    ['linear-gradient', 'Linear Grad'],
                    ['radial-gradient', 'Radial Grad'],
                  ] as const
                ).map(([m, lbl]) => (
                  <PixelButton
                    key={m}
                    theme={theme}
                    small
                    active={fillSpec.mode === m}
                    onClick={() => onChangeFillSpec({ ...fillSpec, mode: m })}
                  >
                    {lbl}
                  </PixelButton>
                ))}
              </div>

              {fillSpec.mode !== 'solid' && (
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <PixelButton
                    theme={theme}
                    small
                    active={editingStop === 'primary'}
                    onClick={() => setEditingStop('primary')}
                  >
                    Stop 1 ({fillSpec.primary})
                  </PixelButton>
                  <PixelButton
                    theme={theme}
                    small
                    active={editingStop === 'secondary'}
                    onClick={() => setEditingStop('secondary')}
                  >
                    Stop 2 ({fillSpec.secondary})
                  </PixelButton>
                </div>
              )}
            </div>
          )}

          {/* 2D Saturation / Value Visual Picker */}
          <div
            ref={svBoxRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setSvDragging(true);
              updateSvFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (svDragging) updateSvFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setSvDragging(false)}
            onPointerCancel={() => setSvDragging(false)}
            style={{
              position: 'relative',
              width: '100%',
              height: 108,
              borderRadius: 8,
              border: `2px solid ${theme.bordersAndOutlines}`,
              background: `linear-gradient(to top, #000000, transparent), linear-gradient(to right, #FFFFFF, ${pureHueHex})`,
              cursor: 'crosshair',
              marginBottom: 8,
              touchAction: 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: `calc(${hsv.s}% - 7px)`,
                top: `calc(${100 - hsv.v}% - 7px)`,
                width: 14,
                height: 14,
                borderRadius: '50%',
                border: '2px solid #FFFFFF',
                boxShadow: '0 0 0 1.5px #000000',
                background: activeHex,
                pointerEvents: 'none',
              }}
            />
          </div>

          {/* Hue Slider */}
          <PixelSlider
            theme={theme}
            label="Hue"
            value={Math.round(hsv.h)}
            min={0}
            max={360}
            unit="°"
            onChange={(nextH) =>
              applyNewHex(rgbToHex(hsvToRgb({ h: nextH, s: Math.max(8, hsv.s), v: Math.max(8, hsv.v) })))
            }
          />

          {/* Explicit R / G / B Controls (Requirement #5) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 4 }}>
            {(['r', 'g', 'b'] as const).map((ch) => (
              <div key={ch}>
                <label
                  style={{
                    display: 'block',
                    fontSize: 11,
                    fontFamily: "'Silkscreen', monospace",
                    color: theme.secondaryText,
                    marginBottom: 2,
                  }}
                >
                  {ch.toUpperCase()}: {rgb[ch]}
                </label>
                <input
                  type="number"
                  min={0}
                  max={255}
                  aria-label={`${label} ${ch.toUpperCase()}`}
                  value={rgb[ch]}
                  onChange={(e) => {
                    const nextByte = clamp(Number(e.target.value) || 0, 0, 255);
                    applyNewHex(rgbToHex({ ...rgb, [ch]: nextByte }));
                  }}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: planes.specular,
                    color: theme.primaryText,
                    border: `1.6px solid ${theme.bordersAndOutlines}`,
                    borderRadius: 6,
                    padding: '3px 6px',
                    fontFamily: "'Silkscreen', monospace",
                    fontSize: 11,
                  }}
                />
              </div>
            ))}
          </div>

          {/* Opacity Control */}
          {(fillSpec || typeof opacity === 'number') && (
            <PixelSlider
              theme={theme}
              label="Opacity"
              value={Math.round(((fillSpec ? fillSpec.opacity : opacity) ?? 1) * 100)}
              min={10}
              max={100}
              unit="%"
              onChange={(pct) => {
                const nextOp = Number((pct / 100).toFixed(2));
                if (fillSpec && onChangeFillSpec) {
                  onChangeFillSpec({ ...fillSpec, opacity: nextOp });
                } else if (onChangeOpacity) {
                  onChangeOpacity(nextOp);
                }
              }}
            />
          )}

          {/* Linear Gradient Angle & Surface Texture Controls */}
          {fillSpec && onChangeFillSpec && (
            <>
              {fillSpec.mode === 'linear-gradient' && (
                <PixelSlider
                  theme={theme}
                  label="Gradient Angle"
                  value={fillSpec.angleDeg ?? 135}
                  min={0}
                  max={360}
                  unit="°"
                  onChange={(ang) => onChangeFillSpec({ ...fillSpec, angleDeg: ang })}
                />
              )}
              <PixelDropdown
                theme={theme}
                label="Surface Texture"
                value={fillSpec.texture ?? 'none'}
                options={[
                  { value: 'none', label: 'Smooth / None' },
                  { value: 'pixel-stipple', label: 'Pixel Stipple Dither (Reference)' },
                  { value: 'paper', label: 'Warm Paper Grain' },
                  { value: 'woodgrain', label: 'Cozy Woodgrain' },
                  { value: 'brushed', label: 'Brushed Metallic' },
                  { value: 'vinyl-grooves', label: 'Concentric Vinyl Grooves' },
                  { value: 'marble', label: 'Marble Swirl' },
                ]}
                onChange={(tex) =>
                  onChangeFillSpec({ ...fillSpec, texture: tex as TextureKind })
                }
              />
              {fillSpec.texture && fillSpec.texture !== 'none' && (
                <PixelSlider
                  theme={theme}
                  label="Texture Depth"
                  value={Math.round((fillSpec.textureStrength ?? 0.3) * 100)}
                  min={5}
                  max={95}
                  unit="%"
                  onChange={(pct) =>
                    onChangeFillSpec({ ...fillSpec, textureStrength: Number((pct / 100).toFixed(2)) })
                  }
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
