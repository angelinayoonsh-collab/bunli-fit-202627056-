import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

type ApiRequest = IncomingMessage & { body?: Record<string, unknown> | string | Buffer };
type ApiResponse = ServerResponse & {
  status?: (code: number) => ApiResponse;
  json?: (data: unknown) => void;
};

function sendJson(res: ApiResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ApiRequest): Promise<Record<string, unknown>> {
  if (req.body) {
    if (typeof req.body === 'string') {
      const trimmed = req.body.trim();
      return trimmed ? (JSON.parse(trimmed) as Record<string, unknown>) : {};
    }
    if (Buffer.isBuffer(req.body)) {
      const trimmed = req.body.toString('utf8').trim();
      return trimmed ? (JSON.parse(trimmed) as Record<string, unknown>) : {};
    }
    if (typeof req.body === 'object') {
      return req.body;
    }
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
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

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const imageBase64 = body.imageBase64;
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'image/jpeg';
    const district =
      typeof body.district === 'string' && body.district.trim()
        ? body.district.trim()
        : '인천 미추홀구 용현동';

    if (typeof imageBase64 !== 'string' || imageBase64.length < 20) {
      return sendJson(res, 400, { error: '유효한 이미지 데이터가 필요합니다.' });
    }

    const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    const safeMimeType = allowedMimeTypes.has(mimeType) ? mimeType : 'image/jpeg';

    const rawStripped = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/i, '').trim();
    const cleanBase64 = (rawStripped.includes(',') ? rawStripped.split(',')[1] || '' : rawStripped).trim();
    if (!cleanBase64 || cleanBase64.length < 20 || cleanBase64.length > 10 * 1024 * 1024) {
      return sendJson(res, 400, { error: '이미지 크기가 너무 크거나 형식이 올바르지 않습니다.' });
    }

    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      return sendJson(res, 503, {
        error: 'GEMINI_API_KEY 또는 API_KEY 환경 변수가 설정되지 않았습니다.',
      });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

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
      if (candidate.isHumanSubject === true) return true;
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
              { inlineData: { mimeType: safeMimeType, data: cleanBase64 } },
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

    try {
      const stage1 = await callVisionStage('gemini-2.5-flash', prompt, { thinkingBudget: 0 }, 10000);
      if (isValidSpecificVision(stage1)) finalResult = stage1;
    } catch (e) {
      lastErrorMessage = e instanceof Error ? e.message : String(e);
    }

    if (!finalResult) {
      try {
        const stage2 = await callVisionStage(
          'gemini-2.5-flash-lite',
          `${prompt}\n[재분석] 사진의 색상·로고·부속품·윤곽을 visualObservation에 먼저 자세히 묘사한 뒤, 구체적인 한국어 제품명 objectName과 맞춤 분리배출법을 반환하라.`,
          { thinkingBudget: 0 },
          10000,
        );
        if (isValidSpecificVision(stage2)) finalResult = stage2;
      } catch (e) {
        lastErrorMessage = e instanceof Error ? e.message : String(e);
      }
    }

    if (!finalResult) {
      try {
        const stage3 = await callVisionStage(
          'gemini-4-hydrogen',
          `${prompt}\n[최종 정밀 판독] 사물의 정확한 생김새와 로고·부속품을 visualObservation으로 먼저 서술하고, 가장 구체적인 제품명 objectName과 정확한 배출법을 판별하라.`,
          { thinkingLevel: ThinkingLevel.LOW },
          11000,
        );
        if (isValidSpecificVision(stage3)) finalResult = stage3;
      } catch (e) {
        lastErrorMessage = e instanceof Error ? e.message : String(e);
      }
    }

    if (!finalResult) {
      return sendJson(res, 502, {
        error: lastErrorMessage || 'Gemini Vision 모델에서 사물을 식별하지 못했습니다.',
      });
    }

    if (finalResult.isHumanSubject === true) {
      return sendJson(res, 200, {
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

    return sendJson(res, 200, {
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
    const message = err instanceof Error ? err.message : 'AI 분석 중 오류가 발생했습니다.';
    return sendJson(res, 500, { error: message });
  }
}
