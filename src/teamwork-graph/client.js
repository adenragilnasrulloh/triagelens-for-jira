// Teamwork Graph client — wrapper di sekeliling
// api.asUser().requestTeamworkGraph() dengan retry + backoff.
//
// Fakta dari docs (15 Okt 2026, Preview):
// - Query GraphQL bisa menjawab HTTP 200 dengan DataFetchingException di
//   dalam array `errors` — cek errors, jangan hanya cek res.ok.
// - Curated query max 25 baris per halaman (Relay pagination first/after).
// - Rate limit nyata: di pengujian tutorial, panggilan bisa kembali kosong
//   setelah ~128 panggilan dalam 20 detik. Karena itu retry dengan backoff.
// - Scope yang hilang TIDAK menghasilkan error: query sukses tapi datanya
//   kosong. Kalau hasil kosong padahal data seharusnya ada, cek dulu
//   apakah scope read:graph:* sudah di-grant oleh org admin saat install.
import api from '@forge/api';

const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function queryTeamworkGraph(query, variables = {}) {
  let delay = BASE_DELAY_MS;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    let res;
    try {
      res = await api.asUser().requestTeamworkGraph(query, variables);
    } catch (e) {
      if (attempt < MAX_RETRIES) {
        await sleep(delay);
        delay *= 2;
        continue;
      }
      return { ok: false, error: `Teamwork Graph request threw: ${String(e).slice(0, 200)}` };
    }
    let json = {};
    try {
      json = await res.json();
    } catch {
      return { ok: false, error: 'Teamwork Graph returned a non-JSON response.' };
    }
    // HTTP 200 + errors[] = gagal (DataFetchingException). Jangan tertipu res.ok.
    if (json?.errors?.length) {
      console.error(`[twg] HTTP ${res.status} errors: ${JSON.stringify(json.errors).slice(0, 400)}`);
      return {
        ok: false,
        error: `Teamwork Graph error: ${json.errors.map((e) => e.message).join('; ').slice(0, 300)}`,
      };
    }
    if (res.status === 429 || res.status >= 500) {
      if (attempt < MAX_RETRIES) {
        await sleep(delay);
        delay *= 2;
        continue;
      }
      return { ok: false, error: `Teamwork Graph unavailable (HTTP ${res.status}) after ${MAX_RETRIES} attempts.` };
    }
    if (!res.ok) {
      console.error(`[twg] HTTP ${res.status} body: ${JSON.stringify(json).slice(0, 400)}`);
      return { ok: false, error: `Teamwork Graph request failed (HTTP ${res.status}).` };
    }
    return { ok: true, data: json.data };
  }
  return { ok: false, error: 'Teamwork Graph request failed.' };
}
