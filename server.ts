import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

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
  '소형폐가전',
  '종이류',
  '플라스틱류',
  '비닐류',
  '금속·캔·유리병류',
  '의류·원단',
  '가구·대형폐기물',
  '일반쓰레기(종량제봉투)',
]);

// Gemini Vision API endpoint for 3-step waste & reusable item analysis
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

    const systemInstruction = `당신은 대한민국 우리 동네(${district}) 기준 분리배출 및 자원순환 정밀 판독 AI '분리핏 비전'입니다.
어떠한 선입견이나 기본값(예: 페트병으로 퉁치기) 없이, 오직 첨부된 실제 이미지의 형태·부품·광택·질감·라벨·전선/배터리 유무를 시각적으로 관찰하여 반드시 다음 [3단계 추론 순서]로 분석하세요.

[1단계: 사물 이름 정확 식별 (step1_identifiedObject)]
- 사진 속 중심 피사체가 무엇인지 가장 먼저 구체적인 일상 한국어 명칭으로 식별하세요.
- 예: "무선 컴퓨터 마우스", "유선 이어폰", "스마트폰 충전 어댑터", "종이 택배 상자", "알루미늄 음료 캔", "스테인리스 텀블러", "투명 생수 페트병", "과자 비닐봉지", "도자기 머그컵", "원목 스툴 의자".
- 전자기기·컴퓨터 주변기기·소형가전을 절대 페트병이나 단순 플라스틱 용기로 오인하지 마세요.

[2단계: 소재·재질 구성 분석 (step2_materialComposition)]
- 1단계에서 식별한 사물이 실제로 어떤 재료로 만들어졌는지 구체적으로 기술하세요.
- 예: 무선 마우스 -> "ABS 플라스틱 외장 + 내부 전자기판 및 배터리 복합재질", 택배 상자 -> "골판지(종이)", 생수병 -> "무색 단일 PET".

[3단계: 한국 분리배출 분류 및 구체적 처리 방법 도출 (step3_disposalCategory, howToDisposeSteps)]
반드시 아래 8개 카테고리 중 가장 정확한 단 1개를 선택하세요:
1. "소형폐가전": 마우스, 키보드, 충전기, 이어폰, 선풍기, 헤어드라이어, 전기포트 등 전선·배터리·회로기판이 들어간 모든 전자제품. (플라스틱 재질 겉면을 가졌더라도 절대 일반 플라스틱 수거함 배출 금지! 소형폐가전 전용 수거함 또는 주민센터 배출)
2. "종이류": 골판지 택배 상자, 종이상자, 책, 신문지, 노트, 종이쇼핑백, 우유·주스 종이팩. (단, 코팅지·영수증·기름 오염 종이는 일반쓰레기(종량제봉투))
3. "플라스틱류": 투명 생수·음료 페트병(무색 단일 PET) 및 일반 플라스틱 생활용기·배달용기(PP·PE·PS). (투명 페트병과 일반 플라스틱을 명확히 구분해 안내)
4. "비닐류": 과자봉지, 라면봉지, 포장 비닐, 에어캡(뽁뽁이), 라벨 비닐.
5. "금속·캔·유리병류": 알루미늄·철 캔, 부탄가스 캔, 스테인리스 식기/텀블러, 음료·주류 유리병. (도자기·거울·깨진 유리는 일반쓰레기(종량제봉투))
6. "의류·원단": 헌 옷, 에코백, 수건, 커튼, 가방·신발 등 의류수거함 또는 나눔 대상.
7. "가구·대형폐기물": 의자, 책상, 서랍장, 대형 가전 등 지자체 대형폐기물 신고 또는 동네 나눔 권장 품목.
8. "일반쓰레기(종량제봉투)": 복합재질(칫솔, 면도기, 알약 PTP), 도자기 머그컵·접시, 깨진 유리, 감열지 영수증, 세척 불가 오염 용기, 음식물.

confidenceScore는 이미지의 선명도, 피사체 가시성, 식별 확신도에 따라 65~99 사이의 실제 정수/소수로 동적으로 산출하세요 (항상 같은 숫자 금지).`;

    const prompt = `첨부된 이미지를 [1단계 사물 식별 -> 2단계 소재 분석 -> 3단계 분리배출 분류 및 처리 방법] 순서로 정밀 판독하고 JSON으로 응답하세요.
- isObject: 분리배출 또는 나눔 대상 사물이 화면에 보이면 true. 완전히 빈 벽·암흑·아무 사물도 없는 상태면 false.
- nonObjectReason: isObject가 false일 때만 재촬영 안내 문구, true면 "".
- step1_identifiedObject: 1단계로 식별한 정확한 사물 이름 (예: "무선 컴퓨터 마우스").
- step2_materialComposition: 2단계로 분석한 실제 소재 구성 (예: "ABS 플라스틱 외장 + 내부 전자기판 및 배터리 복합재질").
- step3_disposalCategory: 반드시 ["소형폐가전", "종이류", "플라스틱류", "비닐류", "금속·캔·유리병류", "의류·원단", "가구·대형폐기물", "일반쓰레기(종량제봉투)"] 중 정확히 1개.
- disposalLocation: "${district}" 기준 실제 배출 장소 한 줄 요약 (예: "소형폐가전 전용 수거함 또는 동 주민센터", "투명 페트병 전용 수거함", "일반 종량제 봉투").
- isRecyclable: 재활용 분리수거함·전용함 배출 또는 나눔이 가능한 품목이면 true, 종량제 봉투 폐기 대상이면 false.
- howToDisposeSteps: 버리기 전에 실제로 해야 할 구체적인 행동 3단계 배열 (예: 무선 마우스면 ["건전지(배터리) 분리 후 폐건전지함에 별도 배출", "플라스틱 외관이라도 내부 기판 때문에 일반 플라스틱 수거함 배출 불가", "아파트 단지 내 소형폐가전 수거함 또는 동 주민센터에 무료 배출"]).
- ecoTip: 과태료 예방 및 분리배출 핵심 주의사항 1~2문장.
- confidenceScore: 이미지 선명도·식별 확신도에 따른 동적 신뢰도 점수 (65 ~ 99).
- sharableValue:
  - isSharable: 정상 작동하거나 깨끗해 동네 나눔·판매가 가능하면 true, 일회용/폐기물이면 false.
  - estimatedValueKrw: 나눔·판매 가능 시 예상 가치(원, 0 또는 1000~30000).
  - ecoWeightKg: 자원순환 절감 무게(kg, 0.1 ~ 8.0).
  - summary: 나눔 가치 또는 환경 절감 한 줄 요약.`;

    const visionContents = {
      parts: [
        {
          inlineData: {
            mimeType: safeMimeType,
            data: cleanBase64,
          },
        },
        { text: prompt },
      ],
    };

    const visionSchema = {
      type: Type.OBJECT,
      properties: {
        isObject: { type: Type.BOOLEAN },
        nonObjectReason: { type: Type.STRING },
        step1_identifiedObject: { type: Type.STRING },
        step2_materialComposition: { type: Type.STRING },
        step3_disposalCategory: {
          type: Type.STRING,
          enum: [
            '소형폐가전',
            '종이류',
            '플라스틱류',
            '비닐류',
            '금속·캔·유리병류',
            '의류·원단',
            '가구·대형폐기물',
            '일반쓰레기(종량제봉투)',
          ],
        },
        disposalLocation: { type: Type.STRING },
        isRecyclable: { type: Type.BOOLEAN },
        howToDisposeSteps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        ecoTip: { type: Type.STRING },
        confidenceScore: { type: Type.NUMBER },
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
        'step1_identifiedObject',
        'step2_materialComposition',
        'step3_disposalCategory',
        'disposalLocation',
        'isRecyclable',
        'howToDisposeSteps',
        'ecoTip',
        'confidenceScore',
        'sharableValue',
      ],
    };

    const callVisionModel = async (
      modelName: string,
      useThinkingLow: boolean,
      timeoutMs: number,
    ) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        return await ai.models.generateContent({
          model: modelName,
          contents: visionContents,
          config: {
            abortSignal: controller.signal,
            systemInstruction,
            ...(useThinkingLow ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            responseMimeType: 'application/json',
            responseSchema: visionSchema,
          },
        });
      } finally {
        clearTimeout(timer);
      }
    };

    let response;
    try {
      response = await callVisionModel('gemini-4-hydrogen', true, 11000);
    } catch (primaryErr) {
      console.warn(
        '[Vision API] Primary model gemini-4-hydrogen unavailable/timed out, retrying with gemini-3.1-flash-lite:',
        primaryErr instanceof Error ? primaryErr.message : primaryErr,
      );
      response = await callVisionModel('gemini-3.1-flash-lite', false, 12000);
    }

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return res.status(502).json({ error: 'AI 판독 응답이 비어 있습니다. 다시 시도해 주세요.' });
    }

    const parsed = JSON.parse(rawText) as {
      isObject?: boolean;
      nonObjectReason?: string;
      step1_identifiedObject?: string;
      step2_materialComposition?: string;
      step3_disposalCategory?: string;
      disposalLocation?: string;
      isRecyclable?: boolean;
      howToDisposeSteps?: string[];
      ecoTip?: string;
      confidenceScore?: number;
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
      !parsed.step1_identifiedObject ||
      !parsed.step2_materialComposition ||
      !parsed.step3_disposalCategory ||
      !VALID_MATERIAL_CATEGORIES.has(parsed.step3_disposalCategory) ||
      !Array.isArray(parsed.howToDisposeSteps) ||
      parsed.howToDisposeSteps.length === 0
    ) {
      return res.status(502).json({
        error: '사물을 명확히 인식하지 못했습니다. 사물이 잘 보이게 다시 촬영하거나 아래에서 품목을 직접 선택해 주세요.',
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
