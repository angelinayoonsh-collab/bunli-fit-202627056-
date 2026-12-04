import { KOREAN_DISTRICTS } from '../data/districts';

export interface BeopjeongdongEntry {
  code: string;
  sido: string;
  sigungu: string;
  eupmyeondong: string;
  ri: string;
  dong: string;
  fullAddress: string;
  compactAddress: string;
}

const REGION_COORDS: Array<{ keywords: string[]; lat: number; lon: number }> = [
  { keywords: ['수원시 영통구', '수원시영통구'], lat: 37.2623, lon: 127.0439 },
  { keywords: ['수원시'], lat: 37.2636, lon: 127.0286 },
  { keywords: ['성남시 분당구', '성남시분당구'], lat: 37.3851, lon: 127.1235 },
  { keywords: ['성남시'], lat: 37.4201, lon: 127.1265 },
  { keywords: ['용인시'], lat: 37.2411, lon: 127.1775 },
  { keywords: ['고양시'], lat: 37.6584, lon: 126.832 },
  { keywords: ['화성시'], lat: 37.1995, lon: 126.8312 },
  { keywords: ['부천시'], lat: 37.5034, lon: 126.766 },
  { keywords: ['안양시'], lat: 37.3943, lon: 126.9568 },
  { keywords: ['안산시'], lat: 37.3219, lon: 126.8309 },
  { keywords: ['인천광역시 남동구'], lat: 37.4473, lon: 126.7315 },
  { keywords: ['인천광역시 연수구'], lat: 37.4103, lon: 126.6782 },
  { keywords: ['인천광역시 부평구'], lat: 37.5074, lon: 126.7218 },
  { keywords: ['인천광역시 서구'], lat: 37.5454, lon: 126.6759 },
  { keywords: ['인천광역시 미추홀구'], lat: 37.4636, lon: 126.6503 },
  { keywords: ['인천'], lat: 37.4563, lon: 126.7052 },
  { keywords: ['서울특별시 강남구'], lat: 37.5172, lon: 127.0473 },
  { keywords: ['서울특별시 서초구'], lat: 37.4837, lon: 127.0324 },
  { keywords: ['서울특별시 송파구'], lat: 37.5145, lon: 127.1066 },
  { keywords: ['서울특별시 마포구'], lat: 37.5663, lon: 126.9015 },
  { keywords: ['서울특별시 성동구'], lat: 37.5634, lon: 127.0369 },
  { keywords: ['서울특별시 종로구'], lat: 37.573, lon: 126.9794 },
  { keywords: ['서울특별시 영등포구'], lat: 37.5264, lon: 126.8962 },
  { keywords: ['서울특별시 용산구'], lat: 37.5326, lon: 126.9905 },
  { keywords: ['서울'], lat: 37.5665, lon: 126.978 },
  { keywords: ['경기도'], lat: 37.4138, lon: 127.5183 },
  { keywords: ['부산'], lat: 35.1796, lon: 129.0756 },
  { keywords: ['대구'], lat: 35.8714, lon: 128.6014 },
  { keywords: ['대전'], lat: 36.3504, lon: 127.3845 },
  { keywords: ['광주', '전남광주'], lat: 35.1595, lon: 126.8526 },
  { keywords: ['울산'], lat: 35.5384, lon: 129.3114 },
  { keywords: ['세종'], lat: 36.4801, lon: 127.289 },
  { keywords: ['강원'], lat: 37.8228, lon: 128.1555 },
  { keywords: ['충청북', '충북'], lat: 36.6357, lon: 127.4912 },
  { keywords: ['충청남', '충남'], lat: 36.6588, lon: 126.6728 },
  { keywords: ['전북', '전라북'], lat: 35.7175, lon: 127.153 },
  { keywords: ['전남', '전라남'], lat: 34.8161, lon: 126.4629 },
  { keywords: ['경북', '경상북'], lat: 36.576, lon: 128.5056 },
  { keywords: ['경남', '경상남'], lat: 35.2383, lon: 128.6922 },
  { keywords: ['제주'], lat: 33.4996, lon: 126.5312 },
];

