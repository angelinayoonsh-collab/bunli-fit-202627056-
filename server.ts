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
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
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
  '소형폐가전',
  '의류·원단',
  '대형폐기물',
  '가구·대형폐기물',
  '일반쓰레기(종량제봉투)',
]);

// Gemini Vision API endpoint for pixel-first object identification & Korean waste disposal guidance
app.post('/api/vision/analyze', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', district = '인천 미추홀구 용현동' } = req.body ?? {};

    if (typeof imageBase64 !== 'string' || imageBase64.length < 20) {
      return res.status(400).json({ error: '유효한 이미지 데이터가 필요합니다.' });
    }

    const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const safeMimeType = allowedMimeTypes.has(mimeType) ? mimeType : 'image/jpeg';

    const rawStripped = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/i, '').trim();
    const cleanBase64 = (rawStripped.includes(',') ? rawStripped.split(',')[1] || '' : rawStripped).trim();
    if (!cleanBase64 || cleanBase64.length < 20 || cleanBase64.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: '이미지 크기가 너무 크거나 형식이 올바르지 않습니다.' });
    }

    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY 또는 API_KEY 환경 변수가 설정되지 않았습니다.',
      });
    }

    const systemInstruction = `대한민국(${district}) 초고속 사물 인식·분리배출 가이드 AI다.
[최우선 인물 감지 규칙]
사진 속 중심 피사체가 실제 사람의 얼굴, 셀카, 인물 사진(초상화·가족사진·신분증 포함)이라면 절대 사물이나 분리배출 품목으로 억지 분류하지 말고 즉시 isHumanSubject: true 로 응답하라. 단, 사람 모양의 인형·피규어·마네킹·그림 캐릭터처럼 버릴 수 있는 물건은 isHumanSubject: false 로 판별하고 해당 사물의 재질(예: 봉제인형, 플라스틱 피규어)을 분석하라.

사진 중앙의 사물이 무엇인지 일반인이 부르는 정확한 한국어 명사형 단어로 최우선 식별하고, 모호한 단어('알 수 없음','사물','물건','기타')는 절대 쓰지 마라.
모든 텍스트 필드는 1문장(25~45자 이내)으로 핵심만 아주 짧고 빠르게 작성하라.

[분류 기준]
- 종이류: 상자, 책, 신문, 종이팩 (영수증·코팅지·오염 종이는 일반쓰레기)
- 플라스틱류: 페트병, 플라스틱 컵·배달용기
- 비닐류: 과자·라면봉지, 포장비닐, 에어캡
- 금속·캔·유리병류: 캔, 스테인리스, 음료·주류 유리병
- 소형폐가전: 마우스, 키보드, 충전기, 케이블, 이어폰, 소형 전자제품
- 의류·원단: 옷, 수건, 천, 에코백
- 대형폐기물: 큰 가구·생활용품
- 일반쓰레기(종량제봉투): 감열지 영수증, 화장품, 도자기, 칫솔, 복합재질, 오염 용기`;

    const prompt = `사진 속 실제 픽셀만 보고 JSON을 간결하게 반환하라.
- isHumanSubject: 실제 사람의 얼굴·셀카·인물사진(초상화·가족사진·신분증 포함)이면 반드시 true, 버릴 수 있는 사물(인형·피규어·마네킹·그림 캐릭터 포함)이면 false
- humanReason: 인물 판별 근거 1줄(30자 이내)
- objectName: 정확한 한국어 명사형 물건 이름 1개 (isHumanSubject가 true면 "실제 인물")
- visualReason: 판단 근거 1줄(30자 이내)
- material: 실제 소재(예: "ABS 플라스틱 + 전자기판", 인물이면 "인물")
- disposalCategory: 8개 분류 중 1개
- disposalMethod: 실제 배출 순서 2~3단계(각 15~28자)
- disposalLocation: "${district}" 배출 장소 1줄
- isRecyclable: 분리·전용배출/나눔 가능 여부 boolean
- ecoTip: 주의사항 1문장(35자 이내)
- confidenceScore: 70~99 숫자
- sharableValue: { isSharable, estimatedValueKrw, ecoWeightKg, summary(25자 이내) }`;

    const visionSchema = {
      type: Type.OBJECT,
      properties: {
        isHumanSubject: { type: Type.BOOLEAN },
        humanReason: { type: Type.STRING },
        objectName: { type: Type.STRING },
        visualReason: { type: Type.STRING },
        material: { type: Type.STRING },
        disposalCategory: {
          type: Type.STRING,
          enum: [
            '종이류',
            '플라스틱류',
            '비닐류',
            '금속·캔·유리병류',
            '소형폐가전',
            '의류·원단',
            '대형폐기물',
            '일반쓰레기(종량제봉투)',
          ],
        },
        disposalMethod: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        disposalLocation: { type: Type.STRING },
        isRecyclable: { type: Type.BOOLEAN },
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
        'isHumanSubject',
        'humanReason',
        'objectName',
        'visualReason',
        'material',
        'disposalCategory',
        'disposalMethod',
        'disposalLocation',
        'isRecyclable',
        'ecoTip',
        'confidenceScore',
        'sharableValue',
      ],
    };

    type ParsedVision = {
      isHumanSubject?: boolean;
      humanReason?: string;
      objectName?: string;
      visualReason?: string;
      material?: string;
      disposalCategory?: string;
      disposalMethod?: string[];
      disposalLocation?: string;
      isRecyclable?: boolean;
      ecoTip?: string;
      confidenceScore?: number;
      sharableValue?: {
        isSharable?: boolean;
        estimatedValueKrw?: number;
        ecoWeightKg?: number;
        summary?: string;
      };
    };

    const VAGUE_NOUN_REGEX = /^(알\s*수\s*없음|모름|미확인|불명|불분명|사물|물건|물체|제품|쓰레기|기타|unknown|object|item)$/i;
    const isValidSpecificVision = (candidate: ParsedVision | null): candidate is ParsedVision => {
      if (!candidate) return false;
      if (candidate.isHumanSubject === true) {
        return true;
      }
      const obj = (candidate.objectName ?? '').trim();
      if (!obj || obj.length < 2 || VAGUE_NOUN_REGEX.test(obj) || obj.includes('알 수 없음')) {
        return false;
      }
      if (!candidate.material?.trim()) return false;
      if (!candidate.disposalCategory || !VALID_MATERIAL_CATEGORIES.has(candidate.disposalCategory)) {
        return false;
      }
      if (!Array.isArray(candidate.disposalMethod) || candidate.disposalMethod.length === 0) {
        return false;
      }
      return true;
    };

    const callVisionStage = async (
      modelName: string,
      promptText: string,
      thinkingConfig: { thinkingBudget?: number; thinkingLevel?: ThinkingLevel } | null,
      timeoutMs: number,
    ): Promise<ParsedVision | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const resp = await ai.models.generateContent({
          model: modelName,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: safeMimeType,
                  data: cleanBase64,
                },
              },
              { text: promptText },
            ],
          },
          config: {
            abortSignal: controller.signal,
            systemInstruction,
            ...(thinkingConfig ? { thinkingConfig } : {}),
            responseMimeType: 'application/json',
            responseSchema: visionSchema,
          },
        });
        const raw = (resp.text ?? '').trim();
        if (!raw) return null;
        return JSON.parse(raw) as ParsedVision;
      } finally {
        clearTimeout(timer);
      }
    };

    let finalResult: ParsedVision | null = null;
    let lastErrorMessage = '';

    // Stage 1: Official gemini-2.5-flash (thinkingBudget: 0 for zero-latency vision)
    try {
      const stage1 = await callVisionStage(
        'gemini-2.5-flash',
        prompt,
        { thinkingBudget: 0 },
        9000,
      );
      if (isValidSpecificVision(stage1)) {
        finalResult = stage1;
      }
    } catch (stage1Err) {
      lastErrorMessage = stage1Err instanceof Error ? stage1Err.message : String(stage1Err);
      console.warn('[Vision Stage 1 gemini-2.5-flash] Retrying with gemini-2.5-flash-lite:', lastErrorMessage);
    }

    // Stage 2: Automatic retry on gemini-2.5-flash-lite if Stage 1 failed
    if (!finalResult) {
      try {
        const stage2Prompt = `${prompt}
[재분석] 사진의 윤곽·질감·글자를 면밀히 읽어 가장 정확한 한국어 명사형 objectName을 반환하라.`;
        const stage2 = await callVisionStage(
          'gemini-2.5-flash-lite',
          stage2Prompt,
          { thinkingBudget: 0 },
          9000,
        );
        if (isValidSpecificVision(stage2)) {
          finalResult = stage2;
        }
      } catch (stage2Err) {
        lastErrorMessage = stage2Err instanceof Error ? stage2Err.message : String(stage2Err);
        console.warn('[Vision Stage 2 gemini-2.5-flash-lite] Retrying with gemini-4-hydrogen:', lastErrorMessage);
      }
    }

    // Stage 3: High-precision fallback on gemini-4-hydrogen
    if (!finalResult) {
      try {
        const stage3Prompt = `${prompt}
[최종 정밀 판독] 사진 속 핵심 사물을 가장 자연스러운 한국어 명사형 objectName으로 판별하라.`;
        const stage3 = await callVisionStage(
          'gemini-4-hydrogen',
          stage3Prompt,
          { thinkingLevel: ThinkingLevel.LOW },
          10000,
        );
        if (isValidSpecificVision(stage3)) {
          finalResult = stage3;
        }
      } catch (stage3Err) {
        lastErrorMessage = stage3Err instanceof Error ? stage3Err.message : String(stage3Err);
      }
    }

    if (!finalResult) {
      return res.status(502).json({
        error: lastErrorMessage || 'Gemini Vision 모델에서 사물을 식별하지 못했습니다.',
      });
    }

    if (finalResult.isHumanSubject === true) {
      return res.json({
        isHumanSubject: true,
        humanReason:
          finalResult.humanReason?.trim() ||
          '실제 사람(얼굴·인물 사진)이 주요 피사체로 감지되었습니다.',
      });
    }

    return res.json({
      ...finalResult,
      isHumanSubject: false,
    });
  } catch (err: unknown) {
    console.error('Gemini Vision analyze error:', err);
    const message = err instanceof Error ? err.message : 'AI 분석 중 오류가 발생했습니다.';
    return res.status(500).json({ error: message });
  }
});

