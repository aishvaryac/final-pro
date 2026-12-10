import { GoogleGenAI, Type } from '@google/genai';
import type { AiAssistResult, ComplaintCategory } from '../../shared/types.ts';
import { AppError } from '../middleware/security.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AppError(
      503,
      'Gemini AI is not configured yet. Please add GEMINI_API_KEY to your server environment secrets.'
    );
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

export async function generateAiAssistance(input: {
  prompt: string;
  mode: 'triage' | 'study' | 'admin-summary';
  userRole: string;
}): Promise<AiAssistResult> {
  const ai = getGeminiClient();
  const model = 'gemini-4-hydrogen';

  const systemInstruction =
    input.mode === 'study'
      ? 'You are a concise cybersecurity & full-stack campus tutor for SPARK Desk. Explain concepts clearly in under 140 words. Never reveal secrets or invent system credentials.'
      : input.mode === 'admin-summary'
        ? 'You are a campus grievance operations assistant. Provide a crisp 2-4 sentence action plan and department routing recommendation in under 120 words.'
        : 'You are the SPARK Desk smart grievance assistant. Help the student clarify their campus issue into a clean summary in under 120 words and classify it into the best category and priority.';

  try {
    if (input.mode === 'triage') {
      const response = await ai.models.generateContent({
        model,
        contents: input.prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: {
                type: Type.STRING,
                description: 'Concise helpful guidance and refined complaint wording under 120 words.',
              },
              suggestedCategory: {
                type: Type.STRING,
                description:
                  'One of: Infrastructure, Wi-Fi & IT, Academic, Hostel & Mess, Cleanliness, Safety, Others',
              },
              suggestedPriority: {
                type: Type.STRING,
                description: 'One of: Low, Medium, High',
              },
            },
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw) as {
        answer?: string;
        suggestedCategory?: string;
        suggestedPriority?: string;
      };
      const validCats: ComplaintCategory[] = [
        'Infrastructure',
        'Wi-Fi & IT',
        'Academic',
        'Hostel & Mess',
        'Cleanliness',
        'Safety',
        'Others',
      ];
      const cat = validCats.includes(parsed.suggestedCategory as ComplaintCategory)
        ? (parsed.suggestedCategory as ComplaintCategory)
        : 'Others';
      const pri =
        parsed.suggestedPriority === 'Low' ||
        parsed.suggestedPriority === 'Medium' ||
        parsed.suggestedPriority === 'High'
          ? parsed.suggestedPriority
          : 'Medium';

      return {
        answer: (parsed.answer || 'Please describe the campus block and issue symptoms clearly.').slice(0, 1200),
        suggestedCategory: cat,
        suggestedPriority: pri,
        model,
      };
    }

    const response = await ai.models.generateContent({
      model,
      contents: input.prompt,
      config: { systemInstruction },
    });

    return {
      answer: (response.text ?? '').trim().slice(0, 1400) || 'No response generated.',
      model,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    const msg = (err as Error).message || 'AI service error';
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      throw new AppError(429, 'AI provider rate limit reached. Please try again in a moment.');
    }
    if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
      throw new AppError(503, 'Gemini API key was rejected. Check GEMINI_API_KEY in server secrets.');
    }
    throw new AppError(502, 'Unable to reach Gemini AI service right now.');
  }
}

export async function embedTextForVector(text: string): Promise<number[]> {
  const ai = getGeminiClient();
  try {
    const res = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: text.slice(0, 1200),
    });
    const values = res.embeddings?.[0]?.values;
    if (!values || values.length === 0) {
      throw new AppError(502, 'Embedding model returned empty vector.');
    }
    return values;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(502, 'Failed to generate semantic embedding via Gemini.');
  }
}