let cachedEntries: BeopjeongdongEntry[] | null = null;
let loadingPromise: Promise<BeopjeongdongEntry[]> | null = null;

function formatSigungu(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Split concatenated city+gu names in Ministry of Land CSV (e.g. 수원시영통구 -> 수원시 영통구)
  const match = trimmed.match(/^(.+?시)([가-힣]+구)$/);
  if (match) {
    return `${match[1]} ${match[2]}`;
  }
  return trimmed;
}

function decodeCsvBuffer(buffer: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('euc-kr').decode(buffer);
  }
}

function parseCsvLine(line: string): string[] {
  if (!line.includes('"')) {
    return line.split(',');
  }
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function parseBeopjeongdongCsv(csvText: string): BeopjeongdongEntry[] {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/);
  if (lines.length < 2) return [];

  const entries: BeopjeongdongEntry[] = [];
  const seen = new Set<string>();

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cols = parseCsvLine(line);
    if (cols.length < 4) continue;

    const code = (cols[0] ?? '').trim();
    const sido = (cols[1] ?? '').trim();
    const rawSigungu = (cols[2] ?? '').trim();
    const eupmyeondong = (cols[3] ?? '').trim();
    const ri = (cols[4] ?? '').trim();

    if (!sido || !eupmyeondong) continue;

    const sigungu = formatSigungu(rawSigungu);
    const fullAddress = [sido, sigungu, eupmyeondong, ri].filter(Boolean).join(' ');
    if (!fullAddress || seen.has(fullAddress)) continue;
    seen.add(fullAddress);

    const dong = ri ? `${eupmyeondong} ${ri}` : eupmyeondong;
    entries.push({
      code,
      sido,
      sigungu: sigungu || sido,
      eupmyeondong,
      ri,
      dong,
      fullAddress,
      compactAddress: fullAddress.replace(/\s+/g, ''),
    });
  }

  return entries;
}

export async function loadBeopjeongdongEntries(): Promise<BeopjeongdongEntry[]> {
  if (cachedEntries) return cachedEntries;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const res = await fetch('/data/beopjeongdong.csv');
      if (!res.ok) {
        throw new Error(`CSV load failed: ${res.status}`);
      }
      const buffer = await res.arrayBuffer();
      const text = decodeCsvBuffer(buffer);
      const parsed = parseBeopjeongdongCsv(text);
      if (parsed.length > 0) {
        cachedEntries = parsed;
        return parsed;
      }
      throw new Error('Parsed 0 entries from CSV');
    } catch (err) {
      console.error('Failed to load beopjeongdong CSV, falling back to preset districts:', err);
      const fallback: BeopjeongdongEntry[] = KOREAN_DISTRICTS.map((d, idx) => ({
        code: `preset-${idx}`,
        sido: d.city,
        sigungu: d.gu,
        eupmyeondong: d.dong,
        ri: '',
        dong: d.dong,
        fullAddress: d.fullName,
        compactAddress: d.fullName.replace(/\s+/g, ''),
      }));
      cachedEntries = fallback;
      return fallback;
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

export function getCachedBeopjeongdongEntries(): BeopjeongdongEntry[] {
  return cachedEntries ?? [];
}

export function searchBeopjeongdong(
  entries: BeopjeongdongEntry[],
  rawQuery: string,
  limit = 15,
): BeopjeongdongEntry[] {
  const query = rawQuery.trim();
  if (!query || entries.length === 0) return [];

  const compactQuery = query.replace(/\s+/g, '');
  const tokens = query.split(/\s+/).filter(Boolean);

  const tierExactDong: BeopjeongdongEntry[] = [];
  const tierPrefixDong: BeopjeongdongEntry[] = [];
  const tierDirectFull: BeopjeongdongEntry[] = [];
  const tierMultiToken: BeopjeongdongEntry[] = [];

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    if (entry.eupmyeondong === query || entry.dong === query || entry.ri === query) {
      tierExactDong.push(entry);
    } else if (entry.eupmyeondong.startsWith(query) || entry.dong.startsWith(query)) {
      tierPrefixDong.push(entry);
    } else if (entry.fullAddress.includes(query)) {
      tierDirectFull.push(entry);
    } else if (
      (tokens.length > 1 && tokens.every((tok) => entry.fullAddress.includes(tok))) ||
      (compactQuery.length > 0 && entry.compactAddress.includes(compactQuery))
    ) {
      tierMultiToken.push(entry);
    }
  }

  return [
    ...tierExactDong,
    ...tierPrefixDong,
    ...tierDirectFull,
    ...tierMultiToken,
  ].slice(0, limit);
}

