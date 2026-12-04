export interface CategoryIllustrationSpec {
  id: string;
  label: string;
  bgStart: string;
  bgEnd: string;
  stroke: string;
  accent: string;
  svgPath: string;
}

const CATEGORY_ILLUSTRATIONS: CategoryIllustrationSpec[] = [
  {
    id: 'stool',
    label: '원목 스툴',
    bgStart: '#FEF3C7',
    bgEnd: '#FDE68A',
    stroke: '#92400E',
    accent: '#D97706',
    svgPath:
      '<rect x="18" y="22" width="28" height="6" rx="3" fill="#D97706" stroke="#92400E" stroke-width="2.2"/><path d="M23 28L19 48M41 28L45 48M22 38H42" stroke="#92400E" stroke-width="2.5" stroke-linecap="round"/>',
  },
  {
    id: 'lamp',
    label: '탁상 스탠드',
    bgStart: '#FFFBEB',
    bgEnd: '#FEF08A',
    stroke: '#854D0E',
    accent: '#EAB308',
    svgPath:
      '<path d="M22 28L27 16H37L42 28H22Z" fill="#FACC15" stroke="#854D0E" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 28V44M23 46H41" stroke="#854D0E" stroke-width="2.5" stroke-linecap="round"/><circle cx="32" cy="31" r="2.2" fill="#854D0E"/>',
  },
  {
    id: 'plant',
    label: '미니 화분',
    bgStart: '#ECFDF5',
    bgEnd: '#A7F3D0',
    stroke: '#065F46',
    accent: '#10B981',
    svgPath:
      '<path d="M23 32H41L38.5 47H25.5L23 32Z" fill="#D97706" stroke="#065F46" stroke-width="2.2" stroke-linejoin="round"/><path d="M32 32V17M32 25C27 25 24 21 24 17C28 17 31 20 32 25ZM32 22C36 22 40 19 40 15C36 15 33 18 32 22Z" fill="#10B981" stroke="#065F46" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'kettle',
    label: '전기포트',
    bgStart: '#F0F9FF',
    bgEnd: '#BAE6FD',
    stroke: '#075985',
    accent: '#0284C7',
    svgPath:
      '<path d="M22 22H39L41 44H20L22 22Z" fill="#E0F2FE" stroke="#075985" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 22V18H37V22M40 26C44 26 45 30 45 34C45 37 43 39 40 39M21 26L16 23" stroke="#075985" stroke-width="2.3" stroke-linecap="round"/><path d="M18 47H43" stroke="#075985" stroke-width="2.5" stroke-linecap="round"/>',
  },
  {
    id: 'bookshelf',
    label: '원목 책꽂이',
    bgStart: '#FDF8F3',
    bgEnd: '#FED7AA',
    stroke: '#7C2D12',
    accent: '#EA580C',
    svgPath:
      '<rect x="18" y="16" width="28" height="31" rx="2.5" fill="#FFEDD5" stroke="#7C2D12" stroke-width="2.2"/><path d="M18 32H46M25 20V32M30 22V32M37 21V32M24 36V47M32 37V47" stroke="#7C2D12" stroke-width="2.2" stroke-linecap="round"/>',
  },
  {
    id: 'campchair',
    label: '캠핑 체어',
    bgStart: '#F0FDF4',
    bgEnd: '#BBF7D0',
    stroke: '#14532D',
    accent: '#16A34A',
    svgPath:
      '<path d="M21 17L24 32H41L44 17M24 32L19 47M41 32L45 47M21 41L43 41" stroke="#14532D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 19H43L41 31H24L22 19Z" fill="#4ADE80" opacity="0.55"/>',
  },
  {
    id: 'mug',
    label: '도자기 머그컵',
    bgStart: '#FFF1F2',
    bgEnd: '#FECDD3',
    stroke: '#9F1239',
    accent: '#F43F5E',
    svgPath:
      '<path d="M20 23H39V41C39 44.3 36.3 47 33 47H26C22.7 47 20 44.3 20 41V23Z" fill="#FFE4E6" stroke="#9F1239" stroke-width="2.2"/><path d="M39 27H42.5C44.7 27 46.5 28.8 46.5 31V34C46.5 36.2 44.7 38 42.5 38H39" stroke="#9F1239" stroke-width="2.2"/><path d="M26 17C26 15 28 15 28 13M33 17C33 15 35 15 35 13" stroke="#9F1239" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    id: 'vacuum',
    label: '핸디 청소기',
    bgStart: '#EFF6FF',
    bgEnd: '#BFDBFE',
    stroke: '#1E3A8A',
    accent: '#3B82F6',
    svgPath:
      '<path d="M16 41L29 28L38 19C40.5 16.5 44.5 16.5 47 19C49.5 21.5 49.5 25.5 47 28L34 41H16Z" fill="#DBEAFE" stroke="#1E3A8A" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 44H24" stroke="#1E3A8A" stroke-width="2.6" stroke-linecap="round"/><circle cx="39" cy="27" r="3" fill="#3B82F6"/>',
  },
  {
    id: 'ecobag',
    label: '에코백 · 파우치',
    bgStart: '#FAF5FF',
    bgEnd: '#E9D5FF',
    stroke: '#581C87',
    accent: '#9333EA',
    svgPath:
      '<path d="M20 24H44L46 47H18L20 24Z" fill="#F3E8FF" stroke="#581C87" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 24V20C26 16.7 28.7 14 32 14C35.3 14 38 16.7 38 20V24" stroke="#581C87" stroke-width="2.2" stroke-linecap="round"/><path d="M27 35L31 39L37 32" stroke="#9333EA" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'stand',
    label: '태블릿 거치대',
    bgStart: '#EEF2FF',
    bgEnd: '#C7D2FE',
    stroke: '#312E81',
    accent: '#4F46E5',
    svgPath:
      '<rect x="19" y="16" width="26" height="20" rx="3" fill="#E0E7FF" stroke="#312E81" stroke-width="2.2"/><path d="M32 36V45M23 46H41" stroke="#312E81" stroke-width="2.4" stroke-linecap="round"/>',
  },
  {
    id: 'basket',
    label: '라탄 바구니',
    bgStart: '#FEFCE8',
    bgEnd: '#FDE047',
    stroke: '#713F12',
    accent: '#CA8A04',
    svgPath:
      '<path d="M17 26H47L43 45H21L17 26Z" fill="#FEF9C3" stroke="#713F12" stroke-width="2.2" stroke-linejoin="round"/><path d="M22 26L27 17M42 26L37 17M20 33H44M21 39H43" stroke="#713F12" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    id: 'diffuser',
    label: '아로마 디퓨저',
    bgStart: '#F5F3FF',
    bgEnd: '#DDD6FE',
    stroke: '#4C1D95',
    accent: '#7C3AED',
    svgPath:
      '<rect x="22" y="29" width="20" height="18" rx="4" fill="#EDE9FE" stroke="#4C1D95" stroke-width="2.2"/><rect x="28" y="24" width="8" height="5" rx="1.5" fill="#7C3AED"/><path d="M30 24L24 13M32 24V12M34 24L40 13" stroke="#4C1D95" stroke-width="2.1" stroke-linecap="round"/>',
  },
  {
    id: 'cushion',
    label: '패브릭 쿠션',
    bgStart: '#FFF5F5',
    bgEnd: '#FBCFE8',
    stroke: '#831843',
    accent: '#EC4899',
    svgPath:
      '<path d="M19 20C28 22 36 22 45 20C43 29 43 35 45 44C36 42 28 42 19 44C21 35 21 29 19 20Z" fill="#FCE7F3" stroke="#831843" stroke-width="2.2" stroke-linejoin="round"/><path d="M26 27L38 37M38 27L26 37" stroke="#EC4899" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    id: 'lunchbox',
    label: '스텐 도시락통',
    bgStart: '#F0FDFA',
    bgEnd: '#99F6E4',
    stroke: '#134E4A',
    accent: '#0D9488',
    svgPath:
      '<rect x="17" y="24" width="30" height="20" rx="4" fill="#CCFBF1" stroke="#134E4A" stroke-width="2.2"/><path d="M17 30H47M29 24V44" stroke="#134E4A" stroke-width="2.1"/><rect x="27" y="20" width="10" height="4" rx="2" fill="#0D9488"/>',
  },
  {
    id: 'speaker',
    label: '블루투스 스피커',
    bgStart: '#F0F9FF',
    bgEnd: '#C7D2FE',
    stroke: '#1E293B',
    accent: '#4338CA',
    svgPath:
      '<rect x="21" y="16" width="22" height="31" rx="5" fill="#E0E7FF" stroke="#1E293B" stroke-width="2.2"/><circle cx="32" cy="34" r="6" fill="#4338CA" stroke="#1E293B" stroke-width="2"/><circle cx="32" cy="23" r="2.2" fill="#1E293B"/>',
  },
];

