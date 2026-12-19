import React, { useRef, useState } from 'react';
import {
  DownloadSimple,
  Eye,
  EyeSlash,
  Trash,
  UploadSimple,
  Vault,
} from '@phosphor-icons/react';
import type { MappingEntry, PlaceholderStyle, VaultBundle } from '../core/types.js';
import type { TranslationPack } from '../i18n/translations.ts';
import { CATEGORY_PASTEL } from './categoryTheme.ts';

interface VaultPanelProps {
  t: TranslationPack;
  mappings: MappingEntry[];
  placeholderStyle: PlaceholderStyle;
  onImportMappings: (entries: MappingEntry[]) => void;
  onClearMappings: () => void;
}

export const VaultPanel: React.FC<VaultPanelProps> = ({
  t,
  mappings,
  placeholderStyle,
  onImportMappings,
  onClearMappings,
}) => {
  const [revealOriginal, setRevealOriginal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const bundle: VaultBundle = {
      version: 1,
      updatedAt: new Date().toISOString(),
      placeholderStyle,
      mappings,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maskvault-session-${new Date().toISOString().slice(0, 10)}.vault.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as VaultBundle;
        if (parsed && Array.isArray(parsed.mappings)) {
          onImportMappings(parsed.mappings);
        }
      } catch {
        // Ignore malformed JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <section className="surface-card mt-6 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] bg-[#FBFBFA] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Vault size={18} weight="bold" className="text-[#111111]" />
          <h2 className="text-[13.5px] font-semibold text-[#111111]">{t.vaultTitle}</h2>
          <span className="rounded-full border border-[#EAEAEA] bg-[#F7F6F3] px-2.5 py-0.5 font-mono-code text-[11px] font-medium text-[#555452]">
            {mappings.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRevealOriginal((v) => !v)}
            className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium"
          >
            {revealOriginal ? <EyeSlash size={14} weight="bold" /> : <Eye size={14} weight="bold" />}
            {revealOriginal ? t.vaultHide : t.vaultReveal}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium"
          >
            <UploadSimple size={14} weight="bold" />
            {t.vaultImportJson}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExport}
            disabled={mappings.length === 0}
            className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium disabled:opacity-45"
          >
            <DownloadSimple size={14} weight="bold" />
            {t.vaultExportJson}
          </button>

          <button
            type="button"
            onClick={onClearMappings}
            disabled={mappings.length === 0}
            className="btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium text-[#9F2F2D] disabled:opacity-45"
          >
            <Trash size={14} weight="bold" />
            {t.vaultReset}
          </button>
        </div>
      </div>

      {mappings.length === 0 ? (
        <div className="px-5 py-8 text-center text-[13px] text-[#787774]">{t.vaultEmpty}</div>
      ) : (
        <div className="max-h-64 overflow-auto">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead className="sticky top-0 bg-[#F7F6F3] text-[11px] uppercase tracking-wider text-[#787774]">
              <tr className="border-b border-[#EAEAEA]">
                <th className="px-5 py-2.5 font-medium">{t.colPlaceholder}</th>
                <th className="px-5 py-2.5 font-medium">{t.colOriginal}</th>
                <th className="px-5 py-2.5 font-medium">{t.colCategory}</th>
                <th className="px-5 py-2.5 text-right font-medium">{t.colHits}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA]">
              {mappings.map((m) => {
                const theme = CATEGORY_PASTEL[m.category];
                return (
                  <tr key={`${m.token}-${m.original}`} className="hover:bg-[#FBFBFA]">
                    <td className="px-5 py-2.5">
                      <span
                        style={{
                          backgroundColor: theme.bg,
                          color: theme.fg,
                          border: `1px solid ${theme.border}`,
                        }}
                        className="inline-block rounded px-1.5 py-0.5 font-mono-code text-[12px] font-medium"
                      >
                        {m.token}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-5 py-2.5 font-mono-code text-[#2F3437]">
                      <span
                        className={
                          revealOriginal
                            ? 'select-all'
                            : 'select-none blur-[4px] transition-all hover:blur-none'
                        }
                      >
                        {m.original}
                      </span>
                    </td>
                    <td className="px-5 py-2.5 text-[#787774]">{t.categories[m.category]}</td>
                    <td className="px-5 py-2.5 text-right font-mono-code text-[#555452]">
                      {m.count}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
