#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { maskText, restoreText } from '../core/engine.js';
import { PRESET_CONFIGS } from '../core/rules.js';
import type {
  CustomTerm,
  MaskMode,
  PlaceholderStyle,
  PresetId,
} from '../core/types.js';
import { startStdioMcpServer } from '../mcp/server.js';
import { scanPathForSecrets } from './scanner.js';
import { loadVaultFile, saveVaultFile } from './vaultStore.js';

const HELP_TEXT = `
MaskVault — Local-First AI Privacy Firewall (CLI + MCP Server)

Usage:
  maskvault mask [file] [options]      Mask sensitive data from a file or stdin
  maskvault restore [file] [options]   Restore placeholders from a file or stdin using a vault
  maskvault scan [path] [options]      Audit a directory or file for leaked secrets & PII
  maskvault mcp [options]              Start the local MCP Privacy Firewall Server (stdio)

Options:
  --vault <path>       Path to local mapping vault JSON (e.g. ./session.vault.json)
  --out <path>         Write output to a file instead of stdout
  --preset <name>      Detection preset: general | developer | finance
  --style <name>       Placeholder style: brackets ([TAG_1]) | braces ({{TAG_1}}) | angles (<TAG_1>)
  --mode <name>        Mask mode: placeholder | asterisk (default: placeholder)
  --term <val[:TAG]>   Add custom sensitive term (repeatable, e.g. --term "Alice:PERSON")
  --root <dir>         Workspace root boundary for MCP server (default: cwd)
  --json               Output scan results as JSON
  --fail-on-hit        Exit with code 2 when scan finds any sensitive item (ideal for CI/pre-commit)
  -h, --help           Show this help message

Examples:
  cat prod.log | maskvault mask --vault ./dev.vault.json
  maskvault restore ai-reply.md --vault ./dev.vault.json --out final.md
  maskvault scan ./src --preset developer --fail-on-hit
  maskvault mcp --root . --vault ./.maskvault.vault.json
`.trim();

interface ParsedArgs {
  command: string;
  positional: string[];
  flags: Record<string, string | boolean>;
  terms: CustomTerm[];
}

function parseArgs(argv: string[]): ParsedArgs {
  const args = argv.slice(2);
  const command = args[0] && !args[0].startsWith('-') ? args[0] : '';
  const startIdx = command ? 1 : 0;

  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  const terms: CustomTerm[] = [];

  for (let i = startIdx; i < args.length; i++) {
    const arg = args[i];
    if (arg === '-h' || arg === '--help') {
      flags.help = true;
    } else if (arg === '--json' || arg === '--fail-on-hit') {
      flags[arg.slice(2)] = true;
    } else if (arg === '--term' && args[i + 1]) {
      const raw = args[++i];
      const colonIdx = raw.lastIndexOf(':');
      if (colonIdx > 0 && /^[A-Za-z0-9_]+$/.test(raw.slice(colonIdx + 1))) {
        terms.push({
          id: `cli-term-${terms.length}`,
          value: raw.slice(0, colonIdx),
          label: raw.slice(colonIdx + 1),
        });
      } else {
        terms.push({
          id: `cli-term-${terms.length}`,
          value: raw,
        });
      }
    } else if (arg.startsWith('--') && args[i + 1] && !args[i + 1].startsWith('--')) {
      flags[arg.slice(2)] = args[++i];
    } else if (!arg.startsWith('-')) {
      positional.push(arg);
    }
  }

  return { command, positional, flags, terms };
}

function readInputSync(fileArg?: string): string {
  if (fileArg) {
    return fs.readFileSync(path.resolve(fileArg), 'utf8');
  }
  // Read from stdin (fd 0)
  return fs.readFileSync(0, 'utf8');
}

function writeOutput(content: string, outPath?: string): void {
  if (outPath) {
    const resolved = path.resolve(outPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, content, 'utf8');
  } else {
    process.stdout.write(content);
  }
}

