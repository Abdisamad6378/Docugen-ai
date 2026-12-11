// The AI providers DocuGen can use, in the order it tries them. Each configured
// key adds one entry per model; when one fails or runs out of quota, ai.js moves on.

const PRESETS = {
  gemini: {
    label: 'Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyEnv: 'GEMINI_API_KEY',
    modelsEnv: 'GEMINI_MODELS',
    // On the free tier each model has its own quota, so several models multiply capacity.
    models: ['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-latest'],
  },
  groq: { label: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', keyEnv: 'GROQ_API_KEY', modelsEnv: 'GROQ_MODELS', models: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'] },
  cerebras: { label: 'Cerebras', baseUrl: 'https://api.cerebras.ai/v1', keyEnv: 'CEREBRAS_API_KEY', modelsEnv: 'CEREBRAS_MODELS', models: ['llama-3.3-70b'] },
  mistral: { label: 'Mistral', baseUrl: 'https://api.mistral.ai/v1', keyEnv: 'MISTRAL_API_KEY', modelsEnv: 'MISTRAL_MODELS', models: ['mistral-small-latest'] },
  openrouter: {
    label: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    keyEnv: 'OPENROUTER_API_KEY',
    modelsEnv: 'OPENROUTER_MODELS',
    models: ['meta-llama/llama-3.3-70b-instruct:free'],
  },
};

const DEFAULT_ORDER = ['anthropic', 'gemini', 'groq', 'cerebras', 'mistral', 'openrouter'];

const list = (value) => String(value || '').split(',').map((v) => v.trim()).filter(Boolean);

/** Builds the ordered provider chain from environment variables. Never includes the keys in names. */
export function providerChain(env = process.env) {
  const order = list(env.AI_ORDER).length ? list(env.AI_ORDER) : DEFAULT_ORDER;
  // Older single-key setup: AI_API_KEY belongs to AI_PRESET (default gemini).
  const legacyPreset = (env.AI_PRESET || 'gemini').toLowerCase();
  const chain = [];

  for (const id of order.map((o) => o.toLowerCase())) {
    if (id === 'anthropic') {
      if (env.ANTHROPIC_API_KEY && env.AI_PROVIDER !== 'openai') {
        chain.push({ id: 'anthropic', kind: 'anthropic', name: `Claude (${env.CLAUDE_MODEL || 'claude-haiku-5-5'})` });
      }
      continue;
    }
    const preset = PRESETS[id];
    if (!preset) continue;
    const legacy = id === legacyPreset;
    const apiKey = env[preset.keyEnv] || (legacy ? env.AI_API_KEY : undefined);
    if (!apiKey || env.AI_PROVIDER === 'anthropic') continue;
    let models = list(env[preset.modelsEnv]).length ? list(env[preset.modelsEnv]) : preset.models;
    if (legacy && env.AI_MODEL) models = [env.AI_MODEL, ...models.filter((m) => m !== env.AI_MODEL)];
    const baseUrl = ((legacy && env.AI_BASE_URL) || preset.baseUrl).replace(/\/$/, '');
    for (const model of models) {
      chain.push({ id: `${id}:${model}`, kind: 'openai', name: `${preset.label} (${model})`, baseUrl, apiKey, model });
    }
  }
  return chain;
}
