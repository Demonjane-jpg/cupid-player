import { app, safeStorage } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

export interface StoredSpotifyTokens {
  clientId: string;
  accessToken: string;
  refreshToken: string;
  expiresAtEpochMs: number;
  grantedScopes?: string[];
}

export class CredentialVault {
  private readonly vaultPath: string;
  private readonly ytKeyPath: string;

  constructor(customDir?: string) {
    const baseDir = customDir ?? app.getPath('userData');
    fs.mkdirSync(baseDir, { recursive: true });
    this.vaultPath = path.join(baseDir, 'spotify-auth.vault');
    this.ytKeyPath = path.join(baseDir, 'youtube-api.vault');
  }

  private encryptPayload(plain: string): Buffer {
    if (safeStorage.isEncryptionAvailable()) {
      return safeStorage.encryptString(plain);
    }
    return Buffer.from(Buffer.from(plain, 'utf8').toString('base64'), 'utf8');
  }

  private decryptPayload(raw: Buffer): string {
    if (safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(raw);
    }
    return Buffer.from(raw.toString('utf8'), 'base64').toString('utf8');
  }

  public loadTokens(): StoredSpotifyTokens | null {
    if (!fs.existsSync(this.vaultPath)) return null;
    try {
      const jsonStr = this.decryptPayload(fs.readFileSync(this.vaultPath));
      const parsed = JSON.parse(jsonStr);
      if (
        parsed &&
        typeof parsed.accessToken === 'string' &&
        typeof parsed.refreshToken === 'string'
      ) {
        return {
          clientId: String(parsed.clientId ?? ''),
          accessToken: parsed.accessToken,
          refreshToken: parsed.refreshToken,
          expiresAtEpochMs: Number(parsed.expiresAtEpochMs ?? 0),
          grantedScopes: Array.isArray(parsed.grantedScopes)
            ? parsed.grantedScopes.map(String)
            : undefined,
        };
      }
      return null;
    } catch {
      return null;
    }
  }

  public saveTokens(tokens: StoredSpotifyTokens): void {
    const payload = this.encryptPayload(JSON.stringify(tokens));
    const tmpPath = `${this.vaultPath}.tmp`;
    fs.writeFileSync(tmpPath, payload, { mode: 0o600 });
    fs.renameSync(tmpPath, this.vaultPath);
  }

  public clearTokens(): void {
    try {
      if (fs.existsSync(this.vaultPath)) {
        fs.unlinkSync(this.vaultPath);
      }
    } catch {
      // Ignore cleanup errors
    }
  }

  public loadYoutubeApiKey(): string | null {
    if (!fs.existsSync(this.ytKeyPath)) return null;
    try {
      const key = this.decryptPayload(fs.readFileSync(this.ytKeyPath)).trim();
      return key || null;
    } catch {
      return null;
    }
  }

  public saveYoutubeApiKey(apiKey: string): boolean {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      try {
        if (fs.existsSync(this.ytKeyPath)) fs.unlinkSync(this.ytKeyPath);
      } catch {}
      return false;
    }
    const payload = this.encryptPayload(trimmed);
    const tmpPath = `${this.ytKeyPath}.tmp`;
    fs.writeFileSync(tmpPath, payload, { mode: 0o600 });
    fs.renameSync(tmpPath, this.ytKeyPath);
    return true;
  }

  public hasYoutubeApiKey(): boolean {
    return Boolean(this.loadYoutubeApiKey());
  }
}
