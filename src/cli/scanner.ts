import fs from 'node:fs';
import path from 'node:path';
import { maskText } from '../core/engine.js';
import { makeAsteriskMask, PRESET_CONFIGS } from '../core/rules.js';
import type { CustomTerm, EntityCategory, PresetId } from '../core/types.js';

export interface ScanFinding {
  file: string;
  line: number;
  column: number;
  category: EntityCategory;
  preview: string;
}

export interface DirectoryScanResult {
  rootDir: string;
  filesScanned: number;
  filesWithFindings: number;
  totalFindings: number;
  stats: Partial<Record<EntityCategory, number>>;
  findings: ScanFinding[];
}

const DEFAULT_IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'dist-cli',
  'build',
  '.next',
  '.venv',
  'venv',
  '__pycache__',
  'coverage',
  '.idea',
  '.vscode',
]);

const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.csv', '.tsv', '.json', '.jsonl', '.log', '.env',
  '.yaml', '.yml', '.toml', '.ini', '.conf', '.cfg', '.xml', '.sql',
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.py', '.go', '.rs',
  '.java', '.kt', '.rb', '.php', '.sh', '.bash', '.zsh', '.ps1',
  '.html', '.css', '.scss', '.vue', '.svelte', '.tf', '.properties',
]);

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2MB per file

function isScannableFile(filePath: string): boolean {
  const base = path.basename(filePath);
  if (base.endsWith('.vault.json')) return false;
  if (base === '.env' || base.startsWith('.env.')) return true;
  if (base === 'Dockerfile' || base === 'Makefile') return true;
  const ext = path.extname(base).toLowerCase();
  return TEXT_EXTENSIONS.has(ext);
}

function offsetToLineCol(content: string, offset: number): { line: number; column: number } {
  let line = 1;
  let lastNewline = -1;
  for (let i = 0; i < offset; i++) {
    if (content.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }
  return { line, column: offset - lastNewline };
}

export function scanPathForSecrets(
  targetPath: string,
  options?: {
    preset?: PresetId;
    customTerms?: CustomTerm[];
    maxFiles?: number;
  }
): DirectoryScanResult {
  const resolvedRoot = path.resolve(targetPath);
  const preset = options?.preset ?? 'developer';
  const enabledCategories = { ...PRESET_CONFIGS[preset] };
  const customTerms = options?.customTerms ?? [];
  const maxFiles = options?.maxFiles ?? 500;

  const filesToScan: string[] = [];

  const walk = (current: string) => {
    if (filesToScan.length >= maxFiles) return;
    let stat: fs.Stats;
    try {
      stat = fs.statSync(current);
    } catch {
      return;
    }

    if (stat.isFile()) {
      if (stat.size <= MAX_FILE_BYTES && isScannableFile(current)) {
        filesToScan.push(current);
      }
      return;
    }

    if (stat.isDirectory()) {
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(current, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        if (filesToScan.length >= maxFiles) break;
        if (entry.isDirectory() && DEFAULT_IGNORED_DIRS.has(entry.name)) {
          continue;
        }
        walk(path.join(current, entry.name));
      }
    }
  };

  walk(resolvedRoot);

  const findings: ScanFinding[] = [];
  const stats: Partial<Record<EntityCategory, number>> = {};
  const filesHit = new Set<string>();

  for (const filePath of filesToScan) {
    let content: string;
    try {
      content = fs.readFileSync(filePath, 'utf8');
    } catch {
      continue;
    }
    // Skip binary files containing null bytes
    if (content.includes('\u0000')) continue;

    const result = maskText(content, {
      enabledCategories,
      mode: 'asterisk',
      placeholderStyle: 'brackets',
      customTerms,
    });

    if (result.spans.length === 0) continue;

    const relFile =
      resolvedRoot === filePath
        ? path.basename(filePath)
        : path.relative(resolvedRoot, filePath).replace(/\\/g, '/');

    filesHit.add(relFile);

    for (const span of result.spans) {
      const { line, column } = offsetToLineCol(content, span.start);
      // Never leak raw secrets in scan reports — always store asterisk-redacted preview
      findings.push({
        file: relFile,
        line,
        column,
        category: span.category,
        preview: makeAsteriskMask(span.original, span.category),
      });
      stats[span.category] = (stats[span.category] ?? 0) + 1;
    }
  }

  return {
    rootDir: resolvedRoot,
    filesScanned: filesToScan.length,
    filesWithFindings: filesHit.size,
    totalFindings: findings.length,
    stats,
    findings,
  };
}
