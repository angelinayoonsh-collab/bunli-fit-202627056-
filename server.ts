import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '12mb' }));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const VALID_MATERIAL_CATEGORIES = new Set([
  '종이류',
  '플라스틱류',
  '비닐류',
  '금속·캔·유리병류',
  '음식물 쓰레기 및 일반쓰레기',
]);

// Gemini Vision API endpoint for waste & reusable item analysis
app.post('/api/vision/analyze', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', district = '인천 미추홀구 용현동' } = req.body ?? {};

    if (typeof imageBase64 !== 'string' || imageBase64.length < 20) {
      return res.status(400).json({ error: '유효한 이미지 데이터가 필요합니다.' });
    }

    const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const safeMimeType = allowedMimeTypes.has(mimeType) ? mimeType : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    if (!cleanBase64 || cleanBase64.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: '이미지 크기가 너무 크거나 형식이 올바르지 않습니다.' });
    }

    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY가 설정되지 않았습니다. 환경 변수 설정 후 다시 시도해 주세요.',
      });
    }

    const systemInstruction = `당신은 대한민국 우리 동네(${district}) 기준 분리배출 및 자원순환 정밀 판독 전문가 '분리핏 AI'입니다.
반드시 업로드된 이미지의 실제 시각적 특징(표면 광택, 재질 질감, 투명도, 굴절·반사, 형태, 라벨·인쇄·섬유 결 등)을 면밀히 관찰한 뒤, 절대 플라스틱으로 일괄 추측하지 말고 아래 [5대 핵심 분리배출 분류 체계] 중 가장 정확한 단 1가지 materialCategory로 판정하세요.

[5대 핵심 분리배출 분류 체계 — 반드시 아래 5개 문자열 중 정확히 1개만 선택]
1. "종이류": 골판지 택배박스, 종이상자, 신문지, 책, 노트, 종이쇼핑백, 종이컵, 우유·주스 종이팩 등.
   - 주의: 우유팩·두유팩은 subMaterialDetail에 "종이팩 (우유·주스팩)"으로 구분하여 일반 폐지와 섞지 않도록 안내.
   - 예외: 비닐 코팅된 전단지, 감열지 영수증, 기름이나 음식물에 심하게 젖고 오염된 종이는 재활용이 불가하므로 반드시 "음식물 쓰레기 및 일반쓰레기"로 분류!
2. "플라스틱류": 투명 생수·음료 페트병, 일반 플라스틱 용기, 세제통, 샴푸통, 배달용기, 반찬통, 요거트병 등.
   - 핵심 구분: subMaterialDetail과 disposalSteps에서 반드시 [투명 페트병(무색 단일 PET)]과 [일반 플라스틱(PP·PE·PS·유색)]의 배출 방법 차이를 명확히 구분해 안내!
   - 예외: 세척 불가능할 정도로 붉은 양념·기름때가 심하게 착색·오염된 배달용기는 "음식물 쓰레기 및 일반쓰레기"로 분류!
3. "비닐류": 과자봉지, 라면봉지, 일회용 비닐봉투, 택배 포장 비닐, 에어캡(뽁뽁이), 라벨 비닐 등. (단, 씻어내지 못할 정도로 음식물·기름이 묻었으면 일반쓰레기 안내)
4. "금속·캔·유리병류": 알루미늄·철 음료 캔, 통조림 캔, 다 비운 부탄가스 캔, 스테인리스 텀블러·금속 식기, 음료·주류·소스 유리병 등.
   - 핵심 구분: subMaterialDetail과 disposalSteps에서 [금속·캔류]인지 [유리병]인지 명확히 구분하여 안내!
   - 예외: 깨진 유리, 거울, 도자기(머그컵·접시), 내열유리는 재활용 불가하므로 반드시 "음식물 쓰레기 및 일반쓰레기"로 분류!
5. "음식물 쓰레기 및 일반쓰레기": 음식물 잔여물, 과일 껍질, 치킨 뼈·달걀 껍데기, 심하게 오염된 용기, 복합재질(칫솔, 면도기, 프링글스 통, 알약 PTP 포장재, 감열지 영수증, 코팅 종이, 고무장갑·슬리퍼, 스티로폼 과일 포장망), 도자기·거울·깨진 유리, 그리고 가구·대형폐기물·소형가전·폐건전지 등 일반/전용 배출 및 나눔이 우선 검토되어야 하는 품목. (소형가전·폐건전지는 폐기 시 전용 수거함, 가구는 대형폐기물 신고 또는 동네 나눔 우선 권장을 subMaterialDetail과 disposalSteps에 명확히 적기)

사물이 정면이 아닌 측면·위에서 내려다본 각도·기울어진 각도로 촬영되었더라도 시각적 재질 단서를 끝까지 분석해 정확하게 판독하세요.`;

    const prompt = `첨부 이미지를 시각적으로 정밀 분석하여 아래 JSON 스키마에 맞춰 응답하세요.
- isObject: 분리배출 또는 동네 나눔 대상 '사물'이면 true. 사람 얼굴·셀카·빈 벽·천장·완전한 암흑 등 사물을 전혀 식별할 수 없을 때만 false.
- nonObjectReason: isObject가 false일 때만 재촬영 안내 문구 작성, true면 "".
- itemName: 슬래시(/) 없이 사물 본연의 정확한 한국어 품목명 (예: "골판지 택배 종이박스", "투명 생수 페트병", "일회용 플라스틱 배달용기", "알루미늄 음료 캔", "투명 소주 유리병", "과자 포장 비닐봉지", "도자기 머그컵", "원목 스툴 의자", "소형 선풍기").
- materialCategory: 반드시 ["종이류", "플라스틱류", "비닐류", "금속·캔·유리병류", "음식물 쓰레기 및 일반쓰레기"] 중 정확히 1개만 입력.
- subMaterialDetail: 세부 재질 및 배출 구분 한 줄 (예: "투명 페트병 (무색 PET · 전용 수거함)", "일반 플라스틱 (PP · 일반 플라스틱함)", "골판지 · 일반 종이류", "종이팩 (우유·주스팩 · 전용함)", "알루미늄·철 캔류", "음료·소스 유리병", "포장 비닐·에어캡", "가구·소형가전 (나눔 우선 · 전용함/대형폐기물)", "복합재질 / 재활용 불가 일반쓰레기").
- isRecyclable: 재활용 분리수거함 또는 소형가전 전용함 배출·나눔 가능 품목이면 true, 오염·복합재질·도자기·깨진 유리·음식물 일반쓰레기 대상이면 false.
- disposalSteps: "${district}" 기준 실제 실천 순서 3단계 배열 (정확히 3개의 구체적 한국어 문장). 투명 페트병이면 '라벨 제거·압착·뚜껑 닫고 전용함'을, 일반 플라스틱이면 '세척·라벨 제거 후 일반 플라스틱함'을, 종이류면 '테이프·송장 제거 후 펼치기'를, 금속/유리병이면 각각의 올바른 배출법을, 가구·소형가전이면 나눔 우선 확인·전용함 또는 대형폐기물 신청을 반영하세요.
- ecoTip: 분리배출 주의사항, 과태료 예방 또는 환경 절감 팁 1~2문장.
- confidence: 판독 신뢰도 (88.0 ~ 99.6 숫자).
- sharableValue:
  - isSharable: 오염·파손 없는 생활용품·가전·가구·식기 등으로 동네 이웃 나눔·알뜰판매가 가능하면 true, 1회용 쓰레기/폐용기면 false.
  - estimatedValueKrw: 나눔·판매 가능 시 예상 가치(원, 0 또는 1000~30000), 불가 시 0.
  - ecoWeightKg: 절감 폐기물 무게(kg, 0.1 ~ 8.0).
  - summary: 나눔 가치 또는 환경 절감 한 줄 요약.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMimeType,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isObject: { type: Type.BOOLEAN },
            nonObjectReason: { type: Type.STRING },
            itemName: { type: Type.STRING },
            materialCategory: {
              type: Type.STRING,
              enum: [
                '종이류',
                '플라스틱류',
                '비닐류',
                '금속·캔·유리병류',
                '음식물 쓰레기 및 일반쓰레기',
              ],
            },
            subMaterialDetail: { type: Type.STRING },
            isRecyclable: { type: Type.BOOLEAN },
            disposalSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            ecoTip: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            sharableValue: {
              type: Type.OBJECT,
              properties: {
                isSharable: { type: Type.BOOLEAN },
                estimatedValueKrw: { type: Type.NUMBER },
                ecoWeightKg: { type: Type.NUMBER },
                summary: { type: Type.STRING },
              },
              required: ['isSharable', 'estimatedValueKrw', 'ecoWeightKg', 'summary'],
            },
          },
          required: [
            'isObject',
            'nonObjectReason',
            'itemName',
            'materialCategory',
            'subMaterialDetail',
            'isRecyclable',
            'disposalSteps',
            'ecoTip',
            'confidence',
            'sharableValue',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return res.status(502).json({ error: 'AI 판독 응답이 비어 있습니다. 다시 시도해 주세요.' });
    }

    const parsed = JSON.parse(rawText) as {
      isObject?: boolean;
      nonObjectReason?: string;
      itemName?: string;
      materialCategory?: string;
      subMaterialDetail?: string;
      isRecyclable?: boolean;
      disposalSteps?: string[];
      ecoTip?: string;
      confidence?: number;
      sharableValue?: {
        isSharable?: boolean;
        estimatedValueKrw?: number;
        ecoWeightKg?: number;
        summary?: string;
      };
    };

    if (parsed.isObject === false) {
      return res.json(parsed);
    }

    if (
      !parsed.itemName ||
      !parsed.materialCategory ||
      !VALID_MATERIAL_CATEGORIES.has(parsed.materialCategory) ||
      !Array.isArray(parsed.disposalSteps) ||
      parsed.disposalSteps.length === 0
    ) {
      return res.status(502).json({
        error: '사물의 재질을 명확하게 판독하지 못했습니다. 사물이 중앙에 잘 보이도록 다시 촬영해 주세요.',
      });
    }

    return res.json(parsed);
  } catch (err: unknown) {
    console.error('Gemini Vision analyze error:', err);
    const message = err instanceof Error ? err.message : 'AI 분석 중 오류가 발생했습니다.';
    return res.status(500).json({ error: message });
  }
});

// Korean reverse geocoding proxy via OpenStreetMap Nominatim (accept-language=ko)
app.get('/api/geocode/reverse', async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return res.status(400).json({ error: '유효한 위도/경도 값이 필요합니다.' });
    }

    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=18&addressdetails=1&accept-language=ko`;
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'ko',
        'User-Agent': 'BoonriFit-EcoApp/1.0 (https://boonrifit.kr)',
      },
    });

    if (!response.ok) {
      return res.status(502).json({ error: '주소 변환 서버 응답 오류' });
    }

    const data = (await response.json()) as {
      address?: Record<string, string>;
      display_name?: string;
    };

    const addr = data.address ?? {};
    const province = addr.province || addr.state || '';
    const city = addr.city || province || '';
    const gu = addr.borough || addr.county || addr.city_district || addr.district || '';
    const dongCandidates = [
      addr.quarter,
      addr.neighbourhood,
      addr.suburb,
      addr.village,
      addr.town,
      addr.hamlet,
    ].filter((v): v is string => Boolean(v && v.trim()));
    const dong = dongCandidates[0] || '';

    const parts = [province && province !== city ? province : '', city, gu, dong].filter(Boolean);
    const fullAddress = parts.length > 0 ? parts.join(' ') : (data.display_name ?? '대한민국 현재 위치');

    return res.json({
      fullAddress,
      province,
      city,
      gu,
      dong: dong || gu || city || '현재 동네',
      dongCandidates,
      lat,
      lon,
    });
  } catch (err) {
    console.error('Reverse geocode error:', err);
    return res.status(500).json({ error: '현재 위치를 주소로 변환하지 못했습니다.' });
  }
});

