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

    const prompt = `당신은 대한민국 우리 동네(${district}) 기준 분리배출 및 자원순환 전문가 '분리핏 AI'입니다.
첨부된 사진을 분석해서 아래 규칙에 따라 JSON으로 응답하세요.

1. 먼저 사진이 분리배출 또는 동네 나눔 대상 '사물(물건, 용기, 가전, 포장재, 가구, 생활용품 등)'인지 판별하세요.
   - 만약 사람의 얼굴/셀카, 빈 벽, 천장, 바닥만 찍힌 사진, 너무 어둡거나 아무 사물도 식별되지 않는 이미지라면 is_object를 false로 설정하고 non_object_reason에 친절한 한국어 안내 메시지를 작성하세요.
2. 사물이 맞다면(is_object: true):
   - item_name: 한국어로 구체적인 품목명 (예: "라벨 부착 음료 페트병", "스텐 보온보냉 텀블러", "오염된 치킨 배달 종이상자")
   - disposal_type: "${district}" 우리 동네 기준 지정 배출 유형 (예: "세척 후 투명페트병 전용 분리배출")
   - confidence: 판독 신뢰도 (85.0 ~ 99.6 사이 숫자)
   - fine_warning: 혼합 배출 또는 규정 위반 시 예상 과태료 안내 (1~2문장)
   - steps: 실천 3단계 배열 (정확히 3개의 한국어 문장, 각 25자~45자 내외)
   - reusable_suggestion: 아직 깨끗해 보여서 이웃과 나눔/판매할 수 있는 생활용품·가구·가전·텀블러 등이면 true, 일회용 쓰레기·음식물·파손 폐기물이면 false
   - eco_weight_kg: 이 물건 1개 순환/올바른 배출 시 예상 절감 폐기물 무게 (kg, 숫자 0.1 ~ 8.0)`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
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
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            is_object: { type: Type.BOOLEAN },
            non_object_reason: { type: Type.STRING },
            item_name: { type: Type.STRING },
            disposal_type: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            fine_warning: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            reusable_suggestion: { type: Type.BOOLEAN },
            eco_weight_kg: { type: Type.NUMBER },
          },
          required: [
            'is_object',
            'non_object_reason',
            'item_name',
            'disposal_type',
            'confidence',
            'fine_warning',
            'steps',
            'reusable_suggestion',
            'eco_weight_kg',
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
