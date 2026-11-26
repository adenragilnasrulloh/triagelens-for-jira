# Triage rubric — TriageLens (dipakai skill triage-playbook + panel)

## Priority (P-level -> Jira priority)
| Level | Jira priority | Kapan dipakai |
|-------|---------------|---------------|
| P0 | Highest | Production down / outage, data loss, security incident, atau memblokir release. |
| P1 | High | Fitur utama rusak untuk banyak user; workaround ada tapi menyakitkan. |
| P2 | Medium | Bug nyata atau gap fitur dengan workaround yang layak. |
| P3 | Low | Polish, nice-to-have, atau dampak belum jelas. |

Aturan:
- Utamakan preseden: kalau mayoritas issue serupa diprioritaskan X, mulai dari X
  lalu sesuaikan dengan kata kunci dampak di deskripsi.
- Kalau deskripsi kosong dan tidak ada preseden, default P2/Medium dan
  katakan itu di Confidence.
- Jangan menaikkan ke P0 hanya karena reporter memakai kata "urgent" —
  butuh bukti dampak (production/security/blokir release).

## Labels
- Pakai ulang label yang sudah ada di issue preseden kalau cocok.
- Jangan menciptakan taksonomi label baru.
- Maksimal 3 label saran per issue.

## Assignee
- Urutan sinyal: (1) pemilik issue serupa terbanyak, (2) beban kerja saat
  ini paling ringan (dari Teamwork Graph).
- Kalau kedua sinyal bertentangan, laporkan keduanya dan pilih pemilik
  preseden terdekat, dengan catatan beban kerjanya.
- Jangan menyarankan seseorang hanya karena namanya muncul di deskripsi.
- Kalau tidak ada sinyal yang kuat, jawab "no confident suggestion" —
  jangan menebak.
