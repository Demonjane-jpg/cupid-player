import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { createDefaultAppConfig } from '../../src/shared/referenceTheme';
import { AppConfig, AppConfigSchema } from '../../src/shared/types';

export class ConfigStore {
  private readonly configPath: string;
  private config: AppConfig;

  constructor(customDir?: string) {
    const baseDir = customDir ?? app.getPath('userData');
    fs.mkdirSync(baseDir, { recursive: true });
    this.configPath = path.join(baseDir, 'cupid-config.json');
    this.config = this.readFromDisk();
  }

  private readFromDisk(): AppConfig {
    const defaults = createDefaultAppConfig();
    if (!fs.existsSync(this.configPath)) {
      return defaults;
    }
    try {
      const raw = fs.readFileSync(this.configPath, 'utf8');
      const parsed = JSON.parse(raw);
      const needsV2Migration = !parsed?.configVersion || parsed.configVersion < 2;
      const merged = {
        ...defaults,
        ...parsed,
        configVersion: 2,
        dayNight: { ...defaults.dayNight, ...(parsed?.dayNight ?? {}) },
        turntable: { ...defaults.turntable, ...(parsed?.turntable ?? {}) },
        desktop: {
          ...defaults.desktop,
          ...(parsed?.desktop ?? {}),
          // Migrate old v1 default (alwaysOnTop: true) to non-overlaying default (false) once;
          // users can still opt-in to Always on Top in Settings -> Desktop or right-click menu.
          ...(needsV2Migration ? { alwaysOnTop: false } : {}),
          windowBounds: {
            ...defaults.desktop.windowBounds,
            ...(parsed?.desktop?.windowBounds ?? {}),
          },
        },
        performance: { ...defaults.performance, ...(parsed?.performance ?? {}) },
        spotify: { ...defaults.spotify, ...(parsed?.spotify ?? {}) },
        library: {
          ...defaults.library,
          ...(parsed?.library ?? {}),
          decorations: {
            ...defaults.library.decorations,
            ...(parsed?.library?.decorations ?? {}),
          },
          integratedSize: {
            ...defaults.library.integratedSize,
            ...(parsed?.library?.integratedSize ?? {}),
          },
          floatingBounds: {
            ...defaults.library.floatingBounds,
            ...(parsed?.library?.floatingBounds ?? {}),
          },
        },
      };
      const result = AppConfigSchema.safeParse(merged);
      if (result.success) {
        if (needsV2Migration) {
          this.config = result.data;
          this.flushToDisk();
        }
        return result.data;
      }
      return defaults;
    } catch {
      return defaults;
    }
  }

  public get(): AppConfig {
    return this.config;
  }

  public update(nextConfig: AppConfig): AppConfig {
    const parsed = AppConfigSchema.safeParse(nextConfig);
    if (parsed.success) {
      this.config = parsed.data;
    } else {
      this.config = nextConfig;
    }
    this.flushToDisk();
    return this.config;
  }

  private flushToDisk(): void {
    try {
      const tmp = `${this.configPath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.config, null, 2), 'utf8');
      fs.renameSync(tmp, this.configPath);
    } catch {
      // Ignore transient disk lock errors
    }
  }
}
