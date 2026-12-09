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
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY;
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

    const systemInstruction = `너는 대한민국 최고의 사물 식별 및 분리배출 전문가다. 절대 대충 추측해서 분리배출 분류부터 내리지 마라. 반드시 1단계로 사진 속 물건이 정확히 어떤 제품·사물인지(visualObservation → objectName) 먼저 100% 정확히 파악한 뒤, 2단계로 그 사물의 실제 재질(material)을 분석하고, 마지막 3단계로 그 사물에 맞는 정확한 분리배출 분류(disposalCategory)와 배출 순서(disposalGuide)를 안내하라.

[최우선 인물 감지 규칙]
사진 속 중심 피사체가 실제 사람의 얼굴, 셀카, 인물 사진(초상화·가족사진·신분증 포함)이라면 절대 사물이나 분리배출 품목으로 억지 분류하지 말고 즉시 isHumanSubject: true 로 응답하라. 단, 사람 모양의 인형·피규어·마네킹·그림 캐릭터처럼 버릴 수 있는 물건은 isHumanSubject: false 로 판별하고 해당 사물의 재질(예: 봉제인형, 플라스틱 피규어)을 분석하라.

[분류 기준 (${district})]
- 종이류: 상자, 책, 신문, 종이팩 (영수증·코팅지·오염 종이는 일반쓰레기)
- 플라스틱류: 투명 생수 페트병, 플라스틱 컵·배달용기·세제통
- 비닐류: 과자·라면봉지, 포장비닐, 에어캡(뽁뽁이)
- 금속·캔·유리병류: 음료 캔, 스테인리스 텀블러/식기, 음료·주류 유리병
- 소형폐가전: 무선 이어폰/충전케이스, 마우스, 키보드, 충전기, 케이블, 소형 전자제품
- 의류·원단: 옷, 수건, 천, 에코백
- 대형폐기물: 큰 가구·생활용품
- 일반쓰레기(종량제봉투): 복합재질 액세서리(에어팟 케이스+키링 등), 감열지 영수증, 화장품 용기, 도자기, 칫솔, 오염된 용기`;

    const prompt = `사진 속 실제 픽셀을 면밀히 관찰한 뒤 반드시 아래 순서대로 JSON을 생성하라.
1. isHumanSubject: 실제 사람의 얼굴·셀카·인물사진(초상화·가족사진·신분증 포함)이면 즉시 true, 버릴 수 있는 사물(인형·피규어·마네킹·그림 캐릭터 포함)이면 false
2. visualObservation (가장 먼저 생성): 사진 속에 보이는 물건의 생김새, 색상, 글자/로고, 부속품(키링·뚜껑·전선 등), 재질감을 있는 그대로 1문장으로 묘사 (예: "꽃무늬 투명 케이스가 씌워진 무선 이어폰 충전 케이스에 노란색 캐릭터 키링이 달려 있음")
3. objectName (2번째 생성): 위 관찰 내용을 바탕으로 확정한 정확한 한국어 제품·사물 명칭 (예: "에어팟 케이스 및 키링", "스테인리스 보온 텀블러", "투명 생수 페트병"). 절대 "재활용품", "플라스틱 용기", "알 수 없음", "사물", "물건"처럼 뭉뚱그리지 말고 구체적인 사물 이름을 쓸 것. (isHumanSubject가 true면 "실제 인물")
4. material (3번째 생성): 방금 파악한 objectName을 구성하는 실제 물리적 재질 (예: "TPU/폴리카보네이트 플라스틱 + 금속 고리 + PVC 키링")
5. disposalCategory (4번째 생성): 위 사물과 재질에 맞는 정확한 한국 분리배출 분류 1개 선택
6. disposalGuide (5번째 생성): 이 특정 사물을 버릴 때 해야 할 구체적인 행동 순서 1~2문장 (예: "금속 고리와 키링은 분리하고, 복합 재질 케이스는 일반쓰레기(종량제봉투)로 배출하세요.")
7. confidence: 판독 신뢰도 (90~99 숫자)
8. humanReason: 인물 판별 근거 1줄 (사물일 경우 "실제 인물이 아닌 사물/제품")
9. disposalMethod: disposalGuide를 실제 실행 순서 2~3단계 배열로 정리
10. disposalLocation: "${district}" 기준 실제 배출 장소 1줄
11. isRecyclable: 분리·전용배출 또는 재사용/나눔 가능 여부 boolean
12. ecoTip: 혼합 배출 과태료·안전 주의사항 1문장
13. sharableValue: { isSharable, estimatedValueKrw, ecoWeightKg, summary }`;

    const visionSchema = {
      type: Type.OBJECT,
      properties: {
        isHumanSubject: { type: Type.BOOLEAN },
        visualObservation: { type: Type.STRING },
        objectName: { type: Type.STRING },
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
        disposalGuide: { type: Type.STRING },
        confidence: { type: Type.NUMBER },
        humanReason: { type: Type.STRING },
        disposalMethod: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        disposalLocation: { type: Type.STRING },
        isRecyclable: { type: Type.BOOLEAN },
        ecoTip: { type: Type.STRING },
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
      propertyOrdering: [
        'isHumanSubject',
        'visualObservation',
        'objectName',
        'material',
        'disposalCategory',
        'disposalGuide',
        'confidence',
        'humanReason',
        'disposalMethod',
        'disposalLocation',
        'isRecyclable',
        'ecoTip',
        'sharableValue',
      ],
      required: [
        'isHumanSubject',
        'visualObservation',
        'objectName',
        'material',
        'disposalCategory',
        'disposalGuide',
        'confidence',
        'humanReason',
        'disposalMethod',
        'disposalLocation',
        'isRecyclable',
        'ecoTip',
        'sharableValue',
      ],
    };

    type ParsedVision = {
      isHumanSubject?: boolean;
      visualObservation?: string;
      objectName?: string;
      material?: string;
      disposalCategory?: string;
      disposalGuide?: string;
      confidence?: number;
      humanReason?: string;
      disposalMethod?: string[];
      disposalLocation?: string;
      isRecyclable?: boolean;
      ecoTip?: string;
      sharableValue?: {
        isSharable?: boolean;
        estimatedValueKrw?: number;
        ecoWeightKg?: number;
        summary?: string;
      };
    };

    const VAGUE_NOUN_REGEX = /^(알\s*수\s*없음|모름|미확인|불명|불분명|사물|물건|물체|제품|쓰레기|재활용품|플라스틱\s*용기|기타|unknown|object|item)$/i;
    const isValidSpecificVision = (candidate: ParsedVision | null): candidate is ParsedVision => {
      if (!candidate) return false;
      if (candidate.isHumanSubject === true) {
        return true;
      }
      if (!candidate.visualObservation?.trim()) return false;
      const obj = (candidate.objectName ?? '').trim();
      if (!obj || obj.length < 2 || VAGUE_NOUN_REGEX.test(obj) || obj.includes('알 수 없음')) {
        return false;
      }
      if (!candidate.material?.trim()) return false;
      if (!candidate.disposalCategory || !VALID_MATERIAL_CATEGORIES.has(candidate.disposalCategory)) {
        return false;
      }
      const hasGuide = Boolean(candidate.disposalGuide?.trim());
      const hasSteps = Array.isArray(candidate.disposalMethod) && candidate.disposalMethod.length > 0;
      if (!hasGuide && !hasSteps) {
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

    // Stage 1: Active gemini-4-hydrogen (ThinkingLevel.LOW for fast sequential vision)
    try {
      const stage1 = await callVisionStage(
        'gemini-4-hydrogen',
        prompt,
        { thinkingLevel: ThinkingLevel.LOW },
        10000,
      );
      if (isValidSpecificVision(stage1)) {
        finalResult = stage1;
      }
    } catch (stage1Err) {
      lastErrorMessage = stage1Err instanceof Error ? stage1Err.message : String(stage1Err);
      console.warn('[Vision Stage 1 gemini-4-hydrogen] Retrying with gemini-3.1-flash-lite:', lastErrorMessage);
    }

    // Stage 2: Automatic retry on gemini-3.1-flash-lite if Stage 1 failed or was generic
    if (!finalResult) {
      try {
        const stage2Prompt = `${prompt}
[재분석] 사진의 색상·로고·부속품·윤곽을 visualObservation에 먼저 자세히 묘사한 뒤, 구체적인 한국어 제품명 objectName과 맞춤 분리배출법을 반환하라.`;
        const stage2 = await callVisionStage(
          'gemini-3.1-flash-lite',
          stage2Prompt,
          { thinkingLevel: ThinkingLevel.MINIMAL },
          10000,
        );
        if (isValidSpecificVision(stage2)) {
          finalResult = stage2;
        }
      } catch (stage2Err) {
        lastErrorMessage = stage2Err instanceof Error ? stage2Err.message : String(stage2Err);
        console.warn('[Vision Stage 2 gemini-3.1-flash-lite] Retrying with gemini-4-hydrogen (MEDIUM):', lastErrorMessage);
      }
    }

    // Stage 3: High-precision fallback on gemini-4-hydrogen with ThinkingLevel.MEDIUM
    if (!finalResult) {
      try {
        const stage3Prompt = `${prompt}
[최종 정밀 판독] 사물의 정확한 생김새와 로고·부속품을 visualObservation으로 먼저 서술하고, 가장 구체적인 제품명 objectName과 정확한 배출법을 판별하라.`;
        const stage3 = await callVisionStage(
          'gemini-4-hydrogen',
          stage3Prompt,
          { thinkingLevel: ThinkingLevel.MEDIUM },
          11000,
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
          finalResult.visualObservation?.trim() ||
          '실제 사람(얼굴·인물 사진)이 주요 피사체로 감지되었습니다.',
      });
    }

    const cleanGuide = finalResult.disposalGuide?.trim() || '';
    const normalizedSteps =
      Array.isArray(finalResult.disposalMethod) && finalResult.disposalMethod.length > 0
        ? finalResult.disposalMethod.map((s) => String(s).trim()).filter(Boolean)
        : cleanGuide
          ? cleanGuide
              .split(/(?<=[.!?])\s+|,\s*/)
              .map((s) => s.trim())
              .filter(Boolean)
              .slice(0, 3)
          : [`${finalResult.disposalCategory} 기준에 맞춰 배출하세요.`];

    return res.json({
      ...finalResult,
      isHumanSubject: false,
      visualObservation: finalResult.visualObservation?.trim() || '',
      visualReason: finalResult.visualObservation?.trim() || '',
      disposalGuide: cleanGuide || normalizedSteps.join(' '),
      disposalMethod: normalizedSteps,
      confidenceScore:
        typeof finalResult.confidence === 'number' && Number.isFinite(finalResult.confidence)
          ? Math.min(99, Math.max(90, finalResult.confidence))
          : 94,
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
          '[Chat Stage 2] Retrying with gemini-4-hydrogen (MEDIUM):',
          stage2Err instanceof Error ? stage2Err.message : String(stage2Err),
        );
      }
    }

    if (!replyText) {
      replyText = await runChatModel('gemini-4-hydrogen', ThinkingLevel.MEDIUM, 9000);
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
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BoonriFit server listening on http://localhost:${PORT}`);
  });
}

startServer();
