import { useMemo, useState, useEffect } from 'react';
import { Check, Copy, Download, Filter } from 'lucide-react';
import type { Ticket, CheckSummaryCounts } from '../lib/lotoEngine';
import { getParityBallClass } from '../lib/lotoEngine';

export type MatchFilter = 'all' | 'wins35' | '5' | '4' | '3' | '2';

interface TicketListProps {
  tickets: Ticket[];
  drawnMainSet: Set<number>;
  drawnEuroSet: Set<number>;
  summary: CheckSummaryCounts;
  onStatus: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const PAGE_SIZE = 120;

export function TicketList({
  tickets,
  drawnMainSet,
  drawnEuroSet,
  summary,
  onStatus,
}: TicketListProps) {
  const [matchFilter, setMatchFilter] = useState<MatchFilter>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [copied, setCopied] = useState(false);

  const isChecking = drawnMainSet.size > 0;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [tickets, matchFilter]);

  useEffect(() => {
    if (!isChecking && matchFilter !== 'all') {
      setMatchFilter('all');
    }
  }, [isChecking, matchFilter]);

  const enriched = useMemo(() => {
    return tickets.map((t, idx) => {
      let mainMatches = 0;
      for (const n of t.main) {
        if (drawnMainSet.has(n)) mainMatches++;
      }
      let euroMatches = 0;
      for (const e of t.euro) {
        if (drawnEuroSet.has(e)) euroMatches++;
      }
      return { idx, main: t.main, euro: t.euro, mainMatches, euroMatches };
    });
  }, [tickets, drawnMainSet, drawnEuroSet]);

  const filtered = useMemo(() => {
    if (!isChecking || matchFilter === 'all') return enriched;
    if (matchFilter === 'wins35') {
      return enriched
        .filter((x) => x.mainMatches >= 3)
        .sort((a, b) => b.mainMatches - a.mainMatches || b.euroMatches - a.euroMatches || a.idx - b.idx);
    }
    const target = Number(matchFilter);
    return enriched
      .filter((x) => x.mainMatches === target)
      .sort((a, b) => b.euroMatches - a.euroMatches || a.idx - b.idx);
  }, [enriched, isChecking, matchFilter]);

  const visibleItems = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  const formatForExport = () =>
    filtered
      .map(
        (item) =>
          `${item.idx + 1}. ${item.main.join(', ')}${item.euro.length > 0 ? ` + E: ${item.euro.join(', ')}` : ''}`
      )
      .join('\n');

  const handleCopy = async () => {
    const text = formatForExport();
    if (!text) {
      onStatus('Nu există variante afișate pentru copiere.', 'info');
      return;
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      onStatus(`S-au copiat ${filtered.length.toLocaleString('ro-RO')} variante în clipboard.`, 'success');
    } catch {
      onStatus('Nu s-a putut copia automat în clipboard.', 'error');
    }
  };

  const handleDownloadTxt = () => {
    const text = formatForExport();
    if (!text) {
      onStatus('Nu există variante de descărcat.', 'info');
      return;
    }
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `variante_loto_5din50_${filtered.length}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onStatus(`Fișierul TXT (${filtered.length.toLocaleString('ro-RO')} variante) a fost descărcat.`, 'success');
  };

  const winCount35 = summary[5] + summary[4] + summary[3];

  return (
    <div className="space-y-4">
      {/* Filtrare și acțiuni export */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pt-2 border-t border-slate-800/90">
        <div className="flex flex-wrap items-center gap-2">
          {isChecking && (
            <>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 mr-1">
                <Filter className="w-3.5 h-3.5" aria-hidden="true" />
                Filtru:
              </span>
              {(
                [
                  { id: 'all', label: `Toate (${tickets.length.toLocaleString('ro-RO')})` },
                  { id: 'wins35', label: `Câștigătoare 3–5 (${winCount35})` },
                  { id: '5', label: `5/5 (${summary[5]})` },
                  { id: '4', label: `4/5 (${summary[4]})` },
                  { id: '3', label: `3/5 (${summary[3]})` },
                  { id: '2', label: `2/5 (${summary[2]})` },
                ] as { id: MatchFilter; label: string }[]
              ).map((tab) => {
                const active = matchFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMatchFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </>
          )}
          {!isChecking && (
            <span className="text-sm text-slate-400 tabular-nums">
              {filtered.length.toLocaleString('ro-RO')} variante generate
              {filtered.length > visibleItems.length
                ? ` · afișate primele ${visibleItems.length.toLocaleString('ro-RO')}`
                : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiat' : 'Copiază variantele'}
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Descarcă TXT
          </button>
        </div>
      </div>

      {/* Grilă variante */}
      {visibleItems.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-10 px-4 text-center text-sm text-slate-400">
          Nu există variante care să respecte filtrul curent.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[34rem] overflow-y-auto pr-1">
            {visibleItems.map((item) => {
              const isBigWin = isChecking && item.mainMatches >= 3;
              return (
                <div
                  key={item.idx}
                  className={`rounded-xl px-3.5 py-3 border transition-colors ${
                    isBigWin
                      ? 'bg-amber-950/25 border-amber-400/60'
                      : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      #{item.idx + 1}
                    </span>
                    {isChecking && item.mainMatches >= 2 && (
                      <span
                        className={`font-mono text-[11px] font-bold tabular-nums ${
                          item.mainMatches >= 3 ? 'text-amber-300' : 'text-slate-300'
                        }`}
                      >
                        {item.mainMatches}/5
                        {drawnEuroSet.size > 0 && item.euro.length > 0 ? ` + ${item.euroMatches}E` : ''}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.main.map((n) => {
                      const hit = isChecking && drawnMainSet.has(n);
                      return (
                        <span
                          key={n}
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-mono text-xs font-bold tabular-nums ${
                            hit
                              ? 'bg-amber-400 text-slate-950 outline outline-2 outline-white outline-offset-1'
                              : getParityBallClass(n)
                          }`}
                        >
                          {n}
                        </span>
                      );
                    })}
                    {item.euro.length > 0 && (
                      <>
                        <span className="text-slate-500 font-mono text-xs mx-0.5">+</span>
                        {item.euro.map((e) => {
                          const hit = drawnEuroSet.has(e);
                          return (
                            <span
                              key={`e-${e}`}
                              className={`inline-flex items-center justify-center w-7 h-7 rounded-md font-mono text-[11px] font-bold tabular-nums border ${
                                hit
                                  ? 'bg-cyan-300 text-slate-950 border-white'
                                  : 'bg-cyan-950/70 text-cyan-200 border-cyan-800/70'
                              }`}
                            >
                              {e}
                            </span>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {filtered.length > visibleItems.length && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2">
              <span className="text-xs text-slate-400 tabular-nums">
                Afișate {visibleItems.length.toLocaleString('ro-RO')} din {filtered.length.toLocaleString('ro-RO')} variante (exportul include toate).
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Arată încă {Math.min(PAGE_SIZE, filtered.length - visibleItems.length)}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filtered.length)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Arată toate
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
