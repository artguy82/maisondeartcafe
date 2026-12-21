import { NextResponse } from 'next/server';
import { CATEGORY_LABELS, groupLabel } from '@/lib/seed';
import type { Category } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type AgentMode = 'description' | 'translation' | 'notice' | 'review_summary';
type AgentProvider = 'gemini' | 'groq' | 'openrouter';

const SYSTEM_INSTRUCTION =
  "당신은 부산 기장 일광의 브런치 카페 겸 힐링아트 체험 공간 '메종디아트카페(MAISON D'ART)'의 운영 도우미입니다. 사장님이 홈페이지에 바로 쓸 수 있는 짧고 자연스러운 문구를 만듭니다. 확인되지 않은 가격, 재료, 날짜, 행사 사실을 지어내지 말고, 입력에 없는 내용은 추측하지 마세요.";

// 2026-12 기준 gemini-2.5-flash 는 신규 사용자에게 404(no longer available to new users)로 응답해
// 실제 호출이 확인된 gemini-3.5-flash-lite 를 기본 모델로 사용합니다.
const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_GROQ_MODEL = 'qwen/qwen3.8-27b';

// OpenRouter 무료 모델 (2026-12 실제 호출 검증 · cost 0)
// - openrouter/free: 요청에 맞는 무료 모델을 OpenRouter 가 자동 선택 (기본값)
// - nvidia/nemotron-3.5-super-vl:free: 비전(이미지) 지원 — 디자인·화면 검수용
// - nvidia/nemotron-3.5-lightning:free: 빠른 텍스트 생성 — 공지·리뷰 요약 등 짧은 작업용
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';
const OPENROUTER_VISION_MODEL = 'nvidia/nemotron-3.5-super-vl:free';
const OPENROUTER_FAST_MODEL = 'nvidia/nemotron-3.5-lightning:free';
const OPENROUTER_ALLOWED_MODELS = [
  DEFAULT_OPENROUTER_MODEL,
  OPENROUTER_VISION_MODEL,
  OPENROUTER_FAST_MODEL,
] as const;

function isOpenRouterModel(value: unknown): value is (typeof OPENROUTER_ALLOWED_MODELS)[number] {
  return typeof value === 'string' && (OPENROUTER_ALLOWED_MODELS as readonly string[]).includes(value);
}

function pickOpenRouterModel(mode: AgentMode, requestedModel: unknown): string {
  // 요청이 검증된 무료 모델 중 하나를 콕 집으면 그 모델을 사용합니다.
  if (isOpenRouterModel(requestedModel)) return requestedModel;
  // 역할별 자동 선택: 빠른 텍스트 작업(공지·리뷰 요약)은 lightning, 설명·번역은 openrouter/free 자동 라우팅.
  if (mode === 'notice' || mode === 'review_summary') return OPENROUTER_FAST_MODEL;
  return process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
}

