import { describe, expect, it } from 'vitest';
import { maskText, restoreText } from './engine.js';
import { PRESET_CONFIGS } from './rules.js';
import { isValidChinaCreditCode, isValidChinaIdCard, isValidLuhn } from './validators.js';

describe('MaskVault core validators', () => {
  it('validates China 18-digit ID card checksum accurately', () => {
    expect(isValidChinaIdCard('11010519491231002X')).toBe(true);
    expect(isValidChinaIdCard('110105194912310029')).toBe(false);
    expect(isValidChinaIdCard('99010519491231002X')).toBe(false);
  });

  it('validates Luhn bank card numbers accurately', () => {
    expect(isValidLuhn('6222021001123456789')).toBe(true);
    expect(isValidLuhn('4532 0151 1283 0366')).toBe(true);
    expect(isValidLuhn('6222021001123456788')).toBe(false);
    expect(isValidLuhn('0000000000000000')).toBe(false);
  });

  it('validates China Unified Social Credit Code accurately', () => {
    expect(isValidChinaCreditCode('91310000775785552L')).toBe(true);
    expect(isValidChinaCreditCode('91310000775785552A')).toBe(false);
  });
});

describe('MaskVault mask & restore engine', () => {
  it('masks multiple sensitive categories deterministically and restores cleanly', () => {
    const sample = [
      '甲方：星辰智造科技有限公司（统一社会信用代码 91310000775785552L）',
      '联系人：林致远，电话 13812345678，邮箱 zhiyuan.lin@starforge.cn',
      '身份证：11010519491231002X，收款卡：6222021001123456789',
      '项目金额：¥128,000.00，再次确认联系人林致远手机 13812345678。',
      '数据库连接：postgresql://admin:Sup3rSecret99@10.24.1.18:5432/prod_db',
      'OPENAI_API_KEY=sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz123456',
    ].join('\n');

    const res = maskText(sample, {
      enabledCategories: PRESET_CONFIGS.general,
      mode: 'placeholder',
      placeholderStyle: 'brackets',
      customTerms: [{ id: '1', value: '林致远', label: 'PERSON' }],
    });

    expect(res.maskedText).not.toContain('林致远');
    expect(res.maskedText).not.toContain('13812345678');
    expect(res.maskedText).not.toContain('11010519491231002X');
    expect(res.maskedText).not.toContain('6222021001123456789');
    expect(res.maskedText).not.toContain('sk-proj-AbCdEfGhIjKlMnOpQrStUvWxYz123456');
    expect(res.maskedText).not.toContain('Sup3rSecret99');

    expect((res.maskedText.match(/\[PERSON_1\]/g) ?? []).length).toBe(2);
    expect((res.maskedText.match(/\[PHONE_1\]/g) ?? []).length).toBe(2);

    const aiReply =
      '建议将付款条款调整为分两期向 [ORG_1] 支付 [AMOUNT_1]，并通知 {{person_1}}（[PHONE_1]）核对收款账户 [CARD_1]。';
    const restored = restoreText(aiReply, res.mappings);

    expect(restored.restoredText).toContain('星辰智造科技有限公司');
    expect(restored.restoredText).toContain('¥128,000.00');
    expect(restored.restoredText).toContain('林致远');
    expect(restored.restoredText).toContain('13812345678');
    expect(restored.restoredText).toContain('6222021001123456789');
    expect(restored.restoredCount).toBe(5);
    expect(restored.unmatchedTokens).toEqual([]);
  });

  it('numbers distinct custom term labels independently starting from 1', () => {
    const res = maskText('关于北极星项目，请联络林致远和陈思琪。', {
      enabledCategories: PRESET_CONFIGS.general,
      mode: 'placeholder',
      placeholderStyle: 'brackets',
      customTerms: [
        { id: '1', value: '北极星项目', label: 'PROJECT' },
        { id: '2', value: '林致远', label: 'PERSON' },
        { id: '3', value: '陈思琪', label: 'PERSON' },
      ],
    });

    expect(res.maskedText).toBe('关于[PROJECT_1]，请联络[PERSON_1]和[PERSON_2]。');
    const restored = restoreText(res.maskedText, res.mappings);
    expect(restored.restoredText).toBe('关于北极星项目，请联络林致远和陈思琪。');
    expect(restored.unmatchedTokens).toEqual([]);
  });

  it('supports irreversible asterisk mode', () => {
    const res = maskText('联系邮箱 dev.ops@example.org 手机 13900001234', {
      enabledCategories: PRESET_CONFIGS.general,
      mode: 'asterisk',
      placeholderStyle: 'brackets',
      customTerms: [],
    });

    expect(res.maskedText).toContain('d***@example.org');
    expect(res.maskedText).toContain('139****1234');
  });
});
