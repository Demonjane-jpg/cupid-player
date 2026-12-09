import React, { useEffect, useState } from 'react';
import { deriveShadedPlanes } from '../../shared/colorEngine';
import { CUPID_FONT_OPTIONS, resolveCupidFont } from '../../shared/fonts';
import { CUPID_REFERENCE_THEME } from '../../shared/referenceTheme';
import {
  createNamedCustomTheme,
  getAllAvailableThemes,
} from '../../shared/themeManager';
import {
  AppConfig,
  PlaybackState,
  RuntimeDiagnostics,
  SpotifyCommand,
  ThemePalette,
} from '../../shared/types';
import { getBridge } from '../hooks/useCupidAppState';
import {
  PROGRESS_SYMBOL_OPTIONS,
  ProgressThumbGlyph,
} from '../components/ProgressThumbGlyph';
import { LiveAnimationState } from '../hooks/useWidgetAnimationEngine';
import { CupidWidget } from '../widget/CupidWidget';
import {
  CustomColorPicker,
  PixelButton,
  PixelDropdown,
  PixelSectionCard,
  PixelSlider,
  PixelTextInput,
  PixelToggle,
} from './CustomPixelControls';

export type SettingsCategory =
  | 'appearance'
  | 'record-player'
  | 'day-night'
  | 'library'
  | 'spotify'
  | 'desktop'
  | 'performance';

interface CupidSettingsStudioProps {
  config: AppConfig;
  playback: PlaybackState;
  diagnostics: RuntimeDiagnostics | null;
  animState: LiveAnimationState;
  hasYoutubeApiKey?: boolean;
  onYoutubeApiKeyUpdated?: (hasKey: boolean) => void;
  onUpdateConfig: (updater: AppConfig | ((prev: AppConfig) => AppConfig)) => void;
  onCommand: (cmd: SpotifyCommand) => void;
  onRefreshDiagnostics: () => Promise<RuntimeDiagnostics>;
}

