export type EntityCategory =
  | 'custom'
  | 'conn_str'
  | 'secret'
  | 'email'
  | 'credit_code'
  | 'id_card'
  | 'bank_card'
  | 'phone'
  | 'ip'
  | 'org'
  | 'amount';

export type MaskMode = 'placeholder' | 'asterisk';

export type PlaceholderStyle = 'brackets' | 'braces' | 'angles';

export type PresetId = 'general' | 'developer' | 'finance';

export interface CustomTerm {
  id: string;
  value: string;
  label?: string;
}

export interface MappingEntry {
  token: string;
  original: string;
  category: EntityCategory;
  index: number;
  count: number;
}

export interface MaskSpan {
  start: number;
  end: number;
  maskedStart: number;
  maskedEnd: number;
  original: string;
  replacement: string;
  category: EntityCategory;
}

export interface MaskOptions {
  enabledCategories: Record<EntityCategory, boolean>;
  mode: MaskMode;
  placeholderStyle: PlaceholderStyle;
  customTerms: CustomTerm[];
}

export interface MaskResult {
  maskedText: string;
  spans: MaskSpan[];
  mappings: MappingEntry[];
  stats: Partial<Record<EntityCategory, number>>;
  totalMatches: number;
}

export interface RestoreSpan {
  start: number;
  end: number;
  token: string;
  restored: string;
  category: EntityCategory;
}

export interface RestoreResult {
  restoredText: string;
  restoredCount: number;
  uniqueTokensRestored: number;
  spans: RestoreSpan[];
  unmatchedTokens: string[];
}

export interface VaultBundle {
  version: 1;
  updatedAt: string;
  placeholderStyle: PlaceholderStyle;
  mappings: MappingEntry[];
}
