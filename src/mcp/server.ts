import fs from 'node:fs';
import path from 'node:path';
import { scanPathForSecrets } from '../cli/scanner.js';
import { loadVaultFile, saveVaultFile } from '../cli/vaultStore.js';
import { maskText, restoreText } from '../core/engine.js';
import { PRESET_CONFIGS } from '../core/rules.js';
import type {
  CustomTerm,
  MappingEntry,
  PlaceholderStyle,
  PresetId,
} from '../core/types.js';

export interface McpServerOptions {
  vaultPath?: string;
  rootDir?: string;
  defaultPreset?: PresetId;
  placeholderStyle?: PlaceholderStyle;
}

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number | null;
  result?: unknown;
  error?: {
    code: number;
    message: string;
  };
}

const SERVER_INFO = {
  name: 'maskvault-privacy-firewall',
  version: '1.0.0',
};

const TOOLS_DEFINITION = [
  {
    name: 'safe_read_file',
    description:
      'Read a local file through the MaskVault privacy firewall. Automatically replaces secrets, connection strings, API keys, IDs, payment cards, phones, emails, and custom terms with deterministic placeholders BEFORE the content enters the LLM context. Original values remain strictly inside the local vault.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Path to the local file to read (relative to workspace root or absolute within root).',
        },
        preset: {
          type: 'string',
          enum: ['general', 'developer', 'finance'],
          description: 'Detection preset (default: general).',
        },
        customTerms: {
          type: 'array',
          description: 'Optional list of extra sensitive strings to mask.',
          items: {
            type: 'object',
            properties: {
              value: { type: 'string' },
              label: { type: 'string' },
            },
            required: ['value'],
          },
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'safe_write_restored_file',
    description:
      'Write AI-generated content containing MaskVault placeholders to a local file while transparently restoring original sensitive values locally on disk. Real secrets are written directly to disk and are NEVER echoed back to the LLM.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Destination file path within the workspace root.',
        },
        content: {
          type: 'string',
          description: 'Text containing placeholders (e.g. [SECRET_1], [ORG_1]) to restore locally and save.',
        },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'mask_text',
    description:
      'Sanitize raw text locally using MaskVault deterministic placeholders and store the mapping in the local session vault.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to sanitize.' },
        preset: {
          type: 'string',
          enum: ['general', 'developer', 'finance'],
          description: 'Detection preset (default: general).',
        },
        customTerms: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              value: { type: 'string' },
              label: { type: 'string' },
            },
            required: ['value'],
          },
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'restore_text',
    description:
      'Restore MaskVault placeholders in text back to their original values using the local session vault. Prefer safe_write_restored_file if you do not want sensitive values returned into LLM context.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text containing placeholders to restore.' },
      },
      required: ['text'],
    },
  },
  {
    name: 'scan_directory',
    description:
      'Audit a local directory or file for leaked API keys, DB connection strings, JWTs, IDs, payment cards, and PII. Returns only asterisk-redacted previews so real secrets are never exposed to the LLM.',
    inputSchema: {
      type: 'object',
      properties: {
        path: {
          type: 'string',
          description: 'Directory or file path to scan (defaults to workspace root).',
        },
        preset: {
          type: 'string',
          enum: ['general', 'developer', 'finance'],
          description: 'Detection preset (default: developer).',
        },
      },
    },
  },
];

export class MaskVaultMcpServer {
  private readonly rootDir: string;
  private readonly vaultPath: string | null;
  private readonly defaultPreset: PresetId;
  private readonly placeholderStyle: PlaceholderStyle;
  private mappings: MappingEntry[];

  constructor(options: McpServerOptions = {}) {
    this.rootDir = path.resolve(options.rootDir ?? process.cwd());
    this.vaultPath = options.vaultPath ? path.resolve(options.vaultPath) : null;
    this.defaultPreset = options.defaultPreset ?? 'general';
    this.placeholderStyle = options.placeholderStyle ?? 'brackets';
    this.mappings = this.vaultPath ? (loadVaultFile(this.vaultPath)?.mappings ?? []) : [];
  }

