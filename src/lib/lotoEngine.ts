export type ParityCode = 'PP' | 'PI' | 'IP' | 'II';

export type LineQuota = [number, number, number, number];

export interface Ticket {
  main: number[];
  euro: number[];
}

export type ColorQuotaValue = number | null;

export type ColorFilter = Record<ParityCode, ColorQuotaValue>;

export const COLOR_ORDER: ParityCode[] = ['PP', 'PI', 'IP', 'II'];

export const DEFAULT_COLOR_FILTER: ColorFilter = {
  PP: null,
  PI: null,
  IP: null,
  II: null,
};

export const COLOR_META: {
  code: ParityCode;
  name: string;
  desc: string;
  dotClass: string;
  activeBorderClass: string;
  excludedBorderClass: string;
}[] = [
  {
    code: 'PP',
    name: 'Bleumarin',
    desc: 'zeci par · unități par',
    dotClass: 'bg-[#1d4ed8]',
    activeBorderClass: 'border-blue-500/50 bg-blue-950/25',
    excludedBorderClass: 'border-slate-800 bg-[#0B1120]/60 opacity-75',
  },
  {
    code: 'PI',
    name: 'Verde',
    desc: 'zeci par · unități impar',
    dotClass: 'bg-[#059669]',
    activeBorderClass: 'border-emerald-500/50 bg-emerald-950/25',
    excludedBorderClass: 'border-slate-800 bg-[#0B1120]/60 opacity-75',
  },
  {
    code: 'IP',
    name: 'Violet',
    desc: 'zeci impar · unități par',
    dotClass: 'bg-[#7c3aed]',
    activeBorderClass: 'border-violet-500/50 bg-violet-950/25',
    excludedBorderClass: 'border-slate-800 bg-[#0B1120]/60 opacity-75',
  },
  {
    code: 'II',
    name: 'Roșu',
    desc: 'zeci impar · unități impar',
    dotClass: 'bg-[#dc2626]',
    activeBorderClass: 'border-red-500/50 bg-red-950/25',
    excludedBorderClass: 'border-slate-800 bg-[#0B1120]/60 opacity-75',
  },
];

export function isColorFilterActive(filter?: ColorFilter | null, distinctColors?: number | null): boolean {
  if (distinctColors !== null && distinctColors !== undefined) return true;
  if (!filter) return false;
  return COLOR_ORDER.some((c) => filter[c] !== null && filter[c] !== undefined);
}

export interface GenerateResult {
  tickets: Ticket[];
  fullSystemCount: number;
  schemaTotalCount: number;
  baseQuotaTotalCount: number;
  poolCount: number;
  effectiveFixed: number[];
  activeQuota: LineQuota;
  activeColorFilter: ColorFilter;
  activeDistinctColors: number | null;
  warnings: string[];
  truncatedByLimit: boolean;
}

export interface CheckSummaryCounts {
  5: number;
  4: number;
  3: number;
  2: number;
  1: number;
  0: number;
  euroHits: Record<number, number>;
}

export interface SelfCheckItem {
  name: string;
  passed: boolean;
  detail: string;
}

export const DEFAULT_LINE_TEXTS: [string, string, string, string] = [
  '2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24',
  '1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25',
  '26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50',
  '27, 29, 31, 33, 35, 37, 39, 41, 43, 45, 47, 49',
];

/** Cota implicită exactă: L1 Pare = 1, L2 Impare = 0, L3 Pare = 2, L4 Impare = 2 */
export const DEFAULT_QUOTA: LineQuota = [1, 0, 2, 2];

export const LINE_META = [
  {
    index: 0,
    shortLabel: 'L1 Pare (1–25)',
    half: '1–25' as const,
    label: 'Linia 1 · Pare',
    expectedCount: 12,
  },
  {
    index: 1,
    shortLabel: 'L2 Impare (1–25)',
    half: '1–25' as const,
    label: 'Linia 2 · Impare',
    expectedCount: 13,
  },
  {
    index: 2,
    shortLabel: 'L3 Pare (26–50)',
    half: '26–50' as const,
    label: 'Linia 3 · Pare',
    expectedCount: 13,
  },
  {
    index: 3,
    shortLabel: 'L4 Impare (26–50)',
    half: '26–50' as const,
    label: 'Linia 4 · Impare',
    expectedCount: 12,
  },
];

/** Valoarea 0 reprezintă „Toate (max 120.000)” — acoperire 100% pe cota activă. */
export const LIMIT_OPTIONS: { value: number; label: string }[] = [
  { value: 1000, label: '1.000' },
  { value: 3000, label: '3.000' },
  { value: 5000, label: '5.000' },
  { value: 15000, label: '15.000' },
  { value: 50000, label: '50.000' },
  { value: 0, label: 'Toate (max 120.000)' },
];

export const MAX_SAFE_LIMIT = 120000;

