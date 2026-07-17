import { useState } from 'react';
import type { MaskStyle } from '@/detectors/mask';

export function OutputPanel({
  output,
  style,
  onStyle,
}: {
  output: string;
  style: MaskStyle;
  onStyle: (s: MaskStyle) => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable — select the text so the user can Ctrl+C.
      const pre = document.getElementById('pg-output');
      if (pre) {
        const range = document.createRange();
        range.selectNodeContents(pre);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Sanitized output</h2>
        <div className="flex items-center gap-2">
          <select
            value={style}
            onChange={(e) => onStyle(e.target.value as MaskStyle)}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 text-xs"
            aria-label="Masking style"
          >
            <option value="label">Label mask — [TYPE REDACTED]</option>
            <option value="partial">Partial mask — keep last 4 digits</option>
          </select>
          <button
            onClick={copy}
            className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            {copied ? 'Copied ✓' : 'Copy'}
          </button>
        </div>
      </div>
      <pre
        id="pg-output"
        className="whitespace-pre-wrap rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm font-mono"
      >
        {output}
      </pre>
    </section>
  );
}
