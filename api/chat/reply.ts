import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

type ApiRequest = IncomingMessage & { body?: Record<string, unknown> | string | Buffer };
type ApiResponse = ServerResponse;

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
    const {
      userMessage,
      partnerName = '이웃',
      location = '우리 동네',
      listing = {},
      isGiver = false,
      history = [],
    } = body as {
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
      return sendJson(res, 400, { error: '메시지 내용이 필요합니다.' });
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

    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      return sendJson(res, 503, { error: 'Gemini API 키가 설정되지 않았습니다.' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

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

    const rawHistory = Array.isArray(history) ? history.slice(-10) : [];
    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    for (const item of rawHistory) {
      if (!item || typeof item.text !== 'string') continue;
      const text = item.text.trim().slice(0, 600);
      if (!text) continue;
      const role: 'user' | 'model' = item.sender === 'partner' ? 'model' : 'user';
      if (contents.length === 0 && role === 'model') {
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

    const lastTurn = contents[contents.length - 1];
    if (lastTurn && lastTurn.role === 'user') {
      if (!lastTurn.parts[0].text.endsWith(safeUserMessage)) {
        lastTurn.parts[0].text = `${lastTurn.parts[0].text}\n${safeUserMessage}`;
      }
    } else {
      contents.push({ role: 'user', parts: [{ text: safeUserMessage }] });
    }

    const runChatModel = async (
      modelName: string,
      thinkingConfig: { thinkingBudget?: number; thinkingLevel?: ThinkingLevel } | null,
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
            ...(thinkingConfig ? { thinkingConfig } : {}),
          },
        });
        return (resp.text ?? '').trim();
      } finally {
        clearTimeout(timer);
      }
    };

    let replyText = '';
    try {
      replyText = await runChatModel('gemini-3.1-flash-lite', { thinkingLevel: ThinkingLevel.MINIMAL }, 6500);
    } catch {
      // Retry next model
    }
    if (!replyText) {
      try {
        replyText = await runChatModel('gemini-4-hydrogen', { thinkingLevel: ThinkingLevel.LOW }, 8500);
      } catch {
        // Retry next model
      }
    }
    if (!replyText) {
      replyText = await runChatModel('gemini-2.5-flash', null, 9000);
    }

    if (!replyText) {
      return sendJson(res, 502, { error: '응답을 생성하지 못했습니다.' });
    }

    return sendJson(res, 200, { reply: replyText });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '이웃 응답 생성 중 오류가 발생했습니다.';
    return sendJson(res, 500, { error: message });
  }
}
