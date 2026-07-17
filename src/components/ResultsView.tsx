import type { ReactNode } from 'react';
import type { Finding } from '@/detectors';

const CATEGORY_MARK = {
  indian: 'bg-orange-200 dark:bg-orange-900/60',
  universal: 'bg-sky-200 dark:bg-sky-900/60',
} as const;

export function ResultsView({ text, findings }: { text: string; findings: Finding[] }) {
  if (findings.length === 0) return null;
  const parts: ReactNode[] = [];
  let cursor = 0;
  findings.forEach((f, i) => {
    if (f.start > cursor) parts.push(text.slice(cursor, f.start));
    parts.push(
      <mark
        key={i}
        title={`${f.label} (${f.confidence})`}
        className={`${CATEGORY_MARK[f.category]} rounded px-0.5`}
      >
        {text.slice(f.start, f.end)}
      </mark>,
    );
    cursor = f.end;
  });
  parts.push(text.slice(cursor));
  return (
    <section>
      <h2 className="text-sm font-semibold mb-2">Detected in your text</h2>
      <pre className="whitespace-pre-wrap rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm font-mono">
        {parts}
      </pre>
    </section>
  );
}
