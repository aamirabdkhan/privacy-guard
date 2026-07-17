export function Header({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            🛡️ PrivacyGuard
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Everything runs in your browser — nothing is uploaded, ever.
          </p>
        </div>
        <button
          onClick={onToggleTheme}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
          aria-label="Toggle theme"
        >
          {dark ? '☀️ Light' : '🌙 Dark'}
        </button>
      </div>
    </header>
  );
}