export function resolveFallbackCoordsForEntry(entry: BeopjeongdongEntry): { lat: number; lon: number } {
  const preset = KOREAN_DISTRICTS.find(
    (d) =>
      d.fullName === entry.fullAddress ||
      (d.dong === entry.eupmyeondong && entry.fullAddress.includes(d.gu)),
  );
  if (preset) {
    return { lat: preset.lat, lon: preset.lon };
  }
  for (const region of REGION_COORDS) {
    if (region.keywords.some((kw) => entry.fullAddress.includes(kw))) {
      return { lat: region.lat, lon: region.lon };
    }
  }
  return { lat: 37.5665, lon: 126.978 };
}

const SIDO_ALIAS_MAP: Array<{ aliases: string[]; official: string }> = [
  { aliases: ['서울특별시', '서울시', '서울'], official: '서울특별시' },
  { aliases: ['부산광역시', '부산시', '부산'], official: '부산광역시' },
  { aliases: ['대구광역시', '대구시', '대구'], official: '대구광역시' },
  { aliases: ['인천광역시', '인천시', '인천'], official: '인천광역시' },
  {
    aliases: ['전남광주통합특별시', '광주광역시', '광주시', '광주', '전라남도', '전남'],
    official: '전남광주통합특별시',
  },
  { aliases: ['대전광역시', '대전시', '대전'], official: '대전광역시' },
  { aliases: ['울산광역시', '울산시', '울산'], official: '울산광역시' },
  { aliases: ['세종특별자치시', '세종시', '세종'], official: '세종특별자치시' },
  { aliases: ['경기도', '경기'], official: '경기도' },
  { aliases: ['강원특별자치도', '강원도', '강원'], official: '강원특별자치도' },
  { aliases: ['충청북도', '충북'], official: '충청북도' },
  { aliases: ['충청남도', '충남'], official: '충청남도' },
  { aliases: ['전북특별자치도', '전라북도', '전북'], official: '전북특별자치도' },
  { aliases: ['경상북도', '경북'], official: '경상북도' },
  { aliases: ['경상남도', '경남'], official: '경상남도' },
  { aliases: ['제주특별자치도', '제주도', '제주'], official: '제주특별자치도' },
];

export function normalizeSidoForCsv(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return '';
  for (const item of SIDO_ALIAS_MAP) {
    if (item.aliases.some((alias) => cleaned === alias || cleaned.startsWith(alias))) {
      return item.official;
    }
  }
  return '';
}

function hasHangul(text: string): boolean {
  return /[가-힣]/.test(text);
}

export interface ReverseGeoInput {
  sidoCandidates: string[];
  sigunguCandidates: string[];
  dongCandidates: string[];
}

