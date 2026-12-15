import { GoogleGenAI } from '@google/genai';

export const PRIMARY_GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const FALLBACK_GEMINI_MODEL = 'gemini-2.5-flash-lite';

/**
 * Calls Gemini with automatic model fallback:
 * 1. Primary: gemini-3.5-flash-lite
 * 2. Fallback: gemini-2.5-flash-lite
 */
export async function generateWithGeminiFallback(
  ai: GoogleGenAI,
  params: { contents: any; config?: any }
): Promise<{ response: Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>; modelUsed: string }> {
  try {
    const response = await ai.models.generateContent({
      model: PRIMARY_GEMINI_MODEL,
      contents: params.contents,
      config: params.config,
    });
    return { response, modelUsed: PRIMARY_GEMINI_MODEL };
  } catch (primaryErr: any) {
    console.warn(
      `[Gemini] ${PRIMARY_GEMINI_MODEL} failed (${primaryErr?.message || 'error'}), falling back to ${FALLBACK_GEMINI_MODEL}`
    );
    const response = await ai.models.generateContent({
      model: FALLBACK_GEMINI_MODEL,
      contents: params.contents,
      config: params.config,
    });
    return { response, modelUsed: FALLBACK_GEMINI_MODEL };
  }
}