/** Parsează în siguranță numere întregi unice sortate dintr-un text (fără a sparge zecimalele). */
export function parseNums(raw: unknown, min = 1, max = 50): number[] {
  if (typeof raw !== 'string' || raw.trim().length === 0) return [];
  const parts = raw.split(/[\s,;/|]+/).filter(Boolean);
  const set = new Set<number>();
  for (const part of parts) {
    if (!/^\d+$/.test(part)) continue;
    const n = Number(part);
    if (Number.isInteger(n) && n >= min && n <= max) {
      set.add(n);
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

/** Calculează codul PP / PI / IP / II după paritatea cifrei zecilor și unităților. */
export function getParityCode(n: number): ParityCode {
  const safe = Math.max(0, Math.floor(Number(n) || 0));
  const tens = Math.floor(safe / 10);
  const units = safe % 10;
  const tensEven = tens % 2 === 0;
  const unitsEven = units % 2 === 0;
  if (tensEven && unitsEven) return 'PP';
  if (tensEven && !unitsEven) return 'PI';
  if (!tensEven && unitsEven) return 'IP';
  return 'II';
}

export function getParityBallClass(n: number): string {
  const code = getParityCode(n);
  if (code === 'PP') return 'ball-pp';
  if (code === 'PI') return 'ball-pi';
  if (code === 'IP') return 'ball-ip';
  return 'ball-ii';
}

/** Coeficient binomial sigur C(n, k). */
export function binomial(n: number, k: number): number {
  const nn = Math.floor(Number(n));
  const kk = Math.floor(Number(k));
  if (!Number.isFinite(nn) || !Number.isFinite(kk) || nn < 0 || kk < 0 || kk > nn) {
    return 0;
  }
  if (kk === 0 || kk === nn) return 1;
  const m = Math.min(kk, nn - kk);
  let res = 1;
  for (let i = 1; i <= m; i++) {
    res = (res * (nn - i + 1)) / i;
  }
  return Math.round(res);
}

/** Generează combinări defensive C(arr, k) fără erori pe input invalid. */
export function combinations<T>(arr: readonly T[] | null | undefined, k: number, maxResults = Infinity): T[][] {
  const out: T[][] = [];
  if (!Array.isArray(arr)) return out;
  const kNum = Math.floor(Number(k));
  if (!Number.isFinite(kNum) || kNum < 0 || kNum > arr.length) return out;
  if (kNum === 0) return [[]];
  if (arr.length === 0) return out;
  const cap = Number.isFinite(maxResults) && maxResults > 0 ? Math.floor(maxResults) : Infinity;

  const safeArr = arr;
  const cur: T[] = [];
  function dfs(start: number): void {
    if (out.length >= cap) return;
    if (cur.length === kNum) {
      out.push(cur.slice());
      return;
    }
    const remaining = kNum - cur.length;
    for (let i = start; i <= safeArr.length - remaining; i++) {
      cur.push(safeArr[i]);
      dfs(i + 1);
      cur.pop();
      if (out.length >= cap) return;
    }
  }
  dfs(0);
  return out;
}

/** Determină linia (0..3) din care face parte un număr (prioritizează listele editate). */
export function getLineIndexForNumber(n: number, lines: readonly (readonly number[])[]): number {
  for (let i = 0; i < 4; i++) {
    if (lines[i] && lines[i].includes(n)) return i;
  }
  if (n <= 25) return n % 2 === 0 ? 0 : 1;
  return n % 2 === 0 ? 2 : 3;
}

interface AllocationBlock {
  counts: number[][]; // counts[lineIdx][colorIdx]
  weight: number;
}

function normalizeColorFilter(filter?: ColorFilter | null): ColorFilter {
  const out: ColorFilter = { PP: null, PI: null, IP: null, II: null };
  if (!filter) return out;
  for (const c of COLOR_ORDER) {
    const raw = filter[c];
    if (raw === null || raw === undefined) {
      out[c] = null;
    } else {
      const n = Math.floor(Number(raw));
      out[c] = Number.isFinite(n) ? Math.max(0, Math.min(5, n)) : null;
    }
  }
  return out;
}

function buildColorBuckets(
  cleanLines: readonly (readonly number[])[]
): number[][][] {
  return [0, 1, 2, 3].map((i) => {
    const buckets: number[][] = [[], [], [], []];
    for (const n of cleanLines[i]) {
      const code = getParityCode(n);
      buckets[COLOR_ORDER.indexOf(code)].push(n);
    }
    return buckets;
  });
}

function enumerateLineColorSplits(target: number, cap0: number, cap1: number, cap2: number, cap3: number): number[][] {
  const caps = [cap0, cap1, cap2, cap3];
  const res: number[][] = [];
  const cur = [0, 0, 0, 0];
  function dfs(idx: number, left: number): void {
    if (idx === 3) {
      if (left <= caps[3]) {
        cur[3] = left;
        res.push(cur.slice());
      }
      return;
    }
    const maxHere = Math.min(left, caps[idx]);
    for (let v = 0; v <= maxHere; v++) {
      cur[idx] = v;
      dfs(idx + 1, left - v);
    }
  }
  dfs(0, target);
  return res;
}

function normalizeDistinctColors(val?: number | null): number | null {
  if (val === null || val === undefined) return null;
  const n = Math.floor(Number(val));
  if (!Number.isFinite(n) || n < 1 || n > 4) return null;
  return n;
}

export function formatColorFilterLabel(filter?: ColorFilter | null, distinctColors?: number | null): string {
  const parts: string[] = [];
  const d = normalizeDistinctColors(distinctColors);
  if (d !== null) {
    parts.push(`${d}/4 culori`);
  }
  if (filter) {
    for (const c of COLOR_ORDER) {
      const v = filter[c];
      if (v !== null && v !== undefined) {
        parts.push(`${c}=${v}`);
      }
    }
  }
  return parts.join(', ');
}

function buildColorAllocations(
  cleanLines: readonly (readonly number[])[],
  fixedSet: ReadonlySet<number>,
  remainingQuota: LineQuota,
  colorFilter: ColorFilter,
  distinctColors: number | null = null
): {
  blocks: AllocationBlock[];
  total: number;
  buckets: number[][][];
  availableByColor: Record<ParityCode, number>;
  error?: string;
} {
  const buckets = buildColorBuckets(cleanLines);
  const fixedColorCount = [0, 0, 0, 0];
  for (const fn of fixedSet) {
    fixedColorCount[COLOR_ORDER.indexOf(getParityCode(fn))]++;
  }

  const availableByColor: Record<ParityCode, number> = { PP: 0, PI: 0, IP: 0, II: 0 };
  for (let i = 0; i < 4; i++) {
    for (let c = 0; c < 4; c++) {
      availableByColor[COLOR_ORDER[c]] += buckets[i][c].length;
    }
  }

  const req: (number | null)[] = COLOR_ORDER.map((c) => colorFilter[c]);
  let specifiedSum = 0;
  let allSpecified = true;
  for (let c = 0; c < 4; c++) {
    if (req[c] === null) {
      allSpecified = false;
    } else {
      specifiedSum += req[c]!;
      if (fixedColorCount[c] > req[c]!) {
        const meta = COLOR_META[c];
        return {
          blocks: [],
          total: 0,
          buckets,
          availableByColor,
          error: `Conflict culoare ${meta.code} (${meta.name}): ai ${fixedColorCount[c]} ${
            fixedColorCount[c] === 1 ? 'număr fix' : 'numere fixe'
          } de această culoare, dar filtrul cere ${req[c]}.`,
        };
      }
    }
  }

  if (specifiedSum > 5) {
    return {
      blocks: [],
      total: 0,
      buckets,
      availableByColor,
      error: `Suma filtrelor de culori depășește 5 (acum este ${specifiedSum}).`,
    };
  }
  if (allSpecified && specifiedSum !== 5) {
    return {
      blocks: [],
      total: 0,
      buckets,
      availableByColor,
      error: `Dacă setezi toate cele 4 culori, suma lor trebuie să fie exact 5 (acum este ${specifiedSum}).`,
    };
  }

  if (distinctColors !== null) {
    let minDistinct = 0;
    let maxDistinct = 0;
    for (let c = 0; c < 4; c++) {
      if (fixedColorCount[c] > 0 || (req[c] !== null && req[c]! > 0)) minDistinct++;
      if (req[c] !== 0) maxDistinct++;
    }
    if (distinctColors < minDistinct || distinctColors > maxDistinct) {
      return {
        blocks: [],
        total: 0,
        buckets,
        availableByColor,
        error: `Conflict ${distinctColors}/4 culori: cu setările curente poți avea între ${minDistinct} și ${maxDistinct} culori distincte.`,
      };
    }
  }

  const remColorReq: (number | null)[] = req.map((v, c) => (v === null ? null : v - fixedColorCount[c]));

  // Pre-compute feasible per-line color splits
  const lineSplits: number[][][] = [0, 1, 2, 3].map((i) => {
    const caps = [0, 1, 2, 3].map((c) => {
      const cap = buckets[i][c].length;
      return remColorReq[c] === null ? cap : Math.min(cap, remColorReq[c]!);
    });
    return enumerateLineColorSplits(remainingQuota[i], caps[0], caps[1], caps[2], caps[3]);
  });

  const blocks: AllocationBlock[] = [];
  let total = 0;
  const chosen: number[][] = [[], [], [], []];
  const usedByColor = [0, 0, 0, 0];

  function search(lineIdx: number): void {
    if (lineIdx === 4) {
      for (let c = 0; c < 4; c++) {
        if (remColorReq[c] !== null && usedByColor[c] !== remColorReq[c]) return;
      }
      if (distinctColors !== null) {
        let present = 0;
        for (let c = 0; c < 4; c++) {
          if (fixedColorCount[c] + usedByColor[c] > 0) present++;
        }
        if (present !== distinctColors) return;
      }
      let weight = 1;
      for (let i = 0; i < 4; i++) {
        for (let c = 0; c < 4; c++) {
          const k = chosen[i][c];
          if (k > 0) {
            weight *= binomial(buckets[i][c].length, k);
            if (weight === 0) return;
          }
        }
      }
      blocks.push({ counts: chosen.map((r) => r.slice()), weight });
      total += weight;
      return;
    }

    const splits = lineSplits[lineIdx];
    for (const sp of splits) {
      let ok = true;
      for (let c = 0; c < 4; c++) {
        if (remColorReq[c] !== null && usedByColor[c] + sp[c] > remColorReq[c]!) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (let c = 0; c < 4; c++) usedByColor[c] += sp[c];
      chosen[lineIdx] = sp;
      search(lineIdx + 1);
      for (let c = 0; c < 4; c++) usedByColor[c] -= sp[c];
    }
  }

  search(0);

  if (total === 0) {
    return {
      blocks: [],
      total: 0,
      buckets,
      availableByColor,
      error: `Nicio variantă nu satisface simultan cota pe linii (${remainingQuota.map((r, i) => `L${i + 1}:${r}`).join(' ')}) și filtrul de culori (${formatColorFilterLabel(colorFilter, distinctColors)}).`,
    };
  }

  return { blocks, total, buckets, availableByColor };
}

/** Calculează numărul exact de variante pentru cota `[L1, L2, L3, L4]` (sumă = 5), fixe opționale și filtru opțional pe culori PP/PI/IP/II (inclusiv X/4 culori distincte). */
export function countExactQuotaCombinations(
  rawLines: readonly (readonly number[] | null | undefined)[],
  rawFixed: readonly number[],
  quota: LineQuota,
  rawColorFilter?: ColorFilter | null,
  rawDistinctColors?: number | null
): {
  total: number;
  baseTotal: number;
  remainingQuota: LineQuota;
  poolCounts: LineQuota;
  availableByColor: Record<ParityCode, number>;
  error?: string;
} {
  const safeQuota: LineQuota = [
    Math.max(0, Math.floor(quota[0] || 0)),
    Math.max(0, Math.floor(quota[1] || 0)),
    Math.max(0, Math.floor(quota[2] || 0)),
    Math.max(0, Math.floor(quota[3] || 0)),
  ];
  const quotaSum = safeQuota[0] + safeQuota[1] + safeQuota[2] + safeQuota[3];
  const lines = [0, 1, 2, 3].map((i) =>
    Array.isArray(rawLines[i]) ? Array.from(new Set(rawLines[i]!.filter((n) => n >= 1 && n <= 50))) : []
  ) as [number[], number[], number[], number[]];

  const fixedSet = new Set(rawFixed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 50));
  const fixedPerLine: LineQuota = [0, 0, 0, 0];
  for (const fn of fixedSet) {
    fixedPerLine[getLineIndexForNumber(fn, lines)]++;
  }

  const remainingQuota: LineQuota = [0, 0, 0, 0];
  const poolCounts: LineQuota = [0, 0, 0, 0];
  const cleanLines: [number[], number[], number[], number[]] = [[], [], [], []];
  const availableByColor: Record<ParityCode, number> = { PP: 0, PI: 0, IP: 0, II: 0 };
  const lineOwners = new Map<number, number>();
  let duplicateError: string | undefined;

  for (let i = 0; i < 4; i++) {
    const available = lines[i].filter((n) => !fixedSet.has(n)).sort((a, b) => a - b);
    cleanLines[i] = available;
    poolCounts[i] = available.length;
    remainingQuota[i] = Math.max(0, safeQuota[i] - fixedPerLine[i]);
    for (const n of available) {
      availableByColor[getParityCode(n)]++;
      if (lineOwners.has(n) && !duplicateError) {
        const prev = lineOwners.get(n)!;
        duplicateError = `Conflict: numărul ${n} apare atât în ${LINE_META[prev].label}, cât și în ${LINE_META[i].label}.`;
      } else {
        lineOwners.set(n, i);
      }
    }
  }

  if (quotaSum !== 5) {
    return {
      total: 0,
      baseTotal: 0,
      remainingQuota: safeQuota,
      poolCounts,
      availableByColor,
      error: `Suma cotelor trebuie să fie exact 5 (acum este ${quotaSum}).`,
    };
  }

  if (fixedSet.size > 5) {
    return {
      total: 0,
      baseTotal: 0,
      remainingQuota,
      poolCounts,
      availableByColor,
      error: `Poți introduce maximum 5 numere fixe opționale (acum ai ${fixedSet.size}).`,
    };
  }

  if (duplicateError) {
    return {
      total: 0,
      baseTotal: 0,
      remainingQuota,
      poolCounts,
      availableByColor,
      error: duplicateError,
    };
  }

  for (let i = 0; i < 4; i++) {
    if (fixedPerLine[i] > safeQuota[i]) {
      const fixLabel = fixedPerLine[i] === 1 ? '1 număr fix' : `${fixedPerLine[i]} numere fixe`;
      return {
        total: 0,
        baseTotal: 0,
        remainingQuota,
        poolCounts,
        availableByColor,
        error: `Ai introdus ${fixLabel} în ${LINE_META[i].label}, dar cota acestei linii este ${safeQuota[i]}.`,
      };
    }
    if (remainingQuota[i] > poolCounts[i]) {
      return {
        total: 0,
        baseTotal: 0,
        remainingQuota,
        poolCounts,
        availableByColor,
        error: `${LINE_META[i].label} cere ${remainingQuota[i]} numere, dar are doar ${poolCounts[i]} disponibile.`,
      };
    }
  }

  const baseTotal =
    binomial(poolCounts[0], remainingQuota[0]) *
    binomial(poolCounts[1], remainingQuota[1]) *
    binomial(poolCounts[2], remainingQuota[2]) *
    binomial(poolCounts[3], remainingQuota[3]);

  const colorFilter = normalizeColorFilter(rawColorFilter);
  const distinctColors = normalizeDistinctColors(rawDistinctColors);
  if (!isColorFilterActive(colorFilter, distinctColors)) {
    return { total: baseTotal, baseTotal, remainingQuota, poolCounts, availableByColor };
  }

  const alloc = buildColorAllocations(cleanLines, fixedSet, remainingQuota, colorFilter, distinctColors);
  if (alloc.error) {
    return {
      total: 0,
      baseTotal,
      remainingQuota,
      poolCounts,
      availableByColor,
      error: alloc.error,
    };
  }

  return { total: alloc.total, baseTotal, remainingQuota, poolCounts, availableByColor };
}

/**
 * Generează variante exacte pentru cota `[L1, L2, L3, L4]` (ex. `[1, 0, 2, 2]`),
 * fixe opționale și filtru opțional pe culorile PP / PI / IP / II (inclusiv X/4 culori distincte).
 * Când `total <= limit` (sau `limit = 0`), generează acoperire 100% completă.
 * Când `total > limit`, folosește pas coprim pentru eșantionare uniformă fără duplicate.
 */
export function generateExactQuota(
  rawLines: readonly (readonly number[] | null | undefined)[] | null | undefined,
  rawFixed: readonly number[] | null | undefined,
  quota: LineQuota,
  rawLimit: number,
  rawColorFilter?: ColorFilter | null,
  rawDistinctColors?: number | null
): {
  tickets: number[][];
  schemaTotalCount: number;
  baseQuotaTotalCount: number;
  warnings: string[];
  truncatedByLimit: boolean;
} {
  const limit =
    rawLimit === 0
      ? MAX_SAFE_LIMIT
      : Number.isFinite(rawLimit) && rawLimit > 0
        ? Math.min(MAX_SAFE_LIMIT, Math.floor(rawLimit))
        : 5000;

  const safeFixed = Array.isArray(rawFixed)
    ? Array.from(new Set(rawFixed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 50))).sort((a, b) => a - b)
    : [];

  if (safeFixed.length > 5) {
    return {
      tickets: [],
      schemaTotalCount: 0,
      baseQuotaTotalCount: 0,
      warnings: ['Poți introduce maximum 5 numere fixe opționale.'],
      truncatedByLimit: false,
    };
  }

  const safeLines = [0, 1, 2, 3].map((i) =>
    Array.isArray(rawLines) && Array.isArray(rawLines[i]) ? rawLines[i]! : []
  );

  const colorFilter = normalizeColorFilter(rawColorFilter);
  const distinctColors = normalizeDistinctColors(rawDistinctColors);
  const check = countExactQuotaCombinations(safeLines, safeFixed, quota, colorFilter, distinctColors);
  if (check.error) {
    return {
      tickets: [],
      schemaTotalCount: 0,
      baseQuotaTotalCount: check.baseTotal,
      warnings: [check.error],
      truncatedByLimit: false,
    };
  }

  const fixedSet = new Set(safeFixed);
  const cleanLines: [number[], number[], number[], number[]] = [0, 1, 2, 3].map((idx) =>
    Array.from(
      new Set(safeLines[idx].filter((n) => Number.isInteger(n) && n >= 1 && n <= 50 && !fixedSet.has(n)))
    ).sort((a, b) => a - b)
  ) as [number[], number[], number[], number[]];

  const gcd = (a: number, b: number): number => {
    let x = a;
    let y = b;
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x;
  };

  // Calea cu filtru de culori activ (PP / PI / IP / II sau X/4 culori distincte)
  if (isColorFilterActive(colorFilter, distinctColors)) {
    const alloc = buildColorAllocations(cleanLines, fixedSet, check.remainingQuota, colorFilter, distinctColors);
    if (alloc.error || alloc.total === 0) {
      return {
        tickets: [],
        schemaTotalCount: 0,
        baseQuotaTotalCount: check.baseTotal,
        warnings: [alloc.error || 'Nicio variantă nu respectă filtrul de culori.'],
        truncatedByLimit: false,
      };
    }

    const comboCache = new Map<string, number[][]>();
    const getBucketCombos = (lineIdx: number, colorIdx: number, k: number): number[][] => {
      if (k === 0) return [[]];
      const key = `${lineIdx}:${colorIdx}:${k}`;
      const hit = comboCache.get(key);
      if (hit) return hit;
      const generated = combinations(alloc.buckets[lineIdx][colorIdx], k);
      comboCache.set(key, generated);
      return generated;
    };

    // Pregătim blocurile cu liste active (k > 0) pentru decodare directă O(1) per bilet
    const prepared = alloc.blocks.map((block) => {
      const factors: number[][][] = [];
      for (let i = 0; i < 4; i++) {
        for (let c = 0; c < 4; c++) {
          const k = block.counts[i][c];
          if (k > 0) {
            factors.push(getBucketCombos(i, c, k));
          }
        }
      }
      return { factors, weight: block.weight };
    });

    const decodeFromBlock = (factors: number[][][], localIdx: number): number[] => {
      let rem = localIdx;
      const nums = safeFixed.slice();
      for (let f = factors.length - 1; f >= 0; f--) {
        const list = factors[f];
        const len = list.length;
        const pick = rem % len;
        rem = Math.floor(rem / len);
        const chosen = list[pick];
        for (let p = 0; p < chosen.length; p++) {
          nums.push(chosen[p]);
        }
      }
      nums.sort((a, b) => a - b);
      return nums;
    };

    const totalProduct = alloc.total;
    const out: number[][] = [];
    const activeLabel = formatColorFilterLabel(colorFilter, distinctColors);

    if (totalProduct <= limit) {
      for (const block of prepared) {
        for (let idx = 0; idx < block.weight; idx++) {
          out.push(decodeFromBlock(block.factors, idx));
        }
      }
      return {
        tickets: out,
        schemaTotalCount: totalProduct,
        baseQuotaTotalCount: check.baseTotal,
        warnings: [],
        truncatedByLimit: false,
      };
    }

    const prefixEnds: number[] = [];
    let running = 0;
    for (const block of prepared) {
      running += block.weight;
      prefixEnds.push(running);
    }

    const findBlock = (globalIdx: number): { blockIdx: number; localIdx: number } => {
      let lo = 0;
      let hi = prefixEnds.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (globalIdx < prefixEnds[mid]) hi = mid;
        else lo = mid + 1;
      }
      const prevEnd = lo === 0 ? 0 : prefixEnds[lo - 1];
      return { blockIdx: lo, localIdx: globalIdx - prevEnd };
    };

    let stride = Math.max(1, Math.floor(totalProduct / limit));
    while (gcd(stride, totalProduct) !== 1) stride++;

    for (let s = 0; s < limit; s++) {
      const globalIdx = (s * stride) % totalProduct;
      const { blockIdx, localIdx } = findBlock(globalIdx);
      out.push(decodeFromBlock(prepared[blockIdx].factors, localIdx));
    }

    return {
      tickets: out,
      schemaTotalCount: totalProduct,
      baseQuotaTotalCount: check.baseTotal,
      warnings: [
        `Cota ${quota.join('-')} cu filtru culori (${activeLabel}) are ${totalProduct.toLocaleString('ro-RO')} variante în total; pentru acoperire 100% alege „Toate (max 120.000)”.`,
      ],
      truncatedByLimit: true,
    };
  }

  // Calea standard fără filtru de culori
  const lineCombos: number[][][] = [0, 1, 2, 3].map((i) =>
    check.remainingQuota[i] === 0 ? [[]] : combinations(cleanLines[i], check.remainingQuota[i])
  );
  if (lineCombos.some((c) => c.length === 0)) {
    return {
      tickets: [],
      schemaTotalCount: 0,
      baseQuotaTotalCount: check.baseTotal,
      warnings: ['Date insuficiente în cele 4 liste pentru cota aleasă.'],
      truncatedByLimit: false,
    };
  }

  const l0 = lineCombos[0].length;
  const l1 = lineCombos[1].length;
  const l2 = lineCombos[2].length;
  const l3 = lineCombos[3].length;
  const totalProduct = l0 * l1 * l2 * l3;

  const out: number[][] = [];
  if (totalProduct <= limit) {
    for (let i0 = 0; i0 < l0; i0++) {
      const c0 = lineCombos[0][i0];
      for (let i1 = 0; i1 < l1; i1++) {
        const c1 = lineCombos[1][i1];
        for (let i2 = 0; i2 < l2; i2++) {
          const c2 = lineCombos[2][i2];
          for (let i3 = 0; i3 < l3; i3++) {
            const c3 = lineCombos[3][i3];
            out.push([...safeFixed, ...c0, ...c1, ...c2, ...c3].sort((a, b) => a - b));
          }
        }
      }
    }
    return {
      tickets: out,
      schemaTotalCount: totalProduct,
      baseQuotaTotalCount: check.baseTotal,
      warnings: [],
      truncatedByLimit: false,
    };
  }

  let stride = Math.max(1, Math.floor(totalProduct / limit));
  while (gcd(stride, totalProduct) !== 1) {
    stride++;
  }

  for (let s = 0; s < limit; s++) {
    let idx = (s * stride) % totalProduct;
    const i3 = idx % l3;
    idx = Math.floor(idx / l3);
    const i2 = idx % l2;
    idx = Math.floor(idx / l2);
    const i1 = idx % l1;
    idx = Math.floor(idx / l1);
    const i0 = idx;
    out.push(
      [...safeFixed, ...lineCombos[0][i0], ...lineCombos[1][i1], ...lineCombos[2][i2], ...lineCombos[3][i3]].sort(
        (a, b) => a - b
      )
    );
  }

  return {
    tickets: out,
    schemaTotalCount: totalProduct,
    baseQuotaTotalCount: check.baseTotal,
    warnings: [
      `Cota exactă ${quota.join('-')} are ${totalProduct.toLocaleString('ro-RO')} variante în total; pentru acoperire 100% alege „Toate (max 120.000)”.`,
    ],
    truncatedByLimit: true,
  };
}

/** Generează complet structura cu statistici, filtru culori opțional și Euronumere opționale. */
export function buildLotterySystem(params: {
  lines: [number[], number[], number[], number[]];
  fixed: number[];
  euro: number[];
  quota: LineQuota;
  limit: number;
  colorFilter?: ColorFilter | null;
  distinctColors?: number | null;
}): GenerateResult {
  const { lines, fixed, euro, quota, limit, colorFilter, distinctColors } = params;
  const activeColorFilter = normalizeColorFilter(colorFilter);
  const activeDistinctColors = normalizeDistinctColors(distinctColors);
  const {
    tickets: mainCombos,
    schemaTotalCount,
    baseQuotaTotalCount,
    warnings,
    truncatedByLimit,
  } = generateExactQuota(lines, fixed, quota, limit, activeColorFilter, activeDistinctColors);

  const safeEuro = Array.from(new Set(euro.filter((n) => Number.isInteger(n) && n >= 1 && n <= 50))).sort(
    (a, b) => a - b
  );
  const euroPairs = safeEuro.length >= 2 ? combinations(safeEuro, 2, 200) : [];

  const tickets: Ticket[] = mainCombos.map((main, idx) => ({
    main,
    euro:
      euroPairs.length > 0
        ? euroPairs[idx % euroPairs.length]
        : safeEuro.length === 1
          ? [safeEuro[0]]
          : [],
  }));

  const unionSet = new Set<number>();
  for (const l of lines) {
    for (const n of l) unionSet.add(n);
  }
  for (const n of fixed) unionSet.add(n);

  const poolCount = unionSet.size;
  const fullSystemCount = binomial(poolCount, 5);

  return {
    tickets,
    fullSystemCount,
    schemaTotalCount,
    baseQuotaTotalCount,
    poolCount,
    effectiveFixed: fixed.slice(0, 5),
    activeQuota: [...quota] as LineQuota,
    activeColorFilter,
    activeDistinctColors,
    warnings,
    truncatedByLimit,
  };
}

/** Calculează sumarul de potriviri la verificarea extragerii. */
export function summarizeMatches(
  tickets: readonly Ticket[],
  drawnMainSet: ReadonlySet<number>,
  drawnEuroSet: ReadonlySet<number>
): CheckSummaryCounts {
  const counts: CheckSummaryCounts = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
    0: 0,
    euroHits: {},
  };

  for (const t of tickets) {
    let mainHits = 0;
    for (const n of t.main) {
      if (drawnMainSet.has(n)) mainHits++;
    }
    if (mainHits >= 0 && mainHits <= 5) {
      counts[mainHits as 0 | 1 | 2 | 3 | 4 | 5]++;
    }
    if (drawnEuroSet.size > 0 && t.euro.length > 0) {
      let eHits = 0;
      for (const e of t.euro) {
        if (drawnEuroSet.has(e)) eHits++;
      }
      counts.euroHits[eHits] = (counts.euroHits[eHits] || 0) + 1;
    }
  }

  return counts;
}

