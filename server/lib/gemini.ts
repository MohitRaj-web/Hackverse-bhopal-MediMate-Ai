import { GoogleGenAI } from '@google/genai';
import { sleep } from './security';

export const ALLOWED_SEVERITIES = new Set(['Mild', 'Moderate', 'Severe']);
export const ALLOWED_RISK_LEVELS = new Set([
  'Low Risk',
  'Moderate Risk',
  'High Risk',
  'Emergency Risk',
]);

export interface ActiveMedicineInput {
  name: string;
  dosage: string;
  slot: string;
}

export const ATTEMPT_TIMEOUT_MS = 26_000;
let hydrogenQuotaCooldownUntil = 0;

export function markHydrogenQuotaCooldown(): void {
  hydrogenQuotaCooldownUntil = Date.now() + 2 * 60_000;
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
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

export function getRawErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  try {
    return JSON.stringify(err);
  } catch {
    return 'Unknown error';
  }
}

export function isTransientHighDemandError(err: unknown): boolean {
  const msg = getRawErrorMessage(err).toUpperCase();
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('HIGH DEMAND') ||
    msg.includes('OVERLOADED') ||
    msg.includes('TRY AGAIN LATER') ||
    msg.includes('TIMED OUT') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('ECONNRESET')
  );
}

export function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = getRawErrorMessage(err).toUpperCase();
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('QUOTA');
}

export function shouldFallbackOrRetry(err: unknown): boolean {
  return isTransientHighDemandError(err) || isQuotaOrRateLimitError(err);
}

export function getOrderedModels(): string[] {
  if (Date.now() < hydrogenQuotaCooldownUntil) {
    // Allow one automatic retry on flash-lite if a transient timeout occurs
    return ['gemini-3.1-flash-lite', 'gemini-3.1-flash-lite'];
  }
  return ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
}

export function formatReadableError(err: unknown): { status: number; message: string } {
  const raw = getRawErrorMessage(err);
  let extractedMsg = raw;
  let extractedCode: number | undefined;

  try {
    const parsed = JSON.parse(raw) as { error?: { code?: number; message?: string; status?: string } };
    if (parsed?.error?.message) {
      extractedMsg = parsed.error.message;
      extractedCode = parsed.error.code;
    }
  } catch {
    // Keep raw message if not JSON
  }

  const upper = raw.toUpperCase();
  if (
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    extractedCode === 403
  ) {
    return {
      status: 403,
      message:
        'The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in environment settings.',
    };
  }
  if (upper.includes('RESOURCE_EXHAUSTED') || extractedCode === 429) {
    const isDailyFreeTier = upper.includes('FREE_TIER') || upper.includes('PER DAY');
    return {
      status: 429,
      message: isDailyFreeTier
        ? 'The Gemini Free Tier daily request quota was reached for your current API key. Please wait for the quota reset or select a billing-enabled API key in Settings > Secrets.'
        : 'The Gemini API quota or rate limit was reached for your current API key. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (isTransientHighDemandError(err) || extractedCode === 503) {
    return {
      status: 503,
      message:
        'The Gemini AI service took too long or is temporarily busy. Please wait a few seconds and click again.',
    };
  }
  if (upper.includes('ENTITY TOO LARGE') || upper.includes('PAYLOAD')) {
    return {
      status: 413,
      message: 'Request payload is too large. Please shorten your message and try again.',
    };
  }
  return {
    status: 500,
    message: extractedMsg || 'Unable to reach AI service right now.',
  };
}

export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s (503 UNAVAILABLE).`));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function generateWithResilience(
  ai: GoogleGenAI,
  buildRequest: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const models = getOrderedModels();
  let lastError: unknown = null;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent(buildRequest(model)),
        ATTEMPT_TIMEOUT_MS,
        `Gemini (${model})`
      );
      return response;
    } catch (err) {
      lastError = err;
      if (model === 'gemini-4-hydrogen' && isQuotaOrRateLimitError(err)) {
        markHydrogenQuotaCooldown();
      }
      if (i < models.length - 1 && shouldFallbackOrRetry(err)) {
        console.warn(
          `[MediMate AI] Retrying/falling back from ${model} due to ${
            isQuotaOrRateLimitError(err) ? 'quota/rate limit' : 'transient timeout/demand'
          }.`
        );
        await sleep(350);
        continue;
      }
      throw err;
    }
  }
  throw lastError ?? new Error('AI service temporarily unavailable.');
}

export function getBlockedReasonMessage(response: {
  promptFeedback?: { blockReason?: string; blockReasonMessage?: string };
  candidates?: Array<{ finishReason?: string; finishMessage?: string }>;
}): string | null {
  const blockReason = response.promptFeedback?.blockReason;
  const blockMsg = response.promptFeedback?.blockReasonMessage;
  if (blockReason && blockReason !== 'BLOCK_REASON_UNSPECIFIED') {
    return `The AI safety filter blocked this prompt (${blockReason})${
      blockMsg ? `: ${blockMsg}` : ''
    }. Please rephrase your notes in plain symptom terms.`;
  }

  const candidate = response.candidates?.[0];
  const finishReason = candidate?.finishReason;
  if (
    finishReason &&
    finishReason !== 'STOP' &&
    finishReason !== 'FINISH_REASON_UNSPECIFIED'
  ) {
    if (finishReason === 'MAX_TOKENS') {
      return 'The AI response was cut off before finishing structured JSON. Please shorten your details slightly and try again.';
    }
    return `The AI model stopped before completing the analysis (${finishReason})${
      candidate?.finishMessage ? `: ${candidate.finishMessage}` : ''
    }. Please rephrase and try again.`;
  }

  return null;
}

export function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed;
}
