// OpenRouter client — TriageLens (Codegeist 2026).
// Satu endpoint untuk ratusan model: POST https://openrouter.ai/api/v1/chat/completions
// (API kompatibel OpenAI). Model dipilih lewat slug, mis. "google/gemma-4-31b-it:free".
//
// Key TIDAK pernah ada di kode/file: dibaca dari environment variable
// OPENROUTER_API_KEY. Di Forge, set sekali dengan:
//   forge variables set --encrypt OPENROUTER_API_KEY <key-dari-openrouter.ai/keys>
// Model bisa diganti tanpa deploy ulang lewat OPENROUTER_MODEL (opsional).
//
// Semua kegagalan dikembalikan sebagai { error } — fungsi ini tidak pernah
// melempar, supaya pemanggil bisa degradasi dengan anggun (brief tetap tampil
// tanpa catatan AI).
import { fetch } from '@forge/api';

const API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_MODEL = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free';

export async function chatCompletion(messages, { model } = {}) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return {
      error:
        'OPENROUTER_API_KEY is not set. Run: forge variables set --encrypt OPENROUTER_API_KEY <key from openrouter.ai/keys>',
    };
  }

  let res;
  try {
    res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model || process.env.OPENROUTER_MODEL || DEFAULT_MODEL,
        messages,
      }),
    });
  } catch (e) {
    return { error: `OpenRouter request failed: ${String(e?.message || e).slice(0, 200)}` };
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    return { error: `OpenRouter request failed (HTTP ${res.status}): ${text.slice(0, 200)}` };
  }

  let data;
  try {
    data = await res.json();
  } catch {
    return { error: 'OpenRouter returned a non-JSON response.' };
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content) {
    return { error: 'OpenRouter returned no content.' };
  }
  return { content: content.trim(), model: data.model || null, usage: data.usage || null };
}