// Korean administrative district search proxy
app.get('/api/geocode/search', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q || q.length > 60) {
      return res.json({ results: [] });
    }

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=kr&addressdetails=1&limit=8&accept-language=ko`;
    const response = await fetch(url, {
      headers: {
        'Accept-Language': 'ko',
        'User-Agent': 'BoonriFit-EcoApp/1.0 (https://boonrifit.kr)',
      },
    });

    if (!response.ok) {
      return res.json({ results: [] });
    }

    const items = (await response.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
      address?: Record<string, string>;
    }>;

    const results = items.map((item) => {
      const addr = item.address ?? {};
      const city = addr.city || addr.province || addr.state || '';
      const gu = addr.borough || addr.county || addr.city_district || addr.district || '';
      const dong = addr.quarter || addr.neighbourhood || addr.suburb || addr.town || addr.village || '';
      const fullName = [city, gu, dong].filter(Boolean).join(' ') || item.display_name.split(',').slice(0, 3).join(' ');
      return {
        fullName,
        dong: dong || gu || fullName,
        lat: Number(item.lat),
        lon: Number(item.lon),
      };
    });

    return res.json({ results });
  } catch {
    return res.json({ results: [] });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BoonriFit server listening on http://localhost:${PORT}`);
  });
}

startServer();