function parsePreset(val: unknown, fallback: PresetId): PresetId {
  if (val === 'general' || val === 'developer' || val === 'finance') return val;
  return fallback;
}

function parseStyle(val: unknown): PlaceholderStyle {
  if (val === 'brackets' || val === 'braces' || val === 'angles') return val;
  return 'brackets';
}

function parseMode(val: unknown): MaskMode {
  if (val === 'asterisk') return 'asterisk';
  return 'placeholder';
}

function main(): void {
  const { command, positional, flags, terms } = parseArgs(process.argv);

  if (!command || flags.help) {
    console.log(HELP_TEXT);
    process.exit(0);
  }

  if (command === 'mcp') {
    startStdioMcpServer({
      vaultPath: typeof flags.vault === 'string' ? flags.vault : undefined,
      rootDir: typeof flags.root === 'string' ? flags.root : process.cwd(),
      defaultPreset: parsePreset(flags.preset, 'general'),
      placeholderStyle: parseStyle(flags.style),
    });
    return;
  }

  if (command === 'mask') {
    const input = readInputSync(positional[0]);
    const preset = parsePreset(flags.preset, 'general');
    const style = parseStyle(flags.style);
    const mode = parseMode(flags.mode);
    const vaultPath = typeof flags.vault === 'string' ? flags.vault : undefined;
    const existing = vaultPath ? (loadVaultFile(vaultPath)?.mappings ?? []) : [];

    const res = maskText(
      input,
      {
        enabledCategories: { ...PRESET_CONFIGS[preset] },
        mode,
        placeholderStyle: style,
        customTerms: terms,
      },
      existing
    );

    if (vaultPath) {
      saveVaultFile(vaultPath, res.mappings, style);
    }

    writeOutput(res.maskedText, typeof flags.out === 'string' ? flags.out : undefined);
    process.stderr.write(
      `[maskvault] Masked ${res.totalMatches} sensitive occurrence(s) across ${res.mappings.length} vault token(s).\n`
    );
    return;
  }

  if (command === 'restore') {
    const vaultPath = typeof flags.vault === 'string' ? flags.vault : undefined;
    if (!vaultPath) {
      process.stderr.write('Error: --vault <path> is required for restore.\n');
      process.exit(1);
    }
    const vault = loadVaultFile(vaultPath);
    if (!vault) {
      process.stderr.write(`Error: Could not load vault file at "${vaultPath}".\n`);
      process.exit(1);
    }

    const input = readInputSync(positional[0]);
    const res = restoreText(input, vault.mappings);

    writeOutput(res.restoredText, typeof flags.out === 'string' ? flags.out : undefined);
    process.stderr.write(
      `[maskvault] Restored ${res.restoredCount} occurrence(s) (${res.uniqueTokensRestored} unique token(s)).` +
        (res.unmatchedTokens.length > 0
          ? ` Unmatched: ${res.unmatchedTokens.join(', ')}\n`
          : '\n')
    );
    return;
  }

  if (command === 'scan') {
    const target = positional[0] ?? '.';
    const preset = parsePreset(flags.preset, 'developer');
    const result = scanPathForSecrets(target, { preset, customTerms: terms });

    if (flags.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(
        `MaskVault Scan (${preset} preset) — Scanned ${result.filesScanned} file(s), found ${result.totalFindings} sensitive item(s) in ${result.filesWithFindings} file(s).`
      );
      if (result.totalFindings > 0) {
        console.log('');
        for (const f of result.findings) {
          console.log(`  ${f.file}:${f.line}:${f.column}  [${f.category.toUpperCase()}]  ${f.preview}`);
        }
      }
    }

    if (flags['fail-on-hit'] && result.totalFindings > 0) {
      process.exit(2);
    }
    return;
  }

  process.stderr.write(`Unknown command: "${command}"\n\n${HELP_TEXT}\n`);
  process.exit(1);
}

main();
