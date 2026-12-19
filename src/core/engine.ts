import {
  BUILTIN_RULES,
  CATEGORY_TAG_PREFIX,
  makeAsteriskMask,
  type RuleCandidate,
} from './rules.js';
import type {
  CustomTerm,
  EntityCategory,
  MappingEntry,
  MaskOptions,
  MaskResult,
  MaskSpan,
  PlaceholderStyle,
  RestoreResult,
  RestoreSpan,
} from './types.js';

const STYLE_WRAPPERS: Record<PlaceholderStyle, [string, string]> = {
  brackets: ['[', ']'],
  braces: ['{{', '}}'],
  angles: ['<', '>'],
};

export function formatPlaceholder(
  tagPrefix: string,
  index: number,
  style: PlaceholderStyle
): string {
  const [open, close] = STYLE_WRAPPERS[style];
  return `${open}${tagPrefix}_${index}${close}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractCustomTerms(text: string, terms: CustomTerm[]): RuleCandidate[] {
  const validTerms = terms
    .map((t) => ({ ...t, value: t.value.trim() }))
    .filter((t) => t.value.length > 0)
    .sort((a, b) => b.value.length - a.value.length);

  if (validTerms.length === 0) return [];

  const candidates: RuleCandidate[] = [];
  for (const term of validTerms) {
    const re = new RegExp(escapeRegExp(term.value), 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      candidates.push({
        start: m.index,
        end: m.index + m[0].length,
        value: m[0],
        category: 'custom',
        priority: 1,
      });
    }
  }
  return candidates;
}

function resolveOverlaps(candidates: RuleCandidate[]): RuleCandidate[] {
  if (candidates.length <= 1) return candidates;

  const sorted = [...candidates].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: RuleCandidate[] = [];
  for (const cand of sorted) {
    const overlaps = accepted.some(
      (kept) => !(cand.end <= kept.start || cand.start >= kept.end)
    );
    if (!overlaps) {
      accepted.push(cand);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

/**
 * Masks sensitive entities deterministically in memory.
 * Preserves per-prefix numbering (so custom labels like PERSON and PROJECT number independently)
 * and supports continuing a session from existing mappings.
 */
export function maskText(
  input: string,
  options: MaskOptions,
  existingMappings: MappingEntry[] = []
): MaskResult {
  if (!input) {
    return {
      maskedText: '',
      spans: [],
      mappings: existingMappings.map((m) => ({ ...m })),
      stats: {},
      totalMatches: 0,
    };
  }

  const allCandidates: RuleCandidate[] = [];

  if (options.enabledCategories.custom && options.customTerms.length > 0) {
    allCandidates.push(...extractCustomTerms(input, options.customTerms));
  }

  for (const rule of BUILTIN_RULES) {
    if (!options.enabledCategories[rule.category]) continue;
    allCandidates.push(...rule.extract(input));
  }

  const normalizedCandidates = allCandidates.map((c) => {
    if (c.category === 'org') {
      const leadMatch = c.value.match(/^(?:向|给|由|与|和|同|为|对|在|从|委托|甲方|乙方|公司名|签约方)[：:\s]?/);
      if (leadMatch && c.value.length - leadMatch[0].length >= 4) {
        const shift = leadMatch[0].length;
        return {
          ...c,
          start: c.start + shift,
          value: c.value.slice(shift),
        };
      }
    }
    return c;
  });

  const resolved = resolveOverlaps(normalizedCandidates);

  const mappingsByOriginal = new Map<string, MappingEntry>();
  const prefixMaxIndex = new Map<string, number>();
  const orderedMappings: MappingEntry[] = [];

  for (const m of existingMappings) {
    const copy: MappingEntry = { ...m };
    mappingsByOriginal.set(copy.original, copy);
    orderedMappings.push(copy);
    const existingPrefix = extractTokenPrefix(copy.token) ?? CATEGORY_TAG_PREFIX[copy.category];
    const prevMax = prefixMaxIndex.get(existingPrefix) ?? 0;
    if (copy.index > prevMax) {
      prefixMaxIndex.set(existingPrefix, copy.index);
    }
  }

  const customLabelLookup = new Map<string, string>();
  for (const term of options.customTerms) {
    const val = term.value.trim();
    const lbl = term.label?.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
    if (val && lbl) {
      customLabelLookup.set(val, lbl);
    }
  }

  let maskedText = '';
  let cursor = 0;
  const spans: MaskSpan[] = [];
  const stats: Partial<Record<EntityCategory, number>> = {};

  for (const match of resolved) {
    maskedText += input.slice(cursor, match.start);

    let entry = mappingsByOriginal.get(match.value);
    if (!entry) {
      const prefix =
        (match.category === 'custom' && customLabelLookup.get(match.value)) ||
        CATEGORY_TAG_PREFIX[match.category];
      const nextIndex = (prefixMaxIndex.get(prefix) ?? 0) + 1;
      prefixMaxIndex.set(prefix, nextIndex);
      const token = formatPlaceholder(prefix, nextIndex, options.placeholderStyle);

      entry = {
        token,
        original: match.value,
        category: match.category,
        index: nextIndex,
        count: 0,
      };
      mappingsByOriginal.set(match.value, entry);
      orderedMappings.push(entry);
    } else if (options.mode === 'placeholder') {
      const prefix =
        (entry.category === 'custom' && customLabelLookup.get(entry.original)) ||
        extractTokenPrefix(entry.token) ||
        CATEGORY_TAG_PREFIX[entry.category];
      entry.token = formatPlaceholder(prefix, entry.index, options.placeholderStyle);
    }

    entry.count += 1;

    const replacement =
      options.mode === 'placeholder'
        ? entry.token
        : makeAsteriskMask(match.value, match.category);

    const maskedStart = maskedText.length;
    maskedText += replacement;
    const maskedEnd = maskedText.length;

    spans.push({
      start: match.start,
      end: match.end,
      maskedStart,
      maskedEnd,
      original: match.value,
      replacement,
      category: match.category,
    });

    stats[match.category] = (stats[match.category] ?? 0) + 1;
    cursor = match.end;
  }

  maskedText += input.slice(cursor);

  return {
    maskedText,
    spans,
    mappings: orderedMappings,
    stats,
    totalMatches: resolved.length,
  };
}

/**
 * Restores placeholders inside an AI response back to original sensitive values.
 * Tolerates case variations and all three bracket styles (`[...]`, `{{...}}`, `<...>`).
 */
export function restoreText(
  aiOutput: string,
  mappings: MappingEntry[]
): RestoreResult {
  if (!aiOutput || mappings.length === 0) {
    return {
      restoredText: aiOutput,
      restoredCount: 0,
      uniqueTokensRestored: 0,
      spans: [],
      unmatchedTokens: [],
    };
  }

  const coreKeyToEntry = new Map<string, MappingEntry>();
  for (const m of mappings) {
    const inner = extractCoreTokenKey(m.token);
    if (inner) {
      coreKeyToEntry.set(inner.toUpperCase(), m);
    }
    coreKeyToEntry.set(m.token.toUpperCase(), m);
  }

  const tokenRegex = /(?:\[\s*([A-Za-z][A-Za-z0-9_]*_\d+)\s*\]|\{\{\s*([A-Za-z][A-Za-z0-9_]*_\d+)\s*\}\}|<\s*([A-Za-z][A-Za-z0-9_]*_\d+)\s*>)/g;

  let restoredText = '';
  let cursor = 0;
  let restoredCount = 0;
  const restoredTokenSet = new Set<string>();
  const unmatchedSet = new Set<string>();
  const spans: RestoreSpan[] = [];

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(aiOutput)) !== null) {
    const rawToken = match[0];
    const coreKey = (match[1] || match[2] || match[3] || '').toUpperCase();
    const entry = coreKeyToEntry.get(coreKey) ?? coreKeyToEntry.get(rawToken.toUpperCase());

    restoredText += aiOutput.slice(cursor, match.index);

    if (entry) {
      const start = restoredText.length;
      restoredText += entry.original;
      const end = restoredText.length;

      restoredCount += 1;
      restoredTokenSet.add(entry.token);
      spans.push({
        start,
        end,
        token: rawToken,
        restored: entry.original,
        category: entry.category,
      });
    } else {
      restoredText += rawToken;
      unmatchedSet.add(rawToken);
    }

    cursor = match.index + rawToken.length;
  }

  restoredText += aiOutput.slice(cursor);

  return {
    restoredText,
    restoredCount,
    uniqueTokensRestored: restoredTokenSet.size,
    spans,
    unmatchedTokens: Array.from(unmatchedSet),
  };
}

function extractCoreTokenKey(token: string): string | null {
  const m = token.match(/^(?:\[|\{\{|<)\s*([A-Za-z][A-Za-z0-9_]*_\d+)\s*(?:\]|\}\}|>)$/);
  return m ? m[1] : null;
}

function extractTokenPrefix(token: string): string | null {
  const core = extractCoreTokenKey(token);
  if (!core) return null;
  const idx = core.lastIndexOf('_');
  return idx > 0 ? core.slice(0, idx) : null;
}