export function matchBeopjeongdongFromGeo(
  entries: BeopjeongdongEntry[],
  input: ReverseGeoInput,
): BeopjeongdongEntry | null {
  if (entries.length === 0) return null;

  let normalizedSido = '';
  for (const rawSido of input.sidoCandidates) {
    const trimmed = rawSido.trim();
    if (!trimmed || !hasHangul(trimmed)) continue;
    const mapped = normalizeSidoForCsv(trimmed);
    if (mapped) {
      normalizedSido = mapped;
      break;
    }
  }

  const sigunguTokens = Array.from(
    new Set(
      input.sigunguCandidates
        .map((s) => s.trim())
        .filter((s) => Boolean(s) && hasHangul(s) && normalizeSidoForCsv(s) !== normalizedSido),
    ),
  );

  // Build composite e.g. "수원시 영통구" if both city ("수원시") and gu ("영통구") are present
  const cityToken = sigunguTokens.find((t) => t.endsWith('시'));
  const guToken = sigunguTokens.find((t) => t.endsWith('구'));
  const compositeSigungu = cityToken && guToken ? `${cityToken} ${guToken}` : '';

  const dongVariants: Array<{ text: string; weight: number }> = [];
  const seenDong = new Set<string>();
  const addDongVariant = (text: string, weight: number) => {
    const t = text.trim();
    if (!t || !hasHangul(t)) return;
    if (seenDong.has(t)) return;
    seenDong.add(t);
    dongVariants.push({ text: t, weight });
  };

  for (const rawDong of input.dongCandidates) {
    const trimmed = rawDong.trim();
    if (!trimmed || !hasHangul(trimmed)) continue;
    // Skip top-level sido/sigungu strings accidentally placed in suburb/city
    if (normalizeSidoForCsv(trimmed)) continue;
    if (sigunguTokens.includes(trimmed) && !/[동읍면리]$/.test(trimmed)) continue;

    addDongVariant(trimmed, 130);

    // Strip administrative dong numbering e.g. "용현1·4동" -> "용현동", "논현1동" -> "논현동", "수유제1동" -> "수유동"
    const stripped = trimmed.replace(/제?[0-9·.,\-]+(?=동$)/g, '').trim();
    if (stripped && stripped !== trimmed && stripped.length >= 2) {
      addDongVariant(stripped, 115);
    }

    // Handle combined administrative dong names like "논현고잔동" -> "논현동", "고잔동"
    if (trimmed.endsWith('동') && trimmed.length >= 5 && !/[0-9]/.test(trimmed)) {
      const stem = trimmed.slice(0, -1);
      if (stem.length === 4) {
        addDongVariant(`${stem.slice(0, 2)}동`, 80);
        addDongVariant(`${stem.slice(2)}동`, 75);
      }
    }
  }

  let bestEntry: BeopjeongdongEntry | null = null;
  let bestScore = -1;

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    // Strict province filtering so we never jump across cities/provinces (e.g. into Seoul Jongno)
    if (normalizedSido && entry.sido !== normalizedSido) {
      continue;
    }

    let score = normalizedSido ? 100 : 0;
    let sigunguMatched = false;

    if (compositeSigungu && entry.sigungu === compositeSigungu) {
      score += 100;
      sigunguMatched = true;
    } else if (sigunguTokens.length > 0) {
      const matchedTok = sigunguTokens.find(
        (tok) =>
          entry.sigungu === tok ||
          entry.sigungu.endsWith(` ${tok}`) ||
          entry.sigungu.startsWith(`${tok} `),
      );
      if (matchedTok) {
        score += 85;
        sigunguMatched = true;
      } else {
        score -= 70;
      }
    }

    let dongMatched = false;
    for (const variant of dongVariants) {
      if (
        entry.eupmyeondong === variant.text ||
        entry.dong === variant.text ||
        entry.ri === variant.text
      ) {
        score += variant.weight;
        dongMatched = true;
        break;
      }
    }

    if (!dongMatched) {
      for (const variant of dongVariants) {
        if (variant.text.endsWith('동') && variant.text.length >= 3) {
          const prefix = variant.text.slice(0, -1);
          if (entry.eupmyeondong.startsWith(prefix) && entry.eupmyeondong.endsWith('동')) {
            score += 55;
            dongMatched = true;
            break;
          }
        }
      }
    }

    if (!entry.ri) {
      score += 5;
    }

    if (dongMatched && score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    } else if (!dongMatched && sigunguMatched && dongVariants.length === 0 && score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestEntry;
}