  private resolveSafePath(target: string): string {
    const resolved = path.isAbsolute(target)
      ? path.resolve(target)
      : path.resolve(this.rootDir, target);

    const rel = path.relative(this.rootDir, resolved);
    if (rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(
        `Access denied: "${target}" is outside the configured workspace root (${this.rootDir}).`
      );
    }
    return resolved;
  }

  private persistVault(): void {
    if (this.vaultPath) {
      saveVaultFile(this.vaultPath, this.mappings, this.placeholderStyle);
    }
  }

  private parseCustomTerms(raw: unknown): CustomTerm[] {
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item): item is { value: string; label?: string } => {
        return typeof item === 'object' && item !== null && typeof (item as { value?: unknown }).value === 'string';
      })
      .map((item, idx) => ({
        id: `mcp-term-${idx}`,
        value: item.value,
        label: typeof item.label === 'string' ? item.label : undefined,
      }));
  }

  private parsePreset(raw: unknown, fallback: PresetId): PresetId {
    if (raw === 'general' || raw === 'developer' || raw === 'finance') {
      return raw;
    }
    return fallback;
  }

  public handleRequest(req: JsonRpcRequest): JsonRpcResponse | null {
    // JSON-RPC notifications have no id and expect no response
    if (req.id === undefined) {
      return null;
    }

    try {
      switch (req.method) {
        case 'initialize': {
          const clientVersion =
            typeof req.params?.protocolVersion === 'string'
              ? req.params.protocolVersion
              : '2024-11-05';
          return {
            jsonrpc: '2.0',
            id: req.id,
            result: {
              protocolVersion: clientVersion,
              capabilities: {
                tools: {},
              },
              serverInfo: SERVER_INFO,
            },
          };
        }

        case 'ping':
          return { jsonrpc: '2.0', id: req.id, result: {} };

        case 'tools/list':
          return {
            jsonrpc: '2.0',
            id: req.id,
            result: { tools: TOOLS_DEFINITION },
          };

        case 'tools/call': {
          const toolName = String(req.params?.name ?? '');
          const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
          const toolOutput = this.executeTool(toolName, args);
          return {
            jsonrpc: '2.0',
            id: req.id,
            result: {
              content: [{ type: 'text', text: toolOutput }],
            },
          };
        }

        default:
          return {
            jsonrpc: '2.0',
            id: req.id,
            error: {
              code: -32601,
              message: `Method not found: ${req.method}`,
            },
          };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        jsonrpc: '2.0',
        id: req.id,
        result: {
          isError: true,
          content: [{ type: 'text', text: `MaskVault Error: ${message}` }],
        },
      };
    }
  }

  private executeTool(name: string, args: Record<string, unknown>): string {
    switch (name) {
      case 'safe_read_file': {
        const filePath = this.resolveSafePath(String(args.path ?? ''));
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          throw new Error(`File not found: ${args.path}`);
        }
        const raw = fs.readFileSync(filePath, 'utf8');
        const preset = this.parsePreset(args.preset, this.defaultPreset);
        const customTerms = this.parseCustomTerms(args.customTerms);

        const res = maskText(
          raw,
          {
            enabledCategories: { ...PRESET_CONFIGS[preset] },
            mode: 'placeholder',
            placeholderStyle: this.placeholderStyle,
            customTerms,
          },
          this.mappings
        );

        this.mappings = res.mappings;
        this.persistVault();

        const header = [
          `[MaskVault Privacy Firewall]`,
          `File: ${path.relative(this.rootDir, filePath).replace(/\\/g, '/')}`,
          `Masked: ${res.totalMatches} sensitive occurrence(s) | Active vault tokens: ${this.mappings.length}`,
          `Stats: ${JSON.stringify(res.stats)}`,
          `---`,
        ].join('\n');

        return `${header}\n${res.maskedText}`;
      }

      case 'safe_write_restored_file': {
        const filePath = this.resolveSafePath(String(args.path ?? ''));
        const content = String(args.content ?? '');
        const restored = restoreText(content, this.mappings);

        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, restored.restoredText, 'utf8');

        return JSON.stringify(
          {
            status: 'written',
            path: path.relative(this.rootDir, filePath).replace(/\\/g, '/'),
            restoredOccurrences: restored.restoredCount,
            uniqueTokensRestored: restored.uniqueTokensRestored,
            unmatchedTokens: restored.unmatchedTokens,
            note: 'Original sensitive values were restored locally on disk and withheld from LLM output.',
          },
          null,
          2
        );
      }

      case 'mask_text': {
        const text = String(args.text ?? '');
        const preset = this.parsePreset(args.preset, this.defaultPreset);
        const customTerms = this.parseCustomTerms(args.customTerms);

        const res = maskText(
          text,
          {
            enabledCategories: { ...PRESET_CONFIGS[preset] },
            mode: 'placeholder',
            placeholderStyle: this.placeholderStyle,
            customTerms,
          },
          this.mappings
        );
        this.mappings = res.mappings;
        this.persistVault();

        return JSON.stringify(
          {
            maskedText: res.maskedText,
            totalMatches: res.totalMatches,
            stats: res.stats,
            activeVaultTokens: this.mappings.length,
          },
          null,
          2
        );
      }

      case 'restore_text': {
        const text = String(args.text ?? '');
        const restored = restoreText(text, this.mappings);
        return JSON.stringify(
          {
            restoredText: restored.restoredText,
            restoredCount: restored.restoredCount,
            uniqueTokensRestored: restored.uniqueTokensRestored,
            unmatchedTokens: restored.unmatchedTokens,
          },
          null,
          2
        );
      }

      case 'scan_directory': {
        const target = args.path ? this.resolveSafePath(String(args.path)) : this.rootDir;
        const preset = this.parsePreset(args.preset, 'developer');
        const scan = scanPathForSecrets(target, { preset });
        return JSON.stringify(
          {
            rootDir: path.relative(this.rootDir, scan.rootDir) || '.',
            filesScanned: scan.filesScanned,
            filesWithFindings: scan.filesWithFindings,
            totalFindings: scan.totalFindings,
            stats: scan.stats,
            findings: scan.findings.slice(0, 100),
            truncated: scan.findings.length > 100,
          },
          null,
          2
        );
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  }
}

