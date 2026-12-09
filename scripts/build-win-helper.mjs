import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const csproj = path.join(rootDir, 'native', 'win-helper', 'cupid-win-helper.csproj');
const outDir = path.join(rootDir, 'resources', 'bin', 'win32');

fs.mkdirSync(outDir, { recursive: true });

if (process.platform !== 'win32') {
  console.log('[build-win-helper] Non-Windows host detected; skipping .NET Windows helper build.');
  process.exit(0);
}

if (!fs.existsSync(csproj)) {
  console.log('[build-win-helper] Helper project not created yet; skipping.');
  process.exit(0);
}

const check = spawnSync('dotnet', ['--version'], { encoding: 'utf8', shell: false });
if (check.status !== 0) {
  console.warn('[build-win-helper] dotnet SDK not found; falling back to built-in PowerShell bridge.');
  process.exit(0);
}

console.log(`[build-win-helper] Building cupid-win-helper with .NET ${check.stdout.trim()}...`);
const res = spawnSync(
  'dotnet',
  [
    'publish',
    csproj,
    '-c',
    'Release',
    '-r',
    'win-x64',
    '--self-contained',
    'false',
    '-p:PublishSingleFile=true',
    '-o',
    outDir,
  ],
  { stdio: 'inherit', shell: false }
);

if (res.status !== 0) {
  console.error('[build-win-helper] Failed to build cupid-win-helper.');
  process.exit(res.status ?? 1);
}
console.log('[build-win-helper] Built resources/bin/win32/cupid-win-helper.exe successfully.');
