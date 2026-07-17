export function TextInput({
  value,
  onChange,
  onScan,
  onSample,
}: {
  value: string;
  onChange: (v: string) => void;
  onScan: () => void;
  onSample: () => void;
}) {
  const tooBig = value.length > 100_000;
  return (
    <section className="space-y-2">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Paste any text here — an email, a document, a chat log…"
        className="w-full h-56 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-sm font-mono resize-y focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
      {tooBig && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Large input — the scan may take a moment.
        </p>
      )}
      <div className="flex gap-2">
        <button
          onClick={onScan}
          disabled={value.trim().length === 0}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Scan for personal data
        </button>
        <button
          onClick={onSample}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Try sample text
        </button>
      </div>
    </section>
  );
}
