import React from 'react';
import { ShieldCheck, X } from '@phosphor-icons/react';
import type { TranslationPack } from '../i18n/translations.ts';

interface TrustModalProps {
  open: boolean;
  onClose: () => void;
  t: TranslationPack;
}

export const TrustModal: React.FC<TrustModalProps> = ({ open, onClose, t }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="surface-card fade-in-up w-full max-w-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#EDF3EC] text-[#346538]">
              <ShieldCheck size={18} weight="bold" />
            </span>
            <h3 className="text-[16px] font-semibold text-[#111111]">{t.trustModalTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#787774] hover:bg-[#F7F6F3] hover:text-[#111111]"
            aria-label="Close"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        <p className="mt-3 text-[13.5px] leading-relaxed text-[#555452]">{t.trustModalDesc}</p>

        <div className="mt-5 space-y-3">
          {t.trustChecks.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-[#EAEAEA] bg-[#FBFBFA] p-3.5"
            >
              <div className="text-[13px] font-semibold text-[#111111]">{item.title}</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#555452]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
