import { useMemo, useState } from 'react';
import { detectAll, type Finding } from '@/detectors';
import { sanitize, type MaskStyle } from '@/detectors/mask';
import { Header } from '@/components/Header';
import { TextInput } from '@/components/TextInput';
import { ResultsView } from '@/components/ResultsView';
import { FindingsList } from '@/components/FindingsList';
import { OutputPanel } from '@/components/OutputPanel';
import { SAMPLE_TEXT } from '@/sample';

export default function App() {
  const [text, setText] = useState('');
  const [scanned, setScanned] = useState<string | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [active, setActive] = useState<boolean[]>([]);
  const [style, setStyle] = useState<MaskStyle>('label');
  const [dark, setDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  function toggleTheme() {
    setDark((v) => {
      document.documentElement.classList.toggle('dark', !v);
      return !v;
    });
  }
  // Apply initial theme once.
  useMemo(() => document.documentElement.classList.toggle('dark', dark), []);

  function scan() {
    const f = detectAll(text);
    setScanned(text);
    setFindings(f);
    setActive(f.map(() => true));
  }

  const output = useMemo(() => {
    if (scanned === null) return '';
    return sanitize(scanned, findings.filter((_, i) => active[i]), style);
  }, [scanned, findings, active, style]);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Header dark={dark} onToggleTheme={toggleTheme} />
      <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
        <TextInput
          value={text}
          onChange={setText}
          onScan={scan}
          onSample={() => setText(SAMPLE_TEXT)}
        />
        {scanned !== null && findings.length === 0 && (
          <p className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 p-4 text-sm">
            ✅ No personal data detected. Looks clean!
          </p>
        )}
        {findings.length > 0 && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-6">
              <ResultsView text={scanned!} findings={findings} />
              <FindingsList
                findings={findings}
                active={active}
                onToggle={(i) =>
                  setActive((a) => a.map((v, j) => (j === i ? !v : v)))
                }
                onAll={() => setActive(findings.map(() => true))}
                onNone={() => setActive(findings.map(() => false))}
              />
            </div>
            <OutputPanel output={output} style={style} onStyle={setStyle} />
          </div>
        )}
      </main>
      <footer className="mx-auto max-w-6xl px-4 py-6 text-xs text-zinc-400 dark:text-zinc-600">
        Open source · Pattern + checksum based detection (Luhn, Verhoeff) ·
        Indian IDs & universal formats
      </footer>
    </div>
  );
}
