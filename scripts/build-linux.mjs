import { spawnSync } from 'node:child_process';
import path from 'node:path';

const rootDir = process.cwd();

if (process.platform === 'linux') {
  const res = spawnSync(
    'npx',
    ['electron-builder', '--linux', 'AppImage', 'deb', 'tar.gz'],
    { stdio: 'inherit', shell: true }
  );
  process.exit(res.status ?? 0);
}

// On Windows host: unpack Linux Electron bundle via electron-builder --dir, then package AppImage + deb + tar.gz natively in WSL2 ext4
console.log('[build-linux] Unpacking Linux x64 Electron bundle...');
const dirRes = spawnSync('npx', ['electron-builder', '--linux', 'dir'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' },
});
if (dirRes.status !== 0) {
  process.exit(dirRes.status ?? 1);
}

const wslPath = '/mnt/' + rootDir[0].toLowerCase() + rootDir.slice(2).replace(/\\/g, '/');
console.log(`[build-linux] Packaging AppImage, .deb, and .tar.gz inside WSL2 (${wslPath})...`);

const wslRes = spawnSync(
  'wsl',
  [
    '-d',
    'Ubuntu-22.04',
    '--',
    'bash',
    '-lc',
    `tr -d '\\r' < "${wslPath}/scripts/package-linux-wsl.sh" > /tmp/package-linux-wsl.sh && chmod +x /tmp/package-linux-wsl.sh && /tmp/package-linux-wsl.sh "${wslPath}"`,
  ],
  { stdio: 'inherit', shell: false }
);
process.exit(wslRes.status ?? 0);