function buildPrompt(
  mode: AgentMode,
  ctx: { title: string; input: string; categoryLabel: string; groupLabel: string },
): string {
  const { title, input, categoryLabel, groupLabel: group } = ctx;

  if (mode === 'description') {
    return [
      '아래 메뉴/프로그램의 홈페이지 소개 문구(설명)를 써 주세요.',
      `- 카테고리: ${categoryLabel}${group ? ` > ${group}` : ''}`,
      `- 이름: ${title || '(이름 미입력)'}`,
      `- 사장님 메모: ${input}`,
      '조건: 한국어, 과장 없이 담백하게 1~2문장(전체 110자 이내). 가격·중량·원산지 등 메모에 없는 사실은 넣지 마세요. 설명 문장만 출력하고 따옴표나 제목은 붙이지 마세요.',
    ].join('\n');
  }

  if (mode === 'translation') {
    return [
      '아래 한국어 메뉴 정보를 외국인 방문자를 위한 자연스러운 영어로 번역해 주세요.',
      title ? `- 메뉴 이름(한국어): ${title}` : null,
      `- 설명/내용(한국어): ${input}`,
      "조건: 영어만 출력. 첫 줄에 \"Title: ...\" 형태의 영어 메뉴 이름, 다음 줄에 1~2문장의 자연스러운 설명. 고유명사(MAISON D'ART)는 그대로 두고, 없는 사실은 추가하지 마세요.",
    ]
      .filter((line): line is string => Boolean(line))
      .join('\n');
  }

  if (mode === 'review_summary') {
    return [
      '아래에 붙여넣은 방문자 리뷰·후기를 사장님이 한눈에 볼 수 있게 정리해 주세요.',
      `- 리뷰/후기: ${input}`,
      '조건: 한국어. 아래 3개 항목으로 나눠 짧게 정리하세요. ① 자주 언급된 장점(2~3개) ② 아쉬운 점·개선 요청(있을 때만) ③ 공개 답변에 쓸 한두 문장 제안. 리뷰에 없는 내용은 지어내지 마세요.',
    ].join('\n');
  }

  return [
    '아래 내용을 메종디아트카페 홈페이지·SNS에 올릴 카페 공지 문구로 다듬어 주세요.',
    `- 전할 내용: ${input}`,
    '조건: 한국어, 친근하지만 정중한 말투로 2~4문장(또는 짧은 불릿 2~4개). 날짜·시간·가격·할인 등 입력에 없는 사실은 절대 지어내지 마세요. 본문만 출력하세요.',
  ].join('\n');
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  promptFeedback?: { blockReason?: string };
}

interface GroqResponse {
  choices?: { message?: { content?: string } }[];
}

interface OpenRouterResponse {
  choices?: {
    message?: {
      content?: string | { type?: string; text?: string }[] | null;
      reasoning?: string | null;
    };
  }[];
  error?: { message?: string; code?: number };
}

type ProviderResult =
  | { ok: true; text: string }
  | { ok: false; status: number; code: string; message: string };

