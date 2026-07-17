import type { Finding } from '@/detectors';

export function FindingsList({
  findings,
  active,
  onToggle,
  onAll,
  onNone,
}: {
  findings: Finding[];
  active: boolean[];
  onToggle: (i: number) => void;
  onAll: () => void;
  onNone: () => void;
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">
          Findings ({findings.length})
        </h2>
        <div className="flex gap-2 text-xs">
          <button onClick={onAll} className="underline hover:no-underline">Redact all</button>
          <button onClick={onNone} className="underline hover:no-underline">Clear all</button>
        </div>
      </div>
      <ul className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
        {findings.map((f, i) => (
          <li
            key={i}
            className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-sm"
          >
            <input
              type="checkbox"
              checked={active[i]}
              onChange={() => onToggle(i)}
              className="accent-indigo-600"
              aria-label={`Redact ${f.label}`}
            />
            <span className="font-mono truncate flex-1">{f.text}</span>
            <span className="text-xs rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 whitespace-nowrap">
              {f.label}
            </span>
            <span
              className={`text-xs rounded-full px-2 py-0.5 whitespace-nowrap ${
                f.confidence === 'validated'
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                  : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
              }`}
            >
              {f.confidence === 'validated' ? '✓ validated' : 'pattern'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