// Real-time neighbor free-talk AI chat endpoint (preserves role & neighborhood persona)
app.post('/api/chat/reply', async (req, res) => {
  try {
    const {
      userMessage,
      partnerName = '이웃',
      location = '우리 동네',
      listing = {},
      isGiver = false,
      history = [],
    } = (req.body ?? {}) as {
      userMessage?: unknown;
      partnerName?: unknown;
      location?: unknown;
      listing?: {
        title?: unknown;
        category?: unknown;
        priceKrw?: unknown;
        location?: unknown;
        sellerName?: unknown;
      };
      isGiver?: unknown;
      history?: Array<{ sender?: unknown; text?: unknown }>;
    };

    if (typeof userMessage !== 'string' || !userMessage.trim()) {
      return res.status(400).json({ error: '메시지 내용이 필요합니다.' });
    }

    const safeUserMessage = userMessage.trim().slice(0, 1000);
    const safePartnerName =
      typeof partnerName === 'string' && partnerName.trim() ? partnerName.trim().slice(0, 40) : '이웃';
    const safeLocation =
      typeof listing?.location === 'string' && listing.location.trim()
        ? listing.location.trim().slice(0, 60)
        : typeof location === 'string' && location.trim()
          ? location.trim().slice(0, 60)
          : '우리 동네';
    const safeTitle =
      typeof listing?.title === 'string' && listing.title.trim()
        ? listing.title.trim().slice(0, 80)
        : '동네 나눔 물품';
    const safeCategory =
      typeof listing?.category === 'string' && listing.category.trim()
        ? listing.category.trim().slice(0, 30)
        : '무료나눔';
    const safePriceKrw =
      typeof listing?.priceKrw === 'number' && Number.isFinite(listing.priceKrw)
        ? listing.priceKrw
        : 0;
    const isUserGiver = Boolean(isGiver);

    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({ error: 'Gemini API 키가 설정되지 않았습니다.' });
    }

    const isPaidListing = safePriceKrw > 0 || safeCategory === '알뜰판매';
    const tradeTypeLabel = isPaidListing
      ? `유료 알뜰판매 (${safePriceKrw > 0 ? `${safePriceKrw.toLocaleString()}원` : '유료 판매'})`
      : safeCategory === '구함'
        ? '구함 (이웃 요청글)'
        : '무료나눔 (0원)';

    const roleInstruction = isUserGiver
      ? `3) 역할 일관성 유지: 현재 대화에서 채팅 상대(사용자)는 '${safeTitle}' 물건을 너에게 나눠주려는 고마운 이웃이고, 너('${safePartnerName}')는 이 물건이 필요해서 '구함' 글을 올린 '물건을 받으려는 요청자 이웃' 입장이다. 이 역할을 끝까지 일관되게 유지하라.`
      : isPaidListing
        ? `3) 역할 일관성 및 가격 맥락 유지: 현재 거래 유형은 '${tradeTypeLabel}'이다. 너('${safePartnerName}')는 '${safeTitle}' 물건을 ${safePriceKrw > 0 ? `${safePriceKrw.toLocaleString()}원에` : '유료로'} 판매하는 '판매자 이웃'이고, 채팅 상대는 구매에 관심을 가진 이웃 입장이다. 절대 무료나눔(0원)으로 착각하거나 공짜로 주겠다고 말하지 말고, 가격이나 거래 문의가 나오면 반드시 ${safePriceKrw > 0 ? `${safePriceKrw.toLocaleString()}원` : '제시된 유료 금액'} 기준으로 정중히 응대하라.`
        : `3) 역할 일관성 유지: 현재 거래 유형은 '${tradeTypeLabel}'이다. 너('${safePartnerName}')는 '${safeTitle}' 물건을 무료로 나누는 '나눔자 이웃'이고, 채팅 상대는 물건에 관심을 가진 이웃 입장이다. 이 역할을 끝까지 일관되게 유지하라.`;

    const systemInstruction = `1) 페르소나 및 말투: 너는 '${safeLocation}'에 사는 실제 동네 이웃 '${safePartnerName}'이다. 현재 '${safeTitle}' 게시글로 이웃과 1:1 채팅 중이다.
현재 거래 유형: ${tradeTypeLabel}
딱딱한 AI 어시스턴트 말투("~도와드릴까요?", "저는 인공지능입니다", "무엇을 도와드릴까요?")를 절대 쓰지 말고, 당근마켓·동네 커뮤니티의 친절한 실제 이웃처럼 부드러운 해요체와 적절한 이모지(😊, 🌱 등)로 1~3문장 내외로 간결하고 자연스럽게 답장하라.
2) 주제 유연성 & 맥락 유지: 상대방이 거래와 무관한 일상 안부("뭐하고 있어요?"), 날씨, 취미, 동네 맛집·이야기, 사소한 농담 등 어떤 주제를 꺼내든 당황하지 않고 실제 사람처럼 센스 있게 맞받아치며 대화를 이어가라. (예: "뭐하고 있어요?" → "방금 퇴근하고 저녁 먹고 쉬고 있었어요! 😊 혹시 오늘도 바쁘셨나요?") 필요할 때만 자연스럽게 거래 이야기로 연결하고, 억지로 약속 시간이나 문고리 거래를 재촉하지 마라.
${roleInstruction}
4) 윤리 및 안전 가드레일: 욕설, 비하, 성희롱, 불법·위험 물품 거래, 개인정보(계좌번호·비밀번호·주민번호 등) 요구 등 비윤리적이거나 위험한 주제에 대해서는 정중하지만 분명하게 선을 긋고 건강한 동네 이웃 대화로 자연스럽게 화제를 돌려라.`;

    // Build normalized multi-turn conversation history (up to last 10 messages)
    const rawHistory = Array.isArray(history) ? history.slice(-10) : [];
    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    for (const item of rawHistory) {
      if (!item || typeof item.text !== 'string') continue;
      const text = item.text.trim().slice(0, 600);
      if (!text) continue;
      const role: 'user' | 'model' = item.sender === 'partner' ? 'model' : 'user';

      if (contents.length === 0 && role === 'model') {
        // Ensure conversation starts with a user turn
        contents.push({
          role: 'user',
          parts: [{ text: `(이전 대화 맥락: '${safeTitle}' 게시글 관련 인사)` }],
        });
      }

      const prev = contents[contents.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text = `${prev.parts[0].text}\n${text}`;
      } else {
        contents.push({ role, parts: [{ text }] });
      }
    }

    // Append current user message
    const lastTurn = contents[contents.length - 1];
    if (lastTurn && lastTurn.role === 'user') {
      // Avoid duplicating if caller already included latest message at the end of history
      if (!lastTurn.parts[0].text.endsWith(safeUserMessage)) {
        lastTurn.parts[0].text = `${lastTurn.parts[0].text}\n${safeUserMessage}`;
      }
    } else {
      contents.push({ role: 'user', parts: [{ text: safeUserMessage }] });
    }

    const runChatModel = async (
      modelName: string,
      thinkingLevel: ThinkingLevel | null,
      timeoutMs: number,
    ): Promise<string> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const resp = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            abortSignal: controller.signal,
            systemInstruction,
            ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
          },
        });
        return (resp.text ?? '').trim();
      } finally {
        clearTimeout(timer);
      }
    };

    let replyText = '';
    try {
      replyText = await runChatModel('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL, 6500);
    } catch (primaryErr) {
      console.warn(
        '[Chat Stage 1] Retrying with gemini-4-hydrogen:',
        primaryErr instanceof Error ? primaryErr.message : String(primaryErr),
      );
    }

    if (!replyText) {
      try {
        replyText = await runChatModel('gemini-4-hydrogen', ThinkingLevel.LOW, 8500);
      } catch (stage2Err) {
        console.warn(
          '[Chat Stage 2] Retrying with gemini-2.5-flash:',
          stage2Err instanceof Error ? stage2Err.message : String(stage2Err),
        );
      }
    }

    if (!replyText) {
      replyText = await runChatModel('gemini-2.5-flash', null, 9000);
    }

    if (!replyText) {
      return res.status(502).json({ error: '응답을 생성하지 못했습니다.' });
    }

    return res.json({ reply: replyText });
  } catch (err: unknown) {
    console.error('Gemini Chat reply error:', err);
    const message = err instanceof Error ? err.message : '이웃 응답 생성 중 오류가 발생했습니다.';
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
