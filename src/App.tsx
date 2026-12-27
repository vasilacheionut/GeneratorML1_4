import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Info,
  RotateCcw,
  Eraser,
  Download,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DEFAULT_LINE_TEXTS,
  DEFAULT_QUOTA,
  DEFAULT_COLOR_FILTER,
  COLOR_META,
  LINE_META,
  LIMIT_OPTIONS,
  parseNums,
  binomial,
  getParityCode,
  getParityBallClass,
  isColorFilterActive,
  formatColorFilterLabel,
  countExactQuotaCombinations,
  getLineIndexForNumber,
  buildLotterySystem,
  summarizeMatches,
  runSelfCheck,
  type LineQuota,
  type ParityCode,
  type ColorFilter,
  type Ticket,
  type SelfCheckItem,
} from './lib/lotoEngine';
import { TicketList } from './components/TicketList';

interface StatusMessage {
  text: string;
  type: 'success' | 'error' | 'info';
}

const QUOTA_PRESETS: { label: string; quota: LineQuota }[] = [
  { label: '1-0-2-2', quota: [1, 0, 2, 2] },
  { label: '0-1-2-2', quota: [0, 1, 2, 2] },
  { label: '2-2-1-0', quota: [2, 2, 1, 0] },
  { label: '2-0-2-1', quota: [2, 0, 2, 1] },
  { label: '2-1-1-1', quota: [2, 1, 1, 1] },
  { label: '1-1-2-1', quota: [1, 1, 2, 1] },
  { label: '1-1-1-2', quota: [1, 1, 1, 2] },
];

