import type { EntityCategory, PresetId } from './types.js';
import {
  isValidChinaCreditCode,
  isValidChinaIdCard,
  isValidIPv4,
  isValidLuhn,
} from './validators.js';

export interface RuleCandidate {
  start: number;
  end: number;
  value: string;
  category: EntityCategory;
  priority: number;
}

export interface BuiltinRuleDefinition {
  category: EntityCategory;
  tagPrefix: string;
  priority: number;
  extract: (text: string) => RuleCandidate[];
}

export const CATEGORY_TAG_PREFIX: Record<EntityCategory, string> = {
  custom: 'TERM',
  conn_str: 'CONN',
  secret: 'SECRET',
  email: 'EMAIL',
  credit_code: 'USCC',
  id_card: 'ID',
  bank_card: 'CARD',
  phone: 'PHONE',
  ip: 'IP',
  org: 'ORG',
  amount: 'AMOUNT',
};

export const ALL_CATEGORIES: EntityCategory[] = [
  'custom',
  'secret',
  'conn_str',
  'id_card',
  'bank_card',
  'phone',
  'email',
  'credit_code',
  'ip',
  'org',
  'amount',
];

export const PRESET_CONFIGS: Record<PresetId, Record<EntityCategory, boolean>> = {
  general: {
    custom: true,
    conn_str: true,
    secret: true,
    email: true,
    credit_code: true,
    id_card: true,
    bank_card: true,
    phone: true,
    ip: true,
    org: true,
    amount: true,
  },
  developer: {
    custom: true,
    conn_str: true,
    secret: true,
    email: true,
    credit_code: false,
    id_card: false,
    bank_card: false,
    phone: true,
    ip: true,
    org: false,
    amount: false,
  },
  finance: {
    custom: true,
    conn_str: false,
    secret: false,
    email: true,
    credit_code: true,
    id_card: true,
    bank_card: true,
    phone: true,
    ip: false,
    org: true,
    amount: true,
  },
};

function collectRegexMatches(
  text: string,
  regex: RegExp,
  category: EntityCategory,
  priority: number,
  options?: {
    groupIndex?: number;
    validator?: (value: string, fullMatch: string, index: number, source: string) => boolean;
  }
): RuleCandidate[] {
  const results: RuleCandidate[] = [];
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  const groupIdx = options?.groupIndex ?? 0;

  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const full = m[0];
    const value = m[groupIdx];
    if (!value) {
      if (full.length === 0) re.lastIndex++;
      continue;
    }

    let start = m.index;
    if (groupIdx > 0) {
      const offsetInFull = full.lastIndexOf(value);
      if (offsetInFull < 0) continue;
      start = m.index + offsetInFull;
    }
    const end = start + value.length;

    if (options?.validator && !options.validator(value, full, start, text)) {
      continue;
    }

    results.push({ start, end, value, category, priority });
  }
  return results;
}

