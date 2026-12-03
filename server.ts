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
        error: 'GEMINI_API_KEY가 설정되지 않았습니다. Settings > Secrets에서 API 키를 확인해 주세요.',
      });
    }

    const systemInstruction = `당신은 대한민국 우리 동네(${district}) 기준 분리배출 및 자원순환 전문가 '분리핏 AI'입니다.
사물이 정면이 아닌 측면, 위에서 내려다본 각도(탑뷰), 기울어진 각도, 또는 일부가 가려진 상태로 촬영되었더라도 전체 형태와 재질을 추론하여 정확한 품목명, 단일 핵심 재질명, 재활용 분리배출 방법, 깨끗한 상태일 경우의 예상 나눔·판매 가치를 즉시 JSON으로 반환하라.

[재질 분류 엄격 규칙 — 절대 두 재질을 '/'나 '·'로 합쳐 부르지 말 것]
반드시 아래 10가지 단일 분류 중 가장 정확한 1가지만 선택해 material_type에 넣으세요:
1. "투명 페트병": 생수병, 투명 탄산음료·차 음료 페트병처럼 투명하고 얇은 무색 단일 PET 재질인 경우에만 판정 (배출법: 내용물 비우고 라벨 제거 후 찌그러뜨려 뚜껑을 닫아 투명 페트병 전용 수거함에 배출)
2. "플라스틱 (PP·PE·PS·유색)": 일회용 배달용기, 반찬통, 샴푸·세제통, 요거트병, 불투명·유색 플라스틱 컵 및 생활용품인 경우 판정 (배출법: 라벨·이물질을 깨끗이 씻어 일반 플라스틱류 수거함에 배출)
3. "캔류 (알루미늄·철)": 음료 캔, 통조림 캔, 다 비운 부탄가스 캔 등
4. "유리병": 깨지지 않은 음료·주류·소스 유리병
5. "종이류": 신문지, 택배 종이박스, 책·노트 등 코팅되지 않은 종이
6. "종이팩 (우유·주스팩)": 씻어 펼친 우유팩·두유팩·주스팩
7. "비닐류": 과자봉지, 택배 에어캡, 비닐봉투 등
8. "소형가전": 선풍기, 전기포트, 스탠드, 보조배터리 등 소형 전자제품
9. "의류·원단": 입을 수 있는 옷, 에코백, 수건, 원단 제품
10. "일반쓰레기 (종량제봉투)": 세척이 불가능할 정도로 기름기·음식물이 묻어 오염된 플라스틱·종이, 깨진 유리·거울·도자기, 복합재질(칫솔·프링글스 통·알약 PTP·영수증)인 경우 반드시 일반쓰레기로 분기 판정.

[오염·파손 판별 규칙]
같은 플라스틱이나 유리라도 음식물·기름때 오염이 심하거나 깨지고 파손된 상태가 보이면 재활용이 아니라 반드시 material_type을 "일반쓰레기 (종량제봉투)"로 판정하세요.`;

    const prompt = `첨부된 이미지를 분석해 아래 JSON 필드를 정확히 채워 응답하세요:
1. is_object: 분리배출 또는 동네 나눔 대상 '사물'이면 true. 사람 얼굴/셀카, 빈 벽, 천장만 찍혀 사물을 식별할 수 없을 때만 false.
2. non_object_reason: is_object가 false일 때 친절한 한국어 재촬영 안내, true일 때는 빈 문자열("").
3. item_name: 슬래시(/) 없이 사물 본연의 명확한 단일 품목명 (예: "투명 생수 페트병", "일회용 배달용기", "스텐 텀블러", "깨진 유리컵").
4. material_type: 위 10가지 단일 재질 분류명 중 정확히 1개만 입력 (절대 "플라스틱/페트"처럼 합치지 말 것).
5. disposal_type: "${district}" 우리 동네 기준 단일 지정 배출 장소/유형 (예: "투명 페트병 전용 수거함", "일반 플라스틱류 수거함", "일반쓰레기 (종량제봉투)").
6. confidence: 판독 신뢰도 (88.0 ~ 99.6 숫자).
7. fine_warning: 혼합 배출 또는 오염·파손 배출 위반 시 예상 과태료 안내 (1~2문장).
8. steps: 실천 3단계 배열 (정확히 3개의 한국어 문장, 각 25~45자).
9. reusable_suggestion: 오염·파손 없이 깨끗해서 이웃 나눔·알뜰판매가 가능한 물품이면 true, 일회용 쓰레기·오염·파손품이면 false.
10. eco_weight_kg: 예상 절감 폐기물 무게 (kg, 0.1 ~ 8.0).
11. estimated_value_krw: 깨끗한 상태일 경우 예상 나눔·알뜰판매 가치(원, 0 또는 1000~30000 정수).`;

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
            is_object: { type: Type.BOOLEAN },
            non_object_reason: { type: Type.STRING },
            item_name: { type: Type.STRING },
            material_type: { type: Type.STRING },
            disposal_type: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            fine_warning: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            reusable_suggestion: { type: Type.BOOLEAN },
            eco_weight_kg: { type: Type.NUMBER },
            estimated_value_krw: { type: Type.NUMBER },
          },
          required: [
            'is_object',
            'non_object_reason',
            'item_name',
            'material_type',
            'disposal_type',
            'confidence',
            'fine_warning',
            'steps',
            'reusable_suggestion',
            'eco_weight_kg',
            'estimated_value_krw',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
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

    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=16&addressdetails=1&accept-language=ko`;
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
    const city = addr.city || addr.province || addr.state || '';
    const gu = addr.borough || addr.county || addr.city_district || addr.district || '';
    const dong = addr.quarter || addr.neighbourhood || addr.suburb || addr.town || addr.village || '';

    const parts = [city, gu, dong].filter(Boolean);
    const fullAddress = parts.length > 0 ? parts.join(' ') : (data.display_name ?? '대한민국 현재 위치');

    return res.json({
      fullAddress,
      city,
      gu,
      dong: dong || gu || city || '현재 동네',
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
