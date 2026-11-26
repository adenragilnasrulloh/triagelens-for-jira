# TriageLens for Jira — Codegeist 2026

**Status:** pondasi + scaffold selesai 17 Nov 2026 (riset docs + CLI + kode).
Belum ada akun, belum deploy, belum submit apa pun.

## 1. Apa yang dibangun

**TriageLens** — Rovo agent untuk Jira yang men-triase issue baru/diupdate:
membaca issue, menarik konteks terkait dari Confluence (+ Bitbucket, stretch)
lewat Teamwork Graph API, lalu menyarankan prioritas, label/komponen, dan
assignee (dari riwayat ownership + beban kerja), plus ringkasan satu paragraf
dan "context brief" (dokumen/PR relevan). Hasil tampil di panel issue Jira
dan lewat percakapan Rovo.

- **Kategori:** Apps for Software Teams
- **Target bonus:** Best Agents ($1.500 × 6) + Best apps with Teamwork Graph
  integration ($1.500 × 6). Bonus MCP ikut dideklarasikan (rovo:mcp) —
  gratis, cuma deklarasi manifest.
- **Hadiah utama:** 1st $15.000 / 2nd $8.000 / 3rd $5.000 per kategori.
  Satu submission bisa menang 1 hadiah utama + 1 bonus.
- **Deadline submit:** 23 Des 2026, 03:00 WIB (periode 27 Okt–22 Des 2026).
  Pemenang ~15 Feb 2027; hadiah cair maks 60 hari setelah form lengkap.