async function callGemini(apiKey: string, model: string, prompt: string): Promise<ProviderResult> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent`;

  try {
    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          topP: 0.9,
          maxOutputTokens: 600,
        },
      }),
      cache: 'no-store',
    });

    if (!geminiRes.ok) {
      const detail = await geminiRes.text().catch(() => '');
      console.error(
        `[maison-de-art] Gemini API error ${geminiRes.status} (model=${model}):`,
        detail.slice(0, 500),
      );
      const message =
        geminiRes.status === 400 || geminiRes.status === 404
          ? `Gemini 모델(${model}) 호출에 실패했어요. GEMINI_MODEL 환경변수와 API 키를 확인해 주세요.`
          : geminiRes.status === 429
            ? '무료 Gemini API 사용 한도에 잠시 도달했어요. 잠시 후 다시 시도해 주세요.'
            : `Gemini API 호출에 실패했어요. (${geminiRes.status})`;
      return { ok: false, status: 502, code: 'GEMINI_ERROR', message };
    }

    const data = (await geminiRes.json().catch(() => null)) as GeminiResponse | null;
    const text = data?.candidates?.[0]?.content?.parts
      ?.map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('')
      .trim();

    if (!text) {
      const blocked = data?.promptFeedback?.blockReason;
      return {
        ok: false,
        status: 502,
        code: 'EMPTY_RESPONSE',
        message: blocked
          ? '요청 내용이 안전 정책에 의해 차단되었어요. 내용을 바꿔 다시 시도해 주세요.'
          : '응답이 비어 있어요. 내용을 조금 바꿔 다시 시도해 주세요.',
      };
    }

    return { ok: true, text };
  } catch (error) {
    console.error('[maison-de-art] Gemini API request failed:', error);
    return {
      ok: false,
      status: 502,
      code: 'GEMINI_ERROR',
      message: 'AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
    };
  }
}

async function callGroq(apiKey: string, model: string, prompt: string): Promise<ProviderResult> {
  try {
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': 'MaisonDeArtAgent/1.0',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTION },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        top_p: 0.9,
        max_tokens: 600,
      }),
      cache: 'no-store',
    });

    if (!groqRes.ok) {
      const detail = await groqRes.text().catch(() => '');
      console.error(
        `[maison-de-art] Groq API error ${groqRes.status} (model=${model}):`,
        detail.slice(0, 500),
      );
      const message =
        groqRes.status === 400 || groqRes.status === 404
          ? `Groq 모델(${model}) 호출에 실패했어요. GROQ_MODEL 환경변수와 API 키를 확인해 주세요.`
          : groqRes.status === 429
            ? '무료 Groq API 사용 한도에 잠시 도달했어요. 잠시 후 다시 시도해 주세요.'
            : `Groq API 호출에 실패했어요. (${groqRes.status})`;
      return { ok: false, status: 502, code: 'GROQ_ERROR', message };
    }

    const data = (await groqRes.json().catch(() => null)) as GroqResponse | null;
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return {
        ok: false,
        status: 502,
        code: 'EMPTY_RESPONSE',
        message: '응답이 비어 있어요. 내용을 조금 바꿔 다시 시도해 주세요.',
      };
    }
    return { ok: true, text };
  } catch (error) {
    console.error('[maison-de-art] Groq API request failed:', error);
    return {
      ok: false,
      status: 502,
      code: 'GROQ_ERROR',
      message: 'AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
    };
  }
}

function extractOpenRouterText(content: unknown): string {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        const text = part && typeof part === 'object' ? (part as { text?: unknown }).text : null;
        return typeof text === 'string' ? text : '';
      })
      .join('')
      .trim();
  }
  return '';
}

async function callOpenRouter(
  apiKey: string,
  model: string,
  prompt: string,
): Promise<ProviderResult> {
  try {
    const openRouterRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        // OpenRouter 권장 헤더 — 앱 식별용 (비밀값 아님)
        'HTTP-Referer': 'https://maisondeartcafe.vercel.app',
        'X-Title': 'Maison de Art Cafe AI Assistant',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_INSTRUCTION },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        top_p: 0.9,
        // 무료 추론 모델은 reasoning 토큰이 max_tokens 를 잡아먹으므로 넉넉히 주고 reasoning 출력은 제외합니다.
        // (실측: nemotron-3.5-lightning 메뉴 설명 1건에 reasoning 1,750토큰 사용 → 2048이면 content 가 잘릴 수 있음)
        max_tokens: 4096,
        reasoning: { exclude: true },
      }),
      cache: 'no-store',
    });

    if (!openRouterRes.ok) {
      const detail = await openRouterRes.text().catch(() => '');
      console.error(
        `[maison-de-art] OpenRouter API error ${openRouterRes.status} (model=${model}):`,
        detail.slice(0, 500),
      );
      const message =
        openRouterRes.status === 401 || openRouterRes.status === 403
          ? 'OpenRouter API 키가 유효하지 않아요. OPENROUTER_API_KEY 환경변수를 확인해 주세요.'
          : openRouterRes.status === 400 || openRouterRes.status === 404
            ? `OpenRouter 모델(${model}) 호출에 실패했어요. OPENROUTER_MODEL 환경변수와 API 키를 확인해 주세요.`
            : openRouterRes.status === 429
              ? '무료 OpenRouter 모델 사용 한도에 잠시 도달했어요. 잠시 후 다시 시도해 주세요.'
              : `OpenRouter API 호출에 실패했어요. (${openRouterRes.status})`;
      return { ok: false, status: 502, code: 'OPENROUTER_ERROR', message };
    }

    const data = (await openRouterRes.json().catch(() => null)) as OpenRouterResponse | null;
    const message = data?.choices?.[0]?.message;
    const text = extractOpenRouterText(message?.content) || (message?.reasoning ?? '').trim();
    if (!text) {
      return {
        ok: false,
        status: 502,
        code: 'EMPTY_RESPONSE',
        message: '응답이 비어 있어요. 내용을 조금 바꿔 다시 시도해 주세요.',
      };
    }
    return { ok: true, text };
  } catch (error) {
    console.error('[maison-de-art] OpenRouter API request failed:', error);
    return {
      ok: false,
      status: 502,
      code: 'OPENROUTER_ERROR',
      message: 'AI 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.',
    };
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: '요청 형식이 올바르지 않습니다.' },
      { status: 400 },
    );
  }

  const raw = (body ?? {}) as {
    mode?: unknown;
    title?: unknown;
    input?: unknown;
    category?: unknown;
    group?: unknown;
    provider?: unknown;
    model?: unknown;
  };

  const mode = raw.mode;
  if (
    mode !== 'description' &&
    mode !== 'translation' &&
    mode !== 'notice' &&
    mode !== 'review_summary'
  ) {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: '지원하지 않는 모드입니다.' },
      { status: 400 },
    );
  }

  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 120) : '';
  const input = typeof raw.input === 'string' ? raw.input.trim() : '';
  if (!input) {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: '내용을 입력해 주세요.' },
      { status: 400 },
    );
  }
  if (input.length > 2000) {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: '입력 내용은 2,000자 이내로 적어 주세요.' },
      { status: 400 },
    );
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();

  const available: AgentProvider[] = [];
  if (geminiKey) available.push('gemini');
  if (groqKey) available.push('groq');
  if (openRouterKey) available.push('openrouter');

  if (available.length === 0) {
    return NextResponse.json(
      {
        code: 'AI_API_KEY_NOT_CONFIGURED',
        message:
          'AI API 키가 아직 설정되지 않았어요. .env.local 또는 Vercel 환경변수에 무료 Gemini API 키(https://aistudio.google.com/apikey), Groq API 키(https://console.groq.com/keys), OpenRouter API 키(https://openrouter.ai/keys) 중 하나 이상을 추가하고 다시 배포하면 사용할 수 있습니다.',
      },
      { status: 503 },
    );
  }

  // Provider 자동 라우팅
  // - provider 를 지정하지 않으면: review_summary 는 Groq(빠른 텍스트) 우선, 그 외에는 Gemini 우선.
  //   키가 없으면 나머지 사용 가능한 provider 로 순서대로 대체합니다.
  // - provider 를 지정했는데 그 키가 없으면 사용 가능한 다른 provider 로 자동 대체합니다.
  const requestedProvider = raw.provider;
  const requested: AgentProvider | null =
    requestedProvider === 'gemini' || requestedProvider === 'groq' || requestedProvider === 'openrouter'
      ? requestedProvider
      : null;

  const fallbackOrder: AgentProvider[] =
    requested === 'openrouter'
      ? ['openrouter', 'gemini', 'groq']
      : requested === 'groq'
        ? ['groq', 'gemini', 'openrouter']
        : requested === 'gemini'
          ? ['gemini', 'groq', 'openrouter']
          : mode === 'review_summary'
            ? ['groq', 'gemini', 'openrouter']
            : ['gemini', 'openrouter', 'groq'];

  const provider = fallbackOrder.find((candidate) => available.includes(candidate)) as AgentProvider;

  const category: Category =
    raw.category === 'drawing' ? 'drawing' : raw.category === 'promotion' ? 'promotion' : 'brunch';
  const categoryLabel = mode === 'description' ? CATEGORY_LABELS[category] : '';
  const group =
    mode === 'description' && typeof raw.group === 'string'
      ? groupLabel(category, raw.group)
      : '';

  const prompt = buildPrompt(mode, { title, input, categoryLabel, groupLabel: group });

  const geminiModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const groqModel = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  const openRouterModel = pickOpenRouterModel(mode, raw.model);

  const result =
    provider === 'groq'
      ? await callGroq(groqKey as string, groqModel, prompt)
      : provider === 'openrouter'
        ? await callOpenRouter(openRouterKey as string, openRouterModel, prompt)
        : await callGemini(geminiKey as string, geminiModel, prompt);

  if (!result.ok) {
    return NextResponse.json(
      { code: result.code, message: result.message },
      { status: result.status },
    );
  }

  const model =
    provider === 'groq' ? groqModel : provider === 'openrouter' ? openRouterModel : geminiModel;

  return NextResponse.json({
    text: result.text,
    mode,
    provider,
    model,
    fallback: requested !== null && requested !== provider,
  });
}
