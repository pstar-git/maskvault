import React from 'react';
import type { EntityCategory, MaskSpan, RestoreSpan } from '../core/types.js';
import { CATEGORY_PASTEL } from './categoryTheme.ts';

interface HighlightedSourceProps {
  text: string;
  spans: MaskSpan[];
  mode: 'source' | 'masked';
  categoryLabels: Record<EntityCategory, string>;
}

export const HighlightedMaskView: React.FC<HighlightedSourceProps> = ({
  text,
  spans,
  mode,
  categoryLabels,
}) => {
  if (!text) return null;

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    const start = mode === 'source' ? s.start : s.maskedStart;
    const end = mode === 'source' ? s.end : s.maskedEnd;

    if (start > cursor) {
      nodes.push(<React.Fragment key={`t-${i}`}>{text.slice(cursor, start)}</React.Fragment>);
    }

    const theme = CATEGORY_PASTEL[s.category];
    const content = text.slice(start, end);
    const title =
      mode === 'source'
        ? `${categoryLabels[s.category]} -> ${s.replacement}`
        : `${categoryLabels[s.category]}`;

    nodes.push(
      <mark
        key={`m-${i}`}
        title={title}
        style={{
          backgroundColor: theme.bg,
          color: theme.fg,
          border: `1px solid ${theme.border}`,
        }}
        className="rounded px-1 py-0.5 font-mono-code text-[0.92em] font-medium"
      >
        {content}
      </mark>
    );

    cursor = end;
  }

  if (cursor < text.length) {
    nodes.push(<React.Fragment key="t-end">{text.slice(cursor)}</React.Fragment>);
  }

  return (
    <div className="whitespace-pre-wrap break-words font-mono-code text-[13px] leading-[1.7] text-[#2F3437]">
      {nodes}
    </div>
  );
};

interface HighlightedRestoreProps {
  text: string;
  spans: RestoreSpan[];
  categoryLabels: Record<EntityCategory, string>;
}

export const HighlightedRestoreView: React.FC<HighlightedRestoreProps> = ({
  text,
  spans,
  categoryLabels,
}) => {
  if (!text) return null;

  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    if (s.start > cursor) {
      nodes.push(<React.Fragment key={`rt-${i}`}>{text.slice(cursor, s.start)}</React.Fragment>);
    }

    const theme = CATEGORY_PASTEL[s.category];
    nodes.push(
      <mark
        key={`rm-${i}`}
        title={`${s.token} (${categoryLabels[s.category]})`}
        style={{
          backgroundColor: theme.bg,
          color: theme.fg,
          border: `1px solid ${theme.border}`,
        }}
        className="rounded px-1 py-0.5 font-medium"
      >
        {text.slice(s.start, s.end)}
      </mark>
    );

    cursor = s.end;
  }

  if (cursor < text.length) {
    nodes.push(<React.Fragment key="rt-end">{text.slice(cursor)}</React.Fragment>);
  }

  return (
    <div className="whitespace-pre-wrap break-words text-[13.5px] leading-[1.75] text-[#2F3437]">
      {nodes}
    </div>
  );
};
