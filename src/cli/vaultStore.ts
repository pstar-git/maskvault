import fs from 'node:fs';
import path from 'node:path';
import type { MappingEntry, PlaceholderStyle, VaultBundle } from '../core/types.js';

export function loadVaultFile(vaultPath: string): VaultBundle | null {
  try {
    if (!fs.existsSync(vaultPath)) return null;
    const raw = fs.readFileSync(vaultPath, 'utf8');
    const parsed = JSON.parse(raw) as VaultBundle;
    if (parsed && Array.isArray(parsed.mappings)) {
      return parsed;
    }
  } catch {
    // Ignore malformed vault file
  }
  return null;
}

export function saveVaultFile(
  vaultPath: string,
  mappings: MappingEntry[],
  placeholderStyle: PlaceholderStyle = 'brackets'
): void {
  const resolved = path.resolve(vaultPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const bundle: VaultBundle = {
    version: 1,
    updatedAt: new Date().toISOString(),
    placeholderStyle,
    mappings,
  };
  fs.writeFileSync(resolved, JSON.stringify(bundle, null, 2), { encoding: 'utf8', mode: 0o600 });
}