export default function App() {
  const [lineTexts, setLineTexts] = useState<[string, string, string, string]>([
    ...DEFAULT_LINE_TEXTS,
  ] as [string, string, string, string]);
  const [quota, setQuota] = useState<LineQuota>([...DEFAULT_QUOTA] as LineQuota);
  const [colorFilter, setColorFilter] = useState<ColorFilter>({ ...DEFAULT_COLOR_FILTER });
  const [distinctColors, setDistinctColors] = useState<number | null>(null);
  const [fixedText, setFixedText] = useState('');
  const [euroText, setEuroText] = useState('');
  const [limit, setLimit] = useState(5000);

  // Marcajele albe (ball-drawn) reprezintă strict numerele reale din extragerea verificată
  const [drawnMainText, setDrawnMainText] = useState('');
  const [drawnEuroText, setDrawnEuroText] = useState('');

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [fullSystemCount, setFullSystemCount] = useState(0);
  const [schemaTotalCount, setSchemaTotalCount] = useState(0);
  const [poolCount, setPoolCount] = useState(0);
  const [activeDistLabel, setActiveDistLabel] = useState('');
  const [truncatedByLimit, setTruncatedByLimit] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);

  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [selfCheckResults, setSelfCheckResults] = useState<SelfCheckItem[] | null>(null);

  const parsedLines = useMemo(
    () =>
      lineTexts.map((raw) => parseNums(raw, 1, 50)) as [
        number[],
        number[],
        number[],
        number[],
      ],
    [lineTexts]
  );

  const fixedList = useMemo(() => parseNums(fixedText, 1, 50), [fixedText]);
  const fixedSet = useMemo(() => new Set(fixedList), [fixedList]);
  const drawnMainSet = useMemo(() => new Set(parseNums(drawnMainText, 1, 50)), [drawnMainText]);
  const drawnEuroSet = useMemo(() => new Set(parseNums(drawnEuroText, 1, 50)), [drawnEuroText]);

  const liveQuotaInfo = useMemo(
    () => countExactQuotaCombinations(parsedLines, fixedList, quota, colorFilter, distinctColors),
    [parsedLines, fixedList, quota, colorFilter, distinctColors]
  );

  const colorActive = useMemo(
    () => isColorFilterActive(colorFilter, distinctColors),
    [colorFilter, distinctColors]
  );
  const colorLabel = useMemo(
    () => formatColorFilterLabel(colorFilter, distinctColors),
    [colorFilter, distinctColors]
  );

  const halfSplitH1 = quota[0] + quota[1];
  const halfSplitH2 = quota[2] + quota[3];
  const quotaSum = halfSplitH1 + halfSplitH2;

  const summary = useMemo(
    () => summarizeMatches(tickets, drawnMainSet, drawnEuroSet),
    [tickets, drawnMainSet, drawnEuroSet]
  );

  const deducedPoolCount = useMemo(() => {
    const s = new Set<number>();
    parsedLines.forEach((l) => l.forEach((n) => s.add(n)));
    fixedSet.forEach((n) => s.add(n));
    return s.size;
  }, [parsedLines, fixedSet]);

  const showStatus = useCallback((text: string, type: StatusMessage['type']) => {
    setStatus({ text, type });
  }, []);

  const handleLineTextChange = (index: number, value: string) => {
    setLineTexts((prev) => {
      const next = [...prev] as [string, string, string, string];
      next[index] = value;
      return next;
    });
  };

  // Click pe orice bilă: sincronizează bidirecțional conturul alb (ball-drawn) cu câmpul de verificare
  const handleToggleDrawnBall = (num: number) => {
    const next = new Set(parseNums(drawnMainText, 1, 50));
    if (next.has(num)) {
      next.delete(num);
    } else {
      next.add(num);
    }
    const sorted = Array.from(next).sort((a, b) => a - b);
    setDrawnMainText(sorted.join(', '));
  };

  const runGenerateWithLimit = (overrideLimit?: number) => {
    try {
      const fixed = parseNums(fixedText, 1, 50);
      if (fixed.length > 5) {
        showStatus('Poți introduce maximum 5 numere fixe.', 'error');
        return;
      }
      const euro = parseNums(euroText, 1, 50);
      const nonEmptyLines = parsedLines.filter((l) => l.length > 0).length;
      if (nonEmptyLines === 0 && fixed.length < 5) {
        showStatus('Completează cel puțin o listă cu numere înainte de generare.', 'error');
        return;
      }

      const effectiveLimit = typeof overrideLimit === 'number' ? overrideLimit : limit;
      if (typeof overrideLimit === 'number') setLimit(overrideLimit);

      const result = buildLotterySystem({
        lines: parsedLines,
        fixed,
        euro,
        quota,
        limit: effectiveLimit,
        colorFilter,
        distinctColors,
      });

      const colorSuffix = isColorFilterActive(colorFilter, distinctColors)
        ? ` · Culori: ${formatColorFilterLabel(colorFilter, distinctColors)}`
        : '';

      setTickets(result.tickets);
      setFullSystemCount(result.fullSystemCount);
      setSchemaTotalCount(result.schemaTotalCount);
      setPoolCount(result.poolCount);
      setActiveDistLabel(`L1=${quota[0]}, L2=${quota[1]}, L3=${quota[2]}, L4=${quota[3]}${colorSuffix}`);
      setTruncatedByLimit(result.truncatedByLimit);
      setHasGenerated(true);

      if (result.warnings.length > 0 && result.tickets.length === 0) {
        showStatus(result.warnings.join(' '), 'error');
      } else if (result.warnings.length > 0) {
        showStatus(
          `S-au generat ${result.tickets.length.toLocaleString('ro-RO')} variante. ${result.warnings.join(' ')}`,
          'info'
        );
      } else {
        showStatus(
          `S-au generat ${result.tickets.length.toLocaleString('ro-RO')} variante exacte (acoperire 100% pe cota L1=${quota[0]}, L2=${quota[1]}, L3=${quota[2]}, L4=${quota[3]}${colorSuffix}).`,
          'success'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showStatus(`Eroare neașteptată la generare: ${msg}`, 'error');
    }
  };

  const handleGenerate = () => runGenerateWithLimit();

  const handleCopyQuotaFromMarks = () => {
    const nums = parseNums(drawnMainText, 1, 50);
    if (nums.length !== 5) {
      showStatus('Marchează exact 5 numere albe pentru a prelua cota automat.', 'info');
      return;
    }
    const q: LineQuota = [0, 0, 0, 0];
    for (const n of nums) {
      q[getLineIndexForNumber(n, parsedLines)]++;
    }
    setQuota(q);
    showStatus(`Cotă preluată din marcaje: L1=${q[0]}, L2=${q[1]}, L3=${q[2]}, L4=${q[3]}.`, 'success');
  };

  const handleQuotaChange = (lineIdx: number, val: number) => {
    const clamped = Math.max(0, Math.min(5, Math.floor(val || 0)));
    setQuota((prev) => {
      const next = [...prev] as LineQuota;
      next[lineIdx] = clamped;
      return next;
    });
  };

  const handleApplyPreset = (presetQuota: LineQuota) => {
    setQuota([...presetQuota] as LineQuota);
  };

  const handleColorFilterChange = (code: ParityCode, rawVal: string) => {
    setColorFilter((prev) => ({
      ...prev,
      [code]: rawVal === 'any' ? null : Math.max(0, Math.min(5, Number(rawVal))),
    }));
  };

  const handleCopyColorsFromMarks = () => {
    const nums = parseNums(drawnMainText, 1, 50);
    if (nums.length !== 5) {
      showStatus('Marchează exact 5 numere albe pentru a prelua culorile automat.', 'info');
      return;
    }
    const next: ColorFilter = { PP: 0, PI: 0, IP: 0, II: 0 };
    for (const n of nums) {
      const code = getParityCode(n);
      next[code] = (next[code] ?? 0) + 1;
    }
    const present = Object.values(next).filter((v) => (v ?? 0) > 0).length;
    setColorFilter(next);
    setDistinctColors(null);
    showStatus(
      `Culori preluate din marcaje: ${formatColorFilterLabel(next)} (${present}/4 culori distincte).`,
      'success'
    );
  };

  const handleResetColorFilter = () => {
    setColorFilter({ ...DEFAULT_COLOR_FILTER });
    setDistinctColors(null);
    showStatus('Filtrul de culori a fost resetat (Orice pentru toate cele 4 culori).', 'info');
  };

  const handleClearMarks = () => {
    setDrawnMainText('');
    setDrawnEuroText('');
    showStatus('Marcajele albe și câmpurile de verificare au fost curățate.', 'info');
  };

  const handleResetDefaults = () => {
    setLineTexts([...DEFAULT_LINE_TEXTS] as [string, string, string, string]);
    setFixedText('');
    setEuroText('');
    setQuota([...DEFAULT_QUOTA] as LineQuota);
    setColorFilter({ ...DEFAULT_COLOR_FILTER });
    setDistinctColors(null);
    showStatus('Cele 4 liste (1–50), cota 1-0-2-2 și filtrul de culori au fost resetate.', 'info');
  };

  const handleRunCheck = () => {
    const mainNums = parseNums(drawnMainText, 1, 50);
    const euroNums = parseNums(drawnEuroText, 1, 50);
    // Normalizăm textul pentru sincronizare curată
    setDrawnMainText(mainNums.join(', '));
    setDrawnEuroText(euroNums.join(', '));

    if (!tickets.length) {
      showStatus('Generează mai întâi variantele, apoi apasă Verifică.', 'info');
      return;
    }
    if (mainNums.length === 0) {
      showStatus('Introdu numerele extrase sau dă click pe bilele din cele 4 liste.', 'info');
      return;
    }
    showStatus(
      `Verificare completă pentru (${mainNums.join(', ')}): 5/5 = ${summary[5]}, 4/5 = ${summary[4]}, 3/5 = ${summary[3]}, 2/5 = ${summary[2]}.`,
      'success'
    );
  };

  const handleRunSelfCheck = () => {
    const checks = runSelfCheck();
    setSelfCheckResults(checks);
    const passed = checks.filter((c) => c.passed).length;
    console.info('[Generator Loto Self-Check]', checks);
    showStatus(
      `Verificare internă finalizată: ${passed}/${checks.length} teste trecute.`,
      passed === checks.length ? 'success' : 'error'
    );
  };

  const handleDownloadStandaloneHtml = async () => {
    try {
      const response = await fetch('/generator_5din5_redus.html');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const htmlContent = await response.text();
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'generator_5din5_redus.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showStatus('Fișierul autonom generator_5din5_redus.html a fost descărcat.', 'success');
    } catch {
      showStatus('Nu s-a putut descărca fișierul generator_5din5_redus.html.', 'error');
    }
  };

  // Execută silent o verificare rapidă în consolă la pornire
  useEffect(() => {
    const checks = runSelfCheck();
    const failed = checks.filter((c) => !c.passed);
    if (failed.length > 0) {
      console.error('[Generator Loto Self-Check FAILED]', failed);
    } else {
      console.info(`[Generator Loto Self-Check] Toate ${checks.length} testele sunt OK.`);
    }
  }, []);

  const savingsPercent =
    fullSystemCount > 0 ? Math.max(0, (1 - tickets.length / fullSystemCount) * 100).toFixed(2) : '0.00';

  const drawnSorted = useMemo(() => Array.from(drawnMainSet).sort((a, b) => a - b), [drawnMainSet]);

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      {/* Top Bar — 3 zone strict, un singur rând */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0B1120]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Generator Loto 5/50
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a href="#liste" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Cele 4 Liste
            </a>
            <a href="#configurare" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Configurare
            </a>
            <a href="#verificare" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Verificare
            </a>
            <a href="#selfcheck" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Self-Check
            </a>
          </nav>

          <button
            type="button"
            onClick={handleDownloadStandaloneHtml}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-white text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Descarcă HTML
          </button>
        </div>
      </header>

      <main id="top" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Titlu și legendă compactă */}
        <section className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl">
              <h1
                className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Generator și verificator Loto pe 4 liste
              </h1>
              <p className="text-sm sm:text-base text-slate-400 mt-2 leading-relaxed">
                Pool-ul de numere principale este dedus automat din cele 4 liste editabile (1–25 și 26–50, par/impar).
                Click pe bile pentru a marca cu contur alb numerele reale ieșite în extragerea verificată.
              </p>
            </div>

            {/* Legendă culori PP / PI / IP / II (curat, fără pastile) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300 lg:pb-1">
              <span className="text-slate-400 font-medium">Culori zeci / unități:</span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-3 h-3 rounded-full bg-[#1d4ed8]" aria-hidden="true" />
                PP Bleumarin
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-3 h-3 rounded-full bg-[#059669]" aria-hidden="true" />
                PI Verde
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-3 h-3 rounded-full bg-[#7c3aed]" aria-hidden="true" />
                IP Violet
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-3 h-3 rounded-full bg-[#dc2626]" aria-hidden="true" />
                II Roșu
              </span>
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="w-3 h-3 rounded-full bg-slate-700 outline outline-2 outline-white outline-offset-1"
                  aria-hidden="true"
                />
                Extras (verificat)
              </span>
            </div>
          </div>
        </section>

        {/* Mesaj status */}
        {status && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
              status.type === 'error'
                ? 'bg-red-950/50 border-red-500/40 text-red-200'
                : status.type === 'success'
                  ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                  : 'bg-sky-950/40 border-sky-500/40 text-sky-200'
            }`}
          >
            {status.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : status.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{status.text}</span>
          </div>
        )}

        {/* 1. Structura celor 4 liste — 2 coloane, fiecare cu 2 linii */}
        <section id="liste" className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {(['1–25', '26–50'] as const).map((halfLabel, colIdx) => {
            const firstIdx = colIdx * 2;
            const secondIdx = colIdx * 2 + 1;
            const totalInCol = parsedLines[firstIdx].length + parsedLines[secondIdx].length;
            const colIndices = [firstIdx, secondIdx];

            return (
              <div
                key={halfLabel}
                className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6 flex flex-col justify-between gap-6"
              >
                <div className="flex items-baseline justify-between border-b border-slate-800 pb-3">
                  <h2 className="text-base font-bold text-white">
                    Jumătatea {halfLabel}
                  </h2>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {totalInCol} bile · {parsedLines[firstIdx].length}P / {parsedLines[secondIdx].length}I
                  </span>
                </div>

                {colIndices.map((lineIdx, subIdx) => {
                  const meta = LINE_META[lineIdx];
                  const nums = parsedLines[lineIdx];
                  const drawnInLine = nums.filter((n) => drawnMainSet.has(n)).length;

                  return (
                    <div
                      key={meta.index}
                      className={subIdx === 1 ? 'pt-5 border-t border-slate-800/80 space-y-3' : 'space-y-3'}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <label
                            htmlFor={`line-input-${lineIdx}`}
                            className="text-sm font-semibold text-slate-100"
                          >
                            {meta.label}
                          </label>
                          <span className="text-xs text-slate-400 ml-2 tabular-nums">
                            ({nums.length} {nums.length === 1 ? 'bilă' : 'bile'})
                          </span>
                        </div>
                        {drawnInLine > 0 && (
                          <span className="font-mono text-xs text-white tabular-nums">
                            {drawnInLine} marcate alb
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 min-h-[42px]">
                        {nums.length === 0 ? (
                          <span className="text-xs text-slate-500 py-2">
                            Linie goală — introdu numere separate prin virgulă sau spațiu.
                          </span>
                        ) : (
                          nums.map((n) => {
                            const isDrawn = drawnMainSet.has(n);
                            const isFixed = fixedSet.has(n);
                            const pCode = getParityCode(n);
                            const isColorExcluded = colorFilter[pCode] === 0 && !isFixed;
                            return (
                              <button
                                key={n}
                                type="button"
                                onClick={() => handleToggleDrawnBall(n)}
                                aria-pressed={isDrawn}
                                title={
                                  isColorExcluded
                                    ? `Numărul ${n} (${pCode}) este exclus de filtrul de culori (${pCode}=0). Click pentru marcaj extragere.`
                                    : isDrawn
                                      ? `Numărul ${n} este marcat ca extras. Click pentru demarcare.`
                                      : `Click pentru a marca ${n} ca număr extras (contur alb).`
                                }
                                className={`ball-btn ${getParityBallClass(n)} ${isDrawn ? 'ball-drawn' : ''} ${
                                  isFixed ? 'ball-fixed' : ''
                                } ${isColorExcluded ? 'ball-color-excluded' : ''}`}
                              >
                                {n}
                              </button>
                            );
                          })
                        )}
                      </div>

                      <textarea
                        id={`line-input-${lineIdx}`}
                        rows={2}
                        value={lineTexts[lineIdx]}
                        onChange={(e) => handleLineTextChange(lineIdx, e.target.value)}
                        aria-label={`Editare numere pentru ${meta.label}`}
                        className="w-full rounded-xl border border-slate-700/80 bg-[#0B1120] px-3.5 py-2.5 font-mono text-xs text-slate-200 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </section>

        {/* 2. Configurare reguli & generare */}
        <section
          id="configurare"
          className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-800 pb-3">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-white">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" aria-hidden="true" />
              Cotă exactă pe cele 4 linii și generare
            </h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">
              Pool dedus automat: {deducedPoolCount} numere distincte
            </span>
          </div>

          {/* Presetări rapide + Preia din marcajele albe */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400 mr-1">Presetări rapide:</span>
              {QUOTA_PRESETS.map((preset) => {
                const isActive = preset.quota.join('-') === quota.join('-');
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleApplyPreset(preset.quota)}
                    className={`px-2.5 py-1.5 font-mono text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : 'bg-[#0B1120] border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            {drawnSorted.length === 5 && (
              <button
                type="button"
                onClick={handleCopyQuotaFromMarks}
                className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                Preia cota din cele 5 marcaje albe
              </button>
            )}
          </div>

          {/* Cele 4 cote exacte — poziționate identic cu cele 2 jumătăți */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(['1–25', '26–50'] as const).map((halfLabel, colIdx) => {
                const colIndices = [colIdx * 2, colIdx * 2 + 1];
                const halfCount = colIdx === 0 ? halfSplitH1 : halfSplitH2;
                return (
                  <div
                    key={halfLabel}
                    className="rounded-xl border border-slate-800 bg-[#111827]/70 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-baseline justify-between border-b border-slate-800 pb-2">
                      <span className="text-xs font-bold text-white">Jumătatea {halfLabel}</span>
                      <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                        {halfCount} din 5
                      </span>
                    </div>

                    {colIndices.map((idx) => {
                      const meta = LINE_META[idx];
                      const q = quota[idx];
                      const avail = liveQuotaInfo.poolCounts[idx];
                      const rem = liveQuotaInfo.remainingQuota[idx];
                      return (
                        <div
                          key={meta.index}
                          className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                            q > 0
                              ? 'border-emerald-500/40 bg-emerald-950/20'
                              : 'border-slate-800 bg-[#0B1120]/80'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-200 truncate">
                              {meta.shortLabel}
                            </div>
                            <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                              C({avail},{rem}) = {binomial(avail, rem)}
                            </div>
                          </div>
                          <select
                            aria-label={`Cotă pentru ${meta.label}`}
                            value={q}
                            onChange={(e) => handleQuotaChange(idx, Number(e.target.value))}
                            className="rounded-lg border border-slate-700 bg-[#0B1120] px-2.5 py-1.5 font-mono text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                          >
                            {[0, 1, 2, 3, 4, 5].map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs pt-1 border-t border-slate-800/80">
              {liveQuotaInfo.error ? (
                <span className="text-red-300 font-medium">{liveQuotaInfo.error}</span>
              ) : (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-300 font-mono tabular-nums">
                  <span>
                    Total exact ({quota.join('-')}
                    {colorActive ? ` · ${colorLabel}` : ''}):{' '}
                    <strong className="text-emerald-400">
                      {liveQuotaInfo.total.toLocaleString('ro-RO')} variante
                    </strong>
                    {colorActive && liveQuotaInfo.baseTotal > liveQuotaInfo.total && (
                      <span className="text-sky-300 ml-1.5 font-sans">
                        (din {liveQuotaInfo.baseTotal.toLocaleString('ro-RO')}, −
                        {((1 - liveQuotaInfo.total / liveQuotaInfo.baseTotal) * 100).toFixed(1)}%)
                      </span>
                    )}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="text-slate-400 font-sans">
                    Jumătăți (dedus automat):{' '}
                    <span className="font-mono text-slate-200">{halfSplitH1}</span> din 1–25 +{' '}
                    <span className="font-mono text-slate-200">{halfSplitH2}</span> din 26–50
                  </span>
                </div>
              )}

              {!liveQuotaInfo.error && limit > 0 && liveQuotaInfo.total > limit && liveQuotaInfo.total <= 120000 && (
                <button
                  type="button"
                  onClick={() => runGenerateWithLimit(0)}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2 cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  Generează toate {liveQuotaInfo.total.toLocaleString('ro-RO')}
                </button>
              )}
            </div>
          </div>

          {/* Filtru opțional pe culori zeci / unități (PP / PI / IP / II) */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-white">Filtru culori (zeci / unități)</span>
                <span className="text-[11px] text-slate-400">
                  Opțional · alege exact câte bile (0–5) sau „Orice”
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {drawnSorted.length === 5 && (
                  <button
                    type="button"
                    onClick={handleCopyColorsFromMarks}
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Preia culorile din marcajele albe
                  </button>
                )}
                {colorActive && (
                  <button
                    type="button"
                    onClick={handleResetColorFilter}
                    className="text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Resetează culori
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-xs text-slate-400 mr-0.5">Culori distincte:</span>
              {([null, 1, 2, 3, 4] as const).map((opt) => {
                const isActive = distinctColors === opt;
                return (
                  <button
                    key={opt === null ? 'any' : String(opt)}
                    type="button"
                    onClick={() => setDistinctColors(opt)}
                    aria-pressed={isActive}
                    className={`px-2.5 py-1 font-mono text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-sky-500 border-sky-400 text-slate-950'
                        : 'bg-[#111827] border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
                    }`}
                  >
                    {opt === null ? 'Orice' : `${opt}/4`}
                  </button>
                );
              })}
              <span className="text-[11px] text-slate-500 ml-1">
                ex. 3/4 = exact 3 culori din cele 4 prezente în fiecare variantă
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {COLOR_META.map((c) => {
                const val = colorFilter[c.code];
                const avail = liveQuotaInfo.availableByColor[c.code];
                const isExcluded = val === 0;
                const isSet = val !== null;
                return (
                  <div
                    key={c.code}
                    className={`flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${
                      isExcluded
                        ? c.excludedBorderClass
                        : isSet
                          ? c.activeBorderClass
                          : 'border-slate-800 bg-[#111827]/70'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className={`w-3.5 h-3.5 rounded-full shrink-0 ${c.dotClass} ${isExcluded ? 'opacity-40' : ''}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">
                          {c.code} {c.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {avail} bile disponibile
                        </div>
                      </div>
                    </div>
                    <select
                      aria-label={`Filtru culoare ${c.code} ${c.name}`}
                      value={val === null ? 'any' : String(val)}
                      onChange={(e) => handleColorFilterChange(c.code, e.target.value)}
                      className="rounded-lg border border-slate-700 bg-[#0B1120] px-2 py-1.5 font-mono text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="any">Orice</option>
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={String(n)}>
                          {n === 0 ? '0 (exclus)' : n}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Doar cele 3 câmpuri fără conflicte */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="fixedInput" className="block text-xs font-medium text-amber-300">
                Numere Fixe (opțional, max 5)
              </label>
              <input
                id="fixedInput"
                type="text"
                value={fixedText}
                onChange={(e) => setFixedText(e.target.value)}
                placeholder="Ex: 18, 38"
                className="w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="euroInput" className="block text-xs font-medium text-cyan-300">
                Euronumere (opțional)
              </label>
              <input
                id="euroInput"
                type="text"
                value={euroText}
                onChange={(e) => setEuroText(e.target.value)}
                placeholder="Ex: 2, 7"
                className="w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="limitSelect" className="block text-xs font-medium text-slate-300">
                Limită variante
              </label>
              <select
                id="limitSelect"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-[#0B1120] px-3 py-2.5 font-mono text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {LIMIT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <button
              type="button"
              onClick={handleGenerate}
              className="flex-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-6 py-3.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              Generează Variante ({quotaSum === 5 ? quota.join('-') : 'Cotă'})
            </button>
            <button
              type="button"
              onClick={handleClearMarks}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm px-5 py-3.5 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eraser className="w-4 h-4" aria-hidden="true" />
              Curăță Marcajele
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm px-5 py-3.5 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reset 1–50
            </button>
            <button
              type="button"
              onClick={handleRunSelfCheck}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm px-5 py-3.5 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Self-Check
            </button>
          </div>

          {/* Notă matematică dinamică */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] px-4 py-3 text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-200">Precizare matematică:</strong>{' '}
            {!liveQuotaInfo.error ? (
              <>
                Cota exactă <span className="font-mono text-slate-200">{quota.join('-')}</span> ({halfSplitH1} din 1–25 +{' '}
                {halfSplitH2} din 26–50)
                {colorActive && (
                  <>
                    {' '}cu filtru culori <span className="font-mono text-sky-300">{colorLabel}</span>
                  </>
                )}{' '}
                are{' '}
                <span className="font-mono text-emerald-300 tabular-nums">
                  {liveQuotaInfo.total.toLocaleString('ro-RO')}
                </span>{' '}
                variante din totalul de{' '}
                <span className="font-mono text-slate-200 tabular-nums">
                  {binomial(deducedPoolCount, 5).toLocaleString('ro-RO')}
                </span>
                . Dacă generezi toate variantele filtrului activ, ai garanție 5/5 ori de câte ori extragerea respectă
                cota{colorActive ? ' și culorile alese' : ''}; cu o limită mai mică acoperirea este parțială.
              </>
            ) : (
              'Ajustează cotele celor 4 linii sau filtrul de culori astfel încât să fie compatibile între ele și cu numerele fixe introduse.'
            )}
          </div>
        </section>

        {/* 3. Indicatori statistici */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-800 rounded-2xl bg-[#111827] divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
          <div className="p-5 sm:text-center">
            <div className="text-xs font-medium text-slate-400">
              Sistem Complet C({hasGenerated ? poolCount : deducedPoolCount}, 5)
            </div>
            <div className="font-mono text-2xl font-bold text-white mt-1 tabular-nums">
              {hasGenerated ? fullSystemCount.toLocaleString('ro-RO') : '—'}
            </div>
          </div>
          <div className="p-5 sm:text-center">
            <div className="text-xs font-medium text-slate-300">Total Cotă Activă</div>
            <div className="font-mono text-2xl font-bold text-cyan-300 mt-1 tabular-nums">
              {hasGenerated
                ? schemaTotalCount.toLocaleString('ro-RO')
                : !liveQuotaInfo.error
                  ? liveQuotaInfo.total.toLocaleString('ro-RO')
                  : '—'}
            </div>
          </div>
          <div className="p-5 sm:text-center">
            <div className="text-xs font-medium text-emerald-300">Variante Generate</div>
            <div className="font-mono text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
              {hasGenerated ? tickets.length.toLocaleString('ro-RO') : '—'}
            </div>
          </div>
          <div className="p-5 sm:text-center">
            <div className="text-xs font-medium text-slate-400">Reducere Față de Complet</div>
            <div className="font-mono text-2xl font-bold text-sky-400 mt-1 tabular-nums">
              {hasGenerated ? `${savingsPercent}%` : '—'}
            </div>
          </div>
        </section>

        {hasGenerated && (
          <p className="text-xs text-slate-400 -mt-5 px-1 tabular-nums">
            Cotă activă: {activeDistLabel}
            {truncatedByLimit
              ? ` · eșantionare uniformă plafonată la ${tickets.length.toLocaleString('ro-RO')} din ${schemaTotalCount.toLocaleString('ro-RO')} variante.`
              : ' · acoperire 100% completă pe această cotă.'}
          </p>
        )}

        {/* 4. Verificare extragere și rezultate */}
        <section
          id="verificare"
          className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white">
              Verificare extragere (sincronizată cu marcajele albe)
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {drawnSorted.length > 0
                ? `${drawnSorted.length} numere principale marcate`
                : 'Niciun număr marcat'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label htmlFor="drawnMainInput" className="sr-only">
                Numere principale extrase
              </label>
              <input
                id="drawnMainInput"
                type="text"
                value={drawnMainText}
                onChange={(e) => setDrawnMainText(e.target.value)}
                placeholder="Numere extrase (ex: 18, 38, 41, 43, 46)"
                className="w-full rounded-xl border border-slate-700 bg-[#0B1120] px-4 py-2.5 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div className="sm:w-48">
              <label htmlFor="drawnEuroInput" className="sr-only">
                Euronumere extrase
              </label>
              <input
                id="drawnEuroInput"
                type="text"
                value={drawnEuroText}
                onChange={(e) => setDrawnEuroText(e.target.value)}
                placeholder="Euronumere (ex: 2, 7)"
                className="w-full rounded-xl border border-slate-700 bg-[#0B1120] px-4 py-2.5 font-mono text-sm text-cyan-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
            <button
              type="button"
              onClick={handleRunCheck}
              className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm px-6 py-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Verifică
            </button>
          </div>

          {hasGenerated && drawnSorted.length > 0 && (
            <div className="rounded-xl border border-amber-400/35 bg-[#0B1120] px-4 py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div className="text-slate-300">
                Extragere verificată:{' '}
                <span className="font-mono font-semibold text-white">{drawnSorted.join(', ')}</span>
                {drawnEuroSet.size > 0 && (
                  <span className="font-mono text-cyan-300 ml-2">
                    + E: {Array.from(drawnEuroSet).sort((a, b) => a - b).join(', ')}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-xs tabular-nums">
                <span className="text-amber-300 font-bold">5/5: {summary[5]}</span>
                <span className="text-emerald-300 font-semibold">4/5: {summary[4]}</span>
                <span className="text-sky-300 font-semibold">3/5: {summary[3]}</span>
                <span className="text-slate-300">2/5: {summary[2]}</span>
              </div>
            </div>
          )}

          {!hasGenerated ? (
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] py-12 px-4 text-center space-y-3">
              <p className="text-sm text-slate-300">
                Nu ai generat încă variante. Configurează listele și apasă butonul de generare.
              </p>
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex items-center justify-center rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-5 py-2.5 transition-colors cursor-pointer"
              >
                Generează acum
              </button>
            </div>
          ) : (
            <TicketList
              tickets={tickets}
              drawnMainSet={drawnMainSet}
              drawnEuroSet={drawnEuroSet}
              summary={summary}
              onStatus={showStatus}
            />
          )}
        </section>

        {/* 5. Panou Self-Check */}
        <section
          id="selfcheck"
          className="rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-white">Verificări automate (Self-Check)</h2>
              <p className="text-xs text-slate-400 mt-1">
                Testează defensiv parseNums, combinations, culorile PP/PI/IP/II, cota exactă 1-0-2-2 (fără fixe),
                filtrul de culori și protecțiile pe cazuri limită.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunSelfCheck}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold px-4 py-2.5 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Rulează Self-Check
            </button>
          </div>

          {selfCheckResults && (
            <div className="border-t border-slate-800 pt-3 divide-y divide-slate-800/80">
              {selfCheckResults.map((item) => (
                <div
                  key={item.name}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-medium text-slate-200">
                    {item.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" aria-hidden="true" />
                    )}
                    {item.name}
                  </span>
                  <span className="font-mono text-slate-400">{item.detail}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-slate-800/80 pt-5 pb-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Generator Loto 5/50 · 4 Liste (1–25 / 26–50)</span>
          <span>Joacă responsabil · Datele și verificările rămân local în browser</span>
        </footer>
      </main>
    </div>
  );
}