/** Suită curată de verificări interne (self-check) exclusiv pentru logica activă pe 4 linii. */
export function runSelfCheck(): SelfCheckItem[] {
  const checks: SelfCheckItem[] = [];
  const defaultLines = DEFAULT_LINE_TEXTS.map((txt) => parseNums(txt)) as [
    number[],
    number[],
    number[],
    number[],
  ];

  // 1. Defensive parseNums
  const parsed = parseNums('2, abc, 50; 0 51 12.5 4, 2, 18');
  checks.push({
    name: 'parseNums defensiv',
    passed: JSON.stringify(parsed) === JSON.stringify([2, 4, 18, 50]),
    detail: `Rezultat: [${parsed.join(', ')}] (așteptat: [2, 4, 18, 50])`,
  });

  // 2. Defensive combinations
  const cNull = combinations(null as unknown as number[], 2);
  const cOver = combinations([1, 2], 5);
  const cZero = combinations([1, 2], 0);
  const cValid = combinations([1, 2, 3, 4], 2);
  checks.push({
    name: 'combinations defensiv',
    passed: cNull.length === 0 && cOver.length === 0 && cZero.length === 1 && cValid.length === 6,
    detail: `null=${cNull.length}, k>n=${cOver.length}, k=0=${cZero.length}, C(4,2)=${cValid.length}`,
  });

  // 3. Parity codes PP / PI / IP / II
  const parityOk =
    getParityCode(2) === 'PP' &&
    getParityCode(3) === 'PI' &&
    getParityCode(12) === 'IP' &&
    getParityCode(13) === 'II' &&
    getParityCode(50) === 'IP';
  checks.push({
    name: 'Clasificare culori PP/PI/IP/II',
    passed: parityOk,
    detail: `2=${getParityCode(2)}, 3=${getParityCode(3)}, 12=${getParityCode(12)}, 13=${getParityCode(13)}, 50=${getParityCode(50)}`,
  });

  // 4. Cota exactă 1-0-2-2 (fără fixe): C(12,1) × C(13,0) × C(13,2) × C(12,2) = 61.776
  const exact = generateExactQuota(defaultLines, [], [1, 0, 2, 2], 0);
  const allMatchQuota = exact.tickets.every((t) => {
    const c0 = t.filter((n) => n <= 25 && n % 2 === 0).length;
    const c1 = t.filter((n) => n <= 25 && n % 2 === 1).length;
    const c2 = t.filter((n) => n >= 26 && n % 2 === 0).length;
    const c3 = t.filter((n) => n >= 26 && n % 2 === 1).length;
    return c0 === 1 && c1 === 0 && c2 === 2 && c3 === 2;
  });
  const containsDraw = exact.tickets.some((t) => t.join(',') === '18,38,41,43,46');
  checks.push({
    name: 'Cota exactă 1-0-2-2 (fără fixe)',
    passed: exact.tickets.length === 61776 && allMatchQuota && containsDraw,
    detail: `${exact.tickets.length.toLocaleString('ro-RO')} variante · include (18,38,41,43,46): ${containsDraw ? 'DA' : 'NU'}`,
  });

  // 5. Simulare matematică: câmpul opțional Numere Fixe nu dublează și respectă cota
  const withOptionalFixed = generateExactQuota(defaultLines, [2], [1, 0, 2, 2], 0);
  checks.push({
    name: 'Protecție fixe opționale (test cu 1 număr)',
    passed: withOptionalFixed.tickets.length === 5148 && withOptionalFixed.tickets.every((t) => t.includes(2)),
    detail: `1 fix în L1 ⇒ ${withOptionalFixed.tickets.length.toLocaleString('ro-RO')} variante (nu este activ implicit)`,
  });

  // 6. Protecție sumă cotă != 5
  const badSum = generateExactQuota(defaultLines, [], [2, 2, 2, 2], 100);
  checks.push({
    name: 'Protecție sumă cotă ≠ 5',
    passed: badSum.tickets.length === 0 && badSum.warnings.length > 0,
    detail: 'Cota invalidă (2-2-2-2) este blocată cu mesaj clar',
  });

  // 7. Protecție linii goale
  const emptyRes = generateExactQuota([[], [], [], []], [], [1, 0, 2, 2], 100);
  checks.push({
    name: 'Protecție linii goale',
    passed: emptyRes.tickets.length === 0 && emptyRes.warnings.length > 0,
    detail: '0 variante, avertizare afișată fără erori',
  });

  // 8. Filtru exact de culori PP/PI/IP/II pe 1-0-2-2 (fără fixe)
  const cfExact = { PP: 1, PI: 2, IP: 2, II: 0 };
  const cfRes = generateExactQuota(defaultLines, [], [1, 0, 2, 2], 0, cfExact);
  const cfHasDraw = cfRes.tickets.some((t) => t.join(',') === '18,38,41,43,46');
  const cfAllMatch = cfRes.tickets.every((t) => {
    const cnt = { PP: 0, PI: 0, IP: 0, II: 0 };
    for (const n of t) cnt[getParityCode(n)]++;
    return cnt.PP === 1 && cnt.PI === 2 && cnt.IP === 2 && cnt.II === 0;
  });
  checks.push({
    name: 'Filtru culori exact (PP=1, PI=2, IP=2, II=0)',
    passed: cfRes.tickets.length === 6615 && cfHasDraw && cfAllMatch,
    detail: `${cfRes.tickets.length.toLocaleString('ro-RO')} variante (din 61.776) · include (18,38,41,43,46): ${cfHasDraw ? 'DA' : 'NU'}`,
  });

  // 9. Excludere culoare (II=0) și protecție conflict cu fix
  const exclRes = generateExactQuota(defaultLines, [], [1, 0, 2, 2], 0, { PP: null, PI: null, IP: null, II: 0 });
  const conflictRes = generateExactQuota(defaultLines, [2], [1, 0, 2, 2], 0, { PP: 0, PI: null, IP: null, II: null });
  checks.push({
    name: 'Excludere culoare (II=0) & conflict fix',
    passed:
      exclRes.tickets.length === 19656 &&
      exclRes.tickets.every((t) => t.every((n) => getParityCode(n) !== 'II')) &&
      conflictRes.tickets.length === 0 &&
      conflictRes.warnings.length > 0,
    detail: `II=0 ⇒ ${exclRes.tickets.length.toLocaleString('ro-RO')} variante · conflict PP=0 blocat corect`,
  });

  // 10. Filtru culori distincte (3/4 și 2/4) cu toate cele 4 culori pe „Orice”
  const d3 = generateExactQuota(defaultLines, [], [1, 0, 2, 2], 0, DEFAULT_COLOR_FILTER, 3);
  const d2 = generateExactQuota(defaultLines, [], [1, 0, 2, 2], 0, DEFAULT_COLOR_FILTER, 2);
  const d3Ok = d3.tickets.every((t) => new Set(t.map((n) => getParityCode(n))).size === 3);
  const d2Ok = d2.tickets.every((t) => new Set(t.map((n) => getParityCode(n))).size === 2);
  const d3HasDraw = d3.tickets.some((t) => t.join(',') === '18,38,41,43,46');
  checks.push({
    name: 'Culori distincte (3/4 și 2/4)',
    passed: d3.tickets.length > 0 && d2.tickets.length > 0 && d3Ok && d2Ok && d3HasDraw,
    detail: `3/4 ⇒ ${d3.tickets.length.toLocaleString('ro-RO')} variante (include extragerea: ${d3HasDraw ? 'DA' : 'NU'}) · 2/4 ⇒ ${d2.tickets.length.toLocaleString('ro-RO')}`,
  });

  return checks;
}
