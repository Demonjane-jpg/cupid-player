import { BUILTIN_PRESET_THEMES, CUPID_REFERENCE_THEME } from './referenceTheme';
import { ThemePalette, ThemePaletteSchema } from './types';

export interface ThemeExportEnvelope {
  format: 'cupid-player-theme-v1';
  exportedAt: string;
  theme: ThemePalette;
}

export function createNamedCustomTheme(base: ThemePalette, name: string): ThemePalette {
  const cleanName = name.trim().slice(0, 60) || 'Custom Cupid Theme';
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return {
    ...structuredClone(base),
    id: `custom-${slug || 'theme'}-${Date.now().toString(36)}`,
    name: cleanName,
    builtIn: false,
  };
}

export function serializeThemeToJson(theme: ThemePalette): string {
  const envelope: ThemeExportEnvelope = {
    format: 'cupid-player-theme-v1',
    exportedAt: new Date().toISOString(),
    theme: {
      ...theme,
      builtIn: false,
    },
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseImportedThemeJson(rawJson: string): ThemePalette {
  const parsed = JSON.parse(rawJson);
  const candidate = parsed && typeof parsed === 'object' && 'theme' in parsed ? parsed.theme : parsed;
  const validated = ThemePaletteSchema.parse(candidate);
  return {
    ...validated,
    id: validated.builtIn ? `imported-${validated.id}-${Date.now().toString(36)}` : validated.id,
    builtIn: false,
  };
}

export function getAllAvailableThemes(savedCustomThemes: ThemePalette[]): ThemePalette[] {
  return [...BUILTIN_PRESET_THEMES, ...savedCustomThemes];
}

export function resetToReferenceTheme(): ThemePalette {
  return structuredClone(CUPID_REFERENCE_THEME);
}
