import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { buildExtractionPrompt, buildMergePrompt, buildRenderPrompt } from '@/lib/prompts';
import { MemoMode } from '@/types';

// --- Providers ---

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'missing');
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || 'missing' });

// Model chain: best → fallback. 2 attempts each.
const MODEL_CHAIN: { provider: 'gemini' | 'groq'; model: string }[] = [
  { provider: 'groq',   model: 'llama-3.3-70b-versatile' },
  { provider: 'groq',   model: 'llama-3.1-8b-instant' },
  { provider: 'gemini', model: 'gemini-2.5-pro' },
  { provider: 'gemini', model: 'gemini-2.5-flash' },
  { provider: 'gemini', model: 'gemini-2.0-flash' },
];

async function callGeminiModel(modelName: string, prompt: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: modelName });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

async function callGroqModel(modelName: string, prompt: string): Promise<string> {
  const result = await groq.chat.completions.create({
    model: modelName,
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
  });
  return result.choices[0]?.message?.content || '';
}

async function callAI(prompt: string): Promise<string> {
  let lastError: Error | null = null;

  for (const { provider, model } of MODEL_CHAIN) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        console.log(`Trying ${provider}/${model} (attempt ${attempt + 1}/2)...`);

        const text = provider === 'gemini'
          ? await callGeminiModel(model, prompt)
          : await callGroqModel(model, prompt);

        console.log(`Success: ${provider}/${model}`);
        return text;
      } catch (err: any) {
        lastError = err;
        const msg = err?.message || '';

        // Rate limited — wait briefly then retry
        if (msg.includes('429') || msg.includes('quota') || msg.includes('Too Many Requests') || msg.includes('rate_limit')) {
          const waitMs = (attempt + 1) * 3000;
          console.log(`Rate limited on ${provider}/${model}, waiting ${waitMs}ms...`);
          await new Promise(r => setTimeout(r, waitMs));
          continue;
        }

        // Model not found or key invalid — skip to next model
        if (msg.includes('404') || msg.includes('not found') || msg.includes('expired') || msg.includes('invalid')) {
          console.log(`${provider}/${model} unavailable: ${msg.slice(0, 80)}`);
          break;
        }

        // Other error — skip to next model
        console.log(`${provider}/${model} error: ${msg.slice(0, 80)}`);
        break;
      }
    }
  }

  throw lastError || new Error('All models failed');
}

// --- JSON extraction ---

function extractJson(text: string): object {
  // Strip markdown code fences and any thinking tags
  const clean = text
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .replace(/```json\n?/g, '')
    .replace(/```\n?/g, '')
    .trim();
  return JSON.parse(clean);
}

// --- Route handler ---

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, mode, transcript, answers, existingFields } = body as {
      action: 'extract' | 'merge' | 'render';
      mode: MemoMode;
      transcript: string;
      answers?: string;
      existingFields?: object;
    };

    if (!mode || !['brief', 'memo'].includes(mode)) {
      return NextResponse.json({ error: 'Invalid mode' }, { status: 400 });
    }

    if (action === 'extract') {
      if (!transcript) {
        return NextResponse.json({ error: 'Transcript required' }, { status: 400 });
      }
      const prompt = buildExtractionPrompt(mode, transcript);
      const raw = await callAI(prompt);
      const parsed = extractJson(raw);
      return NextResponse.json({ mode, ...parsed });
    }

    if (action === 'merge') {
      if (!transcript || !answers || !existingFields) {
        return NextResponse.json({ error: 'transcript, answers, and existingFields required' }, { status: 400 });
      }
      const prompt = buildMergePrompt(mode, transcript, answers, JSON.stringify(existingFields, null, 2));
      const raw = await callAI(prompt);
      const parsed = extractJson(raw);
      return NextResponse.json({ mode, ...parsed });
    }

    if (action === 'render') {
      if (!existingFields) {
        return NextResponse.json({ error: 'existingFields required' }, { status: 400 });
      }
      const prompt = buildRenderPrompt(mode, JSON.stringify(existingFields, null, 2));
      const rendered = await callAI(prompt);
      // Strip any thinking tags from rendered output
      const cleaned = rendered.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      return NextResponse.json({ rendered: cleaned });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('process-memo error:', err);
    const msg = err instanceof Error ? err.message : 'Internal server error';

    if (msg.includes('429') || msg.includes('quota')) {
      return NextResponse.json(
        { error: 'All API providers rate limited. Wait a minute and try again.' },
        { status: 429 }
      );
    }

    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
