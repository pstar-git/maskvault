import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { MaskVaultMcpServer } from './server.js';

const tempDirs: string[] = [];

function createTempWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'maskvault-mcp-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('MaskVault MCP Privacy Firewall Server', () => {
  it('completes initialize + tools/list handshake', () => {
    const ws = createTempWorkspace();
    const server = new MaskVaultMcpServer({ rootDir: ws });

    const initResp = server.handleRequest({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26' },
    });

    expect(initResp?.result).toMatchObject({
      protocolVersion: '2025-03-26',
      serverInfo: { name: 'maskvault-privacy-firewall' },
    });

    const listResp = server.handleRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list',
    });

    const tools = (listResp?.result as { tools: { name: string }[] }).tools;
    expect(tools.map((t) => t.name)).toEqual([
      'safe_read_file',
      'safe_write_restored_file',
      'mask_text',
      'restore_text',
      'scan_directory',
    ]);
  });

  it('masks secrets on safe_read_file and restores transparently on disk without echoing secrets', () => {
    const ws = createTempWorkspace();
    const envPath = path.join(ws, '.env');
    const vaultPath = path.join(ws, '.session.vault.json');

    fs.writeFileSync(
      envPath,
      [
        'DATABASE_URL=postgresql://admin:UltraSecretPass99@10.0.1.50:5432/prod',
        'OPENAI_API_KEY=sk-proj-RealProductionKey1234567890ABCD',
      ].join('\n'),
      'utf8'
    );

    const server = new MaskVaultMcpServer({ rootDir: ws, vaultPath });

    // 1. Agent reads .env through firewall
    const readResp = server.handleRequest({
      jsonrpc: '2.0',
      id: 10,
      method: 'tools/call',
      params: {
        name: 'safe_read_file',
        arguments: { path: '.env', preset: 'developer' },
      },
    });

    const readText = (readResp?.result as { content: { text: string }[] }).content[0].text;
    expect(readText).not.toContain('UltraSecretPass99');
    expect(readText).not.toContain('sk-proj-RealProductionKey1234567890ABCD');
    expect(readText).toContain('[CONN_1]');
    expect(readText).toContain('[SECRET_1]');
    expect(fs.existsSync(vaultPath)).toBe(true);

    // 2. Agent writes an updated config using placeholders -> MaskVault restores directly to disk
    const writeResp = server.handleRequest({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: {
        name: 'safe_write_restored_file',
        arguments: {
          path: '.env.updated',
          content: 'DATABASE_URL=[CONN_1]\nOPENAI_API_KEY=[SECRET_1]\nLOG_LEVEL=info\n',
        },
      },
    });

    const writeSummary = (writeResp?.result as { content: { text: string }[] }).content[0].text;
    // Real secrets must NEVER be echoed back to LLM
    expect(writeSummary).not.toContain('UltraSecretPass99');
    expect(writeSummary).not.toContain('sk-proj-RealProductionKey1234567890ABCD');
    expect(writeSummary).toContain('"restoredOccurrences": 2');

    // Disk file must have the exact original secrets restored
    const writtenDisk = fs.readFileSync(path.join(ws, '.env.updated'), 'utf8');
    expect(writtenDisk).toContain('postgresql://admin:UltraSecretPass99@10.0.1.50:5432/prod');
    expect(writtenDisk).toContain('sk-proj-RealProductionKey1234567890ABCD');
    expect(writtenDisk).toContain('LOG_LEVEL=info');
  });

  it('blocks path traversal outside configured workspace root', () => {
    const ws = createTempWorkspace();
    const server = new MaskVaultMcpServer({ rootDir: ws });

    const resp = server.handleRequest({
      jsonrpc: '2.0',
      id: 20,
      method: 'tools/call',
      params: {
        name: 'safe_read_file',
        arguments: { path: '../outside-secret.txt' },
      },
    });

    const result = resp?.result as { isError?: boolean; content: { text: string }[] };
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Access denied');
  });

  it('scans directory and returns only asterisk-redacted previews', () => {
    const ws = createTempWorkspace();
    fs.writeFileSync(
      path.join(ws, 'app.log'),
      'Leaked key: ghp_7xK9mN2pQ4rS6tU8vW0xY1zA2bC3dE4fG5hI\n',
      'utf8'
    );

    const server = new MaskVaultMcpServer({ rootDir: ws });
    const resp = server.handleRequest({
      jsonrpc: '2.0',
      id: 30,
      method: 'tools/call',
      params: { name: 'scan_directory', arguments: { preset: 'developer' } },
    });

    const output = (resp?.result as { content: { text: string }[] }).content[0].text;
    expect(output).toContain('"totalFindings": 1');
    expect(output).toContain('ghp_****G5hI');
    expect(output).not.toContain('ghp_7xK9mN2pQ4rS6tU8vW0xY1zA2bC3dE4fG5hI');
  });
});