const KEYWORD_MATCHERS: Array<{ keywords: string[]; id: string }> = [
  { keywords: ['스툴', '보조의자', '의자'], id: 'stool' },
  { keywords: ['스탠드', '조명', '램프'], id: 'lamp' },
  { keywords: ['스투키', '화분', '다육', '몬스테라'], id: 'plant' },
  { keywords: ['전기포트', '포트', '주전자'], id: 'kettle' },
  { keywords: ['책꽂이', '책장', '정리함', '독서대'], id: 'bookshelf' },
  { keywords: ['캠핑', '경량 체어', '체어'], id: 'campchair' },
  { keywords: ['머그컵', '도자기', '컵'], id: 'mug' },
  { keywords: ['청소기', '핸디'], id: 'vacuum' },
  { keywords: ['에코백', '파우치', '린넨'], id: 'ecobag' },
  { keywords: ['거치대', '아이패드', '태블릿'], id: 'stand' },
  { keywords: ['라탄', '바구니'], id: 'basket' },
  { keywords: ['디퓨저', '아로마', '공병'], id: 'diffuser' },
  { keywords: ['쿠션', '커버', '북유럽'], id: 'cushion' },
  { keywords: ['런치박스', '도시락', '밀폐용기'], id: 'lunchbox' },
  { keywords: ['스피커', '블루투스'], id: 'speaker' },
];

export function resolveCategoryIllustration(title: string, seedIndex = 0): CategoryIllustrationSpec {
  const lower = title.toLowerCase();
  for (const matcher of KEYWORD_MATCHERS) {
    if (matcher.keywords.some((kw) => lower.includes(kw))) {
      const found = CATEGORY_ILLUSTRATIONS.find((spec) => spec.id === matcher.id);
      if (found) return found;
    }
  }
  const idx = Math.abs(seedIndex) % CATEGORY_ILLUSTRATIONS.length;
  return CATEGORY_ILLUSTRATIONS[idx];
}

export function buildCategoryIllustrationDataUri(title: string, seedIndex = 0): string {
  const spec = resolveCategoryIllustration(title, seedIndex);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="320" height="320">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${spec.bgStart}"/>
        <stop offset="100%" stop-color="${spec.bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="12" fill="url(#g)"/>
    <circle cx="32" cy="31" r="22" fill="#FFFFFF" fill-opacity="0.72"/>
    ${spec.svgPath}
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
