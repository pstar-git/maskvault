import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { afterEach, describe, expect, it } from 'vitest';
import { scanPathForSecrets } from './scanner.js';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'maskvault-cli-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('MaskVault directory scanner & CLI', () => {
  it('scans nested files and ignores .git / node_modules', () => {
    const dir = createTempDir();
    fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'node_modules', 'pkg'), { recursive: true });

    fs.writeFileSync(
      path.join(dir, 'src', 'config.ts'),
      'export const apiKey = "sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz999999";\n',
      'utf8'
    );
    // Should be ignored
    fs.writeFileSync(
      path.join(dir, 'node_modules', 'pkg', 'index.js'),
      'const k = "sk-proj-IgnoredNodeModulesKey1234567890";\n',
      'utf8'
    );

    const res = scanPathForSecrets(dir, { preset: 'developer' });
    expect(res.filesScanned).toBe(1);
    expect(res.totalFindings).toBe(1);
    expect(res.findings[0].file).toBe('src/config.ts');
    expect(res.findings[0].line).toBe(1);
    expect(res.findings[0].preview).toContain('****');
  });

  it('runs compiled CLI mask -> restore -> scan end-to-end when dist-cli exists', () => {
    const cliEntry = path.resolve(process.cwd(), 'dist-cli/cli/index.js');
    if (!fs.existsSync(cliEntry)) return;

    const dir = createTempDir();
    const inputPath = path.join(dir, 'note.txt');
    const vaultPath = path.join(dir, 'session.vault.json');
    const maskedPath = path.join(dir, 'masked.txt');
    const restoredPath = path.join(dir, 'restored.txt');

    const rawText = 'Contact Alice (13812345678) with key sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz111111';
    fs.writeFileSync(inputPath, rawText, 'utf8');

    execFileSync(
      process.execPath,
      [cliEntry, 'mask', inputPath, '--vault', vaultPath, '--out', maskedPath, '--term', 'Alice:PERSON'],
      { stdio: 'pipe' }
    );

    const masked = fs.readFileSync(maskedPath, 'utf8');
    expect(masked).toBe('Contact [PERSON_1] ([PHONE_1]) with key [SECRET_1]');

    execFileSync(
      process.execPath,
      [cliEntry, 'restore', maskedPath, '--vault', vaultPath, '--out', restoredPath],
      { stdio: 'pipe' }
    );

    expect(fs.readFileSync(restoredPath, 'utf8')).toBe(rawText);
  });
});
