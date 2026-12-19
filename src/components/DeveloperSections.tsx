import React, { useState } from 'react';
import {
  Check,
  Copy,
  Minus,
  PlugsConnected,
  Plus,
  TerminalWindow,
} from '@phosphor-icons/react';
import type { TranslationPack } from '../i18n/translations.ts';

const CLI_SNIPPET = `# 1. Sanitize logs via stdin/stdout & persist local vault
cat prod.log | npx maskvault mask --vault ./session.vault.json

# 2. Restore AI reply using the local vault
npx maskvault restore ai-reply.md --vault ./session.vault.json --out final.md

# 3. Audit a codebase for leaked keys / PII in CI or pre-commit
npx maskvault scan ./src --preset developer --fail-on-hit`;

const MCP_CONFIG_SNIPPET = `{
  "mcpServers": {
    "maskvault": {
      "command": "npx",
      "args": [
        "-y",
        "maskvault",
        "mcp",
        "--root",
        ".",
        "--vault",
        "./.maskvault.vault.json"
      ]
    }
  }
}`;

interface DeveloperSectionsProps {
  t: TranslationPack;
}

export const DeveloperSections: React.FC<DeveloperSectionsProps> = ({ t }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copiedBlock, setCopiedBlock] = useState<'cli' | 'mcp' | null>(null);

  const copySnippet = async (text: string, key: 'cli' | 'mcp') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBlock(key);
      setTimeout(() => setCopiedBlock(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Three-Surface Architecture Bento */}
      <section className="border-t border-[#EAEAEA] py-20">
        <div className="max-w-2xl">
          <div className="font-mono-code text-[11px] uppercase tracking-[0.12em] text-[#787774]">
            {t.archEyebrow}
          </div>
          <h2 className="font-editorial mt-2 text-[28px] font-medium text-[#111111] sm:text-[34px]">
            {t.archTitle}
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {t.archCards.map((card) => (
            <div
              key={card.badge}
              className="surface-card p-6 transition-shadow duration-200 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
            >
              <span className="inline-block rounded-full border border-[#EAEAEA] bg-[#F7F6F3] px-2.5 py-0.5 font-mono-code text-[11px] font-medium tracking-wider text-[#555452]">
                {card.badge}
              </span>
              <h3 className="mt-4 text-[15.5px] font-semibold text-[#111111]">{card.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-[#555452]">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CLI + MCP Server Quickstart Section */}
      <section id="cli-mcp" className="border-t border-[#EAEAEA] py-20">
        <div className="max-w-2xl">
          <div className="font-mono-code text-[11px] uppercase tracking-[0.12em] text-[#787774]">
            {t.devEyebrow}
          </div>
          <h2 className="font-editorial mt-2 text-[28px] font-medium text-[#111111] sm:text-[34px]">
            {t.devTitle}
          </h2>
          <p className="mt-2.5 text-[14.5px] text-[#555452]">{t.devSubtitle}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* CLI Card */}
          <div className="surface-card flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#E1F3FE] text-[#1F6C9F]">
                    <TerminalWindow size={18} weight="bold" />
                  </span>
                  <h3 className="text-[15.5px] font-semibold text-[#111111]">{t.cliCardTitle}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => copySnippet(CLI_SNIPPET, 'cli')}
                  className="btn-secondary inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium"
                >
                  {copiedBlock === 'cli' ? (
                    <>
                      <Check size={13} weight="bold" />
                      <span>{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} weight="bold" />
                      <span>{t.copyBtn}</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2.5 text-[13px] text-[#555452]">{t.cliCardDesc}</p>
              <pre className="mt-4 overflow-x-auto rounded-lg border border-[#EAEAEA] bg-[#F7F6F3] p-4 font-mono-code text-[11.2px] leading-[1.65] text-[#2F3437]">
                {CLI_SNIPPET}
              </pre>
            </div>
          </div>

          {/* MCP Card */}
          <div className="surface-card flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#EDF3EC] text-[#346538]">
                    <PlugsConnected size={18} weight="bold" />
                  </span>
                  <h3 className="text-[15.5px] font-semibold text-[#111111]">{t.mcpCardTitle}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => copySnippet(MCP_CONFIG_SNIPPET, 'mcp')}
                  className="btn-secondary inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium"
                >
                  {copiedBlock === 'mcp' ? (
                    <>
                      <Check size={13} weight="bold" />
                      <span>{t.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} weight="bold" />
                      <span>{t.copyBtn}</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-2.5 text-[13px] text-[#555452]">{t.mcpCardDesc}</p>
              <pre className="mt-4 overflow-x-auto rounded-lg border border-[#EAEAEA] bg-[#F7F6F3] p-4 font-mono-code text-[12px] leading-[1.6] text-[#2F3437]">
                {MCP_CONFIG_SNIPPET}
              </pre>
            </div>
          </div>
        </div>

        {/* MCP Tool Directory Table */}
        <div className="surface-card mt-5 overflow-hidden">
          <div className="border-b border-[#EAEAEA] bg-[#FBFBFA] px-5 py-3 text-[12.5px] font-semibold text-[#111111]">
            {t.mcpToolsLabel}
          </div>
          <div className="divide-y divide-[#EAEAEA]">
            {t.mcpTools.map((tool) => (
              <div
                key={tool.name}
                className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:gap-5"
              >
                <code className="w-56 shrink-0 font-mono-code text-[12.5px] font-semibold text-[#1F6C9F]">
                  {tool.name}
                </code>
                <span className="text-[13px] text-[#555452]">{tool.desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial FAQ Accordion */}
      <section className="border-t border-[#EAEAEA] py-20">
        <h2 className="font-editorial text-[28px] font-medium text-[#111111] sm:text-[32px]">
          {t.faqTitle}
        </h2>

        <div className="mt-8 border-t border-[#EAEAEA]">
          {t.faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="border-b border-[#EAEAEA]">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="text-[15px] font-medium text-[#111111]">{item.q}</span>
                  <span className="shrink-0 text-[#787774]">
                    {isOpen ? <Minus size={16} weight="bold" /> : <Plus size={16} weight="bold" />}
                  </span>
                </button>
                {isOpen && (
                  <p className="pb-5 pr-8 text-[14px] leading-relaxed text-[#555452]">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-[#EAEAEA] py-10 text-center text-[12.5px] text-[#787774]">
        <p>{t.footerNote}</p>
      </footer>
    </div>
  );
};