export const BUILTIN_RULES: BuiltinRuleDefinition[] = [
  {
    category: 'conn_str',
    tagPrefix: CATEGORY_TAG_PREFIX.conn_str,
    priority: 10,
    extract: (text) =>
      collectRegexMatches(
        text,
        /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp|amqps|mssql|sqlserver):\/\/[^\s"'`<>()[\]{}]+/gi,
        'conn_str',
        10
      ),
  },
  {
    category: 'secret',
    tagPrefix: CATEGORY_TAG_PREFIX.secret,
    priority: 15,
    extract: (text) => {
      const candidates: RuleCandidate[] = [];

      // PEM Private Key block
      candidates.push(
        ...collectRegexMatches(
          text,
          /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
          'secret',
          12
        )
      );

      // JWT tokens
      candidates.push(
        ...collectRegexMatches(
          text,
          /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
          'secret',
          14
        )
      );

      // Well-known provider API keys & tokens (OpenAI, Anthropic, Stripe, GitHub, GitLab, AWS, Slack, Google, npm, HF)
      candidates.push(
        ...collectRegexMatches(
          text,
          /\b(?:sk-(?:proj-|ant-api\d+-|live_|test_)?[A-Za-z0-9_-]{20,}|rk_(?:live|test)_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{24,}|github_pat_[A-Za-z0-9_]{30,}|glpat-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[0-9A-Za-z-]{16,}|AIza[0-9A-Za-z_-]{35}|npm_[A-Za-z0-9]{30,}|hf_[A-Za-z0-9]{24,})\b/g,
          'secret',
          15
        )
      );

      // Bearer Authorization tokens
      candidates.push(
        ...collectRegexMatches(
          text,
          /\bBearer\s+([A-Za-z0-9._~+/=-]{16,})/gi,
          'secret',
          16,
          { groupIndex: 1 }
        )
      );

      // Key-value config secrets (.env, YAML, JSON, logs)
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?:^|[\s,{;])["']?(?:[A-Z0-9_]*?(?:API_?KEY|ACCESS_?KEY|SECRET_?KEY|APP_?SECRET|CLIENT_?SECRET|PRIVATE_?KEY|AUTH_?TOKEN|ACCESS_?TOKEN|PASSWORD|PASSWD|DB_PASS|JWT_SECRET))["']?\s*[:=]\s*["']?([^\s"'`,;}\])]{6,})["']?/gim,
          'secret',
          18,
          {
            groupIndex: 1,
            validator: (val) =>
              !/^(?:true|false|null|none|undefined|your[_-]|changeme|example|\*+|\[SECRET_\d+\])$/i.test(
                val
              ),
          }
        )
      );

      return candidates;
    },
  },
  {
    category: 'email',
    tagPrefix: CATEGORY_TAG_PREFIX.email,
    priority: 25,
    extract: (text) =>
      collectRegexMatches(
        text,
        /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g,
        'email',
        25
      ),
  },
  {
    category: 'credit_code',
    tagPrefix: CATEGORY_TAG_PREFIX.credit_code,
    priority: 30,
    extract: (text) =>
      collectRegexMatches(
        text,
        /(?<![A-Za-z0-9])[159Y][1239]\d{6}[0-9A-HJ-NPQRTUWXY]{10}(?![A-Za-z0-9])/g,
        'credit_code',
        30,
        { validator: (val) => isValidChinaCreditCode(val) }
      ),
  },
  {
    category: 'id_card',
    tagPrefix: CATEGORY_TAG_PREFIX.id_card,
    priority: 35,
    extract: (text) => {
      const candidates: RuleCandidate[] = [];
      // China 18-digit Resident ID Card (strict checksum)
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?<!\d)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g,
          'id_card',
          35,
          { validator: (val) => isValidChinaIdCard(val) }
        )
      );
      // US SSN (NNN-NN-NNNN)
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?<!\d)(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?!\d)/g,
          'id_card',
          36
        )
      );
      return candidates;
    },
  },
  {
    category: 'bank_card',
    tagPrefix: CATEGORY_TAG_PREFIX.bank_card,
    priority: 40,
    extract: (text) =>
      collectRegexMatches(
        text,
        /(?<!\d)(?:4\d{3}|5[1-5]\d{2}|62\d{2}|3[47]\d{2}|6011)(?:[\s-]?\d{4}){3}(?:[\s-]?\d{1,3})?(?!\d)/g,
        'bank_card',
        40,
        { validator: (val) => isValidLuhn(val) }
      ),
  },
  {
    category: 'phone',
    tagPrefix: CATEGORY_TAG_PREFIX.phone,
    priority: 45,
    extract: (text) => {
      const candidates: RuleCandidate[] = [];
      // China mobile number (with optional +86 / 86 and separators)
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?<!\d)(?:\+?86[\s-]?)?1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}(?!\d)/g,
          'phone',
          45
        )
      );
      // International / US formatted phones
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?<!\d)(?:\+[1-9]\d{0,2}[\s.-]?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{4}|\(\d{3}\)\s?\d{3}-\d{4})(?!\d)/g,
          'phone',
          46
        )
      );
      return candidates;
    },
  },
  {
    category: 'ip',
    tagPrefix: CATEGORY_TAG_PREFIX.ip,
    priority: 50,
    extract: (text) => {
      const candidates: RuleCandidate[] = [];
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?<![A-Za-z0-9.])(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(?![A-Za-z0-9.])/g,
          'ip',
          50,
          {
            validator: (val, _full, idx, src) => {
              if (!isValidIPv4(val)) return false;
              const prev = idx > 0 ? src[idx - 1] : '';
              if (prev === 'v' || prev === 'V') return false;
              return true;
            },
          }
        )
      );
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?<![A-Za-z0-9:])(?:[0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{1,4}(?![A-Za-z0-9:])/g,
          'ip',
          51,
          {
            validator: (val) => {
              if (/^\d{2}:\d{2}:\d{2}$/.test(val)) return false;
              return val.split(':').length >= 4;
            },
          }
        )
      );
      return candidates;
    },
  },
  {
    category: 'org',
    tagPrefix: CATEGORY_TAG_PREFIX.org,
    priority: 60,
    extract: (text) => {
      const candidates: RuleCandidate[] = [];
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?:[\u4e00-\u9fa5（()）]{2,18})(?:有限责任公司|股份有限公司|集团有限公司|科技有限公司|网络科技有限公司|信息技术有限公司|电子商务有限公司|文化传媒有限公司|投资管理有限公司|有限公司|律师事务所|会计师事务所|研究院|医院|银行)/g,
          'org',
          60,
          {
            validator: (val) => {
              if (val.length < 4) return false;
              if (/^[的与和及在向对给由从为被把将]/.test(val)) return false;
              return true;
            },
          }
        )
      );
      return candidates;
    },
  },
  {
    category: 'amount',
    tagPrefix: CATEGORY_TAG_PREFIX.amount,
    priority: 70,
    extract: (text) => {
      const candidates: RuleCandidate[] = [];
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?:[¥￥$€£]|(?:RMB|CNY|USD|EUR|GBP)\s?)\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?(?:\s?(?:万|亿|k|K|M))?/g,
          'amount',
          70
        )
      );
      candidates.push(
        ...collectRegexMatches(
          text,
          /(?<!\d)\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?\s?(?:万元|亿元|万人民币|元人民币|元整|元)(?![\u4e00-\u9fa5A-Za-z0-9])/g,
          'amount',
          71
        )
      );
      return candidates;
    },
  },
];

