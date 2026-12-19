import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowRight,
  CaretDown,
  CaretUp,
  Check,
  Copy,
  DownloadSimple,
  FileArrowUp,
  Globe,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkle,
  TerminalWindow,
  Trash,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { maskText, restoreText } from './core/engine.js';
import { ALL_CATEGORIES, PRESET_CONFIGS } from './core/rules.js';
import type {
  CustomTerm,
  EntityCategory,
  MappingEntry,
  MaskMode,
  PlaceholderStyle,
  PresetId,
} from './core/types.js';
import { TRANSLATIONS, type Locale } from './i18n/translations.ts';
import { CATEGORY_PASTEL } from './components/categoryTheme.ts';
import { DeveloperSections } from './components/DeveloperSections.tsx';
import {
  HighlightedMaskView,
  HighlightedRestoreView,
} from './components/HighlightedText.tsx';
import { TrustModal } from './components/TrustModal.tsx';
import { VaultPanel } from './components/VaultPanel.tsx';

type ActiveTab = 'mask' | 'restore' | 'files';

const CUSTOM_TERMS_STORAGE_KEY = 'maskvault_oss_custom_terms_v1';

function detectInitialLocale(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) {
    return 'zh';
  }
  return 'en';
}

function loadPersistedCustomTerms(): CustomTerm[] {
  try {
    const raw = localStorage.getItem(CUSTOM_TERMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore storage issues
  }
  return [];
}

export function App() {
  const [locale, setLocale] = useState<Locale>(detectInitialLocale);
  const t = TRANSLATIONS[locale];

  const [activeTab, setActiveTab] = useState<ActiveTab>('mask');
  const [preset, setPreset] = useState<PresetId>('general');
  const [enabledCategories, setEnabledCategories] = useState<Record<EntityCategory, boolean>>({
    ...PRESET_CONFIGS.general,
  });
  const [mode, setMode] = useState<MaskMode>('placeholder');
  const [placeholderStyle, setPlaceholderStyle] = useState<PlaceholderStyle>('brackets');

  const [customTerms, setCustomTerms] = useState<CustomTerm[]>(loadPersistedCustomTerms);
  const [newTermVal, setNewTermVal] = useState('');
  const [newTermLabel, setNewTermLabel] = useState('');
  const [showRulesDrawer, setShowRulesDrawer] = useState(false);

  const [sourceText, setSourceText] = useState('');
  const [sourceView, setSourceView] = useState<'edit' | 'highlight'>('edit');
  const [aiReplyText, setAiReplyText] = useState('');
  const [baseMappings, setBaseMappings] = useState<MappingEntry[]>([]);

  const [fileState, setFileState] = useState<{
    name: string;
    maskedContent: string;
    totalLines: number;
    totalMatches: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [trustModalOpen, setTrustModalOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'masked' | 'restored' | null>(null);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title =
      locale === 'zh'
        ? 'MaskVault — 开源本地 AI 隐私防火墙（Web + CLI + MCP Server）'
        : 'MaskVault — Local-First AI Privacy Firewall (Web + CLI + MCP)';
  }, [locale]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TERMS_STORAGE_KEY, JSON.stringify(customTerms));
    } catch {
      // Ignore storage error
    }
  }, [customTerms]);

  const maskResult = useMemo(() => {
    return maskText(
      sourceText,
      {
        enabledCategories,
        mode,
        placeholderStyle,
        customTerms,
      },
      baseMappings
    );
  }, [sourceText, enabledCategories, mode, placeholderStyle, customTerms, baseMappings]);

  const activeMappings = maskResult.mappings;

  const restoreResult = useMemo(() => {
    return restoreText(aiReplyText, activeMappings);
  }, [aiReplyText, activeMappings]);

  const handleSelectPreset = (nextPreset: PresetId) => {
    setPreset(nextPreset);
    setEnabledCategories({ ...PRESET_CONFIGS[nextPreset] });
  };

  const handleToggleCategory = (cat: EntityCategory) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  const handleLoadDemo = (targetPreset: PresetId = preset) => {
    const sample = t.demos[targetPreset];
    setPreset(targetPreset);
    setEnabledCategories({ ...PRESET_CONFIGS[targetPreset] });
    setBaseMappings([]);
    setCustomTerms(
      sample.customTerms.map((ct, idx) => ({
        id: `demo-${targetPreset}-${idx}`,
        value: ct.value,
        label: ct.label,
      }))
    );
    setSourceText(sample.input);
    setSourceView('highlight');
    setActiveTab('mask');
  };

  const handleAddCustomTerm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTermVal.trim();
    if (!trimmed) return;
    if (customTerms.some((item) => item.value === trimmed)) {
      setNewTermVal('');
      return;
    }
    setCustomTerms((prev) => [
      ...prev,
      {
        id: `term-${Date.now()}`,
        value: trimmed,
        label: newTermLabel.trim() || undefined,
      },
    ]);
    setNewTermVal('');
    setNewTermLabel('');
  };

  const handleRemoveCustomTerm = (id: string) => {
    setCustomTerms((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCopy = async (text: string, which: 'masked' | 'restored') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(which);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore
    }
  };

  const handleJumpToRestoreDemo = () => {
    const sample = t.demos[preset];
    if (!aiReplyText.trim() && sourceText.trim() === sample.input.trim()) {
      setAiReplyText(sample.simulatedAiReply);
    }
    setActiveTab('restore');
  };

  const handleSimulateAiReply = () => {
    const sample = t.demos[preset];
    if (activeMappings.length === 0) {
      setEnabledCategories({ ...PRESET_CONFIGS[preset] });
      setCustomTerms(
        sample.customTerms.map((ct, idx) => ({
          id: `demo-${preset}-${idx}`,
          value: ct.value,
          label: ct.label,
        }))
      );
      setSourceText(sample.input);
    }
    setAiReplyText(sample.simulatedAiReply);
  };

  const processLocalFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const lines = content.split(/\r?\n/);
      const res = maskText(
        content,
        {
          enabledCategories,
          mode,
          placeholderStyle,
          customTerms,
        },
        activeMappings
      );
      setBaseMappings(res.mappings);
      setFileState({
        name: file.name,
        maskedContent: res.maskedText,
        totalLines: lines.length,
        totalMatches: res.totalMatches,
      });
    };
    reader.readAsText(file);
  };

  const handleDownloadMaskedFile = () => {
    if (!fileState) return;
    const blob = new Blob([fileState.maskedContent], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dotIdx = fileState.name.lastIndexOf('.');
    const downloadName =
      dotIdx > 0
        ? `${fileState.name.slice(0, dotIdx)}.masked${fileState.name.slice(dotIdx)}`
        : `${fileState.name}.masked.txt`;
    a.href = url;
    a.download = downloadName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] text-[#2F3437]">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-[#EAEAEA] bg-[#FBFBFA]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#111111] text-white">
              <ShieldCheck size={18} weight="bold" />
            </div>
            <div className="leading-tight">
              <div className="text-[14.5px] font-semibold tracking-tight text-[#111111]">
                {t.brandName}
              </div>
              <div className="hidden text-[11px] text-[#787774] sm:block">{t.brandSub}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTrustModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D3E4D1] bg-[#EDF3EC] px-3 py-1 text-[11.5px] font-medium text-[#346538] transition-colors hover:bg-[#E2EDE0]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#346538]" />
              <span>{t.localBadge}</span>
            </button>

            <a
              href="https://github.com/pstar-git/maskvault"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-full border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-1 font-mono-code text-[11px] font-medium text-[#2F3437] transition-colors hover:bg-[#EFEFED] sm:inline-flex"
            >
              <TerminalWindow size={13} weight="bold" />
              <span>GitHub · {t.ossBadge}</span>
            </a>

            <button
              type="button"
              onClick={() => setLocale((l) => (l === 'zh' ? 'en' : 'zh'))}
              className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium"
              aria-label="Toggle language"
            >
              <Globe size={14} weight="bold" />
              <span>{locale === 'zh' ? 'EN' : '中文'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Compact Editorial Hero */}
      <section className="bg-subtle-grid border-b border-[#EAEAEA]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="font-mono-code text-[11px] uppercase tracking-[0.14em] text-[#787774]">
                {t.heroEyebrow}
              </div>
              <h1 className="font-editorial mt-2 text-[30px] font-medium text-[#111111] sm:text-[40px]">
                {t.heroTitle}
              </h1>
              <p className="mt-3 text-[14.5px] leading-relaxed text-[#555452]">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleLoadDemo(preset)}
                className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium"
              >
                <Sparkle size={15} weight="bold" />
                <span>{t.loadDemoBtn}</span>
              </button>
              <a
                href="#cli-mcp"
                className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-medium"
              >
                <TerminalWindow size={15} weight="bold" />
                <span>{t.cliMcpAnchorBtn}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workbench */}
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="surface-card overflow-hidden">
          {/* Top Chrome & Primary Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] bg-[#FFFFFF] px-4 py-2.5 sm:px-5">
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E2E2DE]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#E2E2DE]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#E2E2DE]" />
              </div>

              <nav className="flex items-center gap-1">
                {(['mask', 'restore', 'files'] as ActiveTab[]).map((tabKey) => {
                  const active = activeTab === tabKey;
                  return (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => setActiveTab(tabKey)}
                      className={`rounded-md px-3 py-1.5 font-mono-code text-[12px] font-medium transition-colors ${
                        active
                          ? 'bg-[#111111] text-white'
                          : 'text-[#555452] hover:bg-[#F7F6F3] hover:text-[#111111]'
                      }`}
                    >
                      {t.tabs[tabKey]}
                    </button>
                  );
                })}
              </nav>
            </div>

            <button
              type="button"
              onClick={() => setShowRulesDrawer((v) => !v)}
              className="btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium"
            >
              <SlidersHorizontal size={14} weight="bold" />
              <span>{t.rulesToggle}</span>
              {showRulesDrawer ? <CaretUp size={13} weight="bold" /> : <CaretDown size={13} weight="bold" />}
            </button>
          </div>

          {/* Preset & Mode Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] bg-[#F7F6F3] px-4 py-2.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11.5px] font-medium text-[#787774]">
                {t.presetsLabel}:
              </span>
              {(['general', 'developer', 'finance'] as PresetId[]).map((pid) => {
                const isSelected = preset === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => handleSelectPreset(pid)}
                    className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      isSelected
                        ? 'border border-[#111111] bg-white text-[#111111]'
                        : 'border border-transparent text-[#555452] hover:bg-white/70 hover:text-[#111111]'
                    }`}
                  >
                    {t.presets[pid]}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-md border border-[#EAEAEA] bg-white p-0.5 text-[12px]">
                <button
                  type="button"
                  onClick={() => setMode('placeholder')}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    mode === 'placeholder'
                      ? 'bg-[#111111] text-white'
                      : 'text-[#555452] hover:text-[#111111]'
                  }`}
                >
                  {t.modePlaceholder}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('asterisk')}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    mode === 'asterisk'
                      ? 'bg-[#111111] text-white'
                      : 'text-[#555452] hover:text-[#111111]'
                  }`}
                >
                  {t.modeAsterisk}
                </button>
              </div>

              {mode === 'placeholder' && (
                <div className="inline-flex items-center gap-1 rounded-md border border-[#EAEAEA] bg-white p-0.5 font-mono-code text-[11px]">
                  {(
                    [
                      ['brackets', '[TAG_1]'],
                      ['braces', '{{TAG_1}}'],
                      ['angles', '<TAG_1>'],
                    ] as [PlaceholderStyle, string][]
                  ).map(([st, label]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPlaceholderStyle(st)}
                      className={`rounded px-2 py-1 transition-colors ${
                        placeholderStyle === st
                          ? 'bg-[#F7F6F3] font-semibold text-[#111111]'
                          : 'text-[#787774] hover:text-[#111111]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Collapsible Rules & Custom Dictionary Drawer */}
          {showRulesDrawer && (
            <div className="border-b border-[#EAEAEA] bg-[#FBFBFA] px-4 py-4 sm:px-5">
              <div className="flex flex-wrap gap-2">
                {ALL_CATEGORIES.map((cat) => {
                  const enabled = enabledCategories[cat];
                  const count = maskResult.stats[cat] ?? 0;
                  const theme = CATEGORY_PASTEL[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleToggleCategory(cat)}
                      style={
                        enabled
                          ? {
                              backgroundColor: theme.bg,
                              color: theme.fg,
                              borderColor: theme.border,
                            }
                          : undefined
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-opacity ${
                        enabled
                          ? 'opacity-100'
                          : 'border-[#EAEAEA] bg-white text-[#787774] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <span>{t.categories[cat]}</span>
                      {count > 0 && (
                        <span className="rounded-full bg-white/80 px-1.5 font-mono-code text-[10.5px]">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 border-t border-[#EAEAEA] pt-4">
                <div className="text-[12.5px] font-semibold text-[#111111]">
                  {t.customDictTitle}
                </div>

                <form onSubmit={handleAddCustomTerm} className="mt-2.5 flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newTermVal}
                    onChange={(e) => setNewTermVal(e.target.value)}
                    placeholder={t.customDictPlaceholder}
                    className="min-w-[220px] flex-1 rounded-md border border-[#EAEAEA] bg-white px-3 py-1.5 text-[12.5px] text-[#111111] outline-none focus:border-[#111111]"
                  />
                  <input
                    type="text"
                    value={newTermLabel}
                    onChange={(e) => setNewTermLabel(e.target.value)}
                    placeholder={t.customLabelPlaceholder}
                    className="w-44 rounded-md border border-[#EAEAEA] bg-white px-3 py-1.5 font-mono-code text-[12px] uppercase text-[#111111] outline-none focus:border-[#111111]"
                  />
                  <button
                    type="submit"
                    className="btn-primary inline-flex items-center gap-1 px-3.5 py-1.5 text-[12.5px] font-medium"
                  >
                    <Plus size={14} weight="bold" />
                    <span>{t.addBtn}</span>
                  </button>
                </form>

                {customTerms.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {customTerms.map((term) => (
                      <span
                        key={term.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#C5E4FA] bg-[#E1F3FE] px-2.5 py-1 text-[12px] text-[#1F6C9F]"
                      >
                        <span className="font-medium">{term.value}</span>
                        {term.label && (
                          <span className="font-mono-code text-[10.5px] opacity-80">
                            [{term.label}]
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomTerm(term.id)}
                          className="rounded p-0.5 hover:bg-[#1F6C9F]/15"
                          aria-label="Remove term"
                        >
                          <X size={11} weight="bold" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 1: MASK TEXT */}
          {activeTab === 'mask' && (
            <div className="grid grid-cols-1 divide-y divide-[#EAEAEA] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              <div className="flex flex-col">
                <div className="flex h-11 items-center justify-between gap-2 border-b border-[#EAEAEA] bg-[#FBFBFA] px-4">
                  <span className="truncate text-[12px] font-semibold text-[#111111]">
                    {t.inputHeader}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="inline-flex rounded border border-[#EAEAEA] bg-white p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSourceView('edit')}
                        className={`rounded px-2 py-0.5 font-medium ${
                          sourceView === 'edit'
                            ? 'bg-[#111111] text-white'
                            : 'text-[#787774] hover:text-[#111111]'
                        }`}
                      >
                        {t.viewEdit}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSourceView('highlight')}
                        disabled={!sourceText}
                        className={`rounded px-2 py-0.5 font-medium disabled:opacity-40 ${
                          sourceView === 'highlight'
                            ? 'bg-[#111111] text-white'
                            : 'text-[#787774] hover:text-[#111111]'
                        }`}
                      >
                        {t.viewHighlight}
                      </button>
                    </div>
                    {sourceText && (
                      <button
                        type="button"
                        onClick={() => {
                          setSourceText('');
                          setSourceView('edit');
                        }}
                        className="rounded p-1 text-[#787774] hover:bg-[#F7F6F3] hover:text-[#9F2F2D]"
                        title={t.clearAll}
                      >
                        <Trash size={14} weight="bold" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="min-h-[340px] flex-1 bg-white p-4">
                  {sourceView === 'edit' || !sourceText ? (
                    <textarea
                      value={sourceText}
                      onChange={(e) => setSourceText(e.target.value)}
                      placeholder={t.inputPlaceholder}
                      spellCheck={false}
                      className="h-full min-h-[310px] w-full resize-none bg-transparent font-mono-code text-[13px] leading-[1.7] text-[#2F3437] outline-none placeholder:font-sans placeholder:text-[#9B9A97]"
                    />
                  ) : (
                    <div
                      onClick={() => setSourceView('edit')}
                      className="min-h-[310px] cursor-text"
                      title={t.viewEdit}
                    >
                      <HighlightedMaskView
                        text={sourceText}
                        spans={maskResult.spans}
                        mode="source"
                        categoryLabels={t.categories}
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAEAEA] bg-[#FBFBFA] px-4 py-2 text-[11.5px] text-[#787774]">
                  <span>
                    {maskResult.totalMatches > 0
                      ? t.matchesFound(maskResult.totalMatches)
                      : t.noMatches}
                  </span>
                  <div className="flex items-center gap-2">
                    {(['general', 'developer', 'finance'] as PresetId[]).map((pid) => (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => handleLoadDemo(pid)}
                        className="underline decoration-[#D0D0CC] underline-offset-2 hover:text-[#111111]"
                      >
                        {t.demos[pid].label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col bg-[#FBFBFA]/50">
                <div className="flex h-11 items-center justify-between gap-2 border-b border-[#EAEAEA] bg-[#FBFBFA] px-4">
                  <span className="truncate text-[12px] font-semibold text-[#111111]">
                    {t.outputHeader}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {maskResult.totalMatches > 0 && mode === 'placeholder' && (
                      <button
                        type="button"
                        onClick={handleJumpToRestoreDemo}
                        className="btn-secondary inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-2.5 py-1 text-[11.5px] font-medium"
                      >
                        <span>{t.sendToRestoreDemo}</span>
                        <ArrowRight size={12} weight="bold" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!maskResult.maskedText}
                      onClick={() => handleCopy(maskResult.maskedText, 'masked')}
                      className="btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1 text-[11.5px] font-medium disabled:opacity-40"
                    >
                      {copiedKey === 'masked' ? (
                        <>
                          <Check size={13} weight="bold" />
                          <span>{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} weight="bold" />
                          <span>{t.copyMasked}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="min-h-[340px] flex-1 p-4">
                  {maskResult.maskedText ? (
                    <HighlightedMaskView
                      text={maskResult.maskedText}
                      spans={maskResult.spans}
                      mode="masked"
                      categoryLabels={t.categories}
                    />
                  ) : (
                    <div className="flex h-full min-h-[310px] items-center justify-center text-center text-[13px] text-[#9B9A97]">
                      {t.outputEmpty}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EAEAEA] bg-[#FBFBFA] px-4 py-2 text-[11px]">
                  {Object.entries(maskResult.stats).length === 0 ? (
                    <span className="text-[#9B9A97]">
                      {locale === 'zh'
                        ? '支持快捷键直接粘贴文本，实时脱敏'
                        : 'Paste any snippet to sanitize in real time'}
                    </span>
                  ) : (
                    (Object.entries(maskResult.stats) as [EntityCategory, number][]).map(
                      ([cat, count]) => {
                        const theme = CATEGORY_PASTEL[cat];
                        return (
                          <span
                            key={cat}
                            style={{
                              backgroundColor: theme.bg,
                              color: theme.fg,
                              border: `1px solid ${theme.border}`,
                            }}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium"
                          >
                            <span>{t.categories[cat]}</span>
                            <span className="font-mono-code font-semibold">{count}</span>
                          </span>
                        );
                      }
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RESTORE AI REPLY */}
          {activeTab === 'restore' && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] bg-[#FBFBFA] px-5 py-3.5">
                <div>
                  <h2 className="text-[14px] font-semibold text-[#111111]">{t.restoreTitle}</h2>
                  <p className="mt-0.5 text-[12.5px] text-[#787774]">{t.restoreSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={handleSimulateAiReply}
                  className="btn-secondary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-[12px] font-medium"
                >
                  <ArrowCounterClockwise size={14} weight="bold" />
                  <span>{t.simulateAiBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 divide-y divide-[#EAEAEA] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <div className="flex flex-col">
                  <div className="flex h-11 items-center justify-between border-b border-[#EAEAEA] bg-[#FFFFFF] px-4 text-[12px] font-semibold text-[#111111]">
                    <span>{t.restoreInputLabel}</span>
                    {aiReplyText && (
                      <button
                        type="button"
                        onClick={() => setAiReplyText('')}
                        className="rounded p-1 text-[#787774] hover:text-[#9F2F2D]"
                        title={t.clearAll}
                      >
                        <Trash size={14} weight="bold" />
                      </button>
                    )}
                  </div>
                  <textarea
                    value={aiReplyText}
                    onChange={(e) => setAiReplyText(e.target.value)}
                    placeholder={t.restoreInputPlaceholder}
                    className="min-h-[320px] flex-1 resize-none bg-white p-4 font-mono-code text-[13px] leading-[1.7] text-[#2F3437] outline-none placeholder:font-sans placeholder:text-[#9B9A97]"
                  />
                </div>

                <div className="flex flex-col bg-[#FBFBFA]/50">
                  <div className="flex h-11 items-center justify-between border-b border-[#EAEAEA] bg-[#FFFFFF] px-4">
                    <span className="text-[12px] font-semibold text-[#111111]">
                      {t.restoreOutputLabel}
                    </span>
                    <button
                      type="button"
                      disabled={!restoreResult.restoredText}
                      onClick={() => handleCopy(restoreResult.restoredText, 'restored')}
                      className="btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1 text-[11.5px] font-medium disabled:opacity-40"
                    >
                      {copiedKey === 'restored' ? (
                        <>
                          <Check size={13} weight="bold" />
                          <span>{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} weight="bold" />
                          <span>{t.copyRestored}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="min-h-[320px] flex-1 p-4">
                    {restoreResult.restoredText ? (
                      <HighlightedRestoreView
                        text={restoreResult.restoredText}
                        spans={restoreResult.spans}
                        categoryLabels={t.categories}
                      />
                    ) : (
                      <div className="flex h-full min-h-[280px] items-center justify-center text-center text-[13px] text-[#9B9A97]">
                        {t.restoreOutputEmpty}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-[#EAEAEA] bg-[#FBFBFA] px-4 py-2.5 text-[12px]">
                    {restoreResult.restoredCount > 0 ? (
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#346538]">
                        <Check size={14} weight="bold" />
                        {t.restoredCountBadge(
                          restoreResult.restoredCount,
                          restoreResult.uniqueTokensRestored
                        )}
                      </span>
                    ) : (
                      <span className="text-[#9B9A97]">
                        {locale === 'zh'
                          ? '还原依据下方「本地映射保险箱」实时计算'
                          : 'Resolves placeholders using the Local Session Vault below'}
                      </span>
                    )}

                    {restoreResult.unmatchedTokens.length > 0 && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-[#8A5A00]">
                        <WarningCircle size={14} weight="bold" />
                        <span>{t.unmatchedWarning(restoreResult.unmatchedTokens)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LOCAL FILES */}
          {activeTab === 'files' && (
            <div className="p-5 sm:p-6">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111111]">{t.filesTitle}</h2>
                <p className="mt-1 text-[13px] text-[#787774]">{t.filesSubtitle}</p>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) processLocalFile(f);
                }}
                className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#D0D0CC] bg-[#FBFBFA] px-6 py-10 text-center transition-colors hover:border-[#111111] hover:bg-[#F7F6F3]"
              >
                <FileArrowUp size={28} weight="bold" className="text-[#111111]" />
                <div className="mt-3 text-[14px] font-medium text-[#111111]">
                  {t.dropzoneTitle}
                </div>
                <div className="mt-1 text-[12px] text-[#787774]">{t.dropzoneHint}</div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,.csv,.json,.log,.env,.yaml,.yml,.xml,.sql,.ts,.js,.py"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) processLocalFile(f);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>

              {fileState && (
                <div className="mt-5 overflow-hidden rounded-lg border border-[#EAEAEA]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] bg-[#F7F6F3] px-4 py-3">
                    <div className="text-[13px] font-medium text-[#111111]">
                      {t.fileProcessedStats(
                        fileState.name,
                        fileState.totalMatches,
                        fileState.totalLines
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadMaskedFile}
                      className="btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12.5px] font-medium"
                    >
                      <DownloadSimple size={14} weight="bold" />
                      <span>{t.downloadMaskedFile}</span>
                    </button>
                  </div>

                  <pre className="max-h-80 overflow-auto bg-white p-4 font-mono-code text-[12px] leading-relaxed text-[#2F3437]">
                    {fileState.maskedContent}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Local Session Mapping Vault */}
        <VaultPanel
          t={t}
          mappings={activeMappings}
          placeholderStyle={placeholderStyle}
          onImportMappings={(entries) => setBaseMappings(entries)}
          onClearMappings={() => {
            setBaseMappings([]);
            setSourceText('');
            setAiReplyText('');
            setFileState(null);
          }}
        />
      </main>

      {/* Architecture, CLI + MCP Setup, FAQ & Footer */}
      <DeveloperSections t={t} />

      <TrustModal open={trustModalOpen} onClose={() => setTrustModalOpen(false)} t={t} />
    </div>
  );
}

export default App;