/**
 * Starts the MCP server over stdio.
 * Automatically supports both newline-delimited JSON (MCP 2025+) and Content-Length framed messages.
 */
export function startStdioMcpServer(options: McpServerOptions = {}): void {
  const server = new MaskVaultMcpServer(options);
  let buffer = Buffer.alloc(0);
  let useContentLengthFraming = false;

  const writeResponse = (resp: JsonRpcResponse) => {
    const payload = JSON.stringify(resp);
    if (useContentLengthFraming) {
      const byteLen = Buffer.byteLength(payload, 'utf8');
      process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${payload}`);
    } else {
      process.stdout.write(`${payload}\n`);
    }
  };

  const processPayload = (rawJson: string) => {
    const trimmed = rawJson.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      const resp = server.handleRequest(req);
      if (resp) writeResponse(resp);
    } catch {
      writeResponse({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error' },
      });
    }
  };

  process.stdin.on('data', (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk]);

    while (buffer.length > 0) {
      const headText = buffer.subarray(0, Math.min(buffer.length, 64)).toString('utf8');

      if (/^Content-Length:/i.test(headText)) {
        useContentLengthFraming = true;
        const sepIdx = buffer.indexOf('\r\n\r\n');
        if (sepIdx === -1) return;
        const headerStr = buffer.subarray(0, sepIdx).toString('utf8');
        const lenMatch = headerStr.match(/Content-Length:\s*(\d+)/i);
        if (!lenMatch) {
          buffer = buffer.subarray(sepIdx + 4);
          continue;
        }
        const contentLen = Number(lenMatch[1]);
        const bodyStart = sepIdx + 4;
        if (buffer.length < bodyStart + contentLen) return;

        const body = buffer.subarray(bodyStart, bodyStart + contentLen).toString('utf8');
        buffer = buffer.subarray(bodyStart + contentLen);
        processPayload(body);
      } else {
        const nlIdx = buffer.indexOf('\n');
        if (nlIdx === -1) return;
        const line = buffer.subarray(0, nlIdx).toString('utf8');
        buffer = buffer.subarray(nlIdx + 1);
        processPayload(line);
      }
    }
  });

  process.stderr.write(
    `[maskvault-mcp] Privacy Firewall MCP Server ready (root: ${path.resolve(options.rootDir ?? process.cwd())})\n`
  );
}