/**
 * Generates an irreversible asterisk mask preserving minimal structure.
 */
export function makeAsteriskMask(value: string, category: EntityCategory): string {
  const len = value.length;
  if (category === 'email') {
    const at = value.indexOf('@');
    if (at > 1) {
      return `${value[0]}***${value.slice(at)}`;
    }
    return '***@***';
  }
  if (category === 'phone') {
    const clean = value.replace(/\s+/g, '');
    if (clean.length >= 7) {
      return `${clean.slice(0, 3)}****${clean.slice(-4)}`;
    }
  }
  if (category === 'id_card' || category === 'bank_card' || category === 'credit_code') {
    if (len >= 8) {
      return `${value.slice(0, 4)}${'*'.repeat(Math.min(8, len - 8))}${value.slice(-4)}`;
    }
  }
  if (category === 'secret' || category === 'conn_str') {
    if (len >= 12) {
      return `${value.slice(0, 4)}****${value.slice(-4)}`;
    }
    return '********';
  }
  if (category === 'ip') {
    if (value.includes('.')) {
      const parts = value.split('.');
      return `${parts[0]}.${parts[1]}.*.*`;
    }
    return '****:****';
  }
  if (len <= 2) return '*'.repeat(len);
  if (len <= 5) return `${value[0]}${'*'.repeat(len - 2)}${value[len - 1]}`;
  return `${value.slice(0, 2)}${'*'.repeat(Math.min(6, len - 4))}${value.slice(-2)}`;
}
