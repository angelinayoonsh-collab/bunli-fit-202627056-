// Deterministic nickname-based user avatar generator & 28-item natural avatar pool

function buildPastelVectorCharacterSvg(params: {
  bg: string;
  accent: string;
  emoji: string;
  ring: string;
}): string {
  const { bg, accent, emoji, ring } = params;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="${accent}"/>
    </linearGradient>
  </defs>
  <rect width="160" height="160" rx="80" fill="url(#g)"/>
  <circle cx="80" cy="80" r="62" fill="#FFFFFF" fill-opacity="0.48" stroke="${ring}" stroke-width="2.5" stroke-opacity="0.5"/>
  <circle cx="44" cy="40" r="7" fill="#FFFFFF" fill-opacity="0.6"/>
  <circle cx="122" cy="118" r="5" fill="#FFFFFF" fill-opacity="0.55"/>
  <text x="80" y="99" text-anchor="middle" font-size="62" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif">${emoji}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// 28-item natural mixed pool:
// 1) Everyday lifestyle/back-view/scenery (8)
// 2) Cute dogs & cats (7)
// 3) Plushies, miniatures & warm props (5)
// 4) Clean pastel animal/character illustrations (8)
export const NEIGHBOR_AVATAR_POOL: string[] = [
  // 0: Sunset ocean aesthetic
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=300&q=80',
  // 1: Cute ginger cat
  'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=300&q=80',
  // 2: Pastel Mint Bunny illustration
  buildPastelVectorCharacterSvg({ bg: '#DDF6EA', accent: '#B6EAD3', emoji: '🐰', ring: '#40916C' }),
  // 3: Golden puppy
  'https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=300&q=80',
  // 4: Cozy coffee & wooden table
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=300&q=80',
  // 5: Fluffy teddy plush
  'https://images.unsplash.com/photo-1559454403-b8fb88521f11?auto=format&fit=crop&w=300&q=80',
  // 6: Forest sunlight trees
  'https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=300&q=80',
  // 7: Pastel Peach Puppy illustration
  buildPastelVectorCharacterSvg({ bg: '#FFE8DD', accent: '#FAD0BE', emoji: '🐶', ring: '#EA580C' }),
  // 8: Shiba smiling dog
  'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=300&q=80',
  // 9: Mini succulent plant pot
  'https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=300&q=80',
  // 10: Mountain sky scenery
  'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=300&q=80',
  // 11: Pastel Lavender Cat illustration
  buildPastelVectorCharacterSvg({ bg: '#EDE9FE', accent: '#DDD6FE', emoji: '🐱', ring: '#7C3AED' }),
  // 12: Green fresh sprout
  'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=300&q=80',
  // 13: Fluffy white kitten
  'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=300&q=80',
  // 14: Cherry blossom sky
  'https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=300&q=80',
  // 15: Pastel Lemon Chick illustration
  buildPastelVectorCharacterSvg({ bg: '#FEF9C3', accent: '#FDE68A', emoji: '🐥', ring: '#D97706' }),
  // 16: Corgi dog
  'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=300&q=80',
  // 17: Ceramic mug prop
  'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=300&q=80',
  // 18: Pastel Sky Bear illustration
  buildPastelVectorCharacterSvg({ bg: '#E0F2FE', accent: '#BAE6FD', emoji: '🐻', ring: '#0284C7' }),
  // 19: Back-view traveler road
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=300&q=80',
  // 20: Sleeping cat
  'https://images.unsplash.com/photo-1495360010541-f48722b34f7d?auto=format&fit=crop&w=300&q=80',
  // 21: Retro camera miniature prop
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=300&q=80',
  // 22: Pastel Butter Fox illustration
  buildPastelVectorCharacterSvg({ bg: '#FFEDD5', accent: '#FED7AA', emoji: '🦊', ring: '#EA580C' }),
  // 23: Fluffy pomeranian dog
  'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=300&q=80',
  // 24: Warm sunny room interior
  'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=300&q=80',
  // 25: Craft aesthetic prop
  'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=300&q=80',
  // 26: Pastel Rose Teddy illustration
  buildPastelVectorCharacterSvg({ bg: '#FFE4E6', accent: '#FECDD3', emoji: '🧸', ring: '#E11D48' }),
  // 27: Pastel Sage Sprout illustration
  buildPastelVectorCharacterSvg({ bg: '#ECFCCB', accent: '#D9F99D', emoji: '🌿', ring: '#65A30D' }),
];

// Guaranteed collision-free unique indices for primary neighborhood nicknames
const PINNED_NICKNAME_INDEX: Record<string, number> = {
  용현동이웃: 0,
  에코리사이클러: 1,
  초록지킴이: 2,
  정리왕꿈나무: 3,
  깔끔이웃: 4,
  정리왕이웃: 5,
  햇살가득: 6,
  그린라이프: 7,
  자취새내기: 8,
  공대생이웃: 9,
  베란다정원: 10,
  두아이맘: 11,
  미추홀에코: 12,
  초록식집사: 13,
  책벌레나눔: 14,
  새내기자취생: 15,
  아웃도어에코: 16,
  제로웨이스트맘: 17,
  지구사랑: 18,
  테크순환러: 19,
  미니멀리스트: 20,
  향기로운동네: 21,
  포근한홈: 22,
  제로도시락: 23,
  뮤직순환러: 24,
  용현이사준비: 25,
  제로웨이스트초보: 26,
  감성자취러: 27,
};

const FALLBACK_PALETTES = [
  { bg: '#DDF6EA', accent: '#B6EAD3', ring: '#2D6A4F', emoji: '🌿' },
  { bg: '#FFE8DD', accent: '#FAD0BE', ring: '#EA580C', emoji: '🐶' },
  { bg: '#EDE9FE', accent: '#DDD6FE', ring: '#7C3AED', emoji: '🐱' },
  { bg: '#E0F2FE', accent: '#BAE6FD', ring: '#0284C7', emoji: '🐻' },
  { bg: '#FEF9C3', accent: '#FDE68A', ring: '#CA8A04', emoji: '🐥' },
  { bg: '#FFE4E6', accent: '#FECDD3', ring: '#E11D48', emoji: '🧸' },
  { bg: '#FFEDD5', accent: '#FED7AA', ring: '#C2410C', emoji: '🦊' },
  { bg: '#F0FDF4', accent: '#BBF7D0', ring: '#15803D', emoji: '🐰' },
  { bg: '#FCE7F3', accent: '#FBCFE8', ring: '#DB2777', emoji: '🌷' },
  { bg: '#E0E7FF', accent: '#C7D2FE', ring: '#4338CA', emoji: '🐼' },
  { bg: '#ECFCCB', accent: '#D9F99D', ring: '#4D7C0F', emoji: '🐸' },
  { bg: '#F3E8FF', accent: '#E9D5FF', ring: '#9333EA', emoji: '🐨' },
];

export function computeNicknameHash(nickname: string): number {
  const safe = (nickname || '이웃').trim();
  let hash = 0;
  for (let i = 0; i < safe.length; i++) {
    hash += safe.charCodeAt(i) * (i + 1);
  }
  return Math.abs(hash);
}

/**
 * Deterministic nickname-based profile image resolver.
 * Identical nicknames always receive the exact same avatar across Chat List, Chat Room, and Item Detail.
 */
export function getUserAvatar(nickname?: string | null): string {
  const safe = (nickname || '이웃').trim();
  if (Object.prototype.hasOwnProperty.call(PINNED_NICKNAME_INDEX, safe)) {
    return NEIGHBOR_AVATAR_POOL[PINNED_NICKNAME_INDEX[safe]];
  }
  const idx = computeNicknameHash(safe) % NEIGHBOR_AVATAR_POOL.length;
  return NEIGHBOR_AVATAR_POOL[idx];
}

/**
 * Nickname-unique pastel character SVG fallback when external avatar URLs fail to load.
 */
export function getUserAvatarFallback(nickname?: string | null): string {
  const safe = (nickname || '이웃').trim();
  const hash = Object.prototype.hasOwnProperty.call(PINNED_NICKNAME_INDEX, safe)
    ? PINNED_NICKNAME_INDEX[safe]
    : computeNicknameHash(safe);
  const palette = FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
  return buildPastelVectorCharacterSvg(palette);
}