- **Nama final (opsi):** 1) **TriageLens for Jira** (agent: "TriageLens Agent")
  — pilihan utama; 2) **Context Triage for Jira** (agent: "Context Triage
  Agent"). Nama display ditentukan saat `forge create`; gampang diganti
  sebelum itu.

## 2. Yang terkonfirmasi dari docs (17 Nov 2026)

Sumber: developer.atlassian.com (halaman resmi, dibaca langsung).

- **rovo:agent** — `key` (wajib), `name` (wajib, maks 30 karakter),
  `description`, `icon`, `prompt` (wajib; bisa string inline atau
  `resource:<key>;<path>` — butuh CLI ≥10.6.0), `conversationStarters`,
  `actions[]` (daftar key action), `skills[]` (daftar key rovo:skill,
  Preview), `followUpPrompt`. Agent berbasis app hanya bisa mengakses data
  di workspace tempat app terinstall; akses multi-produk butuh konfigurasi
  app compatibility (Preview).
- **action** (modul bernama `action`, bukan `rovo:action`) — `key`, `name`,
  `function` (ref ke function module), `actionVerb` (GET/CREATE/UPDATE/
  DELETE/TRIGGER — wajib), `description`, `inputs` (tiap input: `title`,
  `type` string/integer/number/boolean, `required`, `description`). Batas
  data per pemanggilan action: 5 MB. Agent yang dipicu automation rule
  TIDAK memanggil action CREATE/UPDATE/DELETE/TRIGGER — karena itu semua
  action agent di app ini GET (read-only). Payload berisi inputs + `context`
  (cloudId, moduleKey, jira/confluence context, accountId user). Jangan
  pernah pakai nilai input untuk otorisasi — baca accountId dari context.
- **rovo:skill** (Preview) — direktori berisi `SKILL.md` (frontmatter
  `name`/`description`/`allowed-tools` + instruksi Markdown, badan ≤500
  baris), `source.dir` relatif dari manifest, `dependencies.tools` berisi
  key action dari app yang sama. Bisa di-deploy ke dev/staging/production.
  Skill dipilih agent berdasarkan deskripsi — tidak bisa dipanggil eksplisit
  berdasarkan nama.
- **rovo:mcp** (Preview) — expose action sebagai tools untuk custom agent
  di Rovo Studio: `tools: [<action-key>, ...]`.
- **rovo:agentConnector** — TIDAK dipakai (untuk remote agent eksternal via
  A2A v1.0; tidak relevan untuk app ini).
- **Teamwork Graph API** (Preview sejak 15 Okt 2026) — cara baca yang
  benar: (A) curated GraphQL queries (field bertipe, mis.
  `atlassianUserAssignedJiraWorkItems`, `confluencePageContributors`;
  max 25 baris/halaman, paginasi Relay), atau (B) persisted Cypher queries
  (tulis Cypher → daftarkan di Query Builder → panggil via field
  `customQuery` + `queryKey`). Raw `cypherQuery` TIDAK tersedia untuk app
  baru. Scope per objek: `read:graph:<object>:<product>` (mis.
  `read:graph:issue:jira`, `read:graph:page:confluence`); scope luas lama
  (`read:graph:jira`, `read:graph:confluence`) sedang dipensiunkan. Scope
  yang hilang TIDAK error — query sukses tapi data kosong. Org admin harus
  grant scope saat install. Panggil dari backend:
  `api.asUser().requestTeamworkGraph(query, variables)` (@forge/api) atau
  dari frontend via `requestTeamworkGraph` (@forge/bridge). Perhatian:
  GraphQL bisa menjawab HTTP 200 dengan `DataFetchingException` di array
  `errors` — cek errors, jangan hanya `res.ok`. Rate limit nyata
  (~128 panggilan/20 detik di pengujian tutorial) → retry dengan backoff.
- **jira:issuePanel** — panel di atas panel Activity pada issue view baru;
  hanya user yang punya izin edit issue yang melihat tombolnya.
  `render: native` (UI Kit) + `resolver: function: <key>`.
- **Manifest** — 3 properti wajib: `app`, `modules`, `permissions`.
  Ukuran maks 200 KB. Runtime: `nodejs24.x`.
- **Distribusi (installation link untuk juri)** — `forge deploy` ke
  production → Developer Console → Distribution → pilih **Sharing**
  (bukan "Sharing within organization", karena juri di luar organisasi) →
  salin installation link → cantumkan di form Devpost. PENTING: app yang
  sudah punya lisensi Marketplace atau sudah diajukan listing TIDAK bisa
  dibagikan via installation link — jadi JANGAN tambah lisensi / ajukan
  listing untuk app ini.
- **Forge CLI** — `npm install -g @forge/cli`, `forge login` (butuh API
  token Atlassian), `forge create` (template kategori "Rovo Agent and
  action", template `rovo-agent`; butuh CLI ≥10.8.0), `forge deploy`,
  `forge install`, `forge tunnel`, `forge logs`. CLI butuh Node 22.x
  (22.23.4+) atau 24.x (24.22.1+).

## 3. Toolchain di VM ini (terverifikasi)

| Tool | Versi | Keterangan |
|------|-------|-----------|
| Node.js | v24.22.1 | Memenuhi syarat minimum 24.x (24.22.1+) |
| npm | 10.9.4 | — |
| Forge CLI | 15.1.0 | `forge --version` jalan |
| @forge/api | 8.5.0 | latest saat scaffold (dipakai di package.json) |
| @forge/ui | 1.11.4 | latest saat scaffold |
| @forge/bridge | 7.3.0 | latest saat scaffold |

**Quirk install + jalan CLI di VM ini (terverifikasi 17 Nov 2026):**
1. `npm install -g @forge/cli` (standar) GAGAL di postinstall — error
   `chownSync EPERM` saat menulis `~/.config/@forge/cli-nodejs/config.json`.
   Solusi: `npm install -g @forge/cli --ignore-scripts` → `forge --version`
   = 15.1.0.
2. Perintah CLI yang menulis config (mis. `forge lint`) gagal lagi dengan
   EPERM yang sama. Akar masalah: file config lama dimiliki `root:nogroup`
   (gid 65534) dan direktori `~/.config/@forge` ber-setgid, sehingga
   library `atomically` mencoba chown ke gid yang tidak terpetakan di VM
   ini. Perbaikan permanen (sudah dilakukan): `chown -R root:root
   ~/.config/@forge && chmod -R g-s ~/.config/@forge`. Setelah itu perintah
   CLI jalan normal. Catatan: jangan pakai `XDG_CONFIG_HOME=/tmp/...`
   sebagai solusi permanen — /tmp di VM ini ephemeral, login nanti hilang.
3. Saat pertama jalan, CLI meminta persetujuan analytics lewat prompt
   interaktif (tidak bisa dijawab tanpa TTY). Sudah dimatikan:
   `forge settings set usage-analytics false` → "✔ Successfully set
   usage-analytics as false."
4. `forge lint` saat ini berhenti di "Not logged in" — BUKAN error
   manifest; lint butuh `forge login` (API token Atlassian Eaglee, langkah
   §7). Validasi manifest sejauh ini: YAML ter-parse (PyYAML), struktur
   lengkap (lihat §4), semua file JS lolos `node --check`.

## 4. Struktur scaffold

```
triage-agent/
├── manifest.yml                  # rovo:agent + 4 action + rovo:skill + rovo:mcp
│                                 # + jira:issuePanel + function + resources + permissions
├── package.json                  # @forge/api ^8.5.0, @forge/ui ^1.11.4, @forge/bridge ^7.3.0
├── README.md                     # file ini
├── src/
│   ├── index.js                  # handler export (nama HARUS sama dengan manifest)
│   ├── actions/
│   │   ├── fetch-issue-context.js  # GET: detail issue via Jira REST
│   │   ├── fetch-related-docs.js   # GET: docs via Teamwork Graph (+ fallback CQL)
│   │   ├── suggest-assignee.js     # GET: ownership history + workload
│   │   └── find-related-work.js    # GET: issue serupa via JQL (preseden)
│   ├── teamwork-graph/
│   │   ├── client.js             # wrapper requestTeamworkGraph + retry/backoff
│   │   └── queries.js            # ECHO (terverifikasi) + curated (VALIDASI dulu)
│   │                             # + persisted Cypher (TODO: daftarkan, isi queryKey)
│   └── panel/
│       ├── index.jsx             # UI Kit panel (brief + tombol Apply)
│       └── resolver.js           # getTriageBrief (baca) + applyTriage (tulis, klik user)
├── resource/agent/
│   ├── prompts/triage-prompt.md  # prompt agent (resource file, CLI ≥10.6.0)
│   └── icons/agent-icon.svg      # ikon agent (placeholder)
└── skills/triage-playbook/
    ├── SKILL.md                  # playbook triase (frontmatter + 5 langkah)
    └── references/triage-rubric.md  # rubrik prioritas P0–P3 + aturan label/assignee
```

## 5. Spek MVP (apa yang agent lakukan end-to-end saat didemo juri)

**Skenario demo (2 menit):**
1. Juri membuka satu issue Jira baru tanpa prioritas/assignee di site demo.
2. Di panel issue, **TriageLens** sudah menampilkan brief: ringkasan 1
   paragraf, prioritas saran (mis. P1/High + alasan), label saran,
   assignee saran (nama + "milik 4 issue serupa, beban 2 item terbuka"),
   dan 2–3 dokumen Confluence terkait (judul + link). Satu klik **Apply**
   menerapkan prioritas/label/assignee ke issue.
3. Di Rovo chat, juri bertanya "Triage this issue" — agent menjawab dengan
   format triase yang sama, mengutip sumbernya (issue preseden, dokumen,
   riwayat ownership), dan menawarkan follow-up.

**Fitur MVP:**
- 4 action GET (read-only): issue context, related docs, assignee,
  related work. Semua mengembalikan JSON ringkas (batas 5 MB/action).
- 1 skill `triage-playbook` yang mengorkestrasi keempat action.
- rovo:mcp mengekspos keempat action (bonus MCP).
- Panel issue (UI Kit): brief + Apply (satu-satunya tulis, dari klik user).
- Prompt agent sebagai resource file (manifest tetap kecil).

**Di luar MVP (kalau sempat):** Bitbucket PR terkait via Teamwork Graph
(scope objek Bitbucket wajib diverifikasi dulu di katalog — jangan tebak
nama scope), automation rule Jira ("saat issue dibuat → panggil agent"),
mode Bahasa Indonesia di panel (materi submit harus Inggris; UI boleh
dua bahasa, tapi jaga konsistensi demo).

## 6. Rencana build (deadline 23 Des 2026, 03:00 WIB)

| Fase | Kapan | Isi |
|------|-------|-----|
| 0 — Pondasi | 17 Nov (SELESAI) | Riset docs, install CLI 15.1.0, scaffold ini |
| 1 — Akun + setup | 18–24 Nov | Langkah Eaglee (lihat §7) + `forge create` + daftarkan persisted Cypher query + validasi curated query di playground |
| 2 — Implementasi | 25 Nov–8 Des | Lengkapi action/panel, uji dengan `forge tunnel` di site demo berisi data Jira + Confluence contoh |
| 3 — Polish + video | 9–15 Des | Uji instalasi bersih, tulis deskripsi + instruksi testing, rekam video demo <5 menit |
| 4 — Submit | 16–20 Des | Distribution → Sharing, salin installation link, uji install di site bersih, submit di Devpost (buffer sebelum deadline) |

## 7. Langkah yang HANYA bisa dilakukan Eaglee sendiri

> Jangan minta akun/kredensial Eaglee diserahkan ke siapa pun. Semua di
> bawah ini dilakukan Eaglee sendiri di browser/akunnya; Muse hanya memandu.

1. **Buat Atlassian account + free Cloud Developer site** (gratis) —
   lisensi developer untuk akses Forge:
   https://developer.atlassian.com/cloud/
   Pilih paket yang menyertakan Jira. **Penting:** Rovo hanya tersedia di
   paket berbayar (Standard/Premium/Enterprise) — ambil **trial Standard
   atau Premium** supaya Rovo aktif di site demo. Trial inilah yang dipakai
   untuk demo + video.
2. **Buat akun Devpost** (gratis) — daftar lewat tombol "Join Hackathon" di
   halaman rules (perlu login Devpost untuk submit):
   https://codegeist2026.devpost.com/rules
3. **Buat Atlassian API token** (untuk `forge login`) — dari akun Atlassian
   Eaglee sendiri (Account Settings → Security → API tokens). Token ini
   dipakai Eaglee saat menjalankan `forge login` di VM; JANGAN kirim token
   lewat chat biasa — pakai jalur aman yang disediakan saat diminta.
4. **Jalankan `forge login` + `forge create`** di VM ini (dipandu Muse) —
   `forge create` menulis `app.id` ke manifest.yml dan mendaftarkan app ke
   akun Eaglee. Pilih nama app (max 50 karakter) + kategori "Rovo Agent
   and action" + template `rovo-agent`.
5. **Grant scope saat install** — sebagai org admin di site demo, setujui
   scope yang diminta app (termasuk `read:graph:*`) saat `forge install`.
6. **YouTube (untuk video demo)** — video <5 menit harus publik di
   YouTube; upload dari akun Eaglee (atau beri tahu Muse kalau mau disiapkan
   file videonya dulu).
7. **Review + setujui submission** — Muse menyiapkan draft submission
   (deskripsi, link instalasi, video, instruksi testing); Eaglee mereview
   dan menyetujui sebelum ada submit apa pun. Submit dilakukan Eaglee
   sendiri di Devpost (atau atas perintah eksplisitnya).

## 8. Risiko / hal yang wajib diverifikasi saat build

- **Rovo butuh paket berbayar** (trial Standard/Premium) — site gratis
  tanpa Rovo tidak bisa mendemo agent. Pastikan trial aktif sebelum build.
- **Org admin** wajib grant scope `read:graph:*` saat install; tanpa itu
  graph mengembalikan data kosong tanpa error (silent).
- **Curated query** (`atlassianUserAssignedJiraWorkItems`,
  `confluencePageContributors`): nama field terverifikasi dari changelog,
  tapi argumen/return shape WAJIB divalidasi di GraphiQL playground
  sebelum demo.
- **Persisted Cypher query** untuk docs terkait issue: nama relationship
  issue → halaman Confluence WAJIB dikonfirmasi di schema browser Query
  Builder; `RELATED_DOCS_QUERY_KEY` di `src/teamwork-graph/queries.js`
  masih `null` sampai didaftarkan.
- **Site juri** harus menjalankan Jira (+ Confluence, karena app membaca
  Confluence). Saat Distribution, pilih Jira + Confluence sebagai produk
  yang bisa di-install; cantumkan di instruksi testing bahwa juri butuh
  kedua produk di test site mereka.
- **Batas 5 MB** per pemanggilan action — ringkas semua payload (deskripsi
  issue dibatasi 2000 karakter di kode).
- **Nama agent ≤30 karakter; manifest ≤200 KB** — prompt disimpan sebagai
  resource file supaya manifest tetap kecil.
- **Jangan tambah lisensi Marketplace / ajukan listing** untuk app ini —
  itu mematikan installation link yang dibutuhkan juri.

## 9. OpenRouter — catatan triase AI (ditambahkan 25 Nov 2026)

Panel issue sekarang bisa menampilkan **catatan triase AI** dari OpenRouter
(satu endpoint untuk ratusan model, API kompatibel OpenAI). Kode:
`src/openrouter/client.js` (client + error handling) dan
`src/openrouter/triage-note.js` (prompt dari konteks issue + preseden).
Hasilnya murni saran yang ditampilkan di panel; Apply tetap memakai
heuristik transparan di `src/panel/resolver.js`. Kalau request gagal
(key belum diset, HTTP error, model rate-limited), brief tetap tampil
tanpa catatan AI + warning "AI triage note unavailable."

### Cara menjalankan

1. Set API key sebagai Forge variable terenkripsi (key dari
   openrouter.ai/keys; jangan pernah commit key ke repo):

   ```
   forge variables set --encrypt OPENROUTER_API_KEY <key>
   ```

2. (Opsional) Ganti model lewat slug, tanpa deploy ulang:

   ```
   forge variables set OPENROUTER_MODEL <slug-model>
   ```

   Default: `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`
   (gratis; slug `:free` bisa kena HTTP 429 saat upstream sibuk — pakai
   slug berbayar kalau butuh stabil).

3. Deploy + install seperti biasa (`forge deploy`, `forge install`),
   lalu buka panel TriageLens di issue Jira mana pun — catatan AI muncul
   di bawah ringkasan.

Domain `https://openrouter.ai` sudah dideklarasikan di
`permissions.external.fetch.backend` pada `manifest.yml` (wajib untuk
fetch keluar dari Forge function).
