import { fail } from './business';

const defaults = {
  gemini: 'https://generativelanguage.googleapis.com/v1beta',
  openai_compat: 'https://api.openai.com/v1',
} as const;

function positiveInteger(value: string | undefined, fallback: number, allowZero = false) {
  const parsed = value?.trim() ? Number(value) : NaN;
  return Number.isSafeInteger(parsed) && parsed >= (allowZero ? 0 : 1) ? parsed : fallback;
}

export const aiKeyConfigured = () => Boolean(process.env.MCAR_AI_API_KEY?.trim());

export function aiConfig(env = process.env) {
  const provider = env.MCAR_AI_PROVIDER?.trim() || 'gemini';
  return {
    provider,
    apiKey: env.MCAR_AI_API_KEY?.trim() || '',
    model: env.MCAR_AI_MODEL?.trim() || 'gemini-3.5-flash-lite',
    baseUrl: (env.MCAR_AI_BASE_URL?.trim() ||
      defaults[provider as keyof typeof defaults] || '').replace(/\/+$/, ''),
    timeoutMs: positiveInteger(env.MCAR_AI_TIMEOUT_MS, 12_000),
    dailyLimit: positiveInteger(env.MCAR_AI_DAILY_LIMIT, 120, true),
  };
}

export type AiConfig = ReturnType<typeof aiConfig>;

export async function generateAiJson<T>(
  config: AiConfig,
  instruction: string,
  context: unknown,
  validate: (value: unknown) => T | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<T> {
  if (!config.apiKey) fail('AI_NOT_CONFIGURED', 503);
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function run() {
    const { provider, apiKey, model, baseUrl } = config;
    if (provider !== 'gemini' && provider !== 'openai_compat') throw new Error();
    const endpoint = new URL(baseUrl);
    if (!['https:', 'http:'].includes(endpoint.protocol) || endpoint.username || endpoint.password ||
      endpoint.search || endpoint.hash) throw new Error();
    const input = JSON.stringify(context);
    const gemini = provider === 'gemini';
    const url = gemini ? `${baseUrl}/models/${encodeURIComponent(model)}:generateContent` : `${baseUrl}/chat/completions`;
    const headers: Record<string, string> = gemini
      ? { 'x-goog-api-key': apiKey }
      : { Authorization: `Bearer ${apiKey}` };
    const body = gemini ? {
      systemInstruction: { parts: [{ text: instruction }] },
      contents: [{ role: 'user', parts: [{ text: input }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
    } : {
      model,
      messages: [{ role: 'system', content: instruction }, { role: 'user', content: input }],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    };
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: 'error',
      cache: 'no-store',
    });
    if (!response.ok) throw new Error();
    const upstream = await response.json() as {
      candidates?: { finishReason?: string; content?: { parts?: unknown } }[];
      choices?: { finish_reason?: string; message?: { content?: unknown } }[];
    } | null;
    const candidate = Array.isArray(upstream?.candidates) ? upstream.candidates[0] : undefined;
    const choice = Array.isArray(upstream?.choices) ? upstream.choices[0] : undefined;
    const reason = gemini ? candidate?.finishReason : choice?.finish_reason;
    if (reason !== undefined && reason !== (gemini ? 'STOP' : 'stop')) throw new Error();
    const parts = candidate?.content?.parts;
    const answers = Array.isArray(parts) ? parts.filter(part => part?.thought !== true) : [];
    const content: unknown = gemini
      ? (answers.every(part => typeof part?.text === 'string') ? answers.map(part => part.text).join('') : undefined)
      : choice?.message?.content;
    if (typeof content !== 'string' || !content.trim() || content.length > 16_000) throw new Error();
    const parsed = validate(JSON.parse(content));
    if (parsed === undefined) throw new Error();
    return parsed;
  }

  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error());
      }, config.timeoutMs);
    });
    return await Promise.race([run(), timeout]);
  } catch {
    return fail('AI_UNAVAILABLE', 503);
  } finally {
    clearTimeout(timer);
  }
}