export const CupidSettingsStudio: React.FC<CupidSettingsStudioProps> = ({
  config,
  playback,
  diagnostics,
  animState,
  hasYoutubeApiKey = false,
  onYoutubeApiKeyUpdated,
  onUpdateConfig,
  onCommand,
  onRefreshDiagnostics,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsCategory>('appearance');
  const [newThemeName, setNewThemeName] = useState('My Cozy Theme');
  const [sceneryEditTarget, setSceneryEditTarget] = useState<'night' | 'day'>('night');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [clientIdDraft, setClientIdDraft] = useState(config.spotify.clientId);
  const [soloistUrlDraft, setSoloistUrlDraft] = useState(
    config.spotify.soloistWsUrl || 'ws://127.0.0.1:8765'
  );
  const [soloistStatus, setSoloistStatus] = useState<{
    enabled: boolean;
    connected: boolean;
    wsUrl: string;
    queueCount: number;
    lastError: string | null;
  } | null>(null);
  const [youtubeKeyDraft, setYoutubeKeyDraft] = useState('');
  const [connectingApi, setConnectingApi] = useState(false);

  const theme = config.activeTheme;
  const shellPlanes = deriveShadedPlanes(
    theme.widgetBackground.primary,
    theme.shadowsAndGlow.shadowColor
  );

  useEffect(() => {
    setClientIdDraft(config.spotify.clientId);
  }, [config.spotify.clientId]);

  useEffect(() => {
    setSoloistUrlDraft(config.spotify.soloistWsUrl || 'ws://127.0.0.1:8765');
  }, [config.spotify.soloistWsUrl]);

  useEffect(() => {
    if (activeTab !== 'spotify') return;
    void getBridge()
      .getSoloistStatus()
      .then((st) => setSoloistStatus(st));
  }, [activeTab, config.spotify.soloistEnabled, config.spotify.soloistWsUrl]);

  useEffect(() => {
    const off = getBridge().onSettingsNavigateTab((tab) => {
      if (
        [
          'appearance',
          'record-player',
          'day-night',
          'library',
          'spotify',
          'desktop',
          'performance',
        ].includes(tab)
      ) {
        setActiveTab(tab as SettingsCategory);
      }
    });
    return off;
  }, []);

  useEffect(() => {
    if (activeTab !== 'performance' && activeTab !== 'desktop') return;
    void onRefreshDiagnostics();
    const timer = setInterval(() => void onRefreshDiagnostics(), 3000);
    return () => clearInterval(timer);
  }, [activeTab, onRefreshDiagnostics]);

  const showNotice = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((cur) => (cur === msg ? null : cur)), 3600);
  };

  const patchActiveTheme = (patcher: (t: ThemePalette) => ThemePalette) => {
    onUpdateConfig((prev) => ({
      ...prev,
      activeTheme: patcher(prev.activeTheme),
    }));
  };

  const allThemes = getAllAvailableThemes(config.savedThemes);

  const handleSaveCustomTheme = () => {
    const created = createNamedCustomTheme(theme, newThemeName);
    onUpdateConfig((prev) => ({
      ...prev,
      activeThemeId: created.id,
      activeTheme: created,
      savedThemes: [...prev.savedThemes, created],
    }));
    showNotice(`Saved custom theme "${created.name}"`);
  };

  const handleDeleteCurrentTheme = () => {
    if (theme.builtIn) return;
    onUpdateConfig((prev) => {
      const remaining = prev.savedThemes.filter((t) => t.id !== theme.id);
      return {
        ...prev,
        activeThemeId: CUPID_REFERENCE_THEME.id,
        activeTheme: structuredClone(CUPID_REFERENCE_THEME),
        savedThemes: remaining,
      };
    });
    showNotice('Deleted custom theme and restored Cupid Reference');
  };

  const handleExportTheme = async () => {
    const res = await getBridge().exportThemeFile(theme);
    if (res.saved) showNotice(`Exported theme to ${res.filePath}`);
    else if (res.error) showNotice(`Export error: ${res.error}`);
  };

  const handleImportTheme = async () => {
    const res = await getBridge().importThemeFile();
    if (res.theme) {
      const imported = res.theme;
      onUpdateConfig((prev) => ({
        ...prev,
        activeThemeId: imported.id,
        activeTheme: imported,
        savedThemes: [...prev.savedThemes.filter((t) => t.id !== imported.id), imported],
      }));
      showNotice(`Imported theme "${imported.name}"`);
    } else if (res.error) {
      showNotice(`Import error: ${res.error}`);
    }
  };

  const handleResetToReference = async () => {
    await getBridge().resetReferenceTheme();
    showNotice('Restored Original Cupid Player Reference Design ♥');
  };

  const categories: { id: SettingsCategory; label: string; badge: string }[] = [
    { id: 'appearance', label: 'Appearance', badge: '✿' },
    { id: 'record-player', label: 'Record Player', badge: '◉' },
    { id: 'day-night', label: 'Day / Night', badge: '☾' },
    { id: 'library', label: 'Music Library', badge: '▤' },
    { id: 'spotify', label: 'Spotify', badge: '♪' },
    { id: 'desktop', label: 'Desktop', badge: '❐' },
    { id: 'performance', label: 'Performance', badge: '⚡' },
  ];

  const activeSceneryObj =
    sceneryEditTarget === 'night' ? theme.nightScenery : theme.dayScenery;
  const updateSceneryField = (key: keyof typeof activeSceneryObj, val: string) => {
    patchActiveTheme((t) => ({
      ...t,
      [sceneryEditTarget === 'night' ? 'nightScenery' : 'dayScenery']: {
        ...(sceneryEditTarget === 'night' ? t.nightScenery : t.dayScenery),
        [key]: val,
      },
    }));
  };

  const redirectUri = `http://127.0.0.1:${config.spotify.redirectPort}/callback`;

  return (
    <div
      className="cupid-settings-shell"
      data-testid="cupid-settings-studio"
      style={{
        width: '100vw',
        height: '100vh',
        boxSizing: 'border-box',
        padding: '14px 12px 12px',
        fontFamily: resolveCupidFont(theme.fontFamily).cssFamily,
        color: theme.primaryText,
        userSelect: 'none',
      }}
    >
      {/* Main Pixel-Art Double-Bordered Studio Card Inheriting Active Widget Palette */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          background: `linear-gradient(180deg, ${theme.widgetBackground.primary} 0%, ${
            theme.widgetBackground.secondary || theme.widgetBackground.primary
          } 100%)`,
          border: `3px solid ${theme.bordersAndOutlines}`,
          borderRadius: 18,
          boxShadow: `inset 0 2px 0 ${shellPlanes.specular}, 0 10px 28px rgba(0,0,0,0.32)`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Decorative Inset Pink Double Trim */}
        <div
          style={{
            position: 'absolute',
            inset: 6,
            border: `1.6px solid ${theme.innerBorderColor}`,
            borderRadius: 13,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        {/* Studio Title Bar (Draggable) */}
        <div
          style={
            {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 18px 10px',
              borderBottom: `2px solid ${theme.innerBorderColor}`,
              WebkitAppRegion: 'drag',
              zIndex: 2,
            } as React.CSSProperties
          }
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                display: 'inline-block',
                padding: '2px 8px',
                borderRadius: 8,
                background: theme.accentColor.primary,
                border: `1.8px solid ${theme.bordersAndOutlines}`,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              ♥ STUDIO
            </span>
            <span style={{ fontSize: 19, fontWeight: 700, letterSpacing: 0.4 }}>
              cupid player — settings
            </span>
          </div>

          <div
            style={{ display: 'flex', alignItems: 'center', gap: 8, WebkitAppRegion: 'no-drag' } as React.CSSProperties}
          >
            {statusBanner && (
              <span
                style={{
                  fontSize: 12,
                  padding: '3px 9px',
                  borderRadius: 7,
                  background: theme.accentColor.primary,
                  border: `1.5px solid ${theme.bordersAndOutlines}`,
                }}
              >
                {statusBanner}
              </span>
            )}
            <PixelButton
              theme={theme}
              small
              onClick={handleResetToReference}
              title="Restore exact reference blueprint design"
              testId="reset-reference-btn"
            >
              ↺ Reference Default
            </PixelButton>
            <PixelButton
              theme={theme}
              small
              onClick={() => void getBridge().closeSettingsWindow()}
              testId="close-settings-btn"
            >
              ✕
            </PixelButton>
          </div>
        </div>

        {/* 3-Column Body: Left Category Rail | Center Custom Controls | Right Live Widget Preview */}
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '172px 1fr 252px',
            minHeight: 0,
            zIndex: 2,
          }}
        >
          {/* 1. LEFT 6-CATEGORY PIXEL TAB RAIL */}
          <div
            style={{
              padding: '14px 12px',
              borderRight: `2px solid ${theme.innerBorderColor}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {categories.map((cat) => {
              const isAct = activeTab === cat.id;
              const p = deriveShadedPlanes(
                isAct ? theme.accentColor.primary : theme.buttonsAndControls.primary,
                theme.shadowsAndGlow.shadowColor
              );
              return (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`tab-${cat.id}`}
                  onClick={() => setActiveTab(cat.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 11px',
                    borderRadius: 10,
                    border: `2px solid ${theme.bordersAndOutlines}`,
                    background: isAct ? p.midFace : p.topFace,
                    color: theme.primaryText,
                    fontFamily: "'Pixelify Sans', sans-serif",
                    fontSize: 14,
                    fontWeight: isAct ? 700 : 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                    boxShadow: `inset 0 1.5px 0 ${p.specular}, 0 2.5px 0 ${p.sideShade}`,
                  }}
                >
                  <span>{cat.badge}</span>
                  <span>{cat.label}</span>
                </button>
              );
            })}

            <div style={{ marginTop: 'auto', fontSize: 11.5, color: theme.secondaryText, padding: '4px' }}>
              <div>Theme: <strong>{theme.name}</strong></div>
              <div style={{ marginTop: 3 }}>
                Sync: <strong>{playback.activeProvider === 'none' ? 'Idle' : playback.activeProvider}</strong>
              </div>
            </div>
          </div>

          {/* 2. CENTER SCROLLABLE SETTINGS CONTROLS */}
          <div
            className="cupid-scroll-pane"
            style={{
              padding: '14px 16px 22px',
              overflowY: 'auto',
              minHeight: 0,
            }}
          >
            {/* ==================== TAB 1: APPEARANCE ==================== */}
            {activeTab === 'appearance' && (
              <>
                <PixelSectionCard
                  theme={theme}
                  title="Theme Library & Premade Palettes"
                  subtitle="Pick from 12 hand-crafted premade colour palettes or save, import, and export your own."
                >
                  {/* Visual Premade & Custom Swatch Grid */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: 7,
                      marginBottom: 12,
                    }}
                  >
                    {allThemes.map((preset) => {
                      const isSel = preset.id === theme.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`preset-card-${preset.id}`}
                          onClick={() =>
                            onUpdateConfig((prev) => ({
                              ...prev,
                              activeThemeId: preset.id,
                              activeTheme: structuredClone(preset),
                            }))
                          }
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 5,
                            padding: '6px 7px',
                            borderRadius: 9,
                            border: `2px solid ${
                              isSel ? theme.bordersAndOutlines : theme.innerBorderColor
                            }`,
                            background: isSel ? theme.accentColor.primary : shellPlanes.specular,
                            color: theme.primaryText,
                            fontFamily: "'Pixelify Sans', sans-serif",
                            fontSize: 11.5,
                            fontWeight: isSel ? 700 : 500,
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <div style={{ display: 'flex', gap: 3 }}>
                            {[
                              preset.widgetBackground.primary,
                              preset.accentColor.primary,
                              preset.recordPlayerBody.primary,
                              preset.vinylRecord.primary,
                              preset.progressStarColor,
                            ].map((c, ci) => (
                              <span
                                key={ci}
                                style={{
                                  width: 14,
                                  height: 12,
                                  borderRadius: 3,
                                  background: c,
                                  border: `1.2px solid ${preset.bordersAndOutlines}`,
                                }}
                              />
                            ))}
                          </div>
                          <span
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {preset.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <PixelDropdown
                    theme={theme}
                    label="Active Theme"
                    value={theme.id}
                    testId="theme-preset-dropdown"
                    options={allThemes.map((t) => ({
                      value: t.id,
                      label: `${t.name}${t.builtIn ? ' (Built-in)' : ' (Custom)'}`,
                    }))}
                    onChange={(selectedId) => {
                      const found = allThemes.find((t) => t.id === selectedId);
                      if (!found) return;
                      onUpdateConfig((prev) => ({
                        ...prev,
                        activeThemeId: found.id,
                        activeTheme: structuredClone(found),
                      }));
                    }}
                  />

                  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 10 }}>
                    <PixelTextInput
                      theme={theme}
                      label="Save Current Palette As"
                      value={newThemeName}
                      onChange={setNewThemeName}
                      testId="new-theme-name-input"
                    />
                    <PixelButton
                      theme={theme}
                      variant="accent"
                      onClick={handleSaveCustomTheme}
                      testId="save-custom-theme-btn"
                    >
                      Save
                    </PixelButton>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <PixelButton theme={theme} small onClick={handleImportTheme}>
                      Import .JSON
                    </PixelButton>
                    <PixelButton theme={theme} small onClick={handleExportTheme}>
                      Export .JSON
                    </PixelButton>
                    <PixelButton theme={theme} small onClick={handleResetToReference}>
                      Reset to Reference
                    </PixelButton>
                    {!theme.builtIn && (
                      <PixelButton
                        theme={theme}
                        small
                        variant="danger"
                        onClick={handleDeleteCurrentTheme}
                        testId="delete-custom-theme-btn"
                      >
                        Delete Theme
                      </PixelButton>
                    )}
                  </div>
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Cupid Player Typography & Fonts (12 Offline Fonts)"
                  subtitle="Switch fonts live across the room widget, Music Library, and Settings Studio."
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: 7,
                    }}
                  >
                    {CUPID_FONT_OPTIONS.map((fontOpt) => {
                      const isSel = (theme.fontFamily || 'pixelify-sans') === fontOpt.id;
                      return (
                        <button
                          key={fontOpt.id}
                          type="button"
                          data-testid={`font-option-${fontOpt.id}`}
                          onClick={() =>
                            patchActiveTheme((t) => ({ ...t, fontFamily: fontOpt.id }))
                          }
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'flex-start',
                            gap: 2,
                            padding: '7px 9px',
                            borderRadius: 9,
                            border: `2px solid ${
                              isSel ? theme.bordersAndOutlines : theme.innerBorderColor
                            }`,
                            background: isSel ? theme.accentColor.primary : shellPlanes.specular,
                            color: theme.primaryText,
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            style={{
                              fontFamily: fontOpt.cssFamily,
                              fontSize: Math.round(13.5 * fontOpt.sizeScale * 10) / 10,
                              fontWeight: 600,
                              lineHeight: 1.25,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: '100%',
                            }}
                          >
                            {fontOpt.sample}
                          </span>
                          <span
                            style={{
                              fontSize: 10,
                              opacity: 0.82,
                              fontFamily: 'inherit',
                            }}
                          >
                            {fontOpt.label} • {fontOpt.vibe}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Song Time Bar Handle Symbol"
                  subtitle="Choose your favourite pixel-art icon for the playback progress scrubber."
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                      gap: 7,
                    }}
                  >
                    {PROGRESS_SYMBOL_OPTIONS.map((sym) => {
                      const isSel = (theme.progressThumbSymbol || 'star') === sym.id;
                      return (
                        <button
                          key={sym.id}
                          type="button"
                          data-testid={`thumb-symbol-${sym.id}`}
                          onClick={() =>
                            patchActiveTheme((t) => ({ ...t, progressThumbSymbol: sym.id }))
                          }
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 3,
                            padding: '6px 4px',
                            borderRadius: 9,
                            border: `2px solid ${
                              isSel ? theme.bordersAndOutlines : theme.innerBorderColor
                            }`,
                            background: isSel ? theme.accentColor.primary : shellPlanes.specular,
                            color: theme.primaryText,
                            fontFamily: "'Pixelify Sans', sans-serif",
                            fontSize: 11,
                            fontWeight: isSel ? 700 : 500,
                            cursor: 'pointer',
                          }}
                        >
                          <svg width="24" height="24" viewBox="-12 -12 24 24">
                            <ProgressThumbGlyph
                              symbol={sym.id}
                              fillColor={theme.progressStarColor}
                              outlineColor={theme.bordersAndOutlines}
                              accentColor={theme.accentColor.primary}
                              shadowColor={theme.shadowsAndGlow.shadowColor}
                            />
                          </svg>
                          <span>{sym.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Complete 12-Zone Colour Customization"
                  subtitle="Every change previews live in both the widget and this settings studio."
                >
                  <CustomColorPicker
                    theme={theme}
                    label="1. Main Widget Background"
                    hex={theme.widgetBackground.primary}
                    fillSpec={theme.widgetBackground}
                    testId="picker-widget-bg"
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, widgetBackground: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="2. Record Player Body"
                    hex={theme.recordPlayerBody.primary}
                    fillSpec={theme.recordPlayerBody}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, recordPlayerBody: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="3. Vinyl Record"
                    hex={theme.vinylRecord.primary}
                    fillSpec={theme.vinylRecord}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, vinylRecord: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="4. Tonearm"
                    hex={theme.tonearm.primary}
                    fillSpec={theme.tonearm}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) => patchActiveTheme((t) => ({ ...t, tonearm: spec }))}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="5. Buttons & Playback Controls"
                    hex={theme.buttonsAndControls.primary}
                    fillSpec={theme.buttonsAndControls}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, buttonsAndControls: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="6a. Primary Text"
                    hex={theme.primaryText}
                    opacity={theme.primaryTextOpacity}
                    onChangeHex={(hex) => patchActiveTheme((t) => ({ ...t, primaryText: hex }))}
                    onChangeOpacity={(op) =>
                      patchActiveTheme((t) => ({ ...t, primaryTextOpacity: op }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="6b. Secondary Text"
                    hex={theme.secondaryText}
                    opacity={theme.secondaryTextOpacity}
                    onChangeHex={(hex) => patchActiveTheme((t) => ({ ...t, secondaryText: hex }))}
                    onChangeOpacity={(op) =>
                      patchActiveTheme((t) => ({ ...t, secondaryTextOpacity: op }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="7a. Outer Borders & Pixel Outlines"
                    hex={theme.bordersAndOutlines}
                    opacity={theme.borderOpacity}
                    onChangeHex={(hex) =>
                      patchActiveTheme((t) => ({ ...t, bordersAndOutlines: hex }))
                    }
                    onChangeOpacity={(op) => patchActiveTheme((t) => ({ ...t, borderOpacity: op }))}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="7b. Decorative Inner Trim Line"
                    hex={theme.innerBorderColor}
                    onChangeHex={(hex) =>
                      patchActiveTheme((t) => ({ ...t, innerBorderColor: hex }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="8. Accent Colours (Bow, Hearts & Flourishes)"
                    hex={theme.accentColor.primary}
                    fillSpec={theme.accentColor}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, accentColor: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="9a. Progress Bar Fill"
                    hex={theme.progressBar.primary}
                    fillSpec={theme.progressBar}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, progressBar: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="9b. Progress Star Handle (★)"
                    hex={theme.progressStarColor}
                    onChangeHex={(hex) =>
                      patchActiveTheme((t) => ({ ...t, progressStarColor: hex }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="10. Environmental Lighting Cast"
                    hex={theme.environmentalLighting.primary}
                    fillSpec={theme.environmentalLighting}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, environmentalLighting: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="12a. Scene & Button Shadows"
                    hex={theme.shadowsAndGlow.shadowColor}
                    opacity={theme.shadowsAndGlow.shadowOpacity}
                    onChangeHex={(hex) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        shadowsAndGlow: { ...t.shadowsAndGlow, shadowColor: hex },
                      }))
                    }
                    onChangeOpacity={(op) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        shadowsAndGlow: { ...t.shadowsAndGlow, shadowOpacity: op },
                      }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="12b. Ambient Rim Glow"
                    hex={theme.shadowsAndGlow.glowColor}
                    opacity={theme.shadowsAndGlow.glowOpacity}
                    onChangeHex={(hex) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        shadowsAndGlow: { ...t.shadowsAndGlow, glowColor: hex },
                      }))
                    }
                    onChangeOpacity={(op) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        shadowsAndGlow: { ...t.shadowsAndGlow, glowOpacity: op },
                      }))
                    }
                  />
                </PixelSectionCard>
              </>
            )}

            {/* ==================== TAB 2: RECORD PLAYER ==================== */}
            {activeTab === 'record-player' && (
              <>
                <PixelSectionCard
                  theme={theme}
                  title="Room Music Player & Decor Customizer (112 Animated Items)"
                  subtitle="Click the Music Player or Plant/Decor directly in your bedroom anytime to pop out the visual side panel!"
                >
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    <PixelButton
                      theme={theme}
                      small
                      variant="accent"
                      onClick={() => void getBridge().openRoomPicker('players')}
                    >
                      ♪ Choose Music Player (19)
                    </PixelButton>
                    <PixelButton
                      theme={theme}
                      small
                      onClick={() => void getBridge().openRoomPicker('desk-decor')}
                    >
                      ✿ Choose Decor & Pets (92)
                    </PixelButton>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.85 }}>
                      Player Screen Mode:
                    </span>
                    {(
                      [
                        ['auto', 'Auto (Lyrics → Cover Art)'],
                        ['lyrics', '♪ Live Synced Lyrics'],
                        ['artwork', '✦ Cover Art'],
                      ] as const
                    ).map(([modeId, label]) => (
                      <PixelButton
                        key={modeId}
                        theme={theme}
                        small
                        variant={
                          (config.room?.screenDisplayMode ?? 'auto') === modeId
                            ? 'accent'
                            : 'default'
                        }
                        onClick={() =>
                          onUpdateConfig((p) => ({
                            ...p,
                            room: { ...p.room, screenDisplayMode: modeId },
                          }))
                        }
                      >
                        {label}
                      </PixelButton>
                    ))}
                  </div>
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Turntable Mechanics & Album Artwork Label"
                  subtitle="Synchronized with live Spotify playback with realistic spin-up and coast-down inertia."
                >
                  <PixelToggle
                    theme={theme}
                    label="Display Current Album Art on Vinyl Label"
                    description="Renders live Spotify cover art in the spinning centre of the vinyl"
                    checked={config.turntable.showAlbumArtOnVinyl}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        turntable: { ...p.turntable, showAlbumArtOnVinyl: v },
                      }))
                    }
                  />
                  <PixelToggle
                    theme={theme}
                    label="Natural Tonearm Groove Progression"
                    description="Tonearm tracks gently inward from outer to inner groove as song progresses"
                    checked={config.turntable.tonearmGrooveTracking}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        turntable: { ...p.turntable, tonearmGrooveTracking: v },
                      }))
                    }
                  />
                  <PixelDropdown
                    theme={theme}
                    label="Platter Rotation Speed"
                    value={String(config.turntable.rpm)}
                    options={[
                      { value: '33.33', label: '33⅓ RPM (LP Standard)' },
                      { value: '45', label: '45 RPM (7-inch Single)' },
                    ]}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        turntable: { ...p.turntable, rpm: Number(v) },
                      }))
                    }
                  />
                  <PixelSlider
                    theme={theme}
                    label="Pause Coast-Down Inertia"
                    value={config.turntable.spinInertiaSec}
                    min={0.3}
                    max={3.5}
                    step={0.1}
                    unit="s"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        turntable: { ...p.turntable, spinInertiaSec: v },
                      }))
                    }
                  />
                  <PixelSlider
                    theme={theme}
                    label="Center Label Size"
                    value={Math.round(config.turntable.vinylLabelScale * 100)}
                    min={26}
                    max={45}
                    unit="%"
                    onChange={(pct) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        turntable: { ...p.turntable, vinylLabelScale: Number((pct / 100).toFixed(2)) },
                      }))
                    }
                  />
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Independent Turntable Component Finishes"
                  subtitle="Customize plinth body, vinyl, tonearm, rotary volume knob, front accents, dust cover, and stylus lighting."
                >
                  <CustomColorPicker
                    theme={theme}
                    label="Plinth Body"
                    hex={theme.recordPlayerBody.primary}
                    fillSpec={theme.recordPlayerBody}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, recordPlayerBody: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Vinyl Disc & Grooves"
                    hex={theme.vinylRecord.primary}
                    fillSpec={theme.vinylRecord}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({ ...t, vinylRecord: spec }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Center Label Ring"
                    hex={theme.turntableParts.centerLabelRing}
                    onChangeHex={(hex) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        turntableParts: { ...t.turntableParts, centerLabelRing: hex },
                      }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Tonearm & Headshell"
                    hex={theme.tonearm.primary}
                    fillSpec={theme.tonearm}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) => patchActiveTheme((t) => ({ ...t, tonearm: spec }))}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Rotary Volume Knob"
                    hex={theme.turntableParts.knobs.primary}
                    fillSpec={theme.turntableParts.knobs}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        turntableParts: { ...t.turntableParts, knobs: spec },
                      }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Deck Micro-Buttons & Accents"
                    hex={theme.turntableParts.accents.primary}
                    fillSpec={theme.turntableParts.accents}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        turntableParts: { ...t.turntableParts, accents: spec },
                      }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Stylus & Platter Glow Lighting"
                    hex={theme.turntableParts.lighting.primary}
                    fillSpec={theme.turntableParts.lighting}
                    onChangeHex={() => {}}
                    onChangeFillSpec={(spec) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        turntableParts: { ...t.turntableParts, lighting: spec },
                      }))
                    }
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Acrylic Dust Cover Tint"
                    hex={theme.turntableParts.dustCoverTint}
                    opacity={theme.turntableParts.dustCoverOpacity}
                    onChangeHex={(hex) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        turntableParts: { ...t.turntableParts, dustCoverTint: hex },
                      }))
                    }
                    onChangeOpacity={(op) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        turntableParts: { ...t.turntableParts, dustCoverOpacity: op },
                      }))
                    }
                  />
                </PixelSectionCard>
              </>
            )}

            {/* ==================== TAB 3: DAY / NIGHT ==================== */}
            {activeTab === 'day-night' && (
              <>
                <PixelSectionCard
                  theme={theme}
                  title="Day & Night Environment Mode"
                  subtitle="Smooth, reversible transitions across sky, sun/moon, walls, lighting, shadows, and tulips."
                >
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    {(
                      [
                        ['day', '☀ Manual Day'],
                        ['night', '☾ Manual Night'],
                        ['auto', '◷ Auto Local Time'],
                      ] as const
                    ).map(([m, lbl]) => (
                      <PixelButton
                        key={m}
                        theme={theme}
                        active={config.dayNight.mode === m}
                        testId={`daynight-mode-${m}`}
                        onClick={() =>
                          onUpdateConfig((p) => ({
                            ...p,
                            dayNight: { ...p.dayNight, mode: m },
                          }))
                        }
                      >
                        {lbl}
                      </PixelButton>
                    ))}
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <PixelTextInput
                      theme={theme}
                      label="Custom Sunrise (HH:MM)"
                      value={config.dayNight.sunriseTime}
                      mono
                      onChange={(v) =>
                        onUpdateConfig((p) => ({
                          ...p,
                          dayNight: { ...p.dayNight, sunriseTime: v },
                        }))
                      }
                    />
                    <PixelTextInput
                      theme={theme}
                      label="Custom Sunset (HH:MM)"
                      value={config.dayNight.sunsetTime}
                      mono
                      onChange={(v) =>
                        onUpdateConfig((p) => ({
                          ...p,
                          dayNight: { ...p.dayNight, sunsetTime: v },
                        }))
                      }
                    />
                  </div>

                  <PixelSlider
                    theme={theme}
                    label="Transition Speed"
                    value={config.dayNight.transitionSpeedSec}
                    min={0}
                    max={10}
                    step={0.2}
                    unit="s"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        dayNight: { ...p.dayNight, transitionSpeedSec: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Reversible Day/Night Schedule"
                    description="Inverts Auto schedule (Night during daytime hours, Day overnight)"
                    checked={config.dayNight.reverseSchedule}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        dayNight: { ...p.dayNight, reverseSchedule: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Swap Day & Night Appearances"
                    description="Uses the Night palette for Day mode and Day palette for Night mode"
                    checked={config.dayNight.swapAppearances}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        dayNight: { ...p.dayNight, swapAppearances: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Disable Automatic Transitions"
                    description="Switches instantaneously on automatic sunrise/sunset boundary ticks"
                    checked={config.dayNight.disableAutoTransitions}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        dayNight: { ...p.dayNight, disableAutoTransitions: v },
                      }))
                    }
                  />
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Independent Day & Night Scenery Palettes"
                  subtitle="Customize room walls, tabletop, window sky, moon/sun, and tulip vase separately for Day and Night."
                >
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    <PixelButton
                      theme={theme}
                      small
                      active={sceneryEditTarget === 'night'}
                      onClick={() => setSceneryEditTarget('night')}
                    >
                      Edit Night Scenery
                    </PixelButton>
                    <PixelButton
                      theme={theme}
                      small
                      active={sceneryEditTarget === 'day'}
                      onClick={() => setSceneryEditTarget('day')}
                    >
                      Edit Day Scenery
                    </PixelButton>
                  </div>

                  <CustomColorPicker
                    theme={theme}
                    label="Left Bedroom Wall"
                    hex={activeSceneryObj.wallLeft}
                    onChangeHex={(h) => updateSceneryField('wallLeft', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Back Bedroom Wall"
                    hex={activeSceneryObj.wallBack}
                    onChangeHex={(h) => updateSceneryField('wallBack', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Wooden Tabletop"
                    hex={activeSceneryObj.tabletop}
                    onChangeHex={(h) => updateSceneryField('tabletop', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Window Casement Frame"
                    hex={activeSceneryObj.windowFrame}
                    onChangeHex={(h) => updateSceneryField('windowFrame', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Sky Upper Horizon"
                    hex={activeSceneryObj.skyTop}
                    onChangeHex={(h) => updateSceneryField('skyTop', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Sky Lower Horizon"
                    hex={activeSceneryObj.skyBottom}
                    onChangeHex={(h) => updateSceneryField('skyBottom', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label={sceneryEditTarget === 'night' ? 'Crescent Moon' : 'Morning Sun'}
                    hex={activeSceneryObj.celestialPrimary}
                    onChangeHex={(h) => updateSceneryField('celestialPrimary', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label={sceneryEditTarget === 'night' ? 'Twinkling Stars' : 'Drifting Clouds'}
                    hex={activeSceneryObj.celestialSecondary}
                    onChangeHex={(h) => updateSceneryField('celestialSecondary', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Ceramic Vase"
                    hex={activeSceneryObj.vase}
                    onChangeHex={(h) => updateSceneryField('vase', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Tulip Petals"
                    hex={activeSceneryObj.tulipPetals}
                    onChangeHex={(h) => updateSceneryField('tulipPetals', h)}
                  />
                  <CustomColorPicker
                    theme={theme}
                    label="Window Light Ray Tint"
                    hex={
                      sceneryEditTarget === 'night'
                        ? theme.nightLightingColor
                        : theme.dayLightingColor
                    }
                    onChangeHex={(h) =>
                      patchActiveTheme((t) => ({
                        ...t,
                        [sceneryEditTarget === 'night'
                          ? 'nightLightingColor'
                          : 'dayLightingColor']: h,
                      }))
                    }
                  />
                </PixelSectionCard>
              </>
            )}

            {/* ==================== TAB 4: MUSIC LIBRARY ==================== */}
            {activeTab === 'library' && (
              <>
                <PixelSectionCard
                  theme={theme}
                  title="Interactive Room Bookcase & Display Mode"
                  subtitle="Click the left-wall bookcase in your room to open the custom-themed Spotify Music Library."
                >
                  <PixelToggle
                    theme={theme}
                    label="Enable Interactive Bookcase"
                    description="Displays the decorative pixel-art bookcase on the left bedroom wall"
                    checked={config.library.bookcaseEnabled}
                    testId="toggle-bookcase-enabled"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, bookcaseEnabled: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Bookcase Hover Glow & Sliding Book Effects"
                    description="Highlights the bookcase, slides a pastel book outward, and shows the tooltip"
                    checked={config.library.bookcaseHoverEffects}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, bookcaseHoverEffects: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Interface Transition Animations"
                    description="Smoothly eases window expansion and sidebar transitions without interrupting playback"
                    checked={config.library.enableTransitionAnimations}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, enableTransitionAnimations: v },
                      }))
                    }
                  />

                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                      Library Display Mode
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                      {(
                        [
                          ['integrated', 'Integrated (Default)'],
                          ['floating', 'Floating Window'],
                          ['docked', 'Docked Side Panel'],
                        ] as const
                      ).map(([mode, lbl]) => (
                        <PixelButton
                          key={mode}
                          theme={theme}
                          small
                          active={config.library.displayMode === mode}
                          testId={`library-mode-${mode}`}
                          onClick={() =>
                            onUpdateConfig((p) => ({
                              ...p,
                              library: { ...p.library, displayMode: mode },
                            }))
                          }
                        >
                          {lbl}
                        </PixelButton>
                      ))}
                    </div>
                  </div>

                  {config.library.displayMode === 'docked' && (
                    <>
                      <PixelDropdown
                        theme={theme}
                        label="Docking Position"
                        value={config.library.dockSide}
                        options={[
                          { value: 'left', label: 'Left of Record Player' },
                          { value: 'right', label: 'Right of Record Player' },
                        ]}
                        onChange={(side) =>
                          onUpdateConfig((p) => ({
                            ...p,
                            library: { ...p.library, dockSide: side === 'right' ? 'right' : 'left' },
                          }))
                        }
                      />
                      <PixelSlider
                        theme={theme}
                        label="Docked Panel Width"
                        value={config.library.dockWidth}
                        min={560}
                        max={980}
                        step={20}
                        unit="px"
                        onChange={(w) =>
                          onUpdateConfig((p) => ({
                            ...p,
                            library: { ...p.library, dockWidth: w },
                          }))
                        }
                      />
                      <PixelToggle
                        theme={theme}
                        label="Magnetic Snapping to Record Player"
                        description="Keeps docked panel gliding alongside the widget when moved"
                        checked={config.library.dockSnapEnabled}
                        onChange={(v) =>
                          onUpdateConfig((p) => ({
                            ...p,
                            library: { ...p.library, dockSnapEnabled: v },
                          }))
                        }
                      />
                    </>
                  )}

                  <PixelToggle
                    theme={theme}
                    label="Remember Library Window Position & Size"
                    description="Persists expanded library dimensions and floating coordinates between restarts"
                    checked={config.library.rememberWindowBounds}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, rememberWindowBounds: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Always-on-Top Companion Window"
                    description="Keeps the Floating Music Library window above other desktop apps"
                    checked={config.library.floatingAlwaysOnTop}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, floatingAlwaysOnTop: v },
                      }))
                    }
                  />

                  <div style={{ marginTop: 8 }}>
                    <PixelButton
                      theme={theme}
                      variant="accent"
                      small
                      onClick={() => void getBridge().openMusicLibrary()}
                      testId="settings-open-library-btn"
                    >
                      ▤ Open Music Library Now
                    </PixelButton>
                  </div>
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Followed Playlists & Folder Backups"
                  subtitle="Browse tracklists of non-owned Spotify playlists via Spotify's official embed and back up or move your Cupid playlist folders between Windows and Linux."
                >
                  <PixelToggle
                    theme={theme}
                    label="Official Spotify Embed Tracklist Fallback"
                    description="Shows Spotify's official tracklist embed for followed playlists restricted by Spotify Developer Mode"
                    checked={config.library.enableSpotifyEmbedFallback ?? true}
                    testId="toggle-spotify-embed-fallback"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, enableSpotifyEmbedFallback: v },
                      }))
                    }
                  />

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: `1.4px solid ${theme.innerBorderColor}`,
                    }}
                  >
                    <div style={{ fontSize: 12, color: theme.secondaryText }}>
                      <strong>Playlist Folders:</strong> {(config.library.folders ?? []).length}{' '}
                      saved locally
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <PixelButton
                        theme={theme}
                        small
                        testId="export-folders-btn"
                        onClick={async () => {
                          const res = await getBridge().exportFoldersFile(
                            config.library.folders ?? []
                          );
                          if (res.saved) showNotice(`Exported folders to ${res.filePath}`);
                          else if (res.error) showNotice(`Export error: ${res.error}`);
                        }}
                      >
                        Export Folders .JSON
                      </PixelButton>
                      <PixelButton
                        theme={theme}
                        small
                        testId="import-folders-btn"
                        onClick={async () => {
                          const res = await getBridge().importFoldersFile();
                          if (res.folders) {
                            const imported = res.folders;
                            onUpdateConfig((p) => ({
                              ...p,
                              library: { ...p.library, folders: imported },
                            }));
                            showNotice(`Imported ${imported.length} playlist folders ♥`);
                          } else if (res.error) {
                            showNotice(`Import error: ${res.error}`);
                          }
                        }}
                      >
                        Import Folders .JSON
                      </PixelButton>
                    </div>
                  </div>
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Cute Library Decorations & Botanical Frames"
                  subtitle="Switch between trailing leafy vines, strawberry garlands, vintage rose bouquets, or dreamy floral clusters—all matching your theme."
                >
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                      Botanical Frame Style
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['leafy-vines', '🌿 Trailing Leafy Vines'],
                          ['strawberry-vines', '🍓 Strawberry & Blossom'],
                          ['rose-clusters', '🌹 Vintage Rose Clusters'],
                          ['celestial-floral', '🌸 Dreamy Floral & Moon'],
                          ['none', 'None'],
                        ] as const
                      ).map(([styleId, lbl]) => {
                        const isSelected =
                          (!config.library.decorations.vinesEnabled && styleId === 'none') ||
                          (config.library.decorations.vinesEnabled &&
                            (config.library.decorations.botanicalStyle ?? 'leafy-vines') ===
                              styleId);
                        return (
                          <PixelButton
                            key={styleId}
                            theme={theme}
                            small
                            active={isSelected}
                            testId={`botanical-style-${styleId}`}
                            onClick={() =>
                              onUpdateConfig((p) => ({
                                ...p,
                                library: {
                                  ...p.library,
                                  decorations: {
                                    ...p.library.decorations,
                                    vinesEnabled: styleId !== 'none',
                                    botanicalStyle: styleId,
                                  },
                                },
                              }))
                            }
                          >
                            {lbl}
                          </PixelButton>
                        );
                      })}
                    </div>
                  </div>

                  <PixelToggle
                    theme={theme}
                    label="Scalloped Lace, Top Bow & Bottom Heart Jewel"
                    description="Adds delicate pastel scalloped trim, bottom heart jewel, and the signature ribbon bow"
                    checked={config.library.decorations.laceAndBows}
                    testId="toggle-library-lace"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: {
                          ...p.library,
                          decorations: { ...p.library.decorations, laceAndBows: v },
                        },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Ambient Twinkling Pixel Sparkles"
                    description="Softly twinkles pastel pixel stars along the outer library frame"
                    checked={config.library.decorations.ambientSparkles}
                    testId="toggle-library-sparkles"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: {
                          ...p.library,
                          decorations: { ...p.library.decorations, ambientSparkles: v },
                        },
                      }))
                    }
                  />

                  <div style={{ marginTop: 8, marginBottom: 8 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                      Corner Pixel Mascot Sticker
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(
                        [
                          ['kitty', '🐱 Pixel Kitty'],
                          ['bunny', '🐰 Cozy Bunny'],
                          ['cherub', '👼 Cupid Heart'],
                          ['tulips', '🌷 Mini Tulips'],
                          ['stars', '🌙 Moon & Stars'],
                          ['none', 'None'],
                        ] as const
                      ).map(([id, lbl]) => (
                        <PixelButton
                          key={id}
                          theme={theme}
                          small
                          active={config.library.decorations.cornerSticker === id}
                          testId={`sticker-opt-${id}`}
                          onClick={() =>
                            onUpdateConfig((p) => ({
                              ...p,
                              library: {
                                ...p.library,
                                decorations: { ...p.library.decorations, cornerSticker: id },
                              },
                            }))
                          }
                        >
                          {lbl}
                        </PixelButton>
                      ))}
                    </div>
                  </div>

                  <PixelDropdown
                    theme={theme}
                    label="Cozy Library Background Pattern"
                    value={config.library.decorations.libraryPattern}
                    testId="library-pattern-dropdown"
                    options={[
                      { value: 'gingham', label: 'Pastel Picnic Gingham (Default)' },
                      { value: 'polka-hearts', label: 'Sweet Polka Hearts' },
                      { value: 'pixel-stars', label: 'Twinkling Pixel Stars' },
                      { value: 'stipple', label: 'Warm Stationery Stipple' },
                      { value: 'none', label: 'Clean Solid Theme Surface' },
                    ]}
                    onChange={(pat) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: {
                          ...p.library,
                          decorations: {
                            ...p.library.decorations,
                            libraryPattern: pat as any,
                          },
                        },
                      }))
                    }
                  />
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Official Music Video Integration (YouTube)"
                  subtitle="Spotify's public Web API does not expose music video streams. Cupid Player offers an optional, clearly labelled Official YouTube Music Video embed with zero-duplicate-audio handoff."
                >
                  <PixelToggle
                    theme={theme}
                    label="Enable Music Videos"
                    description="Allows watching official embeddable music videos inside the Now-Playing panel or fullscreen"
                    checked={config.library.musicVideoEnabled}
                    testId="toggle-music-video-enabled"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, musicVideoEnabled: v },
                      }))
                    }
                  />

                  <PixelDropdown
                    theme={theme}
                    label="Music Video Playback Preference"
                    value={config.library.musicVideoPreference}
                    testId="music-video-pref-dropdown"
                    options={[
                      {
                        value: 'audio-only',
                        label: 'Audio Only (Always display album artwork)',
                      },
                      {
                        value: 'video-when-available',
                        label: 'Video When Available (Auto-switch with zero duplicate audio)',
                      },
                      {
                        value: 'ask-before-playing',
                        label: 'Ask Before Playing (Show optional Watch Video button)',
                      },
                    ]}
                    onChange={(pref) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        library: { ...p.library, musicVideoPreference: pref as any },
                      }))
                    }
                  />

                  <div style={{ marginTop: 8 }}>
                    <PixelTextInput
                      theme={theme}
                      label={`YouTube Data API v3 Key (${
                        hasYoutubeApiKey ? 'Encrypted & Saved ✓' : 'Optional — Not Set'
                      })`}
                      placeholder="Paste YouTube Data API v3 Key..."
                      value={youtubeKeyDraft}
                      mono
                      onChange={setYoutubeKeyDraft}
                    />
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <PixelButton
                        theme={theme}
                        small
                        variant="accent"
                        onClick={async () => {
                          const res = await getBridge().setYoutubeApiKey(youtubeKeyDraft);
                          onYoutubeApiKeyUpdated?.(res.hasKey);
                          setYoutubeKeyDraft('');
                          showNotice(
                            res.hasKey
                              ? 'YouTube API Key encrypted in OS Keyring ♥'
                              : 'Cleared YouTube API Key'
                          );
                        }}
                      >
                        Save Key Securely
                      </PixelButton>
                      {hasYoutubeApiKey && (
                        <PixelButton
                          theme={theme}
                          small
                          variant="danger"
                          onClick={async () => {
                            const res = await getBridge().setYoutubeApiKey('');
                            onYoutubeApiKeyUpdated?.(res.hasKey);
                            showNotice('Removed YouTube API Key');
                          }}
                        >
                          Clear Key
                        </PixelButton>
                      )}
                    </div>
                  </div>
                </PixelSectionCard>
              </>
            )}

            {/* ==================== TAB 5: SPOTIFY ==================== */}
            {activeTab === 'spotify' && (
              <>
                <PixelSectionCard
                  theme={theme}
                  title="Real-Time Synchronization & Connection"
                  subtitle="Combines zero-config Native OS Media (Windows GSMTC / Linux MPRIS2) with official Spotify Web API."
                >
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: `1.6px solid ${theme.bordersAndOutlines}`,
                      background: shellPlanes.specular,
                      marginBottom: 10,
                      fontSize: 12.5,
                    }}
                  >
                    <div>
                      <strong>Status:</strong> {playback.connectionStatus.replace(/_/g, ' ')} (
                      {playback.activeProvider})
                    </div>
                    <div style={{ marginTop: 2 }}>
                      <strong>Spotify App:</strong>{' '}
                      {playback.isSpotifyRunning ? 'Running' : 'Closed / Not Detected'}
                    </div>
                    {playback.lastError && (
                      <div style={{ color: '#B03048', marginTop: 4 }}>
                        Note: {playback.lastError}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    <PixelButton theme={theme} small onClick={() => onCommand({ type: 'reconnect' })}>
                      ↻ Resync Now
                    </PixelButton>
                    <PixelButton
                      theme={theme}
                      small
                      onClick={() => void getBridge().launchSpotifyApp()}
                    >
                      ♪ Launch Spotify Desktop
                    </PixelButton>
                  </div>

                  <PixelDropdown
                    theme={theme}
                    label="Integration Mode"
                    value={config.spotify.providerMode}
                    options={[
                      {
                        value: 'hybrid',
                        label: 'Hybrid (Native OS Media + Spotify Web API)',
                      },
                      {
                        value: 'native',
                        label: 'Native OS Media Only (Windows GSMTC / Linux MPRIS2)',
                      },
                      {
                        value: 'webapi',
                        label: 'Official Spotify Web API Only',
                      },
                    ]}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        spotify: { ...p.spotify, providerMode: v as any },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Automatic Reconnection"
                    description="Automatically reconnects when Spotify restarts or network resumes"
                    checked={config.spotify.autoReconnect}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        spotify: { ...p.spotify, autoReconnect: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Show Remaining Time Instead of Total Duration"
                    description="Displays remaining song time on the right end of the star progress bar"
                    checked={config.desktop.showRemainingTime}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, showRemainingTime: v },
                      }))
                    }
                  />
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Official Spotify Web API & Browser Authorization (PKCE)"
                  subtitle="Opens Spotify's 1-click consent page in your real default browser (works with Google/Apple/email Spotify logins—no embedded popup)."
                >
                  <div style={{ fontSize: 12, color: theme.secondaryText, marginBottom: 8 }}>
                    Spotify requires your App Client ID plus a 1-time browser approval so Cupid
                    Player can read your private playlists & Liked Songs (tokens stay encrypted in
                    your OS keyring forever).
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                    <PixelButton
                      theme={theme}
                      small
                      onClick={() => {
                        void getBridge().copyTextToClipboard(redirectUri);
                        void getBridge().openExternalUrl(
                          'https://developer.spotify.com/dashboard'
                        );
                        showNotice('Copied Callback URL & opened Spotify Developer Dashboard ♥');
                      }}
                    >
                      1. Open Spotify Dev Dashboard (Auto-Copies Callback URL)
                    </PixelButton>
                    <PixelButton
                      theme={theme}
                      small
                      onClick={() => {
                        void getBridge().copyTextToClipboard(redirectUri);
                        showNotice('Copied Redirect URI');
                      }}
                    >
                      Copy Callback URL
                    </PixelButton>
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <PixelTextInput
                      theme={theme}
                      label="Callback Redirect URI"
                      value={redirectUri}
                      mono
                      onChange={() => {}}
                    />
                  </div>

                  <PixelTextInput
                    theme={theme}
                    label="2. Spotify App Client ID"
                    placeholder="Paste 32-character Client ID..."
                    value={clientIdDraft}
                    mono
                    onChange={(v) => setClientIdDraft(v)}
                  />

                  <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                    {!playback.isWebApiAuthenticated ? (
                      <PixelButton
                        theme={theme}
                        variant="accent"
                        onClick={async () => {
                          setConnectingApi(true);
                          onUpdateConfig((p) => ({
                            ...p,
                            spotify: { ...p.spotify, clientId: clientIdDraft.trim() },
                          }));
                          const res = await getBridge().connectSpotifyWebApi(
                            clientIdDraft,
                            config.spotify.redirectPort
                          );
                          setConnectingApi(false);
                          if (res.ok) showNotice('Connected to Spotify Web API!');
                          else if (res.error) showNotice(res.error);
                        }}
                      >
                        {connectingApi
                          ? 'Waiting for Default Browser Approval...'
                          : '♪ Approve Spotify Access in Browser'}
                      </PixelButton>
                    ) : (
                      <>
                        <PixelButton
                          theme={theme}
                          small
                          onClick={() => onCommand({ type: 'refreshDevices' })}
                        >
                          Refresh Connect Devices
                        </PixelButton>
                        <PixelButton
                          theme={theme}
                          small
                          variant="danger"
                          onClick={async () => {
                            await getBridge().disconnectSpotifyWebApi();
                            showNotice('Disconnected Spotify Web API');
                          }}
                        >
                          Disconnect Account
                        </PixelButton>
                      </>
                    )}
                  </div>

                  {playback.isWebApiAuthenticated && (
                    <div style={{ marginTop: 12 }}>
                      <PixelDropdown
                        theme={theme}
                        label="Active Spotify Connect Device"
                        value={playback.activeDevice?.id || ''}
                        options={
                          playback.devices.length > 0
                            ? playback.devices.map((d) => ({
                                value: d.id,
                                label: `${d.name} (${d.type})${d.isActive ? ' — Active' : ''}`,
                              }))
                            : [{ value: '', label: 'No active Spotify Connect devices' }]
                        }
                        onChange={(devId) => {
                          if (devId) onCommand({ type: 'transferDevice', deviceId: devId });
                        }}
                      />
                    </div>
                  )}
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Spotify Soloist (Optional Local WebSocket)"
                  subtitle="Connects to a local Spotify Soloist Companion instance (ws://127.0.0.1) for instant up-to-80-track Live Queue Mirroring."
                >
                  <PixelToggle
                    theme={theme}
                    label="Enable Spotify Soloist Local Adapter"
                    description="Reads live queue updates from your locally running Spotify Soloist WebSocket server (loopback only)"
                    checked={Boolean(config.spotify.soloistEnabled)}
                    testId="toggle-soloist-enabled"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        spotify: {
                          ...p.spotify,
                          soloistEnabled: v,
                          soloistWsUrl: soloistUrlDraft.trim() || 'ws://127.0.0.1:8765',
                        },
                      }))
                    }
                  />

                  <div style={{ marginTop: 8 }}>
                    <PixelTextInput
                      theme={theme}
                      label="Soloist Local WebSocket URL"
                      placeholder="ws://127.0.0.1:8765"
                      value={soloistUrlDraft}
                      mono
                      onChange={setSoloistUrlDraft}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginTop: 8,
                    }}
                  >
                    <div style={{ fontSize: 11.5, color: theme.secondaryText }}>
                      <strong>Soloist Status:</strong>{' '}
                      {!config.spotify.soloistEnabled
                        ? 'Disabled'
                        : soloistStatus?.connected
                          ? `Connected (${soloistStatus.queueCount} queued tracks)`
                          : soloistStatus?.lastError
                            ? `Waiting (${soloistStatus.lastError})`
                            : 'Waiting for local Soloist server...'}
                    </div>
                    <PixelButton
                      theme={theme}
                      small
                      onClick={async () => {
                        onUpdateConfig((p) => ({
                          ...p,
                          spotify: {
                            ...p.spotify,
                            soloistWsUrl: soloistUrlDraft.trim() || 'ws://127.0.0.1:8765',
                          },
                        }));
                        const st = await getBridge().getSoloistStatus();
                        setSoloistStatus(st);
                        showNotice(
                          st.connected
                            ? `Spotify Soloist connected (${st.queueCount} tracks)`
                            : 'Saved Soloist URL'
                        );
                      }}
                    >
                      Save & Check Status
                    </PixelButton>
                  </div>
                </PixelSectionCard>
              </>
            )}

            {/* ==================== TAB 5: DESKTOP ==================== */}
            {activeTab === 'desktop' && (
              <>
                <PixelSectionCard
                  theme={theme}
                  title="Window Size, Opacity & Positioning"
                  subtitle="Aspect ratio is locked automatically so the pixel-art blueprint proportions never distort."
                >
                  <PixelSlider
                    theme={theme}
                    label="Widget Size Scale"
                    value={Math.round(config.desktop.widgetScale * 100)}
                    min={65}
                    max={200}
                    step={5}
                    unit="%"
                    onChange={(pct) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, widgetScale: Number((pct / 100).toFixed(2)) },
                      }))
                    }
                  />

                  <PixelSlider
                    theme={theme}
                    label="Window Opacity"
                    value={Math.round(config.desktop.opacity * 100)}
                    min={25}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={(pct) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, opacity: Number((pct / 100).toFixed(2)) },
                      }))
                    }
                  />

                  <PixelDropdown
                    theme={theme}
                    label="Secondary Controls Strip (Shuffle, Repeat, Volume, Connect)"
                    value={config.desktop.secondaryControlsMode}
                    options={[
                      {
                        value: 'hover',
                        label: 'Show on Hover (Exact Reference Look at Rest)',
                      },
                      { value: 'always', label: 'Always Visible' },
                      { value: 'compact', label: 'Hidden (Use Turntable Knob & Context Menu)' },
                    ]}
                    onChange={(mode) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, secondaryControlsMode: mode as any },
                      }))
                    }
                  />

                  {diagnostics && diagnostics.displays.length > 0 && (
                    <PixelDropdown
                      theme={theme}
                      label="Move Widget to Monitor"
                      value={String(
                        config.desktop.windowBounds.displayId ?? diagnostics.displays[0].id
                      )}
                      options={diagnostics.displays.map((d) => ({
                        value: String(d.id),
                        label: `${d.label}${d.isPrimary ? ' (Primary)' : ''}`,
                      }))}
                      onChange={(idStr) => void getBridge().moveToDisplay(Number(idStr))}
                    />
                  )}

                  <div style={{ marginTop: 6 }}>
                    <PixelButton
                      theme={theme}
                      small
                      onClick={() => void getBridge().windowAction('resetPosition')}
                    >
                      ↺ Reset Position & Default Size
                    </PixelButton>
                  </div>
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Desktop Behavior, Stacking & System Integration"
                  subtitle="Cross-platform controls for Windows 10/11 and Linux (KDE Plasma, GNOME, Hyprland)."
                >
                  <PixelToggle
                    theme={theme}
                    label="Lock Widget Position & Size"
                    description="Prevents accidental dragging or corner resizing"
                    checked={config.desktop.lockPosition}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, lockPosition: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Always on Top (Overlay Above Other Apps)"
                    description="Off by default so your browser and apps stay in front. Turn on to keep Cupid Player pinned above everything."
                    checked={config.desktop.alwaysOnTop}
                    testId="toggle-always-on-top"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: {
                          ...p.desktop,
                          alwaysOnTop: v,
                          desktopLayerMode: v ? false : p.desktop.desktopLayerMode,
                        },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Desktop-Layer Mode (Pin to Wallpaper)"
                    description="Places widget behind normal windows on Windows & X11"
                    disabled={diagnostics ? !diagnostics.platform.canDesktopLayer : false}
                    checked={config.desktop.desktopLayerMode}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: {
                          ...p.desktop,
                          desktopLayerMode: v,
                          alwaysOnTop: v ? false : p.desktop.alwaysOnTop,
                        },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Click-Through Mode"
                    description={`Mouse clicks pass through widget. Toggle anytime via ${config.desktop.clickThroughShortcut} or System Tray.`}
                    checked={config.desktop.clickThroughMode}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, clickThroughMode: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Hide Widget Automatically When Spotify Closes"
                    description="Reappears automatically as soon as Spotify launches"
                    checked={config.desktop.hideWhenSpotifyClosed}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, hideWhenSpotifyClosed: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="System Tray Icon & Quick Controls"
                    description="Keep Cupid Player accessible in the Windows/Linux tray"
                    checked={config.desktop.systemTrayEnabled}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, systemTrayEnabled: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Launch Automatically on Login"
                    description="Starts Cupid Player automatically when you sign in"
                    checked={config.desktop.autoStartup}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        desktop: { ...p.desktop, autoStartup: v },
                      }))
                    }
                  />

                  {diagnostics?.platform.platform === 'linux' && (
                    <>
                      <PixelToggle
                        theme={theme}
                        label="Wayland Positioning Compatibility (XWayland)"
                        description="Restart required. Enables X11 global coordinate restore on Wayland compositors."
                        checked={config.desktop.waylandCompatibilityX11}
                        onChange={(v) =>
                          onUpdateConfig((p) => ({
                            ...p,
                            desktop: { ...p.desktop, waylandCompatibilityX11: v },
                          }))
                        }
                      />

                      {diagnostics.platform.hyprlandRuleSnippet && (
                        <div style={{ marginTop: 8 }}>
                          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                            Hyprland Config Snippet:
                          </div>
                          <pre
                            style={{
                              fontSize: 10.5,
                              background: shellPlanes.specular,
                              padding: 8,
                              borderRadius: 6,
                              border: `1.5px solid ${theme.bordersAndOutlines}`,
                              overflowX: 'auto',
                            }}
                          >
                            {diagnostics.platform.hyprlandRuleSnippet}
                          </pre>
                        </div>
                      )}
                    </>
                  )}
                </PixelSectionCard>
              </>
            )}

            {/* ==================== TAB 6: PERFORMANCE ==================== */}
            {activeTab === 'performance' && (
              <>
                <PixelSectionCard
                  theme={theme}
                  title="Animation Frame Budget & Power Efficiency"
                  subtitle="Idle animations automatically suspend when paused and settled to keep CPU/GPU near 0%."
                >
                  <PixelDropdown
                    theme={theme}
                    label="Target Animation Frame Rate"
                    value={String(config.performance.targetFps)}
                    options={[
                      { value: '60', label: '60 FPS (Silky Smooth Reference Motion)' },
                      { value: '30', label: '30 FPS (Battery Saver)' },
                    ]}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        performance: { ...p.performance, targetFps: Number(v) === 30 ? 30 : 60 },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Pause Animations When Widget Is Hidden or Minimized"
                    description="Halts rendering loop completely while hidden in tray"
                    checked={config.performance.pauseWhenHidden}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        performance: { ...p.performance, pauseWhenHidden: v },
                      }))
                    }
                  />

                  <PixelToggle
                    theme={theme}
                    label="Reduced Lighting & Ambient Glow Effects"
                    description="Disables soft blend overlays and floral micro-sway on low-power GPUs"
                    checked={config.performance.reducedEffects}
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        performance: { ...p.performance, reducedEffects: v },
                      }))
                    }
                  />

                  <PixelSlider
                    theme={theme}
                    label="Spotify Web API Sync Interval"
                    value={config.performance.webApiPollIntervalMs}
                    min={1500}
                    max={8000}
                    step={500}
                    unit="ms"
                    onChange={(v) =>
                      onUpdateConfig((p) => ({
                        ...p,
                        performance: { ...p.performance, webApiPollIntervalMs: v },
                      }))
                    }
                  />
                </PixelSectionCard>

                <PixelSectionCard
                  theme={theme}
                  title="Live Runtime Telemetry & Platform Capabilities"
                >
                  <div style={{ fontSize: 13, lineHeight: 1.7 }}>
                    <div>
                      <strong>Animation Loop:</strong> {animState.measuredFps} FPS (
                      {animState.kinematics.isSettled && !playback.isPlaying
                        ? 'Idle / Zero-CPU Suspended'
                        : 'Active'}
                      )
                    </div>
                    {diagnostics && (
                      <>
                        <div>
                          <strong>Main Process RSS:</strong> {diagnostics.memoryRssMb} MB
                        </div>
                        <div>
                          <strong>Platform:</strong> {diagnostics.platform.desktopEnvironment} (
                          {diagnostics.platform.sessionType})
                        </div>
                        <div>
                          <strong>OS Keyring Encryption:</strong>{' '}
                          {diagnostics.platform.secureStorageAvailable ? 'Active' : 'Fallback'}
                        </div>
                        {diagnostics.platform.notes.map((n, i) => (
                          <div key={i} style={{ fontSize: 11.5, color: theme.secondaryText }}>
                            • {n}
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                </PixelSectionCard>
              </>
            )}
          </div>

          {/* 3. RIGHT DOCK: LIVE INTERACTIVE WIDGET PREVIEW */}
          <div
            style={{
              padding: '12px 14px',
              borderLeft: `2px solid ${theme.innerBorderColor}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'rgba(0,0,0,0.04)',
            }}
          >
            <div
              style={{
                fontSize: 12.5,
                fontWeight: 700,
                color: theme.secondaryText,
                letterSpacing: 0.4,
              }}
            >
              LIVE WIDGET PREVIEW
            </div>

            <div
              style={{
                width: 214,
                height: 368,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CupidWidget
                config={config}
                playback={playback}
                animState={animState}
                onCommand={onCommand}
                onUpdateConfig={onUpdateConfig}
                isPreview={true}
                idPrefix="preview"
              />
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <PixelButton
                theme={theme}
                small
                active={config.dayNight.mode === 'day'}
                onClick={() =>
                  onUpdateConfig((p) => ({
                    ...p,
                    dayNight: { ...p.dayNight, mode: 'day' },
                  }))
                }
              >
                ☀ Day
              </PixelButton>
              <PixelButton
                theme={theme}
                small
                active={config.dayNight.mode === 'night'}
                onClick={() =>
                  onUpdateConfig((p) => ({
                    ...p,
                    dayNight: { ...p.dayNight, mode: 'night' },
                  }))
                }
              >
                ☾ Night
              </PixelButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
